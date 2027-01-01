# RoboPath 0.5.0 • Mecanum commissioning

Use a Mega 2560 with four PWM/DIR motor drivers, two perpendicular free tracking wheels and a flat MPU6050. Pose feedback corrects the path. There is no individual motor speed feedback. The Titan preset uses 60 mm pods, a forward wheel 300 mm left of centre and a sideways wheel 200 mm ahead. Verify signs, envelope, speed and gains.

## Get started with motor power isolated

Install RoboPath-0.5.0.zip in Arduino IDE using Sketch → Include Library → Add .ZIP Library. Select Arduino Mega or Mega 2560. Open index.html in desktop Chrome or Edge. In a source checkout, run `cd studio && node build.cjs` and open dist/RoboPathStudio.html. Choose **AutoTune**. Enter the measured drivetrain and localization settings before downloading ChassisTune.ino. Put it in a ChassisTune folder and upload. Close Serial Monitor and select **Connect USB** on the Mega port. The practice sketch uses 115200 baud.

| Connection | Mega pins |
|---|---|
| Front left, front right, rear left, rear right | PWM D5, D6, D7, D8 respectively |
| Same wheel order | DIR D22, D23, D24, D25 |
| Forward tracking wheel | White A D3, green B D2 |
| Side tracking wheel | White A D19, green B D18 |
| MPU6050, Z up | SDA D20, SCL D21, 0x68 or AD0 high 0x69 |
| Practice hold switch | D30 normally open to GND |
| Independent stop auxiliary contact | D34 normally closed to GND, opens on stop |

Check the actual breakout supply, signal levels, pull-ups and common reference before wiring. Use compatible level translation where needed. Provide a separate accessible hardwired motor power cutoff and test it before powered work. D34 only reports its state. Never rely on USB, software limits or odometry to stop a runaway chassis. Keep people outside the travel area and secure cables.

**After changing the profile or path**, save JSON, disconnect USB in Studio, export ChassisTune.ino again, upload with motor power isolated and reconnect. A profile mismatch blocks trials. Mark zero again for each measurement. Older JSON may select motor encoders. Verify **2 pods + MPU6050**.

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

## Guided AutoTune

1. Connect only after uploading 0.5.0 ChassisTune. Keep still during each boot. At zero configured gyro bias, firmware samples 250 readings over about two seconds. It rejects large rotations and noisy samples. Slow steady rotation can look like bias.
2. Check direction on a stand with the independent cutoff tested. Confirm each jog visually. If reversed, propose a reversal, review Constants and re-upload before another verification.
3. Disconnect motor power. In Localization mark zero separately for forward, left and yaw. Push to the 1 m mark or rotate 90° counterclockwise. Calculate each scale. Compare with the actual tape mark. Review changes, save CSV, apply while connected and idle, save JSON, disconnect and upload the new ChassisTune.
4. Only on a clear practice floor with the stop tested, run Foresight on each axis. Each run needs separate confirmation and D30 hold. Release after completion, wait for the coast record and return to the start. Runs use 60%, 80% and 100% of the limited command. These are not PWM percentages. For Titan the nominal targets are 0.09, 0.12 and 0.15 m/s, or 0.24, 0.32 and 0.40 rad/s. Keep the browser visible.
5. Review Constants. Braking is a least-squares fit of drift minus delay travel against speed squared. The slope is 1/(2 × deceleration). Feedforward divides the old setting by the median ratio of observed to commanded speed. The suggested heading gain uses the braking-limited angular speed at 10° divided by that angle in radians. This is an initial estimate. Verify with short turns. Lower route limits still apply. Never assume full-speed performance from these tests.
6. Apply and re-upload as in step 3. Test the short path three times, measuring endpoint error independently. The chart shows odometry. Save CSV before disconnecting. Unsaved proposals and session samples are cleared on page reload.

## Advanced manual controls

### 1. Drivetrain

Measure axle spacing front to rear, track width and drive diameter in metres. Use a secured stand with every wheel clear. For each wheel, select its trial, check the area confirmation, click Prepare trial with D30 released, wait for Ready and hold D30 within 10 seconds. Release to abort. Keep Studio active. Verify the selected wheel would drive forward. Jog lasts up to 0.45 seconds at PWM 48. Correct motor inversion individually. Measure wheel RPM externally at the chosen cap before setting base RPM and multipliers. The jog verifies direction only.

### 2. Localization

1. Isolate motor power. Enter pod diameters in mm and A rising edges per full tracking wheel revolution. Verify positive forward, left and counterclockwise motion. Correct signs before calibrating.
2. Let the IMU settle. Mark zero, keep completely still for at least 5 seconds, then Apply stationary bias. Repeat after uploading. The gyro measures relative rotation and can drift.
3. Mark zero. Push exactly 1000 mm straight ahead without turning. Select Forward, Read USB, then Apply scale. Repeat separately for 1000 mm left and a measured 90° counterclockwise rotation. Use your actual distances if different. A reported 800 mm over 1000 mm multiplies scale by 1.25.
4. Mark zero, rotate 90° around the robot centre without translation and choose Fit rotation offsets. Forward pod Y is positive left of centre. Side pod X is positive ahead of centre. Upload and repeat in both directions. The reported centre should remain nearly stationary. Verify a measured square and compare its final pose to floor marks.

## 3. Foresight-style tuning and route

Clear a wide practice area. Run forward, strafe left and CCW separately using the same prepare and hold procedure. Each trial requests up to 0.18 m/s or 0.4 rad/s for up to 1.7 seconds. Wait for complete and another second of coast readings. Select Use last trial, check against video or tape, then Apply braking. Enter manual readings if needed. Use m/s and m for travel, rad/s and rad for yaw. The model uses stopping distance = speed × delay + speed² / (2 × deceleration). Repeat with the real load. Adjust feedforward and proportional gains manually in small steps, one at a time. Reduce gains if it oscillates.

Edit the route in Paths and inspect playback. Start with a short straight at low speed, then a turn and a curve. Upload the matching practice export. Align the robot centre and heading with the first pose. Choose Practice route. The practice limits are 0.35 m/s configured route speed, 6 m and 30 s. Release D30 immediately for unexpected motion. Compare the blue odometry trace and CSV against independent floor measurements. Record final forward, lateral and yaw errors over at least three repeats. Check battery and load effects before increasing speed.

The Solo StudioRun.ino export is separate. D30 becomes a local start event, not a hold switch. D31 opens to freeze, D32 resumes after restoration, and D34 remains stop feedback. No USB trial control. This is drive-only prototype firmware. Competition compliance, mechanisms and hardware safety remain unverified.
