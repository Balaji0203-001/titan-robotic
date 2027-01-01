// Measurements stay grouped by firmware fingerprint. Changes require explicit review.
const autoSteps = [
    "Drivetrain",
    "Localization",
    "Foresight",
    "Constants",
    "Testing",
  ],
  wheelNames = ["Front left", "Front right", "Rear left", "Rear right"],
  axisNames = ["Forward", "Strafe left", "Turn left"],
  scaleKeys = ["forwardScale", "leftScale", "yawScale"],
  brakeKeys = ["forwardBrake", "leftBrake", "turnBrake"],
  ffKeys = ["forwardFF", "leftFF", "turnFF"],
  levels = [60, 80, 100];
let autoStep = 0,
  part = 0,
  autoTag = -1,
  pending = {},
  runs = [[], [], []],
  checkedWheels = [],
  measuring = false,
  waiting = false,
  autoNote = "",
  autoStart = null;
function resetAuto() {
  pending = {};
  runs = [[], [], []];
  checkedWheels = [];
  autoTag = fingerprint(c);
}
function autoGo(step, index = 0) {
  cancelTrial();
  autoStep = step;
  part = index;
  autoNote = "";
  autoPage();
}
function autoPage() {
  if (!verifiedBoard()) return connectView();
  if (autoTag !== fingerprint(c)) resetAuto();
  waiting = measuring = false;
  autoStart = null;
  shown = "";
  capture = [];
  const drive = autoStep === 0,
    loc = autoStep === 1,
    coast = autoStep === 2,
    summary = autoStep === 3,
    test = autoStep === 4;
  testMode = drive ? part + 1 : coast ? part + 5 : test ? testIds[part] : 0;
  const n = runs[part]?.length || 0;
  const name = drive
    ? wheelNames[part] + " wheel"
    : loc
      ? ["Measure forward travel", "Measure left travel", "Check heading"][part]
      : coast
        ? axisNames[part] + " braking"
        : summary
          ? "Review constants"
          : [
              "Check X and Y pods",
              "Robot-oriented drive",
              "Field-oriented drive",
              "Hold a target pose",
              "Follow your path",
            ][part];
  const stageHelp = drive
    ? "Secure the chassis on a stand with all wheels clear. A short jog should spin only the selected wheel in its forward direction."
    : loc
      ? "Isolate motor power. Mark zero while still. " +
        exercises[part][1] +
        " Use a tape or angle mark as your reference."
      : coast
        ? "Check the localization scale first. On a clear floor, start from rest. Each run drives for up to 1.7 s, then coasts. Return to the start before each repeat."
        : summary
          ? "Review the proposed values. Applying changes updates this project. Upload the new sketch before running again."
          : checkHelp();
  const tabs = drive ? wheelNames : loc || coast ? axisNames : checks;
  const options = tabs
    .map(
      (k, i) =>
        `<button data-part="${i}" aria-pressed="${i === part}">${k}${(drive ? checkedWheels[i] : loc ? pending[scaleKeys[i]] : coast && runs[i].length === 3) ? " ✓" : ""}</button>`,
    )
    .join("");
  const actions = loc
    ? `<div class="aRow"><button class="go" id="aZero">Mark zero</button><button id="aMeasure">Calculate scale</button></div>`
    : summary || (test && !part)
      ? ""
      : `
 <label class="aCheck"><input type="checkbox" id="aSafe"> I tested the power cutoff and cleared the ${drive ? "wheels" : "area"}.</label>
 <div class="aRow"><button id="aPrepare" class="go">Prepare ${drive ? "jog" : test ? (part === 4 ? "route" : part === 3 ? "hold" : "drive") : "run " + Math.min(n + 1, 3)}</button><button id="aAbort">Abort</button></div>
 <p>Release D30 before preparing. Hold it only when Ready. Release to abort. D34 must be closed.</p>`;
  const items = Object.keys(pending);
  const nextReview = part + 1 === tabs.length && items.length && !coast;
  const labels = {
    forwardScale: "Forward distance",
    leftScale: "Left distance",
    yawScale: "Heading scale",
    forwardBrake: "Forward braking",
    leftBrake: "Strafe braking",
    turnBrake: "Turn braking",
    forwardFF: "Forward feedforward",
    leftFF: "Strafe feedforward",
    turnFF: "Turn feedforward",
    heading: "Heading gain",
    invert: "Motor reversal mask",
  };
  $("portal").innerHTML =
    topBar +
    `<div class="aWrap"><div class="aHead"><div><small>TITAN &nbsp; / &nbsp; MEGA 2560</small><h1>AutoTune</h1></div><div class="aRow"><span id="aState"></span><button id="aUsb">Connect USB</button></div></div>
 <div id="aFirst">First connection? <a href="#install">Install 0.5.0 and upload ChassisTune.ino →</a> Keep motor power off. Close Serial Monitor before connecting.</div>
 <div class="aFlow">${autoSteps.map((s, i) => `<button data-step="${i}" aria-current="${i === autoStep}"><b>0${i + 1}</b>${s}</button>`).join("")}</div>
 <div class="aGrid"><div class="aCard"><div class="aRow">${options}</div>
 <h2>${name}</h2><p>${stageHelp}</p>
 ${coast ? `<div class="aRuns">${levels.map((v, i) => `<div class="${i === n ? "now" : ""}">${v}% <span>${runs[part][i] ? runs[part][i].speed.toFixed(3) + (part === 2 ? " rad/s" : " m/s") : "Run " + (i + 1)}</span></div>`).join("")}</div><p>Percent of the limited test speed, never full motor power. Keep still for 1.2 s after stopping.</p>` : ""}
 ${summary ? `<table><tr><th>Setting</th><th>Current</th><th>Proposed</th></tr>${[...new Set([...items, ...scaleKeys, ...brakeKeys, ...ffKeys, "heading"])].map((k) => `<tr><td>${labels[k]}<small>${k}</small></td><td>${c[k]}</td><td>${pending[k] ?? "—"}</td></tr>`).join("")}</table><p>Braking uses m/s² or rad/s². Feedforward and heading gain are estimates from limited trials. Review before applying. Route limits still apply.</p><div class="aRow"><button id="aApply" class="go" ${items.length ? "" : "disabled"}>Apply changes</button><button id="aDiscard">Discard proposals</button></div>` : ""}
 ${actions}
 ${test ? checkControls() : ""}
 <div id="aResult" role="status"></div>
 ${drive ? '<div id="aInspect" hidden><button id="aGood">Correct direction</button> <button id="aFlip">Reverse this motor</button></div>' : ""}
 <div class="aRow">${coast ? '<button id="aRetry">Repeat axis</button>' : ""}${items.length && !summary && !nextReview ? '<button id="aReview">Review changes (' + items.length + ")</button>" : ""}
 ${test ? '<a href="#studio">Edit path →</a>' : `<button id="aNext">${nextReview ? "Review constants →" : part + 1 < tabs.length ? "Next · " + tabs[part + 1] : autoSteps[autoStep + 1] + " →"}</button>`}</div></div>
 <div class="aSide"><div class="aCard"><small>ROBOT TELEMETRY</small><div id="aMeters"></div>
 <svg viewBox="0 0 400 110" id="aGraph" role="img" aria-label="Latest speed samples"></svg><p id="aCaption"></p>
 <div id="aHint"></div><div id="guideError" role="alert"></div></div>
 <div class="aCard"><small>SETUP &amp; FILES</small><p>Install RoboPath 0.5.0. Upload the sketch, close Serial Monitor and connect. Hold still during startup.</p><div class="aRow"><a href="#install">Installation ↗</a><button id="aSketch">ChassisTune.ino ↓</button><button id="aSave">Save project</button><button id="aCSV">USB CSV ↓</button></div></div></div></div>
 <div class="aFoot"><a href="#tuning">Read the tuning guide</a><a href="${["#drive-tools", "#loc-tools", "#brake-tools", "#constants", "#studio"][autoStep]}">Advanced settings ↗</a></div></div>`;
  if (test) checkBindings();
  $("aResult").textContent = autoNote;
  if ($("aSafe")) $("aSafe").onchange = autoRefresh;
  document
    .querySelectorAll("[data-step]")
    .forEach((el, i) => el.addEventListener("click", () => autoGo(i)));
  document
    .querySelectorAll("[data-part]")
    .forEach((el, i) =>
      el.addEventListener("click", () => autoGo(autoStep, i)),
    );
  const act = (id, fn) => {
    if ($(id))
      bind(id, () => {
        try {
          fn();
        } catch (e) {
          $("aResult").textContent = e.message;
        }
      });
  };
  act("aUsb", () => {
    cancelTrial();
    $("guideError").textContent = "";
    $("connect").click();
  });
  act("aSave", () => download("RoboPath.json", JSON.stringify(c, null, 2)));
  act("aSketch", () => download("ChassisTune.ino", generate(c, true)));
  act("aCSV", downloadBenchCsv);
  act("aNext", () =>
    nextReview
      ? autoGo(3)
      : part + 1 < tabs.length
        ? autoGo(autoStep, part + 1)
        : autoGo(autoStep + 1),
  );
  act("aReview", () => autoGo(3));
  act("aDiscard", () => {
    resetAuto();
    autoGo(3);
  });
  act("aApply", () => {
    if (!verifiedBoard() || !currentData() || latest.bits & 64)
      throw Error("Release D30 and wait for an idle board.");
    const updated = { ...c, ...pending };
    validate(updated);
    sample(updated);
    snapshot();
    c = updated;
    resetAuto();
    autoNote =
      "Applied. Save the project and upload the updated ChassisTune.ino. Repeat the test to verify.";
    autoPage();
  });
  act("aZero", () => {
    if (!currentData()) return;
    autoStart = baseline = latest;
    measuring = true;
    $("aResult").textContent = exercises[part][1] + " Stop, then calculate.";
  });
  act("aMeasure", () => {
    if (
      !currentData() ||
      !measuring ||
      autoStart !== baseline ||
      latest.ms <= baseline.ms
    )
      return;
    const key = scaleKeys[part],
      measured = deltaPose()[part],
      ref = Number(exercises[part][2]),
      unit = part === 2 ? "°" : " mm";
    if (Math.abs(measured / ref - 1) > 0.25)
      throw Error(
        "Travel differs by more than 25%. Check direction, wheel diameter and counts before repeating.",
      );
    pending[key] = corrected(c[key], ref, measured);
    autoNote =
      "USB " +
      measured.toFixed(2) +
      unit +
      " · reference " +
      ref +
      unit +
      " · " +
      key +
      " → " +
      pending[key] +
      ". Review and apply scales before Foresight.";
    autoPage();
  });
  act("aPrepare", () => {
    if (!canPrepare() || !$("aSafe").checked) return;
    if (test && part === 4) {
      const path = sample(c);
      if (
        review(c, path).length ||
        path.at(-1).d > 6 ||
        path.at(-1).time >= 30 ||
        c.speed > 0.35
      )
        throw Error(
          "Check the route in the visualizer. Limit it to 6 m, under 30 seconds and 0.35 m/s.",
        );
    }
    if (drive) checkedWheels[part] = false;
    $("aSafe").checked = false;
    requested = testMode;
    trialTag = latest.tag;
    requestedAt = Date.now();
    capture = [];
    shown = "";
    trail = [];
    waiting = true;
    baseline = latest;
    $("aResult").textContent = "Waiting for the Mega…";
    if (drive) $("aInspect").hidden = true;
    benchWrite(32, coast ? levels[n] : 100);
    autoRefresh();
  });
  act("aAbort", () => {
    cancelTrial();
    waiting = false;
    shown = "";
    $("aResult").textContent = "Aborted. Release D30 and check the robot.";
  });
  act("aGood", () => {
    checkedWheels[part] = true;
    autoNote = "Verified " + wheelNames[part] + ". Continue to the next test.";
    autoPage();
  });
  act("aFlip", () => {
    pending.invert = (pending.invert ?? c.invert) ^ (1 << part);
    if (pending.invert === c.invert) delete pending.invert;
    checkedWheels[part] = false;
    autoNote =
      "Review the motor direction change in Constants, then re-upload and verify.";
    autoPage();
  });
  act("aRetry", () => {
    runs[part] = [];
    delete pending[brakeKeys[part]];
    delete pending[ffKeys[part]];
    if (part === 2) delete pending.heading;
    autoGo(2, part);
  });
  autoRefresh();
}
function canPrepare() {
  return (
    verifiedBoard() &&
    currentData() &&
    !latest.bits &&
    !waiting &&
    !socket &&
    c.drive === "MECANUM" &&
    !(
      autoStep === 2 &&
      (runs[part].length >= 3 ||
        [...scaleKeys, "invert"].some((k) => k in pending))
    ) &&
    !(autoStep === 4 && Object.keys(pending).length)
  );
}
function autoFinish() {
  waiting = false;
  if (autoStep === 0) {
    $("aInspect").hidden = false;
    $("aResult").textContent =
      "Jog complete. Did only the selected wheel turn forward?";
    return;
  }
  if (autoStep === 4) {
    if (testMode !== 8) return finishCheck();
    const end = c.points.at(-1),
      p = capture.at(-1).pose;
    $("aResult").textContent =
      "Estimated endpoint error " +
      (1000 * Math.hypot(end[0] - p[0], end[1] - p[1])).toFixed(1) +
      " mm. Verify against floor marks.";
    return;
  }
  const r = fitLog(capture),
    group = runs[part],
    turn = part === 2;
  const tail = capture.at(-1),
    before = capture.find((x) => x.ms >= tail.ms - 240);
  if (Math.abs(tail.pose[part] - before.pose[part]) > (turn ? 0.01 : 0.002))
    throw Error("Still moving after cutoff. Repeat on a clear floor.");
  const list = group.concat(r);
  if (list.length === 3) {
    const k = brakeKeys[part],
      rate = fitSeries(list, c.delay);
    if (rate < bounds[k][0] || rate > bounds[k][1])
      throw Error("Braking outside calibration limits. Repeat the axis.");
    pending[k] = rate;
    const command = turn
      ? Math.min(0.4, c.turn)
      : Math.min(0.18, c.speed, part ? c.leftSpeed : c.forwardSpeed);
    const response = list
      .map((v, i) => v.speed / ((command * levels[i]) / 100))
      .sort((a, b) => a - b)[1];
    const ff = ffKeys[part],
      candidate = c[ff] / response;
    if (candidate >= 0.5 && candidate <= 2) pending[ff] = +candidate.toFixed(4);
    // Proportional rate reaching the measured approach limit at 10 degrees.
    if (turn) {
      const accel = Math.min(rate, c.alpha),
        lag = accel * c.delay,
        angle = Math.PI / 18;
      const kp =
        Math.min(c.turn, Math.sqrt(lag * lag + 2 * accel * angle) - lag) /
        angle;
      if (kp >= 0.01 && kp <= 12) pending.heading = +kp.toFixed(3);
    }
  }
  group.push(r);
  autoNote =
    "Run " +
    list.length +
    " · cutoff " +
    r.speed.toFixed(3) +
    (turn ? " rad/s" : " m/s") +
    " · coast " +
    (turn ? (r.drift * 180) / Math.PI : r.drift * 1000).toFixed(1) +
    (turn ? "°" : " mm") +
    (list.length === 3
      ? " · estimated braking " +
        pending[brakeKeys[part]] +
        (turn ? " rad/s²" : " m/s²") +
        ". Review in Constants."
      : " · release D30 and return to the start.");
  autoPage();
}
function autoRefresh() {
  if (tab !== "AutoTune") return;
  if (!verifiedBoard()) return connectView();
  if (!$("aState")) return autoPage();
  if (autoStep === 4) checkLive();
  if (autoTag !== fingerprint(c)) {
    cancelTrial();
    autoNote = "Project changed. Repeat measurements with the matching sketch.";
    autoPage();
    return;
  }
  const valid = matched(),
    fault = valid ? latest.bits & 63 : 0;
  const state = !port
    ? "USB offline"
    : !alive()
      ? "Waiting for Mega"
      : !valid
        ? "Profile mismatch"
        : fault
          ? "Fault " + fault
          : phases[latest.phase] || "Waiting";
  $("aFirst").hidden = !!port;
  $("aState").textContent = state;
  $("aState").className = valid && !fault ? "online" : "";
  $("aUsb").textContent = reader ? "Disconnect" : "Connect USB";
  $("aUsb").disabled = serialBusy && !reader;
  $("aCSV").disabled = !log.length;
  $("aHint").textContent = !port
    ? "Connect the Mega to see actual readings."
    : !alive()
      ? "Keep still. Check the USB port and ChassisTune sketch."
      : !valid
        ? "Upload the matching 0.5.0 sketch for this project."
        : fault === 8
          ? "Check the MPU6050 and encoders. Reset with the robot stationary."
          : fault
            ? "Isolate motor power and inspect the fault."
            : !c.pods || c.feedback || c.drive !== "MECANUM"
              ? "Select the Titan two-pod mecanum profile."
              : latest.bits & 128
                ? "D34 open · passive readings only"
                : latest.bits & 64
                  ? "D30 held"
                  : "D34 closed · D30 released";
  const vals =
    valid && !fault
      ? [
          ...(autoStep === 4 &&
          part > 0 &&
          latest.mode === testMode &&
          latest.phase >= 2
            ? [
                latest.pose[0] * 1000,
                latest.pose[1] * 1000,
                (latest.pose[2] * 180) / Math.PI,
              ]
            : deltaPose()
          ).map((x) => x.toFixed(1)),
          ...latest.ticks
            .slice(0, 2)
            .map((v, i) => (v - baseline.ticks[i]) | 0),
          Math.hypot(...latest.velocity.slice(0, 2)).toFixed(3),
        ]
      : [];
  $("aMeters").innerHTML = [
    autoStep === 4 ? "X · mm" : "Forward · mm",
    autoStep === 4 ? "Y · mm" : "Left · mm",
    "Yaw · °",
    "X pod ticks",
    "Y pod ticks",
    "Speed · m/s",
  ]
    .map((k, i) => `<div>${k}<strong>${vals[i] ?? "—"}</strong></div>`)
    .join("");
  const turn = part === 2 && (autoStep === 1 || autoStep === 2);
  const points = vals.length
    ? log
        .slice(-100)
        .filter((r) => r.tag === latest.tag)
        .map((r) =>
          turn
            ? Math.abs(r.velocity[2])
            : Math.hypot(r.velocity[0], r.velocity[1]),
        )
    : [];
  const peak = Math.max(0.01, ...points);
  $("aGraph").innerHTML =
    '<path d="M0 10H400 M0 55H400 M0 100H400" stroke="#324253"/><polyline stroke="#65e7bd" stroke-width="2.4" fill="none" points="' +
    points
      .map(
        (v, i) => (100 - points.length + i) * 4 + "," + (100 - (90 * v) / peak),
      )
      .join(" ") +
    '"/>';
  $("aCaption").textContent = points.length
    ? "Last " +
      points.length +
      " samples · peak " +
      Math.max(...points).toFixed(3) +
      (turn ? " rad/s" : " m/s")
    : "Speed trace appears after connection";
  if ($("aZero")) {
    if (!currentData() || baseline !== autoStart) {
      if (measuring)
        $("aResult").textContent = "Data interrupted. Mark zero again.";
      measuring = false;
    }
    $("aZero").disabled = !currentData();
    $("aMeasure").disabled = !measuring || latest.ms <= baseline.ms;
  }
  if ($("aPrepare")) {
    if ($("aRetry")) $("aRetry").disabled = waiting;
    $("aPrepare").disabled = !canPrepare() || !$("aSafe").checked;
    $("aAbort").disabled = !waiting;
    if (
      !waiting &&
      ((autoStep === 2 && [...scaleKeys, "invert"].some((k) => k in pending)) ||
        (autoStep === 4 && Object.keys(pending).length))
    )
      $("aResult").textContent =
        "Review and apply pending changes in Constants before this test.";
  }
  if (waiting) {
    if (
      !valid ||
      fault ||
      (latest.phase === 4 && shown === "received") ||
      (!requested && !capture.length) ||
      capture.some((r) => r.phase === 4 || r.bits & 63)
    ) {
      cancelTrial();
      waiting = false;
      $("aResult").textContent =
        "Trial stopped or unavailable. Release D30 and verify the connection.";
    } else if (
      capture.length &&
      latest.phase === 3 &&
      capture.at(-1).phase === 3
    ) {
      const last = capture.filter((r) => r.phase === 2).at(-1);
      $("aResult").textContent = "Recording coast. Release D30 and keep clear.";
      if (last && capture.at(-1).ms - last.ms >= 1100) {
        try {
          autoFinish();
        } catch (e) {
          waiting = false;
          $("aResult").textContent = e.message;
        }
      }
    } else if (shown === "received") $("aResult").textContent = state;
  }
}
setInterval(autoRefresh, 120);
