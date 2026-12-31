const fs = require("node:fs"),
  read = (p) => fs.readFileSync("src/" + p, "utf8");
const model = read("solo.js") + "\n" + read("model.js");
const {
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
    ";return {generate,demo,sample,crc,validate,field,tally,review,newMatch}",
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
      .replace("/*STYLE*/", () => read("style.css"))
      .replace(
        "/*APP*/",
        () =>
          model +
          "\n" +
          (fs.existsSync("src/rules.local.json")
            ? "const rulePages=" + JSON.stringify(JSON.parse(read("rules.local.json"))).replaceAll("<", "\\u003c") + ";"
            : read("rules.js")) +
          "\n" +
          read("game.js") +
          "\n" +
          read("ui.js"),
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
