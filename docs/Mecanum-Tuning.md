# RoboPath 0.3.0 • Mecanum commissioning

Use a Mega 2560 with four PWM/DIR motor drivers, two perpendicular free tracking wheels and a flat MPU6050. Pose feedback corrects the path. There is no individual motor speed feedback. The example dimensions, 600 pulses per revolution, 50 mm pods, RPM, gains and zero offsets are placeholders.

## Get started with motor power isolated

Install RoboPath-0.3.0.zip in Arduino IDE using Sketch → Include Library → Add .ZIP Library. Select Arduino Mega or Mega 2560. Open RoboPath-Tuning.html in desktop Chrome or Edge. In a source checkout, run `cd studio && node build.cjs` and open dist/RoboPathStudio.html. Choose **Tuning**. Enter the measured drivetrain and localization settings before downloading ChassisTune.ino. Put it in a ChassisTune folder and upload. Close Serial Monitor and select **Connect USB** on the Mega port. The practice sketch uses 115200 baud.

| Connection | Mega pins |
|---|---|
| Front left, front right, rear left, rear right | PWM D5, D6, D7, D8 respectively |
| Same wheel order | DIR D22, D23, D24, D25 |
| Forward tracking wheel | A D2, B D26 |
| Side tracking wheel | A D3, B D27 |
| MPU6050, Z up | SDA D20, SCL D21, 0x68 or AD0 high 0x69 |
| Practice hold switch | D30 normally open to GND |
| Independent stop auxiliary contact | D34 normally closed to GND, opens on stop |

Check the actual breakout supply, signal levels, pull-ups and common reference before wiring. Use compatible level translation where needed. Provide a separate accessible hardwired motor power cutoff and test it before powered work. D34 only reports its state. Never rely on USB, software limits or odometry to stop a runaway chassis. Keep people outside the travel area and secure cables.

**After changing the profile or path**, save JSON, disconnect USB in Studio, export ChassisTune.ino again, upload with motor power isolated and reconnect. A profile mismatch blocks trials. Mark zero again for each measurement. Older JSON may select motor encoders. Verify **2 pods + MPU6050**.

## 1. Drivetrain

Measure axle spacing front to rear, track width and drive diameter in metres. Use a secured stand with every wheel clear. For each wheel, select its trial, check the area confirmation, click Prepare trial with D30 released, wait for Ready and hold D30 within 10 seconds. Release to abort. Keep Studio active. Verify the selected wheel would drive forward. Jog lasts up to 0.45 seconds at PWM 48. Correct motor inversion individually. Measure wheel RPM externally at the chosen cap before setting base RPM and multipliers. The jog verifies direction only.

## 2. Localization

1. Isolate motor power. Enter pod diameters in mm and A rising edges per full tracking wheel revolution. Verify positive forward, left and counterclockwise motion. Correct signs before calibrating.
2. Let the IMU settle. Mark zero, keep completely still for at least 5 seconds, then Apply stationary bias. Repeat after uploading. The gyro measures relative rotation and can drift.
3. Mark zero. Push exactly 1000 mm straight ahead without turning. Select Forward, Read USB, then Apply scale. Repeat separately for 1000 mm left and a measured 90° counterclockwise rotation. Use your actual distances if different. A reported 800 mm over 1000 mm multiplies scale by 1.25.
4. Mark zero, rotate 90° around the robot centre without translation and choose Fit rotation offsets. Forward pod Y is positive left of centre. Side pod X is positive ahead of centre. Upload and repeat in both directions. The reported centre should remain nearly stationary. Verify a measured square and compare its final pose to floor marks.

## 3. Foresight-style tuning and route

Clear a wide practice area. Run forward, strafe left and CCW separately using the same prepare and hold procedure. Each trial requests up to 0.18 m/s or 0.4 rad/s for up to 1.7 seconds. Wait for complete and another second of coast readings. Select Use last trial, check against video or tape, then Apply braking. Enter manual readings if needed. Use m/s and m for travel, rad/s and rad for yaw. The model uses stopping distance = speed × delay + speed² / (2 × deceleration). Repeat with the real load. Adjust feedforward and proportional gains manually in small steps, one at a time. Reduce gains if it oscillates.

Edit the route in Paths and inspect playback. Start with a short straight at low speed, then a turn and a curve. Upload the matching practice export. Align the robot centre and heading with the first pose. Choose Practice route. The practice limits are 0.35 m/s configured route speed, 6 m and 30 s. Release D30 immediately for unexpected motion. Compare the blue odometry trace and CSV against independent floor measurements. Record final forward, lateral and yaw errors over at least three repeats. Check battery and load effects before increasing speed.

The Solo StudioRun.ino export is separate. D30 becomes a local start event, not a hold switch. D31 opens to freeze, D32 resumes after restoration, and D34 remains stop feedback. No USB trial control. This is drive-only prototype firmware. Competition compliance, mechanisms and hardware safety remain unverified.
