# RoboPath Arduino IDE TeamCode Quickstart

This is a new C++ sketch workspace on top of the existing RoboPath library.
It is not Java, FTC, or Gradle. Works with the existing Mega 2560 + MD30C
backend and four-wheel mecanum, two optical tracking wheels and MPU6050. The current constants are
EXAMPLES, not calibrated robot values.

## Optical encoder quick check · Mega 2560

Disconnect motor power. In Arduino IDE install RoboPath 0.5.0 and open **File → Examples → RoboPath → Encoder**. Select Mega 2560, upload, then open Serial Monitor at **115200 baud**. No IMU is required for this test.

| Tracking wheel | White A | Green B |
|---|---|---|
| Forward | D3 | D2 |
| Left / sideways | D19 | D18 |

Both inputs use pull-ups. Verify power, signal voltage and wire colours against your specific encoder label. Reserve D18/D19 for the encoder and leave Serial1 disabled. The MPU6050 uses D20/D21. The two encoders measure free tracking wheels, not motor RPM.

1. Send Z with both wheels stationary. Rotate only the forward shaft one complete turn. Expect approximately +800 or −800 in the first column and zero in the second. Return to the mark in reverse and check that the count returns near zero. Repeat with the left wheel using the second column.
2. The decoder counts A rising and B rising, so 400 pulses per channel give 800 ticks per direct shaft revolution. Enter **400** for PPR. If the wheel is geared, account for shaft turns per wheel revolution. A 60 mm direct-drive tracking wheel should report about 188.5 mm per revolution.
3. In **Tuning → Localization**, choose **2 pods + MPU6050** and **Optical ×2**. Older JSON files default to Legacy ×1. Change both PPR fields to 400 and enter the actual pod diameters. Export and upload ChassisTune again. Close Serial Monitor before connecting USB.
4. Push the robot forward and then left separately. If the reported travel is negative, use Reverse forward or Reverse left in Studio, or the corresponding REVERSE setting in TeamCode. Raw ticks remain uncorrected. If the wrong column moves, check the wheel assignments. Stop and investigate intermittent or missing counts before powered tests.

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
Constants.h: wheel geometry, motion limits, pins and pose gain defaults.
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

Tuning prints live CSV at 5Hz: mode, pose, velocity, path progress, raw forward and left
ticks, fault code and scheduler overruns. It does NOT independently know
ground-truth motion. Measure real distance/angle, compare repeated trials,
then edit Constants.h and reflash. Use [ and ] for heading and { and } for position while disarmed. W saves
and E reloads EEPROM gain records. Valid saved gains override defaults on boot. EEPROM does not store geometry or the calibration profile. Mode 0 also reports fault changes.

Keep still for two seconds at boot. A nonzero GYRO_BIAS_DPS overrides automatic stationary calibration. After reviewing AutoTune results, enter the scale, feedforward and braking fields of the same names in Constants.h. Use reactionDelay for delay and HEADING_GAIN for heading. Studio exports ChassisTune with applied settings directly. TeamCode uses its own Constants.h and ASCII commands.

Arduino CLI build from repository root:
arduino-cli compile -b arduino:avr:mega --library firmware/Arduino/RoboPath TeamCode

Limitations: no hardware validation yet, no IMU/pod fusion here, no
automated geometric calibration, no Due or ESP32 robot-control backend,
and no TB6612FNG driver implementation in this sketch.
