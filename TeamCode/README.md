# RoboPath Arduino IDE TeamCode Quickstart

This is a new C++ sketch workspace on top of the existing RoboPath library.
It is not Java, FTC, or Gradle. Works with the existing Mega 2560 + MD30C
backend and a three-wheel holonomic chassis. The current constants are
EXAMPLES, not calibrated robot values.

## Setup
1. With motor power disconnected, read docs/hardware/WIRING.md and docs/SOLO.md.
2. Install firmware/Arduino/RoboPath into Arduino sketchbook libraries/RoboPath,
   or package that library folder as ZIP and install from Arduino IDE.
3. Open TeamCode/TeamCode.ino in Arduino IDE. Tune.ino is compiled as a tab.
4. Select Board: Arduino Mega or Mega 2560, processor ATmega2560.
5. Verify compilation with motors unpowered. Match your pinout and measurements
   in Constants.h before using any movement command.
6. Connect normally-closed stop loop from D34 to GND. Use an INDEPENDENT
   motor power cutoff. Never bypass either safety mechanism.
7. Verify encoders and motor polarity with wheels secured before floor testing.
8. Open Serial Monitor at 115200 baud, No line ending, and send H.

## Programming workspace
TeamCode.ino: entry point and your competition program.
Constants.h: wheel geometry, motion limits, pins and four gain defaults.
RobotHardware.h: maps settings to existing RoboPath RobotConfig.
Paths.h: edit or replace example path chain with Studio-exported segments.
Tune.ino: 1 drivetrain; 2 localization; 3 foresight.

Select 1, 2 or 3 while disarmed. After checking safety send A to arm.
A separate F runs 10cm forward, L runs 10cm left and O turns 15 degrees.
G runs an example two-segment Bezier route. To use the demo path, place
the robot physically at (0,0,0), disarm, then Z to reset odometry.
X stops but stays armed; D disarms; ! latches emergency stop; R attempts
fault acknowledgement. USB Serial is FOR BENCH TESTING, not necessarily a
legal match-operation interface under the Solo rules.

Tuning prints live CSV at 5Hz: mode, pose, velocity, path progress, wheel
rates, fault code and scheduler overruns. It does NOT independently know
ground-truth motion. Measure real distance/angle, compare repeated trials,
then edit Constants.h and reflash. For the four supported gains, + and -
adjust wheel P, [ and ] heading, { and } position (disarmed only); W saves
and E loads EEPROM gain records. EEPROM does not store geometry.

Arduino CLI build from repository root:
arduino-cli compile -b arduino:avr:mega --library firmware/Arduino/RoboPath TeamCode

Limitations: no hardware validation yet, no IMU/pod fusion here, no
automated geometric calibration, no Due or ESP32 robot-control backend,
and no TB6612FNG driver implementation in this sketch.
