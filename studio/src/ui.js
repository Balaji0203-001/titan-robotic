// @ts-check
/** @returns {any} */
const $ = (id) => document.getElementById(id);
let socket;
let c = structuredClone(demo),
  tab = "Solo",
  selected = 0,
  undo = [],
  redo = [],
  series = [],
  drag = -1,
  playing = false,
  cursor = 0,
  prevTime = 0,
  live = "Waiting for valid telemetry",
  port,
  reader,
  serialSeq = 0,
  lastRx = 0,
  trail = [];
const fmt = (x) => x.toFixed(2),
  warn = (e) => ($("warning").textContent = e.message || e);
function snapshot() {
  playing = false;
  undo.push(structuredClone(c));
  if (undo.length > 40) undo.shift();
  redo = [];
}
function change(fn) {
  snapshot();
  try {
    fn();
    validate(c);
    sample(c);
    $("warning").textContent = "";
    render();
  } catch (e) {
    c = undo.pop();
    render();
    warn(e);
  }
}
function bind(id, fn) {
  $(id).onclick = fn;
}
function download(name, data) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "text/plain" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
bind("save", () => download("RoboPath.json", JSON.stringify(c, null, 2)));
bind("export", () => {
  try {
    download("StudioRun.ino", generate(c));
  } catch (e) {
    warn(e);
  }
});
bind("preset", () =>
  change(() => {
    if (socket || port) throw Error("Disconnect the bench link first");
    c = structuredClone(demo);
    tab = "Solo";
    selected = cursor = 0;
  }),
);

bind("load", () => $("json").click());
$("json").onchange = async (e) => {
  let file = e.target.files[0];
  if (file) {
    let t = await file.text();
    change(() => {
      if (port || socket) throw Error("Disconnect the bench link first");
      c = JSON.parse(t);
      selected = 0;
    });
    e.target.value = "";
  }
};
$("photo").onchange = (e) => {
  let f = e.target.files[0];
  if (!f) return;
  let r = new FileReader();
  r.onload = () => change(() => (c.image = String(r.result)));
  r.readAsDataURL(f);
};
for (let id of ["undo", "redo"])
  bind(id, () => {
    let a = id === "undo" ? undo : redo;
    if (a.length) {
      if (port || socket) return warn("Disconnect before changing history.");
      playing = false;
      (a === undo ? redo : undo).push(c);
      c = a.pop();
      render();
    }
  });
const tabs = [
  "Solo",
  "Paths",
  "Score",
  "Rules",
  "Robot",
  "Arena",
  "Simulation",
  "Tuning",
  "Telemetry",
  "Code",
  "Guide",
];
function panel() {
  $("tabs").innerHTML = tabs
    .map(
      (t) =>
        '<button class="' +
        (t === tab ? "chosen" : "") +
        '">' +
        t +
        "</button>",
    )
    .join("");
  for (let b of $("tabs").children)
    b.onclick = () => {
      tab = b.textContent;
      render();
    };
  let p = $("panel"),
    start = c.ends[selected - 1] || 0,
    end = c.ends[selected];
  const inputs = (obj) =>
    Object.entries(obj)
      .map(
        ([key, name]) =>
          "<label>" +
          name +
          '<input type="number" step="any" data-key="' +
          key +
          '" value="' +
          c[key] +
          '"></label>',
      )
      .join("");
  p.innerHTML = "<h2>" + tab + "</h2>";
  if (tab === "Solo" || tab === "Score") {
    if (!c.solo)
      p.innerHTML =
        "<p>Choose the Solo preset above to start a V1.1 project.</p>";
    else if (tab === "Solo") seasonPanel(p, c, change);
    else matchPanel(p, c, change);
  }
  if (tab === "Rules") rulesPanel(p);
  if (tab === "Paths") {
    p.innerHTML =
      "<h2>Path sequence</h2><p>Drag the numbered anchors and orange handles on the field.</p>" +
      c.ends
        .map(
          (e, i) =>
            '<button class="item ' +
            (i === selected ? "selected" : "") +
            '">0' +
            (i + 1) +
            " &nbsp; " +
            ["", "Straight line", "Quadratic Bézier", "Cubic Bézier"][
              e - (c.ends[i - 1] || 0)
            ] +
            " &nbsp; → " +
            c.angles[i + 1] +
            "°</button>",
        )
        .join("") +
      '<label>Geometry<select id="kind"><option value="1">Straight</option><option value="2">Quadratic</option><option value="3">Cubic</option></select></label><label>Start heading °<input id="h0" type="number" value="' +
      c.angles[selected] +
      '"></label><label>End heading °<input id="h1" type="number" value="' +
      c.angles[selected + 1] +
      '"></label>' +
      inputs({
        speed: "Speed limit · m/s",
        accel: "Acceleration · m/s²",
        brake: "Braking · m/s²",
      }) +
      '<div class="buttons"><button id="add">＋ Segment</button><button id="remove">Remove last</button></div>';
    const list = document.createElement("div");
    list.innerHTML = "<p>Segment coordinates · mm from lower left</p>";
    for (let i = start; i <= end; i++) {
      let row = document.createElement("div");
      row.className = "xy";
      row.textContent =
        i === start ? "Start" : i === end ? "End" : "Handle " + (i - start);
      for (let j = 0; j < 2; j++) {
        let n = document.createElement("input");
        n.type = "number";
        n.step = "1";
        n.title = (j ? "Y" : "X") + " mm · point " + i;
        n.value = String(Math.round(c.points[i][j] * 1000));
        n.onchange = () =>
          change(() => {
            if (!n.value) throw Error("Enter a coordinate");
            c.points[i][j] = Number(n.value) / 1000;
          });
        row.append(n);
      }
      list.append(row);
    }
    p.append(list);
    p.querySelectorAll(".item").forEach(
      (b, i) =>
        (b.onclick = () => {
          selected = i;
          render();
        }),
    );
    $("kind").value = end - start;
    $("kind").onchange = (e) =>
      change(() => {
        let n = +e.target.value,
          a = c.points[start],
          b = c.points[end];
        c.points.splice(
          start + 1,
          end - start - 1,
          ...Array.from({ length: n - 1 }, (_, i) => bez([a, b], (i + 1) / n)),
        );
        for (let j = selected; j < c.ends.length; j++)
          c.ends[j] += n - end + start;
      });
    for (let j = 0; j < 2; j++)
      $("h" + j).onchange = (e) =>
        change(() => (c.angles[selected + j] = +e.target.value));
    bind("add", () =>
      change(() => {
        if (c.ends.length >= 5) throw Error("Five segments maximum");
        let [x, y] = c.points.at(-1);
        c.points.push([
          x > c.arenaX / 2
            ? x - Math.min(0.5, c.arenaX / 4)
            : x + Math.min(0.5, c.arenaX / 4),
          y,
        ]);
        c.ends.push(c.points.length - 1);
        c.angles.push(c.angles.at(-1));
        selected = c.ends.length - 1;
      }),
    );
    bind("remove", () =>
      change(() => {
        if (c.ends.length > 1) {
          c.ends.pop();
          c.angles.pop();
          c.points.length = c.ends.at(-1) + 1;
          selected = c.ends.length - 1;
        }
      }),
    );
  }
  if (tab === "Robot") {
    p.innerHTML +=
      '<label>Drive<select id="drive"><option>HOLONOMIC_3</option><option>X_DRIVE</option><option>MECANUM</option></select></label>' +
      inputs({
        length: "Wheelbase / tri span",
        width: "Track",
        diameter: "Wheel diameter",
        ppr: "Pulses / turn",
        mode: "Decode ×1 or ×2",
        ratio: "Encoder turns / wheel",
        rpm: "Wheel RPM at cap",
        invert: "Motor inversion mask",
        reverse: "Encoder inversion mask",
      }) +
      "<p>Bit 0 maps to wheel 1. Mega defaults · PWM 5–8, DIR 22–25, A 2/3/18/19, B 26–29. Three-wheel mode uses the first three.</p>";
    $("drive").value = c.drive;
    $("drive").onchange = (e) => change(() => (c.drive = e.target.value));
  }
  if (tab === "Arena" && c.solo) {
    p.innerHTML =
      '<h2>Official field</h2><p>The fixed layout uses Appendix §3 and Rulebook §14. Hovering is unnecessary. The green squares show six L1 spots and four shared L2 spots. Orange and blue PASS squares are transfer areas.</p><button id="data">Field JSON ↓</button> <button id="custom">Custom bench field</button><p>Custom mode removes the Solo rules and enables bench serial features.</p>';
    bind("data", () =>
      download("Solo2027.json", JSON.stringify(field, null, 2)),
    );
    bind("custom", () => change(() => (c.solo = false)));
  }
  if (tab === "Arena" && !c.solo) {
    p.innerHTML +=
      inputs({ arenaX: "Field X · m", arenaY: "Field Y · m" }) +
      '<button id="image">Import field image</button> <button id="clear">Clear</button><p>Crop to the field boundary first. The image fills the dimensions above. Resizing scales the control points too.</p>';
    bind("image", () => $("photo").click());
    bind("clear", () => change(() => (c.image = "")));
  }
  if (tab === "Simulation")
    p.innerHTML +=
      inputs({
        lag: "Motor lag · s",
        slip: "Slip fraction",
        noise: "Speed noise · m/s",
        hz: "Update rate · Hz",
      }) +
      "<p>The orange trace includes wheel saturation and first-order lag. Heading is ideal. The time estimate assumes a stop at each segment. Firmware also corrects endpoint error.</p>";
  if (tab === "Tuning") {
    p.innerHTML +=
      inputs({
        position: "Position Kp",
        heading: "Heading Kp",
        wheel: "Wheel Kp",
        integral: "Wheel Ki",
      }) +
      '<button id="send">Send gains to disarmed Mega</button><p>Volatile settings only. Save JSON to keep a copy. The preview uses position gain. Validate wheel gains on a stand.</p>';
    bind("send", () =>
      send(
        4,
        new Uint8Array(
          new Float32Array([c.position, c.heading, c.wheel, c.integral]).buffer,
        ),
      ),
    );
  }
  if (!c.solo && tab === "Telemetry")
    p.innerHTML +=
      '<div id="live">' +
      live +
      "</div><p>Use the Telemetry example over USB or connect through the ESP32 bridge. The blue trail shows received positions. A working link is required for the stop button.</p><button id='wifi'>Toggle local Wi-Fi relay</button>";
  if (!c.solo && tab === "Telemetry")
    bind("wifi", () => {
      if (port) return warn("Disconnect USB first");
      if (socket) {
        socket.close();
        return;
      }
      socket = new WebSocket("ws://127.0.0.1:9124");
      socket.binaryType = "arraybuffer";
      socket.onmessage = (e) => receive(Array.from(new Uint8Array(e.data)));
      socket.onerror = () =>
        warn("Start tools/relay.py and open Studio on localhost:8000");
      socket.onclose = () => (socket = null);
    });
  if (tab === "Code") {
    p.innerHTML += '<pre id="src"></pre>';
    try {
      $("src").textContent = generate(c);
    } catch (e) {
      $("src").textContent = e.message;
    }
  }
  if (tab === "Guide")
    p.innerHTML +=
      "<ol><li>Install RoboPath.zip through Arduino IDE. Select Mega 2560.</li><li>Measure geometry and wheel RPM at the configured PWM cap. Verify direction and counts on a stand.</li><li>Set arena dimensions, edit your route and inspect playback. Check clearance independently.</li><li>Review the exported sketch and wiring guide. Use an independent power cutoff and NC stop input D34 to ground.</li><li>Studio uses the bridge USB port. Generated sketches accept A on the separate Mega USB console to start once and ! to stop. Never rely on wireless stop alone.</li></ol>";
  if (c.solo && tab === "Guide")
    p.innerHTML =
      "<h2>Drive-only prototype</h2><p>Verify all measurements before export. Install the 0.2.0 ZIP and open StudioRun.ino on a Mega. No wireless or USB commands are accepted by Solo sketches.</p><p>D30 local start. D31 opens to freeze. After restoring D31, release then press D32 to resume with referee permission. Use an independent hardwired red STOP on each robot. D34 is only its feedback.</p><p>Automatic timing is a backup. Stop at the referee buzzer. Any added mechanism must freeze and stop independently. No TR–BR communication.</p>";
  if (c.solo && tab === "Telemetry")
    p.innerHTML =
      "<p>Bench link unavailable in the Solo profile. Rule 11 restricts communication. Rule 12.2 prohibits a remote emergency stop.</p>";
  if (c.solo && tab === "Tuning") $("send").hidden = true;
  p.querySelectorAll("[data-key]").forEach(
    (el) =>
      (el.onchange = () =>
        change(() => {
          let k = el.dataset.key,
            v = +el.value;
          if (k === "arenaX" || k === "arenaY")
            for (let q of c.points) q[k === "arenaX" ? 0 : 1] *= v / c[k];
          c[k] = v;
        })),
  );
}
function render() {
  selected = Math.min(selected, c.ends.length - 1);
  series = sample(c);
  let last = series.at(-1);
  let flags = review(c, series);
  $("session").textContent = c.solo
    ? "ABU ROBOCON 2027 / SOLO · V1.1"
    : "CUSTOM / BENCH ONLY";
  $("export").disabled = flags.length > 0;
  $("audit").className = flags.length ? "issue" : "";
  $("audit").textContent = c.solo
    ? flags.length
      ? flags.map((f) => fmt(f.t) + " s · " + f.text).join("  /  ")
      : c.team +
        " · " +
        c.role +
        " · " +
        c.zone +
        "   /   No sampled conflicts · Check loads, clearance and actual field."
    : "Custom field · No competition checks";
  for (let id of ["stop", "connect", "status"]) $(id).hidden = !!c.solo;
  $("preset").textContent = c.solo ? "Reset Solo" : "Solo preset";
  $("title").textContent = c.solo
    ? "The Pursuit of Mustika Nusantara"
    : "Custom workspace";

  $("dimension").textContent =
    c.arenaX + " × " + c.arenaY + " m   /   " + c.drive.replaceAll("_", " ");
  $("metrics").innerHTML = [
    ["LENGTH", fmt(last.d) + " m"],
    ["EST. TIME", fmt(last.time) + " s"],
    ["SEGMENTS", c.ends.length + " / 5"],
  ]
    .map(([k, v]) => "<div><small>" + k + "</small><b>" + v + "</b></div>")
    .join("");
  let s = $("arena"),
    H = c.arenaY,
    W = c.arenaX,
    r = Math.min(H, W) / (c.solo ? 94 : 65);
  s.setAttribute("viewBox", [-r * 4, -r * 4, W + 8 * r, H + 8 * r].join(" "));
  const line = (xs, color, width, more = "") =>
    '<polyline points="' +
    xs.map(([x, y]) => x + "," + (H - y)).join(" ") +
    '" stroke="' +
    color +
    '" stroke-width="' +
    width +
    '" fill="none" ' +
    more +
    "/>";
  let chart = series.filter(
    (_, i) => i % Math.max(1, Math.floor(series.length / 550)) === 0,
  );
  if (chart.at(-1) !== series.at(-1)) chart.push(series.at(-1));
  let grid = Math.max(0.1, Math.pow(10, Math.floor(Math.log10(W / 3))) / 2);
  s.innerHTML =
    '<defs><pattern id="grid" width="' +
    grid +
    '" height="' +
    grid +
    '" patternUnits="userSpaceOnUse"><path d="M0 ' +
    grid +
    "V0H" +
    grid +
    '" stroke="#adc9c8" fill="none" stroke-width="' +
    r * 0.16 +
    '"/></pattern></defs><rect width="' +
    W +
    '" height="' +
    H +
    '" fill="#f9fcfa"/>' +
    (c.solo ? fieldSVG() : "") +
    (c.image
      ? '<image href="' +
        c.image +
        '" width="' +
        W +
        '" height="' +
        H +
        '" preserveAspectRatio="none"/>'
      : "") +
    '<rect width="' +
    W +
    '" height="' +
    H +
    '" fill="url(#grid)" stroke="#8caeae" stroke-width="' +
    r * 0.2 +
    '"/>' +
    line(
      c.points,
      "#94a7a6",
      r * 0.3,
      'stroke-dasharray="' + r + " " + r + '"',
    ) +
    line(
      chart.map((q) => [q.a, q.b]),
      "#087766",
      r * 0.85,
    ) +
    line(
      chart.map((q) => [q.x, q.y]),
      "#ed822e",
      r * 0.4,
      'stroke-dasharray="' + r * 2 + " " + r + '"',
    ) +
    '<g id="trace"></g><g id="bot" pointer-events="none"><rect x="' +
    -(c.solo ? c.bodyL : c.length) / 2 +
    '" y="' +
    -(c.solo ? c.bodyW : c.width) / 2 +
    '" width="' +
    (c.solo ? c.bodyL : c.length) +
    '" height="' +
    (c.solo ? c.bodyW : c.width) +
    '" rx="' +
    r +
    '" fill="#153b46" stroke="white" stroke-width="' +
    r * 0.25 +
    '"/><path d="M-' +
    r +
    " -" +
    r +
    "L" +
    r +
    " 0L-" +
    r +
    " " +
    r +
    '" fill="none" stroke="#88ffcd" stroke-width="' +
    r * 0.55 +
    '"/></g>' +
    c.points
      .map(([x, y], i) => {
        let n = [0, ...c.ends].indexOf(i);
        return (
          '<circle data-i="' +
          i +
          '" cx="' +
          x +
          '" cy="' +
          (H - y) +
          '" r="' +
          (n < 0 ? r * 1.1 : r * 1.65) +
          '" fill="' +
          (n < 0 ? "#ffba72" : "#087967") +
          '" stroke="white" stroke-width="' +
          r * 0.34 +
          '"/>' +
          (n < 0
            ? ""
            : '<text x="' +
              x +
              '" y="' +
              (H - y + r * 0.54) +
              '" text-anchor="middle" font-size="' +
              r * 1.6 +
              '" font-weight="bold" fill="white" pointer-events="none">' +
              (n + 1) +
              "</text>")
        );
      })
      .join("");
  $("graph").innerHTML = ["speed", "actual"]
    .map(
      (k, i) =>
        '<polyline fill="none" stroke="' +
        (i ? "#ed822e" : "#087967") +
        '" stroke-width="2" points="' +
        chart
          .map(
            (q) =>
              (600 * q.time) / last.time +
              "," +
              (67 - (58 * q[k]) / (c.speed + c.noise)),
          )
          .join(" ") +
        '"/>',
    )
    .join("");
  panel();
  draw();
}
function draw() {
  let q = series[Math.round(cursor * (series.length - 1))];
  $("bot").setAttribute(
    "transform",
    "translate(" +
      q.x +
      " " +
      (c.arenaY - q.y) +
      ") rotate(" +
      (-q.h * 180) / Math.PI +
      ")",
  );
  $("elapsed").textContent = fmt(q.time) + " s";
  $("speed").textContent = fmt(q.speed) + " m/s";
  $("time").value = cursor * 1000;
  $("play").textContent = playing ? "Ⅱ Pause" : "▶ Play";
  $("location").textContent =
    "X " +
    fmt(q.a) +
    " m    Y " +
    fmt(q.b) +
    " m    θ " +
    fmt((q.h * 180) / Math.PI) +
    "°";
  $("trace").innerHTML =
    '<polyline stroke="#3477de" stroke-width=".02" fill="none" points="' +
    trail.join(" ") +
    '"/>';
}
let svg = $("arena");
svg.onpointerdown = (e) => {
  if (e.target.dataset.i === undefined) return;
  snapshot();
  drag = +e.target.dataset.i;
  svg.setPointerCapture(e.pointerId);
};
svg.onpointermove = (e) => {
  if (drag < 0) return;
  let a = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM().inverse(),
    ),
    old = c.points[drag];
  c.points[drag] = [
    Math.min(c.arenaX, Math.max(0, a.x)),
    Math.min(c.arenaY, Math.max(0, c.arenaY - a.y)),
  ];
  try {
    validate(c);
    render();
    warn("");
  } catch (err) {
    c.points[drag] = old;
    warn(err);
  }
};
svg.onlostpointercapture = () => (drag = -1);
$("time").oninput = (e) => {
  cursor = e.target.value / 1000;
  playing = false;
  draw();
};
function tick(now) {
  if (!playing) return;
  cursor = Math.min(
    1,
    cursor + Math.max(0, now - prevTime) / 1000 / series.at(-1).time,
  );
  prevTime = now;
  if (cursor === 1) playing = false;
  draw();
  if (playing) requestAnimationFrame(tick);
}
bind("play", () => {
  if (cursor === 1) cursor = 0;
  playing = !playing;
  prevTime = performance.now();
  draw();
  if (playing) requestAnimationFrame(tick);
});
async function send(id, data = new Uint8Array(0)) {
  if (c.solo) return;
  if (socket?.readyState === 1 && id === 2) {
    socket.send(frame(2, serialSeq++ & 255));
    return;
  }
  if (!port?.writable) return warn("No USB link. Use the physical cutoff.");
  try {
    let w = port.writable.getWriter();
    try {
      await w.write(frame(id, serialSeq++ & 255, data));
    } finally {
      w.releaseLock();
    }
  } catch (e) {
    warn(e);
  }
}
bind("stop", () => {
  if (!c.solo) send(2);
});
function receive(b) {
  if (b.length < 6 || b[0] !== 165 || b.length !== b[3] + 6 || b[3] > 48)
    return;
  if (crc(b.slice(1, -2)) !== (b.at(-2) | (b.at(-1) << 8))) return;
  if (b[1] === 3) {
    warn(b[4] ? "Command acknowledged" : "Command rejected");
    return;
  }
  if (b[1] !== 1 || b[3] !== 48) return;
  lastRx = Date.now();
  let v = new DataView(Uint8Array.from(b).buffer),
    a = Array.from({ length: 11 }, (_, i) => v.getFloat32(4 + 4 * i, true));
  if (!a.every(Number.isFinite)) return;
  trail.push(a[0] + "," + (c.arenaY - a[1]));
  if (trail.length > 250) trail.shift();
  live =
    "Protocol " +
    b[51] +
    " · Fault " +
    b[48] +
    "\n" +
    (b[49] ? "Armed" : "Disarmed") +
    " / " +
    (b[50] ? "Busy" : "Idle") +
    "\nX " +
    fmt(a[0]) +
    " m    Y " +
    fmt(a[1]) +
    " m\nHeading " +
    fmt((a[2] * 180) / Math.PI) +
    "°\nSpeed " +
    fmt(Math.hypot(a[3], a[4])) +
    " m/s\nRPM " +
    a.slice(6, 10).map(Math.round).join(" / ") +
    "\nSegment " +
    Math.round(a[10] * 100) +
    "%";
  if ($("live")) $("live").textContent = live;
  draw();
}
setInterval(
  () =>
    ($("status").textContent =
      !port && !socket
        ? "● Offline"
        : Date.now() - lastRx < 600
          ? "● Live"
          : "● No data"),
  250,
);
bind("connect", async () => {
  if (c.solo) return;
  if (socket) return warn("Disconnect relay first");
  if (reader) {
    await reader.cancel();
    return;
  }
  try {
    let serial = Reflect.get(navigator, "serial");
    if (!serial)
      throw Error(
        "Web Serial requires a compatible Chromium browser and secure context.",
      );
    port = await serial.requestPort();
    await port.open({ baudRate: 115200 });
    reader = port.readable.getReader();
    $("connect").textContent = "Disconnect";
    let b = [],
      last = 0;
    while (true) {
      let { done, value } = await reader.read();
      if (done) break;
      if (Date.now() - last > 60) b = [];
      last = Date.now();
      for (let x of value) {
        if (!b.length && x !== 165) continue;
        b.push(x);
        if (b[3] > 48) b = [];
        else if (b.length === 6 + b[3]) {
          receive(b);
          b = [];
        }
      }
    }
  } catch (e) {
    warn(e);
  } finally {
    reader?.releaseLock();
    reader = null;
    await port?.close().catch(() => {});
    port = null;
    $("connect").textContent = "Connect USB";
  }
});
render();
