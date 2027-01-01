// ABU 2027 V1.1. All dimensions below are nominal millimetres, lower left origin.
function soloField() {
  const shapes = [],
    spots = [],
    sky = [],
    fences = [];
  const add = (id, x, y, w, h, color, label = "", type = "area") =>
    shapes.push({ id, x, y, w, h, color, label, type });
  const wall = (x, y, w, h, barrier = false) => {
    fences.push([x, y, w, h]);
    add(
      "wall" + fences.length,
      x,
      y,
      w,
      h,
      barrier ? "#bebeb9" : "#643e00",
      "",
      "wall",
    );
  };
  const spot = (id, x, y, level, owner = "Shared") => {
    spots.push({ id, x, y, level, owner });
    add(id, x, y, 500, 500, "#286432", id, "spot");
  };
  for (let i = 0; i < 2; i++) {
    let team = i ? "Blue" : "Red",
      side = i ? 5500 : 0,
      g = i ? "#aad2e6" : "#f0d2d2",
      z = i ? "#3200ff" : "#df2222",
      l = i ? "#96d7dc" : "#ebb4a0",
      x = i ? 8500 : 1500;
    add(team, side, 0, 5500, 11000, g);
    add(team + " outside", i ? 10300 : 0, 0, 700, 700, z, "A", "start");
    add(team + " inside", i ? 9500 : 800, 0, 700, 700, z, "B", "start");
    add(
      team + " storage",
      i ? 9000 : 0,
      10000,
      2000,
      1000,
      g,
      "STORAGE",
      "storage",
    );
    add(team + " L1", i ? 5500 : 2500, 2500, 3000, 6000, l);
    add(team + " retry", i ? 7000 : 3300, 7770, 700, 700, z, "RETRY", "retry");
    add(team + " ramp", x, 4700, 1000, 3500, i ? "#82b4c8" : "#c8968c", "RAMP");
    add(
      team + " transfer",
      x,
      3700,
      1000,
      1000,
      i ? "#3caaf5" : "#f5aa3c",
      "PASS",
    );
    for (let j = 0; j < 3; j++)
      add(
        team + " stair " + (j + 1),
        x,
        2800 + j * 300,
        1000,
        300,
        l,
        String(j + 1),
        "step",
      );
  }
  for (let y of [2530, 7720])
    add("L1 shared " + y, 5000, y, 1000, 750, "#f5f0c8");
  add("Sky grid", 4900, 650, 1200, 1200, "#f5f0c8");
  add("Mustika shared", 5000, 9250, 1000, 1000, "#f5f0c8");
  add("L2", 4000, 4000, 3000, 3000, "#bebeb9");
  for (let i = 0; i < 2; i++) {
    let y = i ? 7970 : 2530;
    spot("R" + (i + 1), 2530, y, 1, "Red");
    spot("S" + (i + 1), 5250, y, 1);
    spot("B" + (i + 1), 7970, y, 1, "Blue");
    for (let j = 0; j < 2; j++)
      spot("T" + (1 + 2 * i + j), 4000 + 2500 * j, 4000 + 2500 * i, 2);
  }
  // Direction of red half viewed from above, Figure 4, north row first.
  for (let [row, pattern] of [
    "N.W.S",
    ".E.E.",
    "S...N",
    ".W.W.",
    "N.E.S",
  ].entries()) {
    for (let [col, red] of [...pattern].entries())
      if (red !== ".")
        sky.push({ x: 5000 + 200 * col, y: 1550 - 200 * row, red });
  }
  for (let [y, h] of [
    [0, 650],
    [1850, 650],
    [3280, 720],
    [7000, 720],
    [8500, 750],
    [10250, 750],
  ])
    wall(5485, y, 30, h);
  for (let x of [2500, 8470]) {
    wall(x, 2530, 30, 1170, true);
    wall(x, 4700, 30, 3770, true);
  }
  for (let y of [2500, 8470]) wall(2500, y, 6000, 30, true);
  return {
    version: "Solo V1.1 October 2026",
    units: "mm",
    origin: "lower left, X right, Y up",
    size: [11000, 11000],
    floorZ: [0, 600, 900],
    rampRise: 600,
    stairRise: 150,
    stairRisers: 4,
    wallHeights: { outer: 100, divider: 50, perimeter: 50 },
    pillars: [
      { x: 5500, y: 9750, height: 500, base: 0 },
      { x: 5500, y: 5500, height: 800, base: 900 },
    ],
    pillarDiameter: 270,
    cupDiameter: 180,
    cupDepth: 100,
    shapes,
    spots,
    sky,
    fences,
    objects: {
      earth: { edge: 350, grams: 600, perTeam: 20 },
      sky: { edge: 200, grams: 220, shared: 12 },
      blockMassTolerancePercent: 20,
      defaultTolerancePercent: 5,
      mustika:
        "Mikasa V300W size 5, 650–670 mm circumference, approx. 210 mm diameter",
    },
    limits: {
      setupSeconds: 60,
      matchSeconds: 180,
      start: [700, 700, 700],
      extended: [1400, 1000, 1200],
      combinedKg: 60,
      nominalV: 24,
      peakV: 42,
      pressureKPa: 600,
      TR: 3,
      BR: 2,
      shippingBox: [1500, 800, 900],
      grossShippingKg: 180,
      maxEarthStack: 2,
    },
  };
}
const field = soloField();
function fieldSVG() {
  // Keep the original field drawing colours in exported engineering data.
  const palette = {
    "#aad2e6": "#182e4e",
    "#f0d2d2": "#422535",
    "#3200ff": "#356ee0",
    "#df2222": "#cc4158",
    "#96d7dc": "#214467",
    "#ebb4a0": "#613547",
    "#82b4c8": "#265483",
    "#c8968c": "#824555",
    "#3caaf5": "#1462a8",
    "#f5aa3c": "#9a5620",
    "#f5f0c8": "#655333",
    "#bebeb9": "#465167",
    "#643e00": "#97a8bd",
    "#286432": "#117259",
  };
  let out =
    '<g transform="scale(.001)" pointer-events="none" font-family="system-ui" font-size="174" font-weight="700" text-anchor="middle">';
  for (let r of field.shapes) {
    let y = 11000 - r.y - r.h;
    out +=
      '<rect x="' +
      r.x +
      '" y="' +
      y +
      '" width="' +
      r.w +
      '" height="' +
      r.h +
      '" fill="' +
      (palette[r.color] || r.color) +
      '" stroke="#8191a8" stroke-width="9"/>';
    if (r.label)
      out +=
        '<text x="' +
        (r.x + r.w / 2) +
        '" y="' +
        (y + r.h / 2 + 52) +
        '" fill="' +
        (["spot", "start", "retry"].includes(r.type) ? "white" : "#f4f6fb") +
        '">' +
        r.label +
        "</text>";
  }
  for (let p of field.pillars)
    out +=
      '<circle cx="5500" cy="' +
      (11000 - p.y) +
      '" r="135" fill="#643e00"/><circle cx="5500" cy="' +
      (11000 - p.y) +
      '" r="90" fill="#ffdc55"/>';
  for (let b of field.sky)
    out +=
      '<g transform="translate(' +
      (b.x + 100) +
      " " +
      (10900 - b.y) +
      ") rotate(" +
      "NESW".indexOf(b.red) * 90 +
      ')"><rect x="-100" y="-100" width="200" height="100" fill="#df2222"/><rect x="-100" width="200" height="100" fill="#3200ff"/></g>';
  return (
    out +
    '<rect width="11000" height="11000" stroke="#a3b7d2" stroke-width="28" fill="none"/><g font-size="190" fill="#f4f6fb"><text x="5500" y="4880">L2 · +900</text><text x="3250" y="5500">L1 · +600</text><text x="7750" y="5500">L1 · +600</text><text x="5500" y="530">MUSTIKA</text><text x="5500" y="8990">SKY</text></g></g>'
  );
}
function validateSolo(c) {
  if (c.solo === undefined || c.solo === false) return;
  if (
    c.solo !== true ||
    c.arenaX !== 11 ||
    c.arenaY !== 11 ||
    c.image ||
    !["Red", "Blue"].includes(c.team) ||
    !["TR", "BR"].includes(c.role) ||
    !["A", "B", "Retry", "Study"].includes(c.zone) ||
    ![c.bodyL, c.bodyW, c.bodyH].every(
      (n) => Number.isFinite(n) && n > 0 && n <= 2,
    )
  )
    throw Error("Invalid Solo preset or chassis dimensions");
}
function review(c, series) {
  if (!c.solo) return [];
  let problems = new Map();
  const mark = (key, text, t = 0) => {
    if (!problems.has(key)) problems.set(key, { text, t });
  };
  let start = field.shapes.find(
    (r) =>
      r.id ===
      c.team + " " + { A: "outside", B: "inside", Retry: "retry" }[c.zone],
  );
  if (!start)
    mark("study", "Study route only. Choose a legal start for export.");
  if (c.role === "BR" && ["A", "B"].includes(c.zone)) {
    let end = series.at(-1),
      dx = c.team === "Red" ? end.a : 11 - end.a;
    if (dx < 1.5 || dx > 2.5 || !(end.b > 8.2 || end.b < 2.8))
      mark(
        "approach",
        "BR ground export is limited to an approach ending in line with the stairs or ramp.",
      );
  }
  if (c.zone === "Retry" && c.role !== "BR")
    mark("retry", "Only BR may use the L1 retry zone.");
  if (Math.max(c.bodyL, c.bodyW, c.bodyH) > 0.7)
    mark("size", "Start envelope exceeds 700 mm.");
  if (
    c.length > c.bodyL ||
    (c.drive === "HOLONOMIC_3" ? c.length : c.width) > c.bodyW
  )
    mark("body", "Chassis envelope is smaller than wheel geometry.");
  let A = c.bodyL * 500,
    B = c.bodyW * 500;
  const zones = [
    [0, 650, 5500],
    [650, 1850, 6100],
    [1850, 2530, 5500],
    [2530, 3280, 6000],
    [3280, 4000, 5500],
    [4000, 7000, 7000],
    [7000, 7720, 5500],
    [7720, 8470, 6000],
    [8470, 9250, 5500],
    [9250, 10250, 6000],
    [10250, 11000, 5500],
  ];
  for (let q of series) {
    let C = Math.cos(q.h),
      S = Math.sin(q.h),
      u = Math.abs(C),
      v = Math.abs(S),
      X = A * u + B * v,
      Y = B * u + A * v;
    for (let [x, y] of [
      [q.a * 1000, q.b * 1000],
      [q.x * 1000, q.y * 1000],
    ]) {
      function hit(l, b, w, h) {
        let dx = l + w / 2 - x,
          dy = b + h / 2 - y;
        return (
          Math.abs(dx) < X + w / 2 - 1e-6 &&
          Math.abs(dy) < Y + h / 2 - 1e-6 &&
          Math.abs(dx * C + dy * S) < A + (u * w) / 2 + (v * h) / 2 - 1e-6 &&
          Math.abs(dy * C - dx * S) < B + (v * w) / 2 + (u * h) / 2 - 1e-6
        );
      }
      if (
        q.time === 0 &&
        start &&
        (x - X < start.x - 1e-6 ||
          x + X > start.x + 700.000001 ||
          y - Y < start.y - 1e-6 ||
          y + Y > start.y + 700.000001)
      )
        mark("start", "Full footprint must fit the selected start.");
      if (
        x - X < -1e-6 ||
        x + X > 11000.000001 ||
        y - Y < -1e-6 ||
        y + Y > 11000.000001
      )
        mark("outer", "Footprint leaves the field.", q.time);
      for (let [lo, hi, bound] of zones)
        if (hit(c.team === "Red" ? bound : 0, lo, 11000 - bound, hi - lo))
          mark("side", "Opponent territory outside shared area.", q.time);
      if (field.sky.some((b) => hit(b.x, b.y, 200, 200)))
        mark("grid", "Initial Sky Block footprint overlaps the robot.", q.time);
      if (
        field.spots.some((b, i) => c.match.layers[i] && hit(b.x, b.y, 500, 500))
      )
        mark("tower", "Occupied building spot in the practice score.", q.time);
      if (field.fences.some((f) => hit(f[0], f[1], f[2], f[3])))
        mark("wall", "Barrier or divider contact.", q.time);
      if (c.role === "TR" && hit(2500, 2500, 6000, 6000))
        mark("TR", "TR cannot enter L1 beyond transfer or L2.", q.time);
      if (
        c.zone === "Retry" &&
        (x - X < 2500 || x + X > 8500 || y - Y < 2500 || y + Y > 8500) &&
        (x - X < 1500 || x + X > 9500 || y - Y < 3700 || y + Y > 4700)
      )
        mark("retryfloor", "Retry path leaves L1.", q.time);
      for (let l of [1500, 8500]) {
        if (hit(l, 2800, 1000, 900))
          mark("stairs", "Stairs require a separate climbing routine.", q.time);
        if (
          hit(l, 4700, 1000, 3500) ||
          ((c.zone === "A" || c.zone === "B") && hit(l, 3700, 1000, 1000))
        )
          mark(
            "ramp",
            "Elevation transition requires a calibrated ramp or climb routine.",
            q.time,
          );
      }
      if (hit(4000, 4000, 3000, 3000))
        mark("L2", "L2 requires a separate 300 mm ascent. Plan only.", q.time);
      for (let p of field.pillars) {
        let dx = x - p.x,
          dy = y - p.y;
        if (
          Math.hypot(
            Math.max(0, Math.abs(dx * C + dy * S) - A),
            Math.max(0, Math.abs(dy * C - dx * S) - B),
          ) <= 135
        )
          mark("pillar", "Pillar collision.", q.time);
      }
    }
  }
  return [...problems.values()];
}
// Offline ledger. A neutral face retains last Sky credit, but is not a visible color.
function newMatch() {
  return {
    layers: field.spots.map(() => ""),
    transfers: {},
    mandate: { R: false, B: false },
    mustika: "",
  };
}
function tally(m) {
  let blank = () => ({
    points: 0,
    towers: 0,
    shared: 0,
    visible: 0,
    L1: 0,
    L2: 0,
    mandate: false,
  });
  let t = { R: blank(), B: blank() };
  for (let id of Object.keys(m.transfers)) {
    if (
      !/^(R|B)([1-9]|1[0-9]|20)$|^S([1-9]|1[0-2])$/.test(id) ||
      !["R", "B"].includes(m.transfers[id]) ||
      (!id.startsWith("S") && m.transfers[id] !== id[0])
    )
      throw Error("Invalid transfer ID");
    t[m.transfers[id]].points += 5;
  }
  m.layers.forEach((row, i) => {
    let spot = field.spots[i];
    if (
      !spot ||
      typeof row !== "string" ||
      !/^([RB]{0,2}|[RB]{2}[RBrb])$/.test(row)
    )
      throw Error("Invalid tower sequence");
    for (let j = 0; j < row.length; j++) {
      let team = row[j].toUpperCase();
      if (spot.owner !== "Shared" && team !== spot.owner[0])
        throw Error("Exclusive spot");
      let s = t[team];
      s.points += [10, 20, 40][j] * spot.level;
      s["L" + spot.level]++;
      if (j === 2 && team === row[j]) {
        s.visible++;
        s.towers++;
        if (spot.owner === "Shared") s.shared++;
      }
    }
  });
  for (let team of ["R", "B"]) {
    let s = t[team];
    s.mandate = m.mandate[team] || (s.towers >= 2 && s.shared >= 1);
    if (m.mustika === team) {
      if (!m.mandate[team]) throw Error("Mandate required");
      s.points += 250;
    }
  }
  let priority = [
    t.R.points - t.B.points,
    m.mustika === "R" ? 1 : m.mustika === "B" ? -1 : 0,
    t.R.visible - t.B.visible,
    t.R.L2 - t.B.L2,
    t.R.L1 - t.B.L1,
  ];
  let lead = priority.find((x) => x !== 0) || 0;
  return {
    ...t,
    result:
      lead > 0 ? "Red leads" : lead < 0 ? "Blue leads" : "Tie · judges decide",
  };
}
function checkMatch(m) {
  if (
    !m ||
    !Array.isArray(m.layers) ||
    m.layers.length !== 10 ||
    typeof m.transfers !== "object" ||
    !m.transfers ||
    Array.isArray(m.transfers) ||
    !["", "R", "B"].includes(m.mustika) ||
    typeof m.mandate?.R !== "boolean" ||
    typeof m.mandate?.B !== "boolean"
  )
    throw Error("Invalid match data");
  tally(m);
}
