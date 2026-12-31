### bb1d615 Pin nine upstream snapshots and map FTC boundaries
A	.gitignore
A	PROJECT_STATUS.md
A	THIRD_PARTY_NOTICES.md
A	docs/research/ALGORITHM_MAPPING.md
A	docs/research/ARDUINO_PORTING_STRATEGY.md
A	docs/research/FTC_DEPENDENCY_ANALYSIS.md
A	docs/research/PEDRO_PATHING_ANALYSIS.md
A	docs/research/UPSTREAM_REFERENCES.md
A	docs/research/inventory.tsv
A	references/fetch.sh

### 7b37cfe Implement bounded Mega primitives and safety state
A	firmware/Arduino/RoboPath/keywords.txt
A	firmware/Arduino/RoboPath/library.properties
A	firmware/Arduino/RoboPath/src/core/Base.h
A	scripts/test.sh
A	tests/base.cpp

### ca16493 Solve generalized three and four wheel transforms with pin checks
A	firmware/Arduino/RoboPath/src/drivetrain/Drive.h
A	tests/drive.cpp

### 3c8e2e8 Integrate body twists, offset tracking pods and IMU samples
A	firmware/Arduino/RoboPath/src/localization/Odometry.h
A	tests/local.cpp

### 8824325 Add feedback, motion profiles, characterization and checked EEPROM records
A	firmware/Arduino/RoboPath/src/control/Control.h
A	firmware/Arduino/RoboPath/src/storage/Tuning.h
A	tests/control.cpp

### 1a2237e Run bounded path chains, manual override and simulated fault scenarios
A	firmware/Arduino/RoboPath/examples/Basic/Basic.ino
A	firmware/Arduino/RoboPath/src/RoboPath.h
M	firmware/Arduino/RoboPath/src/core/Base.h
A	firmware/Arduino/RoboPath/src/pathing/Path.h
A	tests/path.cpp
A	tests/simulation.cpp

### 1a2c835 Bound mechanism sequences and frame telemetry with CRC and timeout
A	firmware/Arduino/RoboPath/src/communication/Frame.h
A	firmware/Arduino/RoboPath/src/communication/Link.h
A	firmware/Arduino/RoboPath/src/mechanisms/Sequence.h
A	tests/link.cpp

### 7200ca2 Provide 25 Mega examples, build script and ESP32 bridge
M	firmware/Arduino/RoboPath/examples/Basic/Basic.ino
A	firmware/Arduino/RoboPath/examples/Bezier/Bezier.ino
A	firmware/Arduino/RoboPath/examples/Chain/Chain.ino
A	firmware/Arduino/RoboPath/examples/Characterization/Characterization.ino
A	firmware/Arduino/RoboPath/examples/Coordinate/Coordinate.ino
A	firmware/Arduino/RoboPath/examples/DriveOdometry/DriveOdometry.ino
A	firmware/Arduino/RoboPath/examples/EEPROMConfig/EEPROMConfig.ino
A	firmware/Arduino/RoboPath/examples/ESP32UART/ESP32UART.ino
A	firmware/Arduino/RoboPath/examples/EmergencyStop/EmergencyStop.ino
A	firmware/Arduino/RoboPath/examples/Encoder/Encoder.ino
A	firmware/Arduino/RoboPath/examples/FieldCentric/FieldCentric.ino
A	firmware/Arduino/RoboPath/examples/FourOmni/FourOmni.ino
A	firmware/Arduino/RoboPath/examples/Heading/Heading.ino
A	firmware/Arduino/RoboPath/examples/IMUCalibration/IMUCalibration.ino
A	firmware/Arduino/RoboPath/examples/Mecanum/Mecanum.ino
A	firmware/Arduino/RoboPath/examples/Mechanism/Mechanism.ino
A	firmware/Arduino/RoboPath/examples/MotorTest/MotorTest.ino
A	firmware/Arduino/RoboPath/examples/PIDTuning/PIDTuning.ino
A	firmware/Arduino/RoboPath/examples/RPM/RPM.ino
A	firmware/Arduino/RoboPath/examples/RoboCon/RoboCon.ino
A	firmware/Arduino/RoboPath/examples/Telemetry/Telemetry.ino
A	firmware/Arduino/RoboPath/examples/ThreeOmni/ThreeOmni.ino
A	firmware/Arduino/RoboPath/examples/ThreePods/ThreePods.ino
A	firmware/Arduino/RoboPath/examples/TwoPods/TwoPods.ino
A	firmware/Arduino/RoboPath/examples/VelocityPID/VelocityPID.ino
A	firmware/ESP32/platformio.ini
A	firmware/ESP32/src/main.cpp
A	scripts/mega.sh

### bf7f7f0 Build offline Studio editor, differential motion preview and tested sketch generator
M	firmware/Arduino/RoboPath/examples/Characterization/Characterization.ino
M	firmware/Arduino/RoboPath/examples/MotorTest/MotorTest.ino
M	firmware/Arduino/RoboPath/examples/VelocityPID/VelocityPID.ino
M	firmware/ESP32/platformio.ini
A	studio/build.cjs
A	studio/eslint.config.mjs
A	studio/generated/StudioRun/StudioRun.ino
A	studio/package-lock.json
A	studio/package.json
A	studio/smoke.py
A	studio/src/index.html
A	studio/src/model.js
A	studio/src/style.css
A	studio/src/ui.js

### 849996c Harden sensor and pin validation, add restricted WebSocket relay and bench checklist
M	.gitignore
A	firmware/Arduino/RoboPath/LICENSE
A	firmware/Arduino/RoboPath/README.md
A	firmware/Arduino/RoboPath/THIRD_PARTY_NOTICES.md
A	firmware/Arduino/RoboPath/WIRING.md
M	firmware/Arduino/RoboPath/src/RoboPath.h
M	firmware/Arduino/RoboPath/src/drivetrain/Drive.h
M	firmware/Arduino/RoboPath/src/mechanisms/Sequence.h
M	firmware/Arduino/RoboPath/src/pathing/Path.h
M	studio/src/model.js
M	studio/src/ui.js
A	tests/faults.cpp
A	tools/relay.py
A	tools/test_relay.py
