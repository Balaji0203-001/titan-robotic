const fs = require("node:fs"),
  read = (p) => fs.readFileSync("src/" + p, "utf8");
const model = read("fit.js") + "\n" + read("solo.js") + "\n" + read("model.js");
const {
  podOffsets,
  corrected,
  stopping,
  fitLog,
  parseBench,
  frame,
  generate,
  demo,
  sample,
  crc,
  validate,
  field,
  tally,
  review,
  newMatch,
} = new Function(
  model +
    ";return {podOffsets,corrected,stopping,fitLog,parseBench,frame,generate,demo,sample,crc,validate,field,tally,review,newMatch}",
)();
const assert = require("node:assert");
assert.equal(crc(Buffer.from("123456789")), 0x29b1);
for (const drive of ["HOLONOMIC_3", "X_DRIVE", "MECANUM"]) {
  const a = sample({ ...demo, drive });
  assert(a.every((v) => Number.isFinite(v.x + v.y)));
  assert(Math.abs(a.at(-1).a - 4.52) < 1e-5);
}
assert.throws(() => validate({ ...demo, ppr: 0 }));
assert.throws(() => generate({ ...demo, drive: "fake" }));
fs.mkdirSync("generated/StudioRun", { recursive: true });
fs.writeFileSync("generated/StudioRun/StudioRun.ino", generate(demo));
if (fs.existsSync("src/ui.js")) {
  fs.mkdirSync("dist", { recursive: true });
  fs.writeFileSync(
    "dist/RoboPathStudio.html",
    read("index.html")
      .replace(
        "/*STYLE*/",
        () =>
          read("style.css") +
          "\n" +
          read("portal.css") +
          "\n" +
          read("auto.css"),
      )
      .replace(
        "/*APP*/",
        () =>
          model +
          "\n" +
          (!process.argv.includes("--pages") &&
          fs.existsSync("src/rules.local.json")
            ? "const rulePages=" +
              JSON.stringify(JSON.parse(read("rules.local.json"))).replaceAll(
                "<",
                "\\u003c",
              ) +
              ";"
            : read("rules.js")) +
          "\n" +
          read("game.js") +
          "\n" +
          read("bench.js") +
          "\n" +
          read("ui.js") +
          "\n" +
          read("testing.js") +
          "\n" +
          read("auto.js") +
          "\n" +
          read("portal.js"),
      ),
  );
}

fs.writeFileSync("generated/Solo2027.json", JSON.stringify(field, null, 2));
assert.equal(field.sky.length, 12);
assert.equal(field.spots.length, 10);
assert.equal(field.spots.filter((s) => s.level === 2).length, 4);
assert.equal(review(demo, sample(demo)).length, 0);
assert.throws(() => generate({ ...demo, bodyL: 0.701 }));
assert.throws(() => generate({ ...demo, team: "Blue" }));
assert.throws(() => generate({ ...demo, zone: "Retry" }));
assert.throws(() =>
  generate({
    ...demo,
    points: [
      [1.15, 0.35],
      [3, 3],
    ],
    ends: [1],
    angles: [90, 90],
  }),
);
assert(!generate(demo).includes("Serial"));
assert(generate({ ...demo, solo: false }).includes("Serial"));
let m = newMatch();
m.layers[0] = "RRR";
assert.equal(tally(m).R.points, 70);
assert.equal(tally(m).R.mandate, false);
m.layers[3] = "BRR";
assert.equal(tally(m).R.mandate, true);
m.mandate.R = true;
m.layers[3] = "BRB";
assert.equal(tally(m).B.points, 100);
assert.equal(tally(m).R.points, 110);
m.mustika = "R";
m.transfers.S1 = "R";
assert.equal(tally(m).R.points, 365);
m.layers[3] = "BRb";
assert.equal(tally(m).B.visible, 0);
assert.equal(tally(m).B.points, 100);
const BR = {
  ...demo,
  role: "BR",
  points: [
    [1.15, 0.35],
    [1.15, 1.3],
    [2, 1.4],
    [2, 2.32],
  ],
  ends: [3],
  angles: [90, 90],
};
assert(generate(BR).includes("SoloInputs"));
assert.throws(() => generate({ ...demo, role: "BR" }));
const retry = {
  ...BR,
  zone: "Retry",
  points: [
    [3.65, 8.12],
    [3.65, 6.9],
    [3.25, 5.1],
  ],
  ends: [2],
  angles: [-90, -90],
};
assert(generate(retry).includes("route,0UL"));
assert.throws(() =>
  generate({
    ...demo,
    points: [
      [1.15, 0.35],
      [4.85, 1.25],
    ],
    angles: [90, 0],
    ends: [1],
  }),
);
assert.throws(() =>
  generate({ ...demo, angles: [45, 0, 0], bodyL: 0.7, bodyW: 0.7 }),
);
for (let [name, cfg] of Object.entries({
  Builder: BR,
  Retry: retry,
  Blue: {
    ...demo,
    team: "Blue",
    points: demo.points.map(([x, y]) => [11 - x, y]),
    angles: [90, 180, 180],
  },
})) {
  fs.mkdirSync("generated/" + name, { recursive: true });
  fs.writeFileSync("generated/" + name + "/" + name + ".ino", generate(cfg));
}

fs.mkdirSync("generated/ChassisTune", { recursive: true });
fs.writeFileSync("generated/ChassisTune/ChassisTune.ino", generate(demo, true));
assert(!generate(demo).includes("w.ppr="));
assert.deepEqual(podOffsets(demo, -800, 400, 90), [100, 50]);
assert.match(generate(demo), /parallel.mode=pods.perpendicular.mode=2;/);
assert.match(
  generate({ ...demo, feedback: 1 }),
  /parallel.mode=pods.perpendicular.mode=1;/,
);
assert.deepEqual(podOffsets({ ...demo, podMode: 1 }, -400, 200, 90), [100, 50]);
assert.equal(corrected(1, 1000, 800), 1.25);
assert.throws(() => corrected(1, 90, -90));
assert(Math.abs(stopping(0.2, 0.048, 0.04) - 0.5) < 1e-6);
assert.throws(() => stopping(0.1, 0.002, 0.05));
assert(
  generate({ ...demo, forwardScale: 1.15, leftBrake: 0.25 }).includes(
    "profile.leftBrake=0.25",
  ),
);
assert(generate(demo).includes("trim[i]"));
assert(!generate(demo).includes("Bench.h"));
assert(!generate({ ...demo, bodyW: 0.8 }, true).includes("route.add"));
let trial = Array.from({ length: 36 }, (_, i) => ({
  mode: 5,
  phase: i < 16 ? 2 : 3,
  ms: i * 40,
  pose: [i < 16 ? i * 0.008 : 0.128 + (i - 16) * 0.001, 0, 0],
}));
assert(Math.abs(fitLog(trial).speed - 0.2) < 1e-5);
let packet = new Uint8Array(48);
packet[46] = 37;
assert.equal(parseBench(frame(35, 0, packet)).mode, 5);

if (process.argv.includes("--pages")) {
  fs.copyFileSync("dist/RoboPathStudio.html", "../index.html");
}

// A fit is only meaningful for increasing and consistent recorded speeds.
const fitSeries = new Function(model + ";return fitSeries")();
const samples = [0.09, 0.12, 0.15].map((speed) => ({
  speed,
  drift: speed * 0.04 + speed * speed,
}));
assert.equal(fitSeries(samples, 0.04), 0.5);
assert.throws(() => fitSeries(samples.slice(0, 2), 0.04));
assert.throws(() => fitSeries([...samples].reverse(), 0.04));
assert.throws(() => fitSeries(samples, 0.5));
assert.throws(() =>
  fitSeries([samples[0], samples[1], { speed: 0.15, drift: 0.18 }], 0.04),
);
