const defaults = {
  forwardScale: 1,
  leftScale: 1,
  yawScale: 1,
  forwardSpeed: 0.45,
  leftSpeed: 0.4,
  forwardBrake: 0.6,
  leftBrake: 0.5,
  lateralKp: 2,
  delay: 0.04,
  turnBrake: 1.8,
  turn: 1,
  alpha: 2,
  cap: 96,
  trim1: 1,
  trim2: 1,
  trim3: 1,
  trim4: 1,
  forwardFF: 1,
  leftFF: 1,
  turnFF: 1,
  imuHigh: 0,
  pods: 1,
  feedback: 0,
  podMode: 2,
  podP: 400,
  podS: 400,
  podD: 50,
  sideD: 50,
  podMask: 0,
  parallelY: 0,
  lateralX: 0,
  bias: 0,
};
const bounds = {
  forwardScale: [0.25, 4],
  leftScale: [0.25, 4],
  yawScale: [0.25, 4],
  forwardSpeed: [0.02, 2],
  leftSpeed: [0.02, 2],
  forwardBrake: [0.05, 5],
  leftBrake: [0.05, 5],
  lateralKp: [0.01, 10],
  delay: [0, 0.5],
  turnBrake: [0.05, 8],
  turn: [0.1, 4],
  alpha: [0.1, 8],
  cap: [48, 96],
  trim1: [0.25, 4],
  trim2: [0.25, 4],
  trim3: [0.25, 4],
  trim4: [0.25, 4],
  forwardFF: [0.5, 2],
  leftFF: [0.5, 2],
  turnFF: [0.5, 2],
  imuHigh: [0, 1],
  pods: [0, 1],
  feedback: [0, 1],
  podMode: [1, 2],
  podP: [1, 10000],
  podS: [1, 10000],
  podD: [5, 300],
  sideD: [5, 300],
  podMask: [0, 7],
  parallelY: [-1000, 1000],
  lateralX: [-1000, 1000],
  bias: [-20, 20],
};
const calNames = Object.keys(defaults)
  .slice(0, 10)
  .concat(["forwardFF", "leftFF", "turnFF"]);
function fingerprint(c) {
  const v = [
    "0.5.0",
    c.drive,
    ...Object.keys(fields).map((k) => c[k]),
    c.points,
    c.ends,
    c.angles,
    c.solo,
    c.role,
    c.zone,
    c.team,
    c.bodyL,
    c.bodyW,
    c.bodyH,
    c.match?.layers,
  ];
  return crc(new TextEncoder().encode(JSON.stringify(v)));
}
function corrected(old, reference, reading) {
  if (
    !Number.isFinite(reference) ||
    !Number.isFinite(reading) ||
    reference * reading <= 0 ||
    Math.abs(reading) < 1
  )
    throw Error("Check signs and enter a nonzero reference and reading.");
  let n = (old * reference) / reading;
  if (!(n >= 0.25 && n <= 4))
    throw Error(
      "Scale out of range. Verify PPR, gearing and wheel signs first.",
    );
  return +n.toFixed(5);
}
function stopping(v, d, delay) {
  if (!(v > 0 && d > v * delay && Number.isFinite(v + d)))
    throw Error("Need positive speed and drift beyond the delay distance.");
  return (v * v) / (2 * (d - delay * v));
}
function parseBench(b) {
  let a = new DataView(Uint8Array.from(b).buffer, 4);
  let f = (i) => a.getFloat32(i, true);
  let pose = [f(20), f(24), f(28)],
    velocity = [f(32), f(36), f(40)];
  if (![...pose, ...velocity].every(Number.isFinite))
    throw Error("Invalid telemetry");
  return {
    titan5: a.getUint32(16, true) === 0x00055052,
    ms: a.getUint32(0, true),
    ticks: [0, 1, 2, 3].map((i) => a.getInt32(4 + 4 * i, true)),
    pose,
    velocity,
    tag: a.getUint16(44, true),
    mode: a.getUint8(46) & 15,
    phase: a.getUint8(46) >> 4,
    bits: a.getUint8(47),
  };
}
function fitLog(rows) {
  let moving = rows.filter((x) => x.phase === 2),
    last = moving.at(-1);
  if (!last || moving.length < 8) throw Error("Record a complete trial first.");
  let i = rows.indexOf(last),
    after = rows.slice(i + 1);
  if (!after.length || after[0].phase !== 3 || after.at(-1).ms - last.ms < 600)
    throw Error("Wait for the completed trial and coast samples.");
  let a = moving.slice(-6)[0],
    axis = last.mode - 5;
  if (axis < 0 || axis > 2)
    throw Error("Select a forward, strafe or turn trial.");
  if (
    rows
      .slice(rows.indexOf(a))
      .some(
        (r, j) =>
          j &&
          (r.ms <= rows[rows.indexOf(a) + j - 1].ms ||
            r.ms - rows[rows.indexOf(a) + j - 1].ms > 100),
      )
  )
    throw Error("Telemetry gap. Repeat the trial.");
  let speed = ((last.pose[axis] - a.pose[axis]) * 1000) / (last.ms - a.ms);
  let drift = after.at(-1).pose[axis] - after[0].pose[axis];
  if (!Number.isFinite(speed + drift) || speed < 0.04 || drift < 0.003)
    throw Error("Insufficient speed or drift. Enter measured values manually.");
  return { speed, drift };
}

function podFactor(c) {
  return c.feedback ? 1 : c.podMode;
}
function podOffsets(c, da, db, degrees) {
  if (!Number.isFinite(da + db + degrees) || Math.abs(degrees) < 60)
    throw Error("Rotate in place at least 60° after calibrating distances.");
  let h = (degrees * Math.PI) / 180;
  return [
    (-(c.podMask & 1 ? -1 : 1) * da * c.podD * Math.PI * c.forwardScale) /
      (c.podP * podFactor(c) * h),
    ((c.podMask & 2 ? -1 : 1) * db * c.sideD * Math.PI * c.leftScale) /
      (c.podS * podFactor(c) * h),
  ].map((x) => +x.toFixed(2));
}
// Fit coast minus command latency to speed squared, through the origin.
// These are effective coast rates, not active reverse-braking coefficients.
function fitSeries(runs, delay) {
  if (runs.length !== 3) throw Error("Finish all three speeds.");
  let xx = 0,
    xy = 0;
  const samples = runs.map(({ speed, drift }, i) => {
    const x = speed * speed,
      y = drift - delay * speed;
    if (
      !(speed > 0 && y > 0 && Number.isFinite(x + y)) ||
      (i && speed < runs[i - 1].speed * 1.05)
    )
      throw Error(
        "Speeds must increase and drift must exceed delay travel. Check traction and repeat.",
      );
    xx += x * x;
    xy += x * y;
    return { x, y };
  });
  const rate = xx / (2 * xy);
  if (
    samples.some(
      ({ x, y }) => Math.abs(x / (2 * rate) - y) > Math.max(0.003, 0.35 * y),
    )
  )
    throw Error("Runs disagree. Check wheel slip and repeat this axis.");
  return +rate.toFixed(4);
}
