# RoboPath 0.1.0 · Development and verification report

1 January 2027 · Experimental implementation. No board was flashed, motor energized or robot physically tested. The library ZIP installed in an isolated Arduino CLI sketchbook. The generated StudioRun sketch compiled from that installation. The autonomous controller runs on the Mega without a laptop once locally started.

## Phase tracker

Paths under firmware/Arduino/RoboPath/src are abbreviated. Each row identifies the main new or changed files, verification and next work. See docs/architecture/CHANGES.md for exact file changes. Phase memory figures are consolidated by final executable below. No separate intermediate board memory measurements were taken.

| Phase | Implementation and evidence | Remaining work |
|---|---|---|
|0|docs/research and references/fetch.sh. Indexed 1,035 files from nine pinned checkouts. Inspected selected upstream source, manifests and notices.|Complete manual source and license review including historical forks.|
|1|core/Base.h, library.properties. Host base tests passed for counts, safety, timing wrap and drive ramp.|Measure ISR capacity, add external counters and independent watchdog integration.|
|2|drivetrain/Drive.h. All three geometries passed host round trips, saturation and singularity checks.|Bench-test axes, timer reservations and conditioning.|
|3|localization/Odometry.h, RoboPath.h. Host pod, fusion and stale callback tests passed. MPU6050 sketch compiled.|Calibrate on hardware. Add BNO055, BNO085/086 and MPU9250 adapters. Validate combined pod and drive wiring.|
|4|control/Control.h and RoboPath.h. PID, feedforward, pose and heading simulations passed.|Close motor loop against measured plant. Integrate calibrated voltage sensing and independent chassis velocity loops.|
|5|storage/Tuning.h and examples. Fit, step, CRC and invalid record tests passed. EEPROM code compiled.|Read back on device. Add bounded supervised automatic tuning and repeatability reports.|
|6|pathing/Path.h and RoboPath.h. Curve math, shapes, joins, callback infrastructure, pause, timeout and completion implemented. Host path and simulation tests passed.|Test callback reentrancy, sharp geometry and actual braking. No ESP-assisted follower, full Foresight replication, GVF, jerk profile or explicit centripetal feedforward.|
|7|mechanisms/Sequence.h. Twelve actions, moves, waits, outputs and contact timeout. Stop cleanup tested.|Add parallel groups, servo-specific limits, positional triggers and independent feedback interlocks.|
|8|communication, firmware/ESP32 and tools/relay.py. CRC tests, loopback relay and both firmware builds passed.|Test UART and Wi-Fi electrically. Add identification, path/config transfer, complete sensors, heartbeat and retry handling. No Bluetooth or PS4.|
|9|studio/src, build.cjs, smoke.py and generated/StudioRun. Build, model assertions, lint and TypeScript JS checking passed. Headless Chromium passed drag, undo/redo, editing, playback, navigation, download and mobile width checks.|Add graphical mechanism builder, custom pins/axes/pods, obstacle regions, zoom, live diagnostic plots, actual motor testing controls and full sensor physics. No physical serial test.|
|10|scripts, tests, docs and packages. 25 examples plus generated sketch compiled. ZIP install tested. Git milestones retained.|CI workflow authored but not run remotely. Validate hardware and timing before release.|

## Acceptance traceability

| Criteria | Evidence | Assessment |
|---|---|---|
|1–2|Isolated library install and Mega builds below|Verified by CLI. IDE UI untested.|
|3–5|Drive tests, MotorTest and geometry configuration|Host tested, AVR compiled. No MD30C bench test.|
|6|Encoder, RPM, Counter and Scale|×1 and ×2 Mega binding. ×4 standalone decoder only. Orange electrical variant unverified.|
|7–8|DriveOdometry, TwoPods, ThreePods, IMUCalibration|Compiled. MPU6050 Z gyro only. Pods require separate counters for concurrent use.|
|9–12|VelocityPID, Heading, Coordinate, Bezier, Chain, Mechanism, RoboCon|AVR compiled with selected simulation coverage. Real motor control and accuracy pending.|
|13|EEPROMConfig, Record, Studio JSON|Host integrity check and compilation. Stores gains only on Mega.|
|14–16|ESP32UART, Telemetry, USB and Wi-Fi bridges|Build and synthetic transport checks. End-to-end connection to real device pending.|
|17–18|Studio image import and SVG paths|Implemented. Path drag verified. Image registration and collision clearance require manual checks.|
|19|StudioRun.ino default two-cubic project|Compiled on Mega. Unbounded combinations of edits not tested.|
|20|base, faults, link, simulation|Selected software transitions tested. No safety certification or hardware E-stop test.|
|21–23|Memory table, notices, inventory and this report|Documented within the limits above.|

## Verification record

Eight C++11 host executables passed with warnings treated as errors and undefined-behavior sanitizer. Simulated ideal wheel tracking included straight, lateral, diagonal, square, rotation, heading during translation, quadratic and four-cubic circular chains with small deterministic noise. Failure cases included stalled counts, stale localization, manual disconnect, invalid input, schedule overrun and path timeout. These tests do not establish motor stability. The fitted feedforward and PID primitives are individually tested. The browser simulator does not execute Mega code.

Build fixes included an Arduino radians macro collision, ESP32 Wi-Fi define quoting, Studio syntax and animation timing. An automatic approval check rejected build-tool telemetry during the Wi-Fi attempt. The final Wi-Fi build ran with PlatformIO telemetry disabled. No unresolved compilation errors in the listed targets.

PlatformIO espressif32 6.9.0, esp32dev, Arduino framework. USB bridge used 267,245 flash and 21,584 RAM bytes. Wi-Fi build with dummy defines used 744,917 flash and 44,920 RAM bytes. Transport test used a simulated device and loopback sockets.

## Arduino memory in bytes

Arduino CLI 1.3.1, arduino:avr 1.8.8, FQBN arduino:avr:mega. Remaining SRAM is 8192 less static usage. Stack, interrupt nesting, runtime high-water marks, flash bootloader differences and loop timing require measurement on the board.

| Sketch | Flash | Static SRAM | Remaining SRAM |
|---|---:|---:|---:|
|Basic|29,786|1,936|6,256|
|Bezier|28,972|1,936|6,256|
|Chain|29,838|1,936|6,256|
|Characterization|8,290|422|7,770|
|Coordinate|29,634|1,936|6,256|
|DriveOdometry|28,246|1,958|6,234|
|EEPROMConfig|27,978|1,936|6,256|
|ESP32UART|31,204|2,216|5,976|
|EmergencyStop|29,846|1,936|6,256|
|Encoder|4,636|328|7,864|
|FieldCentric|27,836|1,936|6,256|
|FourOmni|29,846|1,936|6,256|
|Heading|29,740|1,936|6,256|
|IMUCalibration|6,978|453|7,739|
|Mecanum|29,834|1,936|6,256|
|Mechanism|31,024|2,233|5,959|
|MotorTest|8,038|420|7,772|
|PIDTuning|30,806|1,958|6,234|
|RPM|6,408|356|7,836|
|RoboCon|31,260|2,233|5,959|
|StudioRun|31,006|2,922|5,270|
|Telemetry|28,130|2,059|6,133|
|ThreeOmni|29,846|1,936|6,256|
|ThreePods|8,150|392|7,800|
|TwoPods|9,884|506|7,686|
|VelocityPID|8,758|420|7,772|

## Continuation plan

1. On a de-energized chassis inventory driver revisions, encoder electrical types, wheel axes, effective CPR and MCU pin assignments. Capture reference pulses and logic-level traces. Resolve conflicts before mounting pods.
2. Qualify the 100 Hz loop under full encoder load, with simultaneous UART and I²C. Measure deadlines and stack watermark. Choose external counters if pulse loss occurs. Add an independent watchdog and verify reset outputs.
3. After hardware authorization test a single constrained motor, reversal, E-stop and jam handling. Record voltage, RPM and step responses. Fit gains on measured data, then validate motion and pose on an enclosed field. Save raw traces and repeat across payloads.
4. Add protocol capability negotiation and disarmed configuration staging before extending Studio hardware controls. Verify rejection of bad CRC, sequence replay, stale sensors and disconnected operators. Expand browser integration with recorded packets.
5. Implement pending modules phase by phase, rerun the verification matrix and require hardware sign-off before claiming competition readiness.
