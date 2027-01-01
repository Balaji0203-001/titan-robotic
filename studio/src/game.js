function matchPanel(panel, c, change) {
  const m = c.match,
    s = tally(m);
  panel.innerHTML =
    '<h2>Practice score</h2><div class="scores"><b>Red ' +
    s.R.points +
    "</b><b>Blue " +
    s.B.points +
    "</b></div><p>" +
    s.result +
    " · §8–9</p><p>Set valid layers from base to top. Lowercase means neutral after a valid flip, keeping the last color’s points. Omit objects held at the buzzer.</p>";
  for (let [i, spot] of field.spots.entries()) {
    let row = m.layers[i],
      options = spot.owner === "Shared" ? ["R", "B"] : [spot.owner[0]];
    let line = document.createElement("div");
    line.className = "layers";
    line.innerHTML = "<b>" + spot.id + "</b>";
    panel.append(line);
    for (let j = 0; j < 3; j++) {
      let sel = document.createElement("select");
      sel.title = spot.id + " " + ["Earth base", "Earth middle", "Sky"][j];
      sel.add(new Option(["Base", "Mid", "Sky"][j], ""));
      for (let k of options) {
        sel.add(new Option(k === "R" ? "Red" : "Blue", k));
        if (j === 2) sel.add(new Option(k.toLowerCase(), k.toLowerCase()));
      }
      sel.value = row[j] || "";
      sel.disabled = j > row.length;
      sel.onchange = () =>
        change(() => {
          m.layers[i] =
            row.slice(0, j) + sel.value + (sel.value ? row.slice(j + 1) : "");
          let a = tally(m);
          for (let team of ["R", "B"]) m.mandate[team] = a[team].mandate;
        });
      line.append(sel);
    }
  }
  let el = document.createElement("div");
  panel.append(el);
  el.innerHTML =
    "<p>R/B are exclusive. S is shared L1. T is shared L2. Two simultaneous towers with ≥1 shared unlock the mandate permanently.</p><b>Mandate · Red " +
    (s.R.mandate ? "✓" : "—") +
    " / Blue " +
    (s.B.mandate ? "✓" : "—") +
    '</b><label>First stable Mustika<select id="mission"><option value="">None</option><option value="R">Red</option><option value="B">Blue</option></select></label><h3>Transfers · 5 each</h3><p>Record each valid release once. R1–20 and B1–20 are Earth IDs. S1–12 are shared Sky IDs.</p><div class="buttons"><select id="piece"></select><button id="redPass">Red</button><button id="bluePass">Blue</button></div><p id="passed"></p><button id="clearMatch">Reset score</button>';
  let mission = el.querySelector("select");
  mission.value = m.mustika;
  mission.options[1].disabled = !m.mandate.R;
  mission.options[2].disabled = !m.mandate.B;
  mission.onchange = () => change(() => (m.mustika = mission.value));
  let pick = /** @type {HTMLSelectElement} */ (el.querySelector("#piece"));
  for (let k of ["R", "B", "S"])
    for (let i = 1; i <= (k === "S" ? 12 : 20); i++)
      pick.add(new Option(k + i, k + i));
  for (let [id, k] of [
    ["redPass", "R"],
    ["bluePass", "B"],
  ])
    $(id).onclick = () =>
      change(() => {
        let name = pick.value;
        if (m.transfers[name])
          throw Error("Already counted. Use Undo to correct.");
        if (!name.startsWith("S") && name[0] !== k)
          throw Error("Select your own Earth block or a shared Sky block.");
        m.transfers[name] = k;
      });
  el.querySelector("#passed").textContent = Object.entries(m.transfers)
    .map(([id, k]) => id + "→" + k)
    .join(" · ");
  $("clearMatch").onclick = () => change(() => (c.match = newMatch()));
}
function seasonPanel(p, c, change) {
  p.innerHTML =
    "<h2>Match setup</h2><p>Choose a team, robot and starting zone. Use A for the outer start or B for the inner start.</p>";
  for (let [k, title, values] of [
    ["team", "Team", ["Red", "Blue"]],
    ["role", "Robot", ["TR", "BR"]],
    ["zone", "Start zone", ["A", "B", "Retry", "Study"]],
  ]) {
    if (typeof k !== "string" || typeof title !== "string") continue;
    let label = document.createElement("label"),
      sel = document.createElement("select");
    label.textContent = title;
    sel.id = k;
    for (let v of values) sel.add(new Option(v, v));
    sel.value = c[k];
    sel.onchange = () =>
      change(() => {
        if (k === "team") {
          c.points = c.points.map(([x, y]) => [11 - x, y]);
          c.angles = c.angles.map((h) => ((180 - h + 540) % 360) - 180);
        }
        c[k] = sel.value;
        if (k === "role" && c.role === "BR" && ["A", "B"].includes(c.zone)) {
          let x = c.team === "Red" ? 2 : 9;
          c.points = [c.points[0], [c.points[0][0], 1.3], [x, 1.4], [x, 2.32]];
          c.ends = [3];
          c.angles = [90, 90];
        }
        if (k === "zone" && c.zone !== "Study") {
          let retry = c.zone === "Retry",
            x = retry ? 3.65 : c.zone === "A" ? 0.35 : 1.15;
          c.points[0] = [c.team === "Red" ? x : 11 - x, retry ? 8.12 : 0.35];
          if (retry) {
            c.points = [
              c.points[0],
              [c.points[0][0], 6.9],
              [c.team === "Red" ? 3.25 : 7.75, 5.1],
            ];
            c.ends = [2];
            c.angles = [-90, -90];
          } else if (c.points[1][1] > 5) {
            c.points = [c.points[0], [c.points[0][0], 1.4]];
            c.ends = [1];
            c.angles = [90, 90];
          }
        }
      });
    label.append(sel);
    p.append(label);
  }
  let info = document.createElement("div");
  p.append(info);
  info.innerHTML =
    "<p>" +
    (c.role === "TR"
      ? "Transporter · Ground and transfer only. Carry up to three blocks."
      : "Builder · Automatic only. Ground contact for ascent or retry only. Carry up to two blocks. L1 retry requires prior full entry.") +
    "</p><h3>Starting envelope · m</h3><p>Include sensors and mechanisms. Set wheel geometry in Robot.</p>";
  for (let [k, title] of [
    ["bodyL", "Length"],
    ["bodyW", "Width"],
    ["bodyH", "Height"],
  ]) {
    let row = document.createElement("label"),
      n = document.createElement("input");
    n.type = "number";
    n.step = ".01";
    n.value = c[k];
    n.onchange = () => change(() => (c[k] = +n.value));
    row.textContent = title;
    row.append(n);
    info.append(row);
  }
  let details = document.createElement("details");
  info.append(details);
  details.innerHTML =
    "<summary>Match limits and setup notes</summary><p>BR and Retry load example routes. Undo restores your edits. Study allows placement without export. Each robot needs a separate start.</p><p>Start ≤700 mm per side. Extended ≤1400 × 1000 × 1200 mm. Combined ≤60 kg. Match 180 s after 60 s setup.</p><p>Earth · 350 mm, 600 g, 20/team. Sky · 200 mm, 220 g, 12 shared. Block mass ±20%, nominal dimensions ±5%. Mustika · V300W, direct handover alone after mandate.</p><p>Setup and planning only. Verify every climb, moving object, full extension and referee decision independently.</p>";
}
function rulesPanel(p) {
  p.innerHTML =
    '<h2>V1.1 reference</h2><input type="search" id="lookup" placeholder="Rule number or keyword"><select id="rulePage"></select><p>Project summaries or your locally indexed PDFs. Check the original drawings and tables. The clean rulebook takes priority.</p><article id="rulesText"></article>';
  const lookup = $("lookup"),
    list = $("rulePage"),
    body = $("rulesText");
  let paint = () => {
    let page = rulePages[Number(list.value)],
      term = lookup.value.trim().toLowerCase();
    body.replaceChildren();
    if (!list.options.length) {
      body.textContent = "No matching page";
      return;
    }
    let lines = page[1].split("\n");
    let first;
    for (let l of lines) {
      let n = document.createElement("div");
      n.textContent = l;
      if (term && l.toLowerCase().includes(term)) {
        n.className = "found";
        if (!first) first = n;
      }
      body.append(n);
    }
    body.scrollTop = first ? first.offsetTop : 0;
  };
  lookup.oninput = () => {
    list.replaceChildren();
    let term = lookup.value.trim().toLowerCase();
    rulePages.forEach(([title, txt], i) => {
      if (txt.toLowerCase().includes(term))
        list.add(new Option(title, String(i)));
    });
    paint();
  };
  list.onchange = paint;
  lookup.oninput();
}
