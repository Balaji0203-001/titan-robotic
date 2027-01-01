// The guide and the editor share one project and one serial reader.
const repoUrl = "https://github.com/Balaji0203-001/titan-robotic";
const libUrl =
  location.protocol === "file:"
    ? "https://balaji0203-001.github.io/titan-robotic/RoboPath-0.5.0.zip"
    : "./RoboPath-0.5.0.zip";
const jump = (id, label) =>
  '<a class="go" href="#' + id + '">' + label + " <span>→</span></a>";
const usbDownload =
  '<button class="go" id="sketchDown">Download ChassisTune.ino ↓</button>';
const wiring =
  "<table><tr><th>Device</th><th>Mega 2560 pins</th></tr><tr><td>Forward encoder</td><td>White A → D3 · Green B → D2</td></tr><tr><td>Side encoder</td><td>White A → D19 · Green B → D18</td></tr><tr><td>MPU6050, Z up</td><td>SDA → D20 · SCL → D21</td></tr><tr><td>Motor PWM / DIR</td><td>FL 5/22 · FR 6/23 · RL 7/24 · RR 8/25</td></tr><tr><td>Practice controls</td><td>D30 hold · D34 stop feedback</td></tr></table>";
const chapters = [
  [
    "start",
    "Introduction",
    "Start here",
    `<p class="lead">RoboPath runs on your Mega 2560. It reads two tracking wheels and an MPU6050, estimates position and heading, and adjusts the four mecanum motors to follow a path.</p>
<div class="hint">Start with motor power disconnected. Your first milestone is a measured one-metre push. Keep <b>ChassisTune.ino</b> installed throughout calibration and testing.</div>
<h2>Set up the chassis</h2>
<ol><li><a href="#wiring">Check the wiring</a> and <a href="#constants">Titan preset</a>. X tracks forward and Y tracks left. A left turn increases heading.</li>
<li><a href="#install">Install version 0.5.0</a> in Arduino IDE. Download ChassisTune from this project, select the Mega and upload. Close Serial Monitor.</li>
<li>Open <a href="#autotune">AutoTune</a> in desktop Chrome or Edge. Connect the Mega by USB and hold still while the gyro starts. The controls unlock when the sketch matches this project.</li></ol>
${jump("install", "Install RoboPath")}
<h2>Check your first measurement</h2>
<p>In <b>Testing → X / Y pods</b>, select Mark zero. Push 1,000 mm forward along tape and select Check X. Expect about 4,244 ticks in magnitude. Mark zero again and repeat to the left with Check Y. The other axis should stay near zero.</p>
<h2>Tune and save</h2>
<p>Check wheel direction in Drivetrain on a secure stand. Calibrate distances and heading in Localization. With the stop tested, use Foresight to measure braking at three speeds per axis.</p>
<p>Review proposals in Constants. With D30 released, save CSV and apply changes while connected. Save JSON, disconnect USB, upload the new ChassisTune sketch and reconnect. A changed project needs a matching upload.</p>
<h2>Test the result</h2>
<p>In Testing, compare robot and field directions, check the hold target and run a short path. <a href="#test">Read the test instructions</a> before powering the chassis.</p>
<h2>Write your own program</h2>
<p>Use the <a href="#studio">offline visualizer</a> to draw a path and press Play. Export StudioRun.ino for independent use. Solo mode uses a physical start switch. AutoTune needs ChassisTune again after a route export.</p>
<p>For custom routines, open <a href="${repoUrl}/tree/main/TeamCode">TeamCode</a> in Arduino IDE. Copy measurements to Constants.h, edit Paths.h and use Tune.ino for text commands. TeamCode uses a separate serial format.</p>
<p><a href="${repoUrl}/blob/main/docs/Start-Here.md">Full setup and testing guide ↗</a> &nbsp; <a href="#help">Troubleshooting →</a></p>`,
  ],
  [
    "wiring",
    "Hardware & wiring",
    "Start here",
    `<p class="lead">Titan 24 V uses four mecanum wheels and two free tracking wheels. Only the tracking wheels have encoders.</p>
 <div class="hint">Disconnect motor power before wiring or uploading. Keep the Mega connected over USB. Check sensor supply, output levels and wire colours against the device labels.</div>
 ${wiring}<p>Use 400 PPR per channel. The sketch counts both rising edges for 800 ticks per turn. Leave Serial1 unused. The default IMU address is 0x68.</p>
 <h2>Before powered work</h2><p>Test an independent hardwired power cutoff. Its normally closed auxiliary contact connects D34 to ground. A normally open hold button connects D30 to ground. Leave D30 released for all hand tests. Never bypass D34.</p>`,
  ],
  [
    "install",
    "Installation",
    "Start here",
    `<p class="lead">One library, one sketch and one USB cable. Use desktop Chrome or Edge on the computer connected to the robot.</p>
 <h2>1. Install RoboPath</h2><p>In Arduino IDE choose <b>Sketch → Include Library → Add .ZIP Library</b> and select this ZIP without unpacking it. Skip this if 0.5.0 is already installed.</p>
 <a class="go" href="${libUrl}" download>RoboPath 0.5.0.zip ↓</a>
 <h2>2. Upload the practice sketch</h2><p>Keep the motors unpowered and hold still for the first two seconds after every connection. A zero bias setting enables gyro calibration at startup. The download uses the <a href="#constants">current settings</a>. Open it in Arduino IDE, accept the sketch folder, select <b>Arduino Mega 2560</b> and the Mega’s USB port, then upload.</p>${usbDownload}
 <h2>3. Release the USB port</h2><p>Close Serial Monitor and Serial Plotter. The sketch sends binary data at 115200 baud, which can look like random characters in Serial Monitor. Use this page to read it.</p>${jump("live", "Read my robot")}`,
  ],
  ["live", "Live readings", "Start here", ""],
  [
    "tuning",
    "Tuning overview",
    "Tuning",
    `<p class="lead">Work through the three tests in order. Check the source of each measurement before changing a setting.</p>
 ${jump("autotune", "Open AutoTune")} <div class="steps">${[
   [
     "drivetrain",
     "Drivetrain",
     "Identify the motors, check direction and measure wheel speed.",
   ],
   [
     "localization",
     "Localization",
     "Compare encoder distance and gyro angle against floor marks.",
   ],
   [
     "foresight",
     "Foresight",
     "Use measured speed and stopping distance to tune braking.",
   ],
 ]
   .map(
     ([key, title, desc], i) =>
       `<a href="#${key}"><i>${i + 1}</i><div><b>${title} →</b><p>${desc}</p></div></a>`,
   )
   .join("")}</div>
 <div class="hint">Apply proposals in AutoTune while connected and idle. Save the project, disconnect USB and upload the updated ChassisTune sketch. A mismatched profile blocks trials.</div>`,
  ],
  [
    "drivetrain",
    "Drivetrain",
    "Tuning",
    `<p class="lead">Find out which motor turns, which way it turns and how fast it runs.</p>
 <h2>Check one wheel at a time</h2><ol><li>Confirm your <a href="#wiring">stop circuit</a>. Secure the robot on a stand with every wheel clear. Keep people and cables away.</li><li>Open the controls, connect USB and select Wheel 1. The order is front left, front right, rear left, rear right.</li><li>With D30 released, confirm the area is clear and choose <b>Prepare trial</b>. Only after Ready, hold D30. Release to abort. The optical profile jogs at PWM 48 for up to 0.45 s.</li><li>Check visually that a positive command would propel the robot forward. Correct individual motor inversion, re-upload and retest.</li></ol>
 <div class="hint"><b>Where does RPM come from?</b> Use an external tachometer at the configured PWM cap. The two tracking wheels cannot measure each drive motor. The 700 RPM rating at 24 V gives an initial estimate of 192 RPM at PWM 70. The short jog only checks direction.</div>${jump("drive-tools", "Open drivetrain controls")}`,
  ],
  [
    "localization",
    "Localization",
    "Tuning",
    `<p class="lead">Tell the robot how far it really moved. Keep motor power off and use the same floor as your practice run.</p>
 <ol><li>With a matching USB connection, select <b>Mark zero</b> in the localization controls. Keep still for at least five seconds. If yaw drifts after startup, apply stationary bias and re-upload. Set bias to zero to restore automatic startup calibration.</li><li>Mark a 1,000 mm line. Choose Forward, mark zero and push straight along it. <b>Actual travel</b> is the tape reading. <b>Read USB</b> fills Reported travel from the robot.</li><li>If the sign is wrong, correct the corresponding reverse setting and repeat. Apply scale, re-upload and verify. Repeat for Left, then for a measured 90° counterclockwise turn.</li><li>Mark zero again. Rotate about the centre without sliding and choose <b>Fit rotation offsets</b>. Compare with your measured positions before keeping the result.</li></ol>
 <div class="hint">For example, 1,000 mm on tape and 980 mm on USB gives a scale multiplier of 1.0204. The gyro gives relative yaw and can drift.</div>${jump("loc-tools", "Open localization controls")}`,
  ],
  [
    "foresight",
    "Foresight",
    "Tuning",
    `<p class="lead">Measure how far the chassis coasts after the drive command stops. Repeat with the actual load.</p>
 <ol><li>Verify localization and the stop circuit first. Clear a wide practice area. Select Forward, Strafe left or CCW turn.</li><li>Prepare with D30 released. Hold D30 after Ready and release for unexpected movement. Wait one second after completion for coast samples.</li><li>In the advanced controls choose <b>Use last trial</b>. Check the estimated cutoff speed and drift against video or tape. Use m/s and metres for travel, rad/s and radians for yaw.</li><li>Choose <b>Apply braking</b>, re-upload and repeat each axis separately. Adjust one gain at a time. Reduce it if the robot oscillates.</li></ol>
 <div class="hint">RoboPath fits a constant braking rate after a reaction delay. An incomplete trial or too little drift needs a repeat or independent measurements. Gains are adjusted manually.</div>${jump("brake-tools", "Open braking controls")}`,
  ],
  ["constants", "Constants", "Tuning", ""],
  [
    "test",
    "Testing",
    "Tuning",
    `<p class="lead">Open AutoTune with your Mega connected, then choose Testing. Keep motor power disconnected for the pod check.</p>
<h2>Check X and Y</h2><p>Mark zero for each 1 m push. Check X for forward or Y for left. The raw counts, pod distances and corrected centre motion help you spot incorrect signs, swapped pods and rotation.</p>
<div class="hint">For powered tests, verify the independent cutoff and D34 first. Keep people and cables clear. Prepare with D30 released. Only hold it after Ready. Release D30 to abort.</div>
<h2>Robot and field drive</h2><p>While Running, hold W, A, S or D for forward, left, reverse or right. Q and E turn. Release the key to stop. Turn, release, then press W. Robot oriented follows the nose. Field oriented follows the starting line. Each trial resets the field reference.</p>
<h2>Hold position</h2><p>Mark a target 50 mm forward and 5° left. The Mega moves to it and holds for six seconds total. Do not touch the powered robot. Verify the last second against the floor marks. Initial limits are 15 mm and 2°.</p>
<h2>Follow a path</h2><p>Simulate the Titan 200 mm line, save JSON and upload the matching ChassisTune. Align the start pose. Choose Path and compare three runs against the floor marks. Save CSV before disconnecting.</p>${jump("autotune", "Connect to AutoTune")}`,
  ],
  [
    "help",
    "Troubleshooting",
    "Reference",
    `<h2>USB port missing</h2><p>Use desktop Chrome or Edge with a data cable. Close Serial Monitor and other tabs using the port. Reconnect and choose the Mega.</p>
 <h2>Connected but no readings</h2><p>Check that you uploaded <a href="#install">ChassisTune.ino</a>. Wait for the Mega to restart. Encoder, PodCheck and TeamCode use different messages. If a fault appears, isolate motor power and check the MPU6050 address and wiring.</p>
 <h2>Wrong direction or distance</h2><p>One tracking wheel turn should give about 800 ticks with this optical profile. Verify A/B pairs and the wheel diameter. Use Reverse forward or Reverse left for negative travel. Raw tick signs stay unchanged.</p>
 <h2>Profile mismatch</h2><p>Save your settings. Disconnect, download the current practice sketch, upload it and reconnect. Open a saved JSON file with Open in the <a href="#studio">visualizer</a> to restore earlier settings.</p>
 <h2>Trial disabled</h2><p>Keep D30 released while preparing. Check the D34 feedback and fault status. Never bridge the stop circuit to force a run. An open D34 allows passive readings only.</p>`,
  ],
];
function constantsView() {
  const rows = [
    ["Drive", c.drive.replaceAll("_", " ")],
    [
      "Wheelbase × track",
      Math.round(c.length * 1000) + " × " + Math.round(c.width * 1000) + " mm",
    ],
    ["Drive diameter", c.diameter * 1000 + " mm"],
    ["PWM cap", c.cap + " / 255"],
    ["RPM at cap", c.rpm + " · verify externally"],
    ["Speed limit", c.speed + " m/s"],
  ];
  if (c.pods)
    rows.push(
      ["Pod diameters", c.podD + " / " + c.sideD + " mm"],
      ["Ticks per turn", c.podP * podFactor(c) + " / " + c.podS * podFactor(c)],
      ["Forward Y / left X", c.parallelY + " / " + c.lateralX + " mm"],
      ["Gyro bias", c.bias ? c.bias + " °/s" : "Auto at startup"],
    );
  return (
    '<p class="lead">Current project settings. These are inputs, not live measurements.</p><table>' +
    rows
      .map(([k, v]) => "<tr><td>" + k + "</td><td>" + v + "</td></tr>")
      .join("") +
    '</table><p>Positive offsets mean left and forward. The Titan starting envelope of 600 × 700 × 600 mm is a placeholder. Check the entire machine in Solo. The 24 V rating is for reference only.</p><div class="guideBtns"><button id="saveProfile">Save JSON ↓</button><button id="restoreTitan">Load Titan preset</button>' +
    usbDownload +
    "</div><p>Loading the preset replaces the current route. Save first. Use Undo in the visualizer to reverse this change.</p>"
  );
}
const exercises = [
  ["Forward", "Push straight forward 1,000 mm along a taped line.", 1000],
  ["Left", "Push sideways to the left 1,000 mm without turning.", 1000],
  ["Turn", "Rotate 90° counterclockwise about the marked centre.", 90],
];
let exercise = 0,
  mark = null;
function liveView() {
  return `<p class="lead">Read the Mega directly. Disconnect motor power and keep the board on USB. First time? <a href="#install">Upload ChassisTune</a>.</p>
 <div class="meter"><div class="usbBar"><b id="linkState" role="status"></b><button id="liveUsb">Connect USB</button></div>
 <div id="values">${["Forward · mm", "Left · mm", "Yaw · °", "Forward ticks", "Left ticks", "Speed · m/s"].map((v, i) => "<div><small>" + v + '</small><strong id="meter' + i + '">—</strong></div>').join("")}</div>
 <p id="signal"></p></div>
 <div class="guideBtns">${exercises.map(([name], i) => '<button data-exercise="' + i + '">' + (i + 1) + " · " + name + "</button>").join("")}</div>
 <p id="exerciseText"></p><div class="guideBtns"><button class="go" id="zeroGuide">Mark zero</button><button id="readGuide">Capture result</button><button id="getLog">Save USB CSV ↓</button></div>
 <div id="outcome" role="status"></div><p>Distance and heading are estimates from the tracking wheels and IMU. Ticks are raw changes since zero. The tape or angle mark gives the independent reference. CSV contains up to the latest 2,500 samples. Save it before disconnecting.</p><a href="#localization">How to calibrate these readings →</a>`;
}
function currentData() {
  return (
    matched() &&
    c.pods &&
    !c.feedback &&
    !(latest.bits & 63) &&
    !requested &&
    ![1, 2].includes(latest.phase)
  );
}
function guideData() {
  if (!$("linkState")) return;
  const valid = currentData();
  $("liveUsb").textContent = reader
    ? "Disconnect"
    : serialBusy
      ? "Connecting…"
      : "Connect USB";
  $("liveUsb").disabled = serialBusy && !reader;
  $("linkState").textContent = !port
    ? "USB offline"
    : !alive()
      ? "Waiting for readings"
      : !matched()
        ? "Profile mismatch"
        : latest.bits & 63
          ? "Fault " + (latest.bits & 63)
          : valid
            ? "Live · Mega 2560"
            : "Check board mode";
  $("linkState").className = valid ? "streaming" : "";
  $("signal").textContent = !port
    ? "No robot connected. Readings appear here after USB connection."
    : !alive()
      ? "No fresh data. Check the port and practice sketch."
      : !matched()
        ? "Re-upload the sketch for this project."
        : !valid
          ? "Use the two-pod profile with the board idle and fault-free."
          : (latest.bits & 128 ? "D34 open · passive only" : "D34 closed") +
            " · " +
            (latest.bits & 64 ? "Release D30" : "D30 released") +
            " · " +
            log.length +
            " samples";
  const i = exercise,
    ready = valid && mark && mark === baseline && latest.ms > mark.ms;
  $("zeroGuide").disabled = !valid;
  $("readGuide").disabled = !ready;
  $("getLog").disabled = !log.length;
  if (!valid || mark !== baseline) mark = null;
  let values = valid
    ? [
        ...deltaPose().map((v) => v.toFixed(1)),
        ...[0, 1].map((n) => (latest.ticks[n] - baseline.ticks[n]) | 0),
        Math.hypot(latest.velocity[0], latest.velocity[1]).toFixed(3),
      ]
    : [];
  for (let n = 0; n < 6; n++) $("meter" + n).textContent = values[n] ?? "—";
  if (!valid && $("outcome").dataset.status === "waiting")
    $("outcome").textContent = "Mark zero again once the connection is ready.";
}
function changeExercise(i) {
  exercise = i;
  mark = null;
  const ticks = Math.round(
    (1000 * (i ? c.podS : c.podP) * podFactor(c)) /
      (Math.PI * (i ? c.sideD : c.podD)),
  );
  $("exerciseText").textContent =
    "Mark zero while still. " +
    exercises[i][1] +
    " Stop, then capture." +
    (i === 2
      ? " The centre should stay close to zero."
      : " Expect about " +
        ticks.toLocaleString("en-US") +
        " ticks in magnitude before scale correction.");
  $("outcome").textContent = "";
  document
    .querySelectorAll("[data-exercise]")
    .forEach((b, j) => b.classList.toggle("selected", i === j));
  guideData();
}
function liveControls() {
  document
    .querySelectorAll("[data-exercise]")
    .forEach((b, i) => b.addEventListener("click", () => changeExercise(i)));
  bind("liveUsb", () => {
    $("guideError").textContent = "";
    $("connect").click();
    guideData();
  });
  bind("zeroGuide", () => {
    if (!currentData()) return;
    mark = baseline = latest;
    $("outcome").dataset.status = "waiting";
    $("outcome").textContent = "Zero set. " + exercises[exercise][1];
    guideData();
  });
  bind("readGuide", () => {
    if (!currentData() || !mark || mark !== baseline || latest.ms <= mark.ms)
      return;
    const i = exercise,
      v = deltaPose()[i],
      ref = Number(exercises[i][2]),
      unit = i === 2 ? "°" : " mm",
      err = v - ref;
    $("outcome").dataset.status = "captured";
    $("outcome").textContent =
      "Captured " +
      exercises[i][0] +
      " · USB " +
      v.toFixed(1) +
      unit +
      " · Reference " +
      ref +
      unit +
      " · Difference " +
      (err > 0 ? "+" : "") +
      err.toFixed(1) +
      unit +
      " · Forward ticks " +
      ((latest.ticks[0] - mark.ticks[0]) | 0) +
      " · Left ticks " +
      ((latest.ticks[1] - mark.ticks[1]) | 0) +
      ". " +
      (v <= 0
        ? "Check direction and wiring before scaling."
        : "If you reached the reference mark, verify with a second run before applying scale in Localization.");
    mark = null;
    guideData();
  });
  bind("getLog", downloadBenchCsv);
  changeExercise(exercise);
}
setInterval(guideData, 120);
function robotArt() {
  const wheels = [
    [-81, -65, 1],
    [81, -65, -1],
    [-81, 65, -1],
    [81, 65, 1],
  ]
    .map(
      ([x, y, d]) =>
        `<g transform="translate(${x} ${y}) scale(${d} 1)"><rect x="-20" y="-41" width="40" height="82" rx="12" fill="#0b1118" stroke="#8493a6"/>${[-27, -9, 9, 27].map((k) => `<rect x="-19" y="${k - 6}" width="38" height="12" rx="6" transform="rotate(-28 0 ${k})" fill="url(#tire)" stroke="#879aab"/>`).join("")}</g>`,
    )
    .join("");
  return `<svg viewBox="0 0 530 330" aria-hidden="true" class="machine">
<defs><linearGradient id="tire" x2="0" y2="1"><stop stop-color="#536374"/><stop offset="1" stop-color="#161d2b"/></linearGradient><linearGradient id="deck" x2="1" y2="1"><stop stop-color="#293645"/><stop offset="1" stop-color="#0b131e"/></linearGradient><path id="runline" d="M15 278 C190 279 114 64 283 162 S405 295 506 52"/></defs>
<path d="M15 278L190 279M283 162L114 64M283 162L405 295" stroke="#626c82" stroke-dasharray="4 5"/><use href="#runline" fill="none" stroke="#78f8cc" stroke-width="3"/><use href="#runline" fill="none" stroke="#5de9bf" opacity=".14" stroke-width="12"/>
<g fill="#131724" stroke="#79f3cf" stroke-width="3"><circle cx="15" cy="278" r="8"/><circle cx="506" cy="52" r="8"/><circle cx="506" cy="52" r="17" opacity=".4"/></g><g fill="#ffa963"><circle cx="114" cy="64" r="5"/><circle cx="190" cy="279" r="5"/><circle cx="405" cy="295" r="5"/></g>
<g transform="translate(283 162) rotate(-25)"><circle r="145" fill="none" stroke="#677694" stroke-opacity=".5" stroke-dasharray="2 9"/><rect x="-76" y="-100" width="152" height="200" rx="22" fill="url(#deck)" stroke="#7e91a4" stroke-width="2"/>${wheels}
<rect x="-51" y="-80" width="102" height="160" rx="13" fill="#0e1822" stroke="#3a5265"/>
<path d="M-26 -46L0 -64L26 -46M-26 -32L0 -50L26 -32" stroke="#62edbf" fill="none" stroke-width="6"/>
<rect x="-31" y="-13" width="62" height="53" rx="8" fill="#163630" stroke="#63ecbf"/><path d="M-16 25Q-15 -7 0 13T16 2" stroke="#62edbf" fill="none" stroke-width="4"/>
<g fill="#87a2b6"><circle cx="-40" cy="-68" r="3"/><circle cx="40" cy="-68" r="3"/><circle cx="-40" cy="68" r="3"/><circle cx="40" cy="68" r="3"/></g><rect x="-17" y="58" width="34" height="4" rx="2" fill="#62edbf"/></g></svg>`;
}
const brandLink = document.querySelector("#editor .brand").outerHTML;
const topBar = `<div class="topBar">${brandLink}<div><a href="#start">Guide</a><a href="#live">Live readings</a><a href="#studio">Visualizer ↗</a><a href="#autotune">AutoTune</a><a class="repo" href="${repoUrl}" target="_blank" rel="noopener">GitHub ↗</a></div></div>`;
function homeView() {
  return (
    topBar +
    `<div class="landing"><div class="hero"><div><small>MEGA 2560 &nbsp; / &nbsp; MECANUM</small><h1>RoboPath<span> Studio</span></h1>
 <p>Connect your robot, tune its movement and draw the path you want it to follow.</p>
 <div class="guideBtns">${jump("start", "Start setup")}<a class="quiet" href="#studio">Try the simulator ↗</a></div></div>${robotArt()}</div>
 <div class="jumpCards">${[
   [
     "install",
     "download",
     "Installation",
     "Get the library and upload one Arduino sketch.",
   ],
   [
     "live",
     "Telemetry",
     "Live readings",
     "See encoder ticks, distance and heading over USB.",
   ],
   [
     "autotune",
     "Tuning",
     "AutoTune",
     "Work through drivetrain, localization and braking.",
   ],
   [
     "studio",
     "Paths",
     "Path visualizer",
     "Draw a route, play it back and export Arduino code.",
   ],
   [
     "constants",
     "Code",
     "Robot settings",
     "Check your measurements and save the project.",
   ],
   [
     "help",
     "Guide",
     "Troubleshooting",
     "Fix port, wiring and measurement problems.",
   ],
 ]
   .map(
     ([id, key, title, desc]) =>
       `<a href="#${id}"><div><i>${icon(key)}</i><b>${title}</b><span>↗</span></div><p>${desc}</p></a>`,
   )
   .join("")}</div>
 <div class="bottomLine">TITAN ROBOTICS &nbsp; / &nbsp; ROBOCON 2027 <a href="${repoUrl}">Source code ↗</a></div></div>`
  );
}
function guideView(index) {
  const [key, title, group, body] = chapters[index];
  let previous = "";
  const menu = chapters
    .map(([id, name, section]) => {
      const label =
        previous === section ? "" : "<small>" + section + "</small>";
      previous = section;
      return (
        label +
        '<a href="#' +
        id +
        '" ' +
        (key === id ? 'aria-current="page"' : "") +
        ">" +
        name +
        "</a>"
      );
    })
    .join("");
  const pager = (n, dir) =>
    chapters[n]
      ? '<a href="#' +
        chapters[n][0] +
        '"><small>' +
        dir +
        "</small>" +
        chapters[n][1] +
        "</a>"
      : jump("home", "Home");
  $("portal").innerHTML =
    topBar +
    `<div class="docs"><div class="docRail"><input id="findPage" type="search" placeholder="Search guide     Ctrl K" aria-label="Search guide"><div class="docLinks">${menu}</div><div id="noMatch" hidden>No matching pages</div></div>
 <article><small>${group} &nbsp; / &nbsp; ${String(index + 1).padStart(2, "0")}</small><h1>${title}</h1><div id="guideError" role="alert"></div>${key === "live" ? liveView() : key === "constants" ? constantsView() : body}
 <div class="pager">${pager(index - 1, "← Previous")}${pager(index + 1, "Next →")}</div></article></div>`;
  $("findPage").oninput = () => {
    const q = $("findPage").value.trim().toLowerCase();
    let hits = 0;
    document.querySelectorAll(".docLinks a").forEach((a, i) => {
      const page = chapters[i];
      const match = (
        page
          .slice(1)
          .join(" ")
          .replace(/<[^>]+>/g, " ") +
        (page[0] === "live"
          ? " usb counts encoder heading readings"
          : page[0] === "constants"
            ? " rpm dimensions offsets diameter"
            : "")
      )
        .toLowerCase()
        .includes(q);
      a.toggleAttribute("hidden", !match);
      if (match) hits++;
    });
    document
      .querySelectorAll(".docLinks small")
      .forEach((el) => el.toggleAttribute("hidden", !!q));
    $("noMatch").hidden = !!hits;
  };
  $("findPage").onkeydown = (e) => {
    if (e.key === "Enter")
      $("portal").querySelector(".docLinks a:not([hidden])")?.click();
  };
  if ($("sketchDown"))
    bind("sketchDown", () => {
      try {
        download("ChassisTune.ino", generate(c, true));
      } catch (e) {
        warn(e);
      }
    });
  if (key === "live") liveControls();
  if (key === "constants") {
    bind("saveProfile", () => $("save").click());
    bind("restoreTitan", () => {
      if (port || socket)
        return warn("Disconnect USB or relay before changing the project.");
      if (confirm("Replace the current project with the Titan 24 V example?")) {
        change(() => {
          c = structuredClone(titan);
          cursor = selected = 0;
        });
        guideView(index);
      }
    });
  }
  if (matchMedia("(max-width:840px)").matches)
    $("portal")
      .querySelector("[aria-current]")
      .scrollIntoView({ inline: "center", block: "nearest" });
}
function navigateStudio() {
  if (tab === "AutoTune") {
    waiting = false;
    shown = "";
    capture = [];
    testMode = stage === 2 ? 5 : 1;
  }
  const id = location.hash.slice(1),
    tool = ["drive-tools", "loc-tools", "brake-tools"].indexOf(id),
    editor = id === "studio" || tool >= 0;
  cancelTrial();
  playing = false;
  mark = null;
  $("editor").hidden = !editor;
  $("portal").hidden = editor;
  $("portal").innerHTML = "";
  const index = chapters.findIndex(([k]) => k === id);
  document.title =
    (editor
      ? "Visualizer"
      : index < 0
        ? "Titan Robotics"
        : chapters[index][1]) + " · RoboPath Studio";
  if (id === "autotune") {
    if (!verifiedBoard()) autoNote = "";
    tab = "AutoTune";
    document.title = "AutoTune · RoboPath";
    autoPage();
  } else if (editor) {
    tab = tool < 0 ? "Paths" : "Tuning";
    if (tool >= 0) {
      stage = tool;
      testMode = tool === 2 ? 5 : 1;
      capture = [];
      shown = "";
    }
    render();
    $("panel").scrollTop = 0;
  } else {
    tab = "Guide";
    if (index < 0) $("portal").innerHTML = homeView();
    else guideView(index);
  }
  window.scrollTo(0, 0);
  if (tool >= 0 && matchMedia("(max-width:840px)").matches)
    $("panel").scrollIntoView({ block: "start" });
}
window.addEventListener("keydown", (e) => {
  if (
    (e.ctrlKey || e.metaKey) &&
    e.key.toLowerCase() === "k" &&
    $("findPage")
  ) {
    e.preventDefault();
    $("findPage").focus();
  }
});
window.addEventListener("hashchange", navigateStudio);
navigateStudio();
