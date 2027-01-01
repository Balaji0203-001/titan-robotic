// USB connection screen is available before the dashboard. Only the Web Serial
// reader can establish a live session. A profile tag is not authentication.
let usbSource = null,
  steeringKey = 0;
const checks = [
    "X / Y pods",
    "Robot oriented",
    "Field oriented",
    "Hold position",
    "Path",
  ],
  testIds = [0, 9, 10, 11, 8],
  keys = ["", "w", "s", "a", "d", "q", "e"];
function verifiedBoard() {
  return (
    reader &&
    usbSource === reader &&
    !socket &&
    matched() &&
    latest.titan5 &&
    !(latest.bits & 63) &&
    c.drive === "MECANUM" &&
    c.pods &&
    !c.feedback
  );
}
function connectView() {
  if (!$("gateStatus")) {
    cancelTrial();
    waiting = measuring = false;
    autoStart = null;
    shown = "";
    capture = [];
    $("portal").innerHTML =
      topBar +
      `<div class="aWrap gate"><small>ROBOT CONNECTION &nbsp; / &nbsp; USB</small><h1>Connect your Mega</h1>
  <p>AutoTune opens when your board sends matching ChassisTune data.</p>
  <div class="aCard"><small>STEP 1 &nbsp; / &nbsp; PREPARE</small><h2>Upload the practice sketch</h2>
  <p>Disconnect motor power. Install RoboPath 0.5.0, upload this project’s sketch in Arduino IDE and close Serial Monitor.</p>
  <div class="aRow"><a href="#install">Installation guide ↗</a><button id="gateSketch">ChassisTune.ino ↓</button><button id="gateSave">Save project</button><button id="gateCSV">Save CSV</button></div></div>
  <div class="aCard"><small>STEP 2 &nbsp; / &nbsp; CONNECT</small><h2 id="gateStatus" role="status"></h2>
  <p>Use Chrome or Edge on your computer. Select the Mega’s USB port and keep the chassis still for two seconds.</p>
  <div class="aRow"><button class="go" id="gateUsb">Connect USB</button><a href="#help">Troubleshooting ↗</a></div><p id="guideError" role="alert"></p></div>
  <div id="gateNote"></div><div class="aFoot"><a href="#start">Introduction</a><a href="#studio">Open offline simulator →</a></div></div>`;
    bind("gateUsb", () => {
      $("guideError").textContent = "";
      $("connect").click();
    });
    bind("gateSketch", () => {
      try {
        download("ChassisTune.ino", generate(c, true));
      } catch (e) {
        warn(e);
      }
    });
    bind("gateSave", () =>
      download("RoboPath.json", JSON.stringify(c, null, 2)),
    );
    bind("gateCSV", downloadBenchCsv);
  }
  $("gateNote").textContent = autoNote;
  $("gateCSV").disabled = !log.length;
  $("gateUsb").disabled = serialBusy && !reader;
  $("gateUsb").textContent = reader ? "Disconnect USB" : "Connect USB";
  $("gateStatus").textContent = !port
    ? "Waiting for USB"
    : !alive()
      ? "Waiting for ChassisTune…"
      : latest.bits & 63
        ? "Fault " + (latest.bits & 63) + " · check sensors and reset"
        : !latest.titan5
          ? "Upload ChassisTune 0.5.0"
          : !matched()
            ? "Project mismatch · disconnect and re-upload"
            : "Select the Titan two-pod mecanum preset";
}
function checkHelp() {
  return [
    "Disconnect motor power. Mark zero, then push exactly 1,000 mm forward or left without turning. Compare raw pod travel and corrected chassis travel against the tape.",
    "Forward follows the chassis nose. Hold D30 after Ready. While Running, hold one button or W/A/S/D to drive, Q/E to turn. Release to stop. Keep the area clear.",
    "Field forward is the direction the robot faces at trial start. While Running, turn with Q or E, release, then hold W. The robot should travel along the original forward line. Hold D30 throughout.",
    "This test moves the centre 50 mm forward and turns 5° left, then holds that target for 6 seconds total. Mark the target first. Stay clear and never push a powered robot.",
    "Align the chassis with the route start. Check the entire path and the independent power cutoff before holding D30. Compare the endpoint against floor marks.",
  ][part];
}
function checkControls() {
  if (part === 0)
    return `<div class="aRow"><button class="go" id="podZero">Mark zero</button><button id="podX">Check X · forward</button><button id="podY">Check Y · left</button></div><p id="podLive"></p><p>Initial check limits are ±20 mm along the intended axis, 20 mm across it and 2° of heading change. Raw count signs depend on wiring.</p>`;
  if (part === 1 || part === 2)
    return `<div class="steerPad">${["Q ↶", "W ↑", "E ↷", "A ←", "S ↓", "D →"].map((label, i) => '<button disabled data-move="' + [5, 1, 6, 3, 2, 4][i] + '">' + label + "</button>").join("")}</div><p>One direction at a time. Limits are 0.10 m/s, 0.35 rad/s, 12 seconds, 600 mm total or 120° from start. D30 release ends the test.</p>`;
  return part === 3
    ? '<p id="holdLive">The final second is checked against ±15 mm and ±2°. Verify independently with floor marks.</p>'
    : "";
}
function driving() {
  return (
    tab === "AutoTune" &&
    waiting &&
    (requested === 9 || requested === 10) &&
    verifiedBoard() &&
    latest.phase === 2 &&
    latest.mode === requested &&
    !document.hidden
  );
}
function steerNow(code) {
  if (!driving() || steeringKey) return;
  steeringKey = code;
  benchWrite(36, code);
}
function endSteer() {
  if (steeringKey && (requested === 9 || requested === 10)) benchWrite(36, 0);
  steeringKey = 0;
}
window.addEventListener("keydown", (e) => {
  const code = keys.indexOf(e.key.toLowerCase());
  if (
    code > 0 &&
    !e.repeat &&
    !e.altKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    driving()
  ) {
    e.preventDefault();
    steerNow(code);
  }
});
window.addEventListener("keyup", (e) => {
  if (keys[steeringKey] === e.key.toLowerCase()) endSteer();
});
window.addEventListener("blur", () => {
  if (tab === "AutoTune" && requested) cancelTrial();
});
window.addEventListener("pagehide", cancelTrial);
setInterval(() => {
  if (!steeringKey) return;
  if (driving()) benchWrite(36, steeringKey);
  else endSteer();
}, 65);
function podValues() {
  const d = deltaPose();
  const pods = [0, 1].map((i) => {
    const ticks = (latest.ticks[i] - baseline.ticks[i]) | 0;
    return (
      (ticks *
        (c.podMask & (1 << i) ? -1 : 1) *
        Math.PI *
        (i ? c.sideD : c.podD) *
        (i ? c.leftScale : c.forwardScale)) /
      ((i ? c.podS : c.podP) * podFactor(c))
    );
  });
  return { d, pods };
}
function checkBindings() {
  document.querySelectorAll("[data-move]").forEach((el) => {
    el.addEventListener("pointerdown", (e) => {
      if (!(e instanceof PointerEvent) || e.button !== 0 || !e.isPrimary)
        return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      steerNow(Number(el.getAttribute("data-move")));
    });
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
      el.addEventListener(event, endSteer);
  });
  if (!$("podZero")) return;
  bind("podZero", () => {
    if (!currentData()) return;
    autoStart = baseline = latest;
    $("aResult").textContent =
      "Zero set. Move the chassis by hand along the tape.";
  });
  ["podX", "podY"].forEach((id, i) =>
    bind(id, () => {
      if (!currentData() || autoStart !== baseline || latest.ms <= baseline.ms)
        return;
      const { d, pods } = podValues(),
        err = d[i] - 1000;
      const ok =
        Math.abs(err) <= 20 &&
        Math.abs(d[1 - i]) <= 20 &&
        Math.abs(d[2]) <= 2 &&
        Math.abs(pods[i] - 1000) <= 30 &&
        Math.abs(pods[1 - i]) <= 30;
      $("aResult").textContent =
        (ok ? "Within limits" : "Check direction, scale and alignment") +
        " · " +
        (i ? "Y" : "X") +
        " error " +
        err.toFixed(1) +
        " mm · cross-axis " +
        d[1 - i].toFixed(1) +
        " mm · yaw " +
        d[2].toFixed(1) +
        "°. Mark zero before another pass.";
      autoStart = null;
    }),
  );
}
function checkLive() {
  if ($("podLive")) {
    const { pods } = podValues();
    $("podLive").textContent =
      "X pod " +
      pods[0].toFixed(1) +
      " mm · Y pod " +
      pods[1].toFixed(1) +
      " mm before rotation correction.";
    $("podZero").disabled = !currentData();
    $("podX").disabled = $("podY").disabled =
      !currentData() || autoStart !== baseline || latest.ms <= baseline.ms;
  }
  for (const button of document.querySelectorAll("button[data-move]"))
    button.toggleAttribute("disabled", !driving());
  if ($("holdLive") && latest.mode === 11 && latest.phase === 2)
    $("holdLive").textContent =
      "Current target error " +
      holdError(latest)
        .map((v, i) => v.toFixed(1) + (i ? "°" : " mm"))
        .join(" · ");
}
function holdError(r) {
  const [x, y, h] = r.pose;
  return [Math.hypot(x - 0.05, y) * 1000, Math.abs((h * 180) / Math.PI - 5)];
}
function finishCheck() {
  if (testMode !== 11) {
    $("aResult").textContent =
      "Drive interval complete. Release D30. Compare the observed direction with the selected frame.";
    return;
  }
  const active = capture.filter((r) => r.phase === 2),
    last = active.at(-1);
  const tail = active.filter((r) => last.ms - r.ms <= 1000);
  if (
    !last ||
    last.ms - active[0].ms < 5700 ||
    tail.length < 20 ||
    last.ms - tail[0].ms < 900 ||
    tail.some(
      (r, i) => i && (r.ms - tail[i - 1].ms > 100 || r.ms <= tail[i - 1].ms),
    )
  )
    throw Error("Incomplete hold telemetry. Repeat the test.");
  const [mm, deg] = [0, 1].map((i) =>
    Math.max(...tail.map((r) => holdError(r)[i])),
  );
  $("aResult").textContent =
    (mm <= 15 && deg <= 2
      ? "Within estimated limits"
      : "Review gains and localization") +
    " · worst final-second error " +
    mm.toFixed(1) +
    " mm and " +
    deg.toFixed(1) +
    "°. Confirm with the floor marks.";
}
