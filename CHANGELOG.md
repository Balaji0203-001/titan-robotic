## 0.5.0

- Added a USB connection screen that checks the current two-pod sketch, device telemetry and profile before opening AutoTune.
- Added X/Y pod verification, bounded body and field controls, a six-second pose hold and endpoint checks under Testing.
- Updated the introduction, hardware workflow, protocol and USB browser tests. Install 0.5.0 and generate a fresh practice sketch.

## 0.4.0

- Guided chassis AutoTune with live charts, measured scales, repeated controlled coast trials, proposed gains and explicit review.
- Correct optical feedforward, attach interrupts once, add startup gyro calibration and report Solo faults via D13.
- TeamCode calibration constants, restored EEPROM gains and mode-independent fault reporting.
- Reinstall the 0.4.0 library and upload a newly generated ChassisTune. The USB profile identifier has changed.

## 0.3.1

- Default to two 400 PPR tracking encoders with paired rising interrupts on D3/D2 and D19/D18. Older Studio projects retain their legacy mode.
- TeamCode now uses four mecanum motors and an MPU6050. Encoder and TwoPods are passive checks.

## 0.3.0

- Added mecanum tuning, dual-pod localization, MPU6050 yaw, practice USB logs and braking calibration.
- Recover missed curve joins and check the generated route in CI.

# 0.2.0 · Solo 2027
V1.1 arena, both teams, TR and BR presets, numerical waypoints, sampled footprint checks, offline rules, scoring and local Mega inputs. See docs/SOLO.md.

# 0.1.0 · 2027-01-01
Initial experimental release. Includes Mega navigation, 25 examples, ESP32 bridge, Studio route editor, communication tests, simulation checks and measured compile sizes. No physical validation.
