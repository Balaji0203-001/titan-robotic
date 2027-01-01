const demo = {
  ...defaults,
  match: newMatch(),
  solo: true,
  team: "Red",
  role: "TR",
  zone: "B",
  bodyL: 0.55,
  bodyW: 0.5,
  bodyH: 0.6,
  drive: "MECANUM",
  length: 0.32,
  width: 0.32,
  diameter: 0.1,
  ppr: 600,
  ratio: 1,
  rpm: 120,
  mode: 1,
  invert: 0,
  reverse: 0,
  arenaX: 11,
  arenaY: 11,
  speed: 0.3,
  accel: 0.45,
  brake: 0.5,
  lag: 0.12,
  slip: 0.04,
  noise: 0.005,
  hz: 100,
  position: 2,
  heading: 3,
  wheel: 0.018,
  integral: 0.003,
  points: [
    [1.15, 0.35],
    [1.15, 1.2],
    [2.15, 1.4],
    [2.95, 1.4],
    [3.55, 1.4],
    [4.1, 1.25],
    [4.52, 1.25],
  ],
  ends: [3, 6],
  angles: [90, 0, 0],
  image: "",
};
const fields = {
  ...bounds,
  length: [0.05, 2],
  width: [0.05, 2],
  diameter: [0.01, 0.6],
  ppr: [1, 10000],
  ratio: [0.01, 500],
  rpm: [1, 5000],
  mode: [1, 2],
  invert: [0, 15],
  reverse: [0, 15],
  arenaX: [0.2, 50],
  arenaY: [0.2, 50],
  speed: [0.02, 2],
  accel: [0.05, 5],
  brake: [0.05, 5],
  lag: [0.01, 1],
  slip: [0, 0.9],
  noise: [0, 0.2],
  hz: [10, 200],
  position: [0.01, 10],
  heading: [0.01, 12],
  wheel: [0, 1],
  integral: [0, 1],
};
function validate(c) {
  for (let k of [
    "imuHigh",
    "pods",
    "feedback",
    "podP",
    "podS",
    "podMode",
    "podMask",
  ])
    if (!Number.isInteger(c[k])) throw Error(k + " requires a whole number");
  if (!c.pods && !c.feedback)
    throw Error("Select at least one localization source");
  validateSolo(c);
  if (c.solo) checkMatch(c.match);
  if (!["HOLONOMIC_3", "X_DRIVE", "MECANUM"].includes(c.drive))
    throw Error("Unknown drive");
  for (let k of Object.keys(fields)) {
    let [a, b] = fields[k];
    if (
      !(Number.isFinite(c[k]) && c[k] >= a && c[k] <= b) ||
      (["mode", "invert", "reverse", "ppr", "hz", "cap"].includes(k) &&
        !Number.isInteger(c[k]))
    )
      throw Error(k + " must be within " + a + " – " + b);
  }
  if (
    !Array.isArray(c.ends) ||
    !c.ends.length ||
    c.ends.length > 5 ||
    !Array.isArray(c.points) ||
    !Array.isArray(c.angles) ||
    c.angles.length !== c.ends.length + 1 ||
    !c.angles.every((x) => Number.isFinite(x) && Math.abs(x) <= 360) ||
    c.points.length !== c.ends.at(-1) + 1 ||
    !c.ends.every(
      (e, i) =>
        Number.isInteger(e) && [1, 2, 3].includes(e - (c.ends[i - 1] || 0)),
    )
  )
    throw Error("Invalid segments");
  for (let p of c.points)
    if (
      !Array.isArray(p) ||
      p.length !== 2 ||
      !p.every(Number.isFinite) ||
      p[0] < 0 ||
      p[0] > c.arenaX ||
      p[1] < 0 ||
      p[1] > c.arenaY
    )
      throw Error("Keep points inside the arena");
  if (
    typeof c.image !== "string" ||
    (c.image &&
      !/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(c.image))
  )
    throw Error("Invalid arena image");
}
function bez(points, t) {
  let a = points;
  while (a.length > 1)
    a = a
      .slice(1)
      .map(([x, y], i) => [
        a[i][0] * (1 - t) + x * t,
        a[i][1] * (1 - t) + y * t,
      ]);
  return a[0];
}
function sample(c) {
  let arr = [],
    d = 0,
    ts = 0,
    x = c.points[0][0],
    y = c.points[0][1],
    u = 0,
    v = 0;
  c.ends.forEach((e, i) => {
    let pts = c.points.slice(c.ends[i - 1] || 0, e + 1),
      len = [0],
      curve = [];
    for (let j = 0; j <= 100; j++) {
      let p = bez(pts, j / 100);
      if (j)
        len.push(
          len[j - 1] +
            Math.hypot(p[0] - curve[j - 1][0], p[1] - curve[j - 1][1]),
        );
      curve.push(p);
    }
    for (let j of [1, pts.length - 1])
      if (
        Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]) <
        0.00001
      )
        throw Error("Move the handle away from its anchor");
    let L = len[100];
    if (L < 0.001) throw Error("Segment too short");
    let peak = Math.min(
        c.speed,
        Math.sqrt((2 * L) / (1 / c.accel + 1 / c.brake)),
      ),
      ta = peak / c.accel,
      tb = peak / c.brake,
      tc = Math.max(0, L / peak - (ta + tb) / 2),
      T = ta + tb + tc;
    if (T > 20)
      throw Error(
        "Segment " +
          (i + 1) +
          " exceeds the 20 s profile. Split or shorten it.",
      );
    let steps = Math.ceil(T * c.hz),
      dt = T / steps,
      k = 1;
    for (let j = i ? 1 : 0; j <= steps; j++) {
      let t = j * dt,
        s =
          t < ta
            ? 0.5 * c.accel * t * t
            : t < ta + tc
              ? peak * (t - ta / 2)
              : L - 0.5 * c.brake * (T - t) ** 2;
      while (k < 100 && len[k] < s) k++;
      let z =
        (k - 1 + (s - len[k - 1]) / Math.max(1e-10, len[k] - len[k - 1])) / 100;
      let [a, b] = bez(pts, z),
        h =
          ((c.angles[i] +
            (((c.angles[i + 1] - c.angles[i] + 900) % 360) - 180) * z) *
            Math.PI) /
          180;
      let prev = arr.at(-1),
        dx = prev ? (a - prev.a) / dt : 0,
        dy = prev ? (b - prev.b) / dt : 0;
      let ch = Math.cos(h),
        sh = Math.sin(h),
        ex = (a - x) * ch + (b - y) * sh,
        ey = (b - y) * ch - (a - x) * sh;
      let vx = dx + ex * c.position * ch - ey * c.lateralKp * sh,
        vy = dy + ex * c.position * sh + ey * c.lateralKp * ch,
        f = vx * Math.cos(h) + vy * Math.sin(h),
        l = vy * Math.cos(h) - vx * Math.sin(h);
      let w = prev
        ? Math.atan2(Math.sin(h - prev.h), Math.cos(h - prev.h)) / dt
        : 0;
      let wheels =
        c.drive === "HOLONOMIC_3"
          ? [0, 1, 2].map(
              (j) =>
                l * Math.cos((j * 2 * Math.PI) / 3) -
                f * Math.sin((j * 2 * Math.PI) / 3) +
                (w * c.length) / 2,
            )
          : [-1, 1, 1, -1].map(
              (q, j) =>
                (f +
                  q * l +
                  ((j % 2 ? 1 : -1) * w * (c.length + c.width)) / 2) *
                (c.drive === "MECANUM" ? 1 : Math.SQRT1_2),
            );
      let scale = Math.max(
          1,
          Math.hypot(f / c.forwardSpeed, l / c.leftSpeed),
          Math.abs(w) / c.turn,
          ...wheels.map(
            (r, i) =>
              (Math.abs(r) * 60) /
              (Math.PI * c.diameter * c.rpm * c["trim" + (i + 1)]),
          ),
        ),
        gain = 1 - Math.exp(-dt / c.lag);
      u += gain * ((vx * (1 - c.slip)) / scale - u);
      v += gain * ((vy * (1 - c.slip)) / scale - v);
      x += u * dt;
      y += v * dt;
      arr.push({
        a,
        b,
        h,
        x,
        y,
        time: ts + t,
        d: d + s,
        speed: Math.hypot(dx, dy),
        actual: Math.max(0, Math.hypot(u, v) + c.noise * Math.sin(j * 17)),
        segment: i,
      });
    }
    ts += T;
    d += L;
  });
  return arr;
}
function generate(c, bench = false) {
  validate(c);
  let risks = review(c, sample(c));
  if (risks.length && !bench) throw Error(risks[0].text);
  let lines = [
    "#include <RoboPath.h>",
    "#include <communication/Link.h>",
    "RoboRobot robot;",
    "rp::Link radio;",
    "PathChain route;",
    "void setup(){",
    " Serial.begin(115200); Serial2.begin(115200);",
    " RobotConfig c;",
    " c.setDriveType(" +
      [c.drive, c.length, c.width, c.diameter].join(", ") +
      ");",
  ];
  for (let k of ["speed", "accel", "brake", "turn", "alpha", "cap"])
    lines.push(" c." + k + " = " + c[k] + ";");
  lines.push(
    " rp::Calibration profile;",
    ...calNames.map((k) => " profile." + k + "=" + c[k] + ";"),
    " const float trim[4]={" +
      [1, 2, 3, 4].map((i) => c["trim" + i]).join(",") +
      "};",
    " for(int i=0;i<c.n;i++){",
    "  auto &w=c.w[i];",
    (c.feedback
      ? "  w.ppr=" + c.ppr + "; w.mode=" + c.mode + "; w.ratio=" + c.ratio + ";"
      : "") +
      "  w.maxRPM=" +
      c.rpm +
      "*trim[i];",
    "  w.inverted=(" + c.invert + ">>i)&1; w.reverse=(" + c.reverse + ">>i)&1;",
    " }",
    " if(!robot.begin(c,profile)||!robot.useStopPin(34))return;",
  );
  for (let k of ["position", "heading", "wheel", "integral"])
    lines.push(" robot.tuning." + k + "=" + c[k] + ";");
  lines.push(
    " robot.setPoseCm(" +
      [
        ...c.points[0].map((x) => Number((x * 100).toFixed(5))),
        c.angles[0],
      ].join(",") +
      ");",
    " Path p; p.speed=c.speed; p.accel=c.accel; p.brake=c.brake;",
  );
  c.ends.forEach((e, i) => {
    let pts = c.points.slice(c.ends[i - 1] || 0, e + 1);
    lines.push(
      " p." +
        (pts.length === 2 ? "addLine" : "addBezier") +
        "(" +
        pts.map((p) => "Point(" + p.join(",") + ")").join(",") +
        ");",
      " p.setLinearHeading(" +
        c.angles[i] +
        "*rp::deg," +
        c.angles[i + 1] +
        "*rp::deg);",
      " if(!route.add(p)){robot.emergencyStop();return;}",
    );
  });
  const sensor = c.pods
    ? [
        c.feedback
          ? "#include <localization/MegaPods.h>"
          : "#include <RoboPath.h>",
        "rp::Tracking pods; rp::MPU6050 imu;",
      ]
    : [];
  if (c.pods) {
    lines.splice(
      lines.indexOf(
        " if(!robot.begin(c,profile)||!robot.useStopPin(34))return;",
      ),
      1,
      " pods.parallel.ppr=" +
        c.podP +
        "; pods.perpendicular.ppr=" +
        c.podS +
        ";",
      " pods.parallel.mode=pods.perpendicular.mode=" + podFactor(c) + ";",
      " pods.parallel.radius=" +
        c.podD +
        "/2000.0f; pods.perpendicular.radius=" +
        c.sideD +
        "/2000.0f;",
      " pods.parallel.reverse=" +
        Boolean(c.podMask & 1) +
        "; pods.perpendicular.reverse=" +
        Boolean(c.podMask & 2) +
        ";",
      " pods.headingSign=" +
        (c.podMask & 4 ? -1 : 1) +
        "; pods.parallelY=" +
        c.parallelY +
        "/1000.0f; pods.lateralX=" +
        c.lateralX +
        "/1000.0f;",
      " imu.address=" +
        (c.imuHigh ? "0x69" : "0x68") +
        "; imu.bias=" +
        c.bias +
        "*rp::deg;",
      " if(!imu.beginStationary()||!pods.begin(imu)){robot.sensorFailure();" +
        (bench ? "bench.begin(" + fingerprint(c) + ");" : "") +
        "return;}",
      " if(!robot.begin(c,profile,&pods," +
        Boolean(c.feedback) +
        ")||!robot.useStopPin(34))return;",
      c.feedback
        ? " rp::megaPods().begin(robot);"
        : c.podMode === 2
          ? " // Optical x2. Forward A/B D3/D2, left A/B D19/D18. Reserve UART1."
          : " // Parallel A/B: D2/D26. Lateral A/B: D3/D27. Rising edge.",
    );
  }
  if (bench) {
    let body = lines.slice(lines.indexOf(" RobotConfig c;"));
    if (risks.length)
      body = body.slice(
        0,
        body.indexOf(
          " Path p; p.speed=c.speed; p.accel=c.accel; p.brake=c.brake;",
        ),
      );
    return (
      [
        "// Practice only. Isolate motor power before setup. D30 hold, D34 stop feedback.",
        "#include <Bench.h>",
        ...sensor,
        "RoboRobot robot; rp::Bench bench; PathChain route;",
        "void setup(){",
      ]
        .concat(body, [
          ...(c.pods
            ? [" bench.biasMicroDps=roundf(imu.bias/rp::deg*1e6f);"]
            : []),
          " bench.begin(" + fingerprint(c) + ");",
          "}",
          "void loop(){bench.update(robot,route,Pose(" +
            c.points[0].join(",") +
            "," +
            c.angles[0] +
            "*rp::deg));}",
        ])
        .join("\n") + "\n"
    );
  }
  if (c.solo) {
    let head = [
      "// Solo 2027 V1.1 | " +
        c.team +
        " " +
        c.role +
        " | drive-only bench candidate",
      "// D30 local start, D31 freeze (open), D32 resume. D34 hardwired stop feedback.",
      "// Arrange separate physical power cutoff. Validate on stand. No remote stop.",
      "#include <Solo2027.h>",
      ...sensor,
      "RoboRobot robot;",
      "rp::SoloInputs gate;",
      "PathChain route;",
      "void setup(){",
      " gate.begin();",
    ];
    let budget = c.zone === "Retry" ? 0 : 180000;
    return (
      head
        .concat(lines.slice(lines.indexOf(" RobotConfig c;")), [
          "}",
          "// A retry export defaults to zero. Enter only verified remaining milliseconds.",
          "void loop(){gate.update(robot,route," + budget + "UL);}",
        ])
        .join("\n") + "\n"
    );
  }
  lines.unshift(...sensor);
  return (
    lines
      .concat([
        "}",
        "void loop(){",
        " robot.update(); radio.update(Serial2,robot,millis());",
        " int key=Serial.read();",
        " if(key==33)robot.emergencyStop();",
        " if(key==65 && robot.arm())robot.followPath(route);",
        "}",
      ])
      .join("\n") + "\n"
  );
}
function crc(bytes) {
  let c = 65535;
  for (let b of bytes) {
    c ^= b << 8;
    for (let j = 0; j < 8; j++)
      c = ((c << 1) ^ (c & 32768 ? 0x1021 : 0)) & 65535;
  }
  return c;
}
function frame(id, seq, payload = new Uint8Array(0)) {
  let b = [id, seq, payload.length, ...payload],
    v = crc(b);
  return new Uint8Array([165, ...b, v & 255, v >> 8]);
}
