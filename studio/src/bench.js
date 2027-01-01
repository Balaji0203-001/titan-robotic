// Only a ChassisTune board with a matching profile receives trial requests.
let stage = 0,
  axis = 0,
  testMode = 1,
  capture = [],
  latest = null,
  baseline = null,
  seen = 0,
  requested = 0,
  requestedAt = 0,
  trialTag = -1,
  log = [],
  shown = "";
const phases = ["Idle", "Ready · hold D30", "Running", "Complete", "Stopped"];
function alive() {
  return port && latest && Date.now() - seen < 450;
}
function matched() {
  return alive() && latest.tag === fingerprint(c);
}
function clearBench() {
  usbSource = null;
  latest = null;
  seen = 0;
  log = [];
  requested = 0;
  baseline = null;
  trail = [];
}
async function benchWrite(id, level = 100) {
  if (!port?.writable || port.writable.locked || !latest) return;
  const w = port.writable.getWriter();
  try {
    await w.write(
      frame(
        id,
        serialSeq++ & 255,
        id === 34
          ? new Uint8Array(0)
          : new Uint8Array([
              trialTag & 255,
              trialTag >> 8,
              requested,
              ...(id === 36 || (id === 32 && level !== 100) ? [level] : []),
            ]),
      ),
    );
  } catch (e) {
    requested = 0;
    warn(e);
  } finally {
    w.releaseLock();
  }
}
function cancelTrial() {
  steeringKey = 0;
  if (requested) benchWrite(34);
  requested = 0;
}
setInterval(() => {
  if (requested) {
    if (
      (tab !== "Tuning" && tab !== "AutoTune") ||
      (tab === "AutoTune" && !verifiedBoard()) ||
      !matched() ||
      trialTag !== fingerprint(c) ||
      document.hidden ||
      Date.now() - requestedAt > 41000
    )
      cancelTrial();
    else benchWrite(33);
  }
  if (tab === "Tuning") benchReadout();
}, 90);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) cancelTrial();
});
function onBench(b) {
  const aliveBefore = alive();
  let row = parseBench(b);
  if (!alive() || row.bits & 63 || row.phase === 1 || row.phase === 2) {
    mark = null;
    if (tab === "AutoTune") autoStart = null;
  }
  seen = Date.now();
  if (
    latest &&
    (row.ms < latest.ms ||
      latest.tag !== row.tag ||
      (tab === "AutoTune" && !aliveBefore))
  ) {
    cancelTrial();
    baseline = null;
    capture = [];
  }
  if (!baseline) baseline = row;
  latest = row;
  log.push(row);
  if (log.length > 2500) log.shift();
  if (
    requested &&
    row.mode === requested &&
    row.tag === trialTag &&
    [1, 2].includes(row.phase)
  )
    shown = "received";
  if (shown === "received" && row.tag === trialTag && row.mode === testMode) {
    if (
      row.phase === 2 ||
      ((row.phase === 3 || row.phase === 4) && capture.length)
    )
      capture.push(row);
    if (row.mode === 8 && row.phase === 2) {
      trail.push(row.pose[0] + "," + (c.arenaY - row.pose[1]));
      draw();
    }
    if (row.phase >= 3) {
      steeringKey = 0;
      requested = 0;
      if (
        capture.length === 0 ||
        row.ms - capture.filter((x) => x.phase === 2).at(-1).ms > 1200
      )
        shown = "";
    }
  }
  if (requested && Date.now() - requestedAt > 1200 && shown !== "received")
    cancelTrial();
}
function deltaPose() {
  const h = baseline.pose[2],
    dx = latest.pose[0] - baseline.pose[0],
    dy = latest.pose[1] - baseline.pose[1];
  return [
    (Math.cos(h) * dx + Math.sin(h) * dy) * 1000,
    (Math.cos(h) * dy - Math.sin(h) * dx) * 1000,
    ((latest.pose[2] - h) * 180) / Math.PI,
  ];
}
function benchReadout() {
  if (!$("benchStatus")) return;
  const online = alive(),
    same = matched();
  $("benchStatus").textContent = !online
    ? port
      ? "Waiting for ChassisTune…"
      : "Offline · enter measurements or connect USB"
    : (!same
        ? "Profile changed · reflash ChassisTune"
        : phases[latest.phase] || "Unknown") +
      " · " +
      (latest.bits & 128
        ? "D34 open"
        : latest.bits & 64
          ? "D30 held"
          : "D30 released") +
      " · fault " +
      (latest.bits & 63);
  $("benchStatus").className = same && !latest.bits ? "ok" : "";
  $("usbTune").textContent = port ? "Disconnect" : "Connect USB";
  if ($("trial"))
    $("trial").disabled = !(
      same &&
      !requested &&
      !latest.bits &&
      $("confirmTrial").checked &&
      !socket
    );
  if (!online || !baseline) {
    $("benchNumbers").textContent = "";
    return;
  }
  let d = deltaPose(),
    ticks = latest.ticks
      .map((x, i) => x - baseline.ticks[i])
      .slice(0, c.pods ? 2 : c.drive === "HOLONOMIC_3" ? 3 : 4);
  $("benchNumbers").textContent =
    "Δ forward " +
    d[0].toFixed(1) +
    " mm  ·  left " +
    d[1].toFixed(1) +
    " mm\nΔ yaw " +
    d[2].toFixed(2) +
    (c.pods ? "°  ·  pod ticks " : "°  ·  ticks ") +
    ticks.join(" / ");
  if (!$("benchPlot") || !capture.length) return;
  if (testMode <= 4 && !c.feedback) {
    $("peak").textContent = "Visual direction only · no motor encoders";
    $("benchPlot").innerHTML = "";
    return;
  }
  let series2 = capture.map((r) =>
    r.mode <= 4
      ? r.ticks[r.mode - 1] - capture[0].ticks[r.mode - 1]
      : r.mode === 7
        ? r.velocity[2]
        : r.mode === 8
          ? Math.hypot(r.velocity[0], r.velocity[1])
          : r.velocity[r.mode - 5],
  );
  let peak = Math.max(0.001, ...series2.map(Math.abs));
  $("benchPlot").innerHTML =
    '<path stroke="#b8ced1" d="M0 40H300"/><polyline stroke="#087967" stroke-width="2" fill="none" points="' +
    series2
      .map((v, i) => (300 * i) / series2.length + "," + (40 - (36 * v) / peak))
      .join(" ") +
    '"/>';
  let unit = testMode <= 4 ? "ticks" : testMode === 7 ? "rad/s" : "m/s";
  $("peak").textContent = "Peak " + peak.toFixed(3) + " " + unit;
  if (testMode <= 4) {
    const a = capture.filter((x) => x.phase === 2).slice(-6);
    if (a.length > 2) {
      let j = testMode - 1,
        rpm =
          ((a.at(-1).ticks[j] - a[0].ticks[j]) * 60000) /
          ((a.at(-1).ms - a[0].ms) * c.ppr * c.mode * c.ratio);
      $("peak").textContent +=
        " · W" + testMode + " raw " + rpm.toFixed(1) + " rpm at PWM 48";
    }
  }
  if (testMode === 8) {
    let [x, y, h] = capture.at(-1).pose,
      [a, b] = c.points.at(-1),
      dh = h - (c.angles.at(-1) * Math.PI) / 180;
    $("peak").textContent +=
      " · Endpoint " +
      Math.round(1000 * Math.hypot(x - a, y - b)) +
      " mm / " +
      ((Math.atan2(Math.sin(dh), Math.cos(dh)) * 180) / Math.PI).toFixed(1) +
      "° (odometry)";
  }
}
function tunePanel(p, inputs) {
  const names = ["Drivetrain", "Localization", "Foresight"];
  let n = c.drive === "HOLONOMIC_3" ? 3 : 4;
  let html =
    '<h2>Chassis tuning</h2><div class="stages">' +
    names
      .map(
        (k, i) =>
          '<button id="stage' +
          i +
          '" class="' +
          (stage === i ? "selected" : "") +
          '">' +
          (i + 1) +
          " · " +
          k +
          "</button>",
      )
      .join("") +
    '</div><p>Practice only. Upload ChassisTune to a Mega with motor power isolated. D34 needs independent stop feedback. No movement on connect.</p><div class="buttons"><button id="getBench">ChassisTune.ino ↓</button><button id="usbTune">Connect USB</button></div><p id="benchStatus"></p><div id="benchNumbers"></div><div class="buttons"><button id="zeroLog">Mark zero</button><button id="csv">CSV ↓</button></div>';
  html +=
    '<a class="stepHelp" href="#' +
    ["drivetrain", "localization", "foresight"][stage] +
    '">How to do this test →</a> · <a class="stepHelp" href="#live">Live readings</a>';
  html +=
    "<p>" +
    (c.pods
      ? "MPU6050 · " +
        (c.feedback ? "6 encoders" : "2 tracking wheels · no motor encoders")
      : "Drive-wheel feedback") +
    "</p>";
  let modes = [];
  if (stage === 0) {
    html +=
      "<h3>1 · Wheel direction & speed</h3><p>Lift and secure the chassis. Check one wheel at a time. W1 front left, W2 front right, W3 rear left, W4 rear right for mecanum. A positive jog should drive forward. Correct inversion before floor trials.</p>";
    html += !c.feedback
      ? inputs({
          length: "Wheelbase · m",
          width: "Track · m",
          diameter: "Drive wheel Ø · m",
          cap: "PWM cap · 48–96",
          rpm: "Base RPM at cap",
        })
      : inputs({
          ppr: "Encoder PPR",
          mode: "Decode ×1 or ×2",
          ratio: "Turns / wheel",
          cap: "PWM cap · 48–96",
          rpm: "Base RPM at cap",
          wheel: "Wheel Kp",
          integral: "Wheel Ki",
        });
    for (let i = 0; i < n; i++) {
      modes.push([i + 1, "Wheel " + (i + 1) + " · PWM 48"]);
      html +=
        '<div class="wheel"><b>W' +
        (i + 1) +
        "</b>" +
        (c.feedback ? ["invert", "reverse"] : ["invert"])
          .map(
            (k, j) =>
              '<label><input type="checkbox" data-wheel="' +
              i +
              '" data-mask="' +
              k +
              '" ' +
              (c[k] & (1 << i) ? "checked" : "") +
              ">" +
              (j ? "Encoder" : "Motor") +
              "</label>",
          )
          .join("") +
        "</div>" +
        inputs({ ["trim" + (i + 1)]: "RPM multiplier" });
    }
    html +=
      "<p>Multiplier = measured wheel RPM ÷ base RPM at the same cap. Use an external tachometer if no motor encoders. Leave multipliers at 1 until measured. Tracking pod counts do not give motor RPM.</p>";
  } else if (stage === 1) {
    html +=
      '<h3>2 · Localization</h3><label>Feedback<select id="sensors"><option value="pods">2 pods + MPU6050</option><option value="all">Pods + motor encoders</option><option value="drive">Drive encoders only</option></select></label>';
    if (c.pods) {
      if (!c.feedback)
        html +=
          '<label>Encoder wiring<select id="podMode"><option value="2">Optical ×2</option><option value="1">Legacy ×1</option></select></label>';
      const pins = c.feedback
        ? "A/B D53/D49 and D51/D48"
        : c.podMode === 2
          ? "White A / green B · forward D3/D2 · left D19/D18. Both rising edges. Keep Serial1 off."
          : "Forward A/B D2/D26 · left D3/D27. A rising only.";
      html +=
        "<p>" +
        pins +
        "</p><div id=podCounts>" +
        c.podP * podFactor(c) +
        " forward · " +
        c.podS * podFactor(c) +
        " left ticks/rev</div><p>Enter pulses per wheel turn on one channel. The multiplier is automatic. MPU6050 Z up. Check positive forward, left and CCW.</p>" +
        inputs({
          podD: "Forward Ø · mm",
          sideD: "Side Ø · mm",
          podP: "Forward PPR",
          podS: "Side PPR",
          imuHigh: "AD0 high · 0 or 1",
          bias: "Gyro bias · °/s",
        }) +
        ["Reverse forward", "Reverse left", "Reverse yaw"]
          .map(
            (v, i) =>
              "<label>" +
              v +
              '<input type="checkbox" data-mask="podMask" data-wheel="' +
              i +
              '" ' +
              (c.podMask & (1 << i) ? "checked" : "") +
              "></label>",
          )
          .join("") +
        '<p>Keep the robot still. Mark zero, wait at least 5 s and measure drift.</p><button id="bias">Apply stationary bias</button>';
    }
    html +=
      '<p>Motor power off. Mark zero, then push straight forward or left on a measured line, or rotate counterclockwise. Measure one axis at a time.</p><select id="axis">' +
      ["Forward · mm", "Left · mm", "Yaw · degrees"]
        .map((s, i) => '<option value="' + i + '">' + s + "</option>")
        .join("") +
      '</select><label>Actual travel<input id="reference" type="number" value="' +
      (axis === 2 ? 90 : 1000) +
      '"></label><label>Reported travel<input id="reported" type="number" placeholder="Measured"></label><div class="buttons"><button id="takePose">Read USB</button><button class="primary" id="applyScale">Apply scale</button></div><p>New scale = current × actual / reported. Re-export and verify with a second run.</p>' +
      inputs({
        forwardScale: "Forward scale",
        leftScale: "Left scale",
        yawScale: "Yaw scale",
      });
    if (c.pods)
      html +=
        '<p>After scale calibration, mark zero. Rotate in place ≥60° about the robot center. Use the signed raw pod counts and calibrated yaw to fit offsets.</p><button id="offsets">Fit rotation offsets</button>' +
        inputs({
          parallelY: "Forward pod Y · mm",
          lateralX: "Left pod X · mm",
        });
  } else {
    modes = [
      [5, "Forward"],
      [6, "Strafe left"],
      [7, "CCW turn"],
      [8, "Practice route"],
    ];
    html +=
      "<h3>3 · Foresight-style follower</h3><p>Measure speed just before cutoff and distance from cutoff to rest. Translation uses m/s and m. Rotation uses rad/s and rad.</p>";
  }
  if (modes.length) {
    if (!modes.some((m) => m[0] === testMode)) testMode = +modes[0][0];
    html +=
      '<select id="trialMode">' +
      modes
        .map((m) => '<option value="' + m[0] + '">' + m[1] + "</option>")
        .join("") +
      "</select><p>" +
      (testMode === 8
        ? "Route trial · max 6 m or 30 s. Place at the starting pose and clear the full route. Blue trace is encoder position."
        : stage === 0
          ? c.feedback
            ? "Jog ≤0.9 s or two wheel rotations. Test on stand only."
            : "Jog ≤0.45 s at PWM 48. Stand only. No motor feedback."
          : "Floor trial ≤1.7 s. Clear a wide test area. Stop limits use odometry.") +
      '</p><label class="confirm"><input id="confirmTrial" type="checkbox">Fixture or area clear, stop tested</label><div class="buttons"><button id="trial" class="primary" disabled>Prepare trial</button><button id="abort">Cancel trial</button></div><p>Hold D30 only after Ready. Release to abort. Keep this tab active.</p><svg id="benchPlot" viewBox="0 0 300 80"></svg><div id="peak"></div>';
  }
  if (stage === 2) {
    if (testMode !== 8)
      html +=
        '<label>Cutoff speed<input id="cutoff" type="number" step="any"></label><label>Drift<input id="drift" type="number" step="any"></label><div class="buttons"><button id="extract">Use last trial</button><button id="braking">Apply braking</button></div><p>Check the estimated drift against tape or video. The reaction delay is subtracted before fitting.</p>';
    if (!c.feedback)
      html +=
        inputs({
          forwardFF: "Forward feedforward",
          leftFF: "Strafe feedforward",
          turnFF: "Turn feedforward",
        }) +
        "<p>Start at 1. Use small corrections based on verified steady speeds. Forward and left trials request up to 0.18 m/s, turn up to 0.4 rad/s.</p>";
    html +=
      inputs({
        forwardSpeed: "Forward limit · m/s",
        leftSpeed: "Left limit · m/s",
        forwardBrake: "Forward brake · m/s²",
        leftBrake: "Left brake · m/s²",
        turnBrake: "Yaw brake · rad/s²",
        delay: "Reaction delay · s",
        position: "Forward Kp",
        lateralKp: "Left Kp",
        heading: "Heading Kp",
        turn: "Yaw limit · rad/s",
        alpha: "Yaw accel · rad/s²",
        speed: "Route speed · m/s",
        accel: "Route accel · m/s²",
        brake: "Route brake · m/s²",
      }) +
      "<p>Lower caps take priority. Increase gains gradually and test for oscillation. Save JSON and export the final route after repeatable trials.</p>";
  }
  p.innerHTML = html + '<p id="tuneNotice"></p>';
  names.forEach((_, i) =>
    bind("stage" + i, () => {
      cancelTrial();
      stage = i;
      capture = [];
      shown = "";
      render();
      p.scrollTop = 0;
      if (matchMedia("(max-width:840px)").matches)
        p.scrollIntoView({ block: "start" });
    }),
  );
  bind("getBench", () => download("ChassisTune.ino", generate(c, true)));
  bind("usbTune", () => {
    if (socket) return warn("Disconnect relay first");
    if (port) cancelTrial();
    $("connect").click();
  });
  bind("zeroLog", () => {
    if (alive() && !requested) baseline = latest;
    else warn("Connect a stationary board first.");
  });
  bind("csv", downloadBenchCsv);
  p.querySelectorAll("[data-wheel]").forEach(
    (el) =>
      (el.onchange = () =>
        change(() => (c[el.dataset.mask] ^= 1 << Number(el.dataset.wheel)))),
  );
  if ($("sensors")) {
    if ($("podMode")) {
      $("podMode").value = c.podMode;
      $("podMode").onchange = (e) =>
        change(() => {
          c.podMode = +e.target.value;
        });
    }
    $("sensors").value = c.pods ? (c.feedback ? "all" : "pods") : "drive";
    $("sensors").onchange = (e) =>
      change(() => {
        c.pods = +(e.target.value !== "drive");
        c.feedback = +(e.target.value !== "pods");
      });
    if (c.pods) {
      bind("bias", () =>
        change(() => {
          if (
            (tab === "AutoTune" && !verifiedBoard()) ||
            !matched() ||
            requested ||
            latest.ms - baseline.ms < 5000 ||
            latest.bits & 63
          )
            throw Error(
              "Mark zero with the matching idle board and wait 5 seconds.",
            );
          if (
            [0, 1].some(
              (i) => Math.abs(latest.ticks[i] - baseline.ticks[i]) > 2,
            )
          )
            throw Error("The pods moved. Repeat stationary test.");
          c.bias = +(
            (c.bias || latest.ticks[2] / 1e6) +
            ((deltaPose()[2] * 1000) / (latest.ms - baseline.ms) / c.yawScale) *
              (c.podMask & 4 ? -1 : 1)
          ).toFixed(5);
        }),
      );
      bind("offsets", () =>
        change(() => {
          if (!matched() || requested || latest.bits & 63)
            throw Error("Check the idle board connection first.");
          let a = podOffsets(
            c,
            latest.ticks[0] - baseline.ticks[0],
            latest.ticks[1] - baseline.ticks[1],
            deltaPose()[2],
          );
          c.parallelY = a[0];
          c.lateralX = a[1];
        }),
      );
    }
  }
  if ($("axis")) {
    $("axis").value = axis;
    $("axis").onchange = (e) => {
      axis = +e.target.value;
      render();
    };
    bind("takePose", () => {
      if (!matched() || requested)
        return warn("Use a matching, idle ChassisTune board.");
      $("reported").value = deltaPose()[axis].toFixed(3);
    });
    bind("applyScale", () =>
      change(() => {
        let k = ["forwardScale", "leftScale", "yawScale"][axis];
        c[k] = corrected(c[k], +$("reference").value, +$("reported").value);
      }),
    );
  }
  if ($("trialMode")) {
    $("trialMode").value = testMode;
    $("trialMode").onchange = (e) => {
      cancelTrial();
      testMode = +e.target.value;
      capture = [];
      shown = "";
      render();
      p.scrollTop = 0;
      if (matchMedia("(max-width:840px)").matches)
        p.scrollIntoView({ block: "start" });
    };
    bind("abort", cancelTrial);
    bind("trial", () => {
      if (!matched() || latest.bits || requested || !$("confirmTrial").checked)
        return;
      if (
        testMode === 8 &&
        (review(c, series).length ||
          series.at(-1).d > 6 ||
          series.at(-1).time >= 30 ||
          c.speed > 0.35)
      )
        return warn("Use a clear route under 6 m, 30 s and at most 0.35 m/s.");
      $("confirmTrial").checked = false;
      requested = testMode;
      requestedAt = Date.now();
      trialTag = latest.tag;
      capture = [];
      shown = "";
      trail = [];
      benchWrite(32);
    });
  }
  if ($("extract")) {
    bind("extract", () => {
      try {
        if (trialTag !== fingerprint(c))
          throw Error("Repeat the trial with this profile.");
        let m = fitLog(capture);
        $("cutoff").value = m.speed.toFixed(5);
        $("drift").value = m.drift.toFixed(5);
      } catch (e) {
        warn(e);
      }
    });
    bind("braking", () =>
      change(() => {
        let k = ["forwardBrake", "leftBrake", "turnBrake"][testMode - 5];
        c[k] = +stopping(
          +$("cutoff").value,
          +$("drift").value,
          c.delay,
        ).toFixed(4);
      }),
    );
  }
  benchReadout();
}

function downloadBenchCsv() {
  download(
    "Chassis.csv",
    "ms,mode,phase,status,t1,t2,t3,t4,x_m,y_m,h_rad,vx,vy,omega,profile\n" +
      log
        .map((r) =>
          [
            r.ms,
            r.mode,
            r.phase,
            r.bits,
            ...r.ticks,
            ...r.pose,
            ...r.velocity,
            r.tag,
          ].join(","),
        )
        .join("\n"),
  );
}
