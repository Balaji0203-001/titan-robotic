# Titan chassis guide

RoboPath 0.5.0 for Arduino Mega 2560

[Install](https://balaji0203-001.github.io/titan-robotic/#install) | [Open AutoTune](https://balaji0203-001.github.io/titan-robotic/#autotune) | [Visualizer](https://balaji0203-001.github.io/titan-robotic/#studio)

Start with motor power disconnected. Your first goal is to push the chassis by hand and verify its position on the screen. The software has been tested with simulated readings. Your robot still needs physical validation.

## 1. Check the hardware

This profile uses four 100 mm mecanum wheels. The front and rear axle centres are 500 mm apart. The left and right wheel centres are 400 mm apart. The 700 RPM rating at 24 V gives an estimate only. Measure wheel speed under load before raising the power cap.

X pod measures forward travel. Its 60 mm wheel sits 300 mm left of centre. Connect white A to D3 and green B to D2.

Y pod measures travel to the left. Its 60 mm wheel sits 200 mm ahead of centre. Connect white A to D19 and green B to D18. Leave Serial1 unused.

MPU6050 uses SDA D20 and SCL D21. Mount it flat with Z up. Check the module supply, logic levels and address. The preset uses 0x68.

Motor PWM / DIR pairs are front left 5/22, front right 6/23, rear left 7/24 and rear right 8/25. Check them against your wiring before powering the drivers.

D30 is a normally open local hold switch to ground. D34 is normally closed feedback to ground from the independent power cutoff. Test the cutoff before powered work. Never bridge D34. Passive tests work with D34 open.

## 2. Install and connect

Open Installation in desktop Chrome or Edge. In Arduino IDE use Sketch → Include Library → Add .ZIP Library. Install RoboPath-0.5.0.zip, replacing any older installation. Select Arduino Mega 2560 and the correct USB port.

Download ChassisTune.ino from the same project. Open it, allow Arduino IDE to make its folder and upload. Close Serial Monitor and Serial Plotter. USB uses binary packets at 115200 baud.

Open AutoTune and select Connect USB. Choose the Mega. Keep still for at least two seconds for gyro calibration. A matching data stream opens the dashboard. If it disconnects, the controls lock again.

## 3. Verify the encoders by hand

In Testing → X / Y pods, mark zero. Push forward exactly 1,000 mm along a tape line. Stop and select Check X. Mark zero again. Move 1,000 mm left without turning and select Check Y.

With 400 PPR and two rising edges per cycle, expect 800 ticks per turn, about 188.5 mm per turn and about 4,244 ticks per metre before scaling. Raw tick signs depend on mounting. Corrected forward and left travel should be positive.

The first check allows 20 mm along and across the line, 2° of yaw and 30 mm of pre-compensation pod error. If the wrong pod moves, check the pairs. If direction is reversed, use the reverse setting in advanced localization. Re-upload after changing settings.

## 4. Tune the chassis

Drivetrain. Secure the chassis on a stand with every wheel clear. Confirm the area is clear. Release D30, select Prepare jog, wait for Ready and hold D30. Only the selected wheel should turn forward. Release D30 to abort. Check each wheel separately. The two tracking pods cannot measure individual motor RPM.

Localization. Disconnect motor power. Mark zero and push 1 m forward, then calculate scale. Repeat separately for 1 m left and a 90° counterclockwise turn. Keep the centre fixed for the turn. Apply these changes before braking trials.

Constants. Review each proposal while connected and idle. Release D30, save the CSV and choose Apply changes. Save the project JSON. A changed profile locks tuning. Disconnect USB, download the updated ChassisTune.ino, upload, reconnect and repeat the measurement. Reload saved projects through Visualizer → Open before connecting.

Foresight. Clear a practice area and verify the stop. Test forward, left and turn independently. Each axis uses 60%, 80% and 100% of a capped test command. Prepare and hold D30 separately for each run. Let it coast for at least 1.2 seconds. Return to the start between runs. Review the proposed braking, feedforward and heading values. Repeat inconsistent runs. Apply and upload again.

## 5. Test the results

Robot oriented. Keep clear of the wheels. Prepare drive, wait for Ready and hold D30. While Running, hold W for forward, S for reverse, A for left, D for right, Q for left turn or E for right turn. On-screen buttons work too. Release the key to stop. Release D30 to end the trial.

Field oriented. Mark the starting forward line. Turn left with Q, release, then hold W. The chassis should move parallel to the original line. In robot-oriented mode W follows the new nose direction. Each trial resets the field reference. Limits are 12 seconds, 600 mm of cumulative travel or 120° from the start.

Hold position. Mark a point 50 mm forward and a heading 5° left. Prepare hold and hold D30. The robot moves toward that pose and holds for the rest of a six-second test. Keep clear. Do not push it. The dashboard checks the worst estimated error in the final second against 15 mm and 2°. Verify the actual position with the floor marks. A stationary robot that never reaches the target should fail.

Path. Open the Visualizer, start with the Titan 200 mm line, play the simulation and save your JSON. Upload the matching ChassisTune sketch. In Testing → Path align the robot with the start pose. Run three times and compare final errors to floor marks. Save CSV before disconnecting.

## 6. Choose the right program

ChassisTune.ino runs USB practice and testing. TeamCode is a separate sketch for your own routines. Put dimensions, signs and calibration in Constants.h and edit Paths.h for your path. Valid EEPROM gains override the default gains on startup. TeamCode uses text commands and does not open AutoTune.

StudioRun.ino is the independent route export. In Solo mode D30 becomes a start input. Review the physical start, freeze and stop wiring before use. A complete competition freeze receiver and all-mechanism cutoff are outside this chassis setup.

## Troubleshooting

No USB port. Use a data cable, close other programs using the port and reconnect. A browser tab losing focus can stop a trial. Keep the dashboard visible and repeat from rest.

Profile mismatch. Load the saved JSON or upload a fresh ChassisTune from the open project. Check the installed version. Fault 8 calls for an MPU6050 and encoder check with the motor supply isolated.

Unexpected movement or oscillation. Release D30 and operate the independent cutoff. Recheck wheel order, signs, tracking scales and gyro stability. Restore your last verified project before another powered test.

## Trial log

Record the date, floor, load, battery voltage and project filename. For each run record the target, USB reading, independent tape or angle reading, error and any oscillation. Keep one CSV per setup and label every change.
