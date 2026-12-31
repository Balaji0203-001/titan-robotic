# RoboPath 0.3.0

See [Mecanum tuning](docs/Mecanum-Tuning.md). The generated two-pod example is covered by tools/replay.py with simulated gyro, ideal wheel response with lag and quantized tracking counts. Bench and tracking tests cover trial gating and sensor handling. Browser tests use synthetic packets. No physical robot was connected. The following measurements are historical.

# Solo 2027 · RoboPath 0.2.0 verification

Based on the supplied October 2026 Rulebook V1.1, Redline V1.1 and Appendix V1.1. See docs/SOLO.md for the drawing register, conventions, limits, wiring and restrictions. STATUS-0.1.md records the older bench version only.

## Checks passed

- All nine C++ host test programs, including Solo start-release gating, freeze/resume sequencing, rollover and 180-second expiry.
- Studio production build, JavaScript type check, ESLint and Node assertions. These cover the drawing counts, both team examples, invalid envelopes, blocked paths, transfer and layer scoring, neutral faces, permanent mandate and disabled retry budget.
- Headless Chromium exercised rule search, team mirroring, score editing, mission eligibility, path drag, undo/redo, segment changes, playback, navigation, download and mobile width.
- All 25 legacy examples and four generated Solo sketches built with Arduino CLI and arduino:avr:mega. The packaged ZIP also installed in an isolated sketchbook and compiled StudioRun without an explicit library path. No ESP32 firmware changes in this iteration.

## Limitations

All measurements below are compiler reports. No robot was connected. No sustained ISR rate, stack watermark, mechanical accuracy, hardwired cutoff, RF receiver, match timing or real actuator freeze was verified. Studio screens nominal geometry and two sampled paths. It cannot certify legal play. Dynamic loads, full extensions, official calls, real traction and elevation transitions require further work. Climbing and object manipulation are not provided. Score entries are manual. No later event updates were checked. The supplied PDFs control over extracted text.

## Build sizes

| Target | Flash bytes | Static SRAM bytes |
|---|---:|---:|
|Basic|29786|1936|
|Bezier|28972|1936|
|Blue.ino|28752|2476|
|Builder.ino|27978|2476|
|Chain|29838|1936|
|Characterization|8290|422|
|Coordinate|29634|1936|
|DriveOdometry|28246|1958|
|EEPROMConfig|27978|1936|
|ESP32UART|31204|2216|
|EmergencyStop|29846|1936|
|Encoder|4636|328|
|FieldCentric|27836|1936|
|FourOmni|29846|1936|
|Heading|29740|1936|
|IMUCalibration|6978|453|
|Mecanum|29834|1936|
|Mechanism|31024|2233|
|MotorTest|8038|420|
|PIDTuning|30806|1958|
|RPM|6408|356|
|Retry.ino|27644|2476|
|RoboCon|31260|2233|
|StudioRun.ino|28736|2476|
|Telemetry|28130|2059|
|ThreeOmni|29846|1936|
|ThreePods|8150|392|
|TwoPods|9884|506|
|VelocityPID|8758|420|

## Input SHA-256 fingerprints

- ABU_Robocon_2027_Appendix_V1.1-1.pdf 2dfdbb57d43611a56cde31b11ddd7be6af0f5f56952a65c9990d86e8142e4414
- ABU_Robocon_2027_Rulebook_V1.1-1.pdf 3fb22ecea1ac7216d63cb9043707a2d61d1d1213cd2d59641bd2386f63fefe14
- ABU_Robocon_2027_Rulebook_V1.1_Redline-1.pdf 8094c0f0516f10d721235d74500e29160c865f731b425f982b3770efe4002f72
