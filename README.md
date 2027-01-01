# RoboPath 0.5.0 · ABU Robocon Solo 2027

[Open RoboPath Studio](https://balaji0203-001.github.io/titan-robotic/) · [Download the standalone dashboard](https://github.com/Balaji0203-001/titan-robotic/raw/refs/heads/main/index.html)

[Introduction](https://balaji0203-001.github.io/titan-robotic/#start) | [Install RoboPath-0.5.0.zip](RoboPath-0.5.0.zip) | [Setup and test guide](docs/Start-Here.md) | [USB AutoTune](https://balaji0203-001.github.io/titan-robotic/#autotune)

## First run on Titan

1. Disconnect motor power. Use [Installation](https://balaji0203-001.github.io/titan-robotic/#install) to install the library and upload the generated ChassisTune.ino. Close Serial Monitor and Serial Plotter.
2. Open [Live readings](https://balaji0203-001.github.io/titan-robotic/#live) in desktop Chrome or Edge. Connect USB, mark zero, push forward by hand exactly 1 m and capture the result. Expect about 4,244 counts in magnitude with 60 mm wheels and 800 counts per turn.
3. Open [AutoTune](https://balaji0203-001.github.io/titan-robotic/#autotune) for drivetrain, localization and braking. The [visualizer](https://balaji0203-001.github.io/titan-robotic/#studio) works without a robot.

4. Use **Testing** to check X/Y pod travel, robot-oriented and field-oriented drive, position hold and the practice route. Release D30 to stop a powered trial. Read the [hardware checklist](docs/hardware/WIRING.md) first.

### Which program should I upload?

| Purpose | Program | How to use it |
|---|---|---|
| Tune and test over USB | ChassisTune.ino | Download it from your own project. AutoTune unlocks with fresh matching Mega telemetry. |
| Write custom routines | [TeamCode](TeamCode) | Edit Constants.h and Paths.h. Use the text console. |
| Run an independent path | StudioRun.ino | Export from the visualizer and check the Solo start and stop wiring. |

Only ChassisTune supports AutoTune. Keep the project JSON. If the configuration changes, upload the matching sketch with motor power off before reconnecting.

## Development

To refresh GitHub Pages after editing Studio, run `cd studio && node build.cjs --pages` and commit the root `index.html`. This build excludes the local rulebook index.

Start with the [mecanum tuning guide](docs/Mecanum-Tuning.md) for two tracking wheels and MPU6050. Use ChassisTune for practice. Run `python3 tools/replay.py` after building Studio to replay the generated example.

Read [Solo setup and limits](docs/SOLO.md) and [verification](PROJECT_STATUS.md). Build Studio with `cd studio && node build.cjs` from the project root. Open `studio/dist/RoboPathStudio.html` locally. Copy `firmware/Arduino/RoboPath` into your Arduino sketchbook libraries folder. Solo routes use physical inputs and do not use a USB console. Both robot envelopes and drive constants are editable examples. No physical validation. Do not use the ESP32 bridge or bench remote stop in a match. The BR remote freeze receiver and all-mechanism safety integration remain hardware work.

## Optional standalone encoder check (replaces ChassisTune) · Mega 2560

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

## Local rule search

The public build searches project summaries. To include your own copies of the V1.1 documents, install Poppler and run these commands from the repository root.

    python tools/index_rules.py rulebook.pdf redline.pdf appendix.pdf
    (cd studio && node build.cjs)

Keep the resulting HTML private. Delete studio/src/rules.local.json and rebuild to return to summaries.

## Legacy bench workflow only

Select Arena → Custom bench field for the earlier USB workflow. Legacy wiring guidance applies only to bench examples.

A Mega-owned navigation loop, ESP32 telemetry bridge and standalone Studio route editor. See PROJECT_STATUS.md for tested scope. Physical use requires bench validation. All dimensions, gains and speeds are examples.

1. Read docs/hardware/WIRING.md with motor power disconnected. Install RoboPath-0.5.0.zip using the Arduino IDE Add .ZIP Library command. Alternatively copy firmware/Arduino/RoboPath into your sketchbook libraries folder. Select Mega 2560. Start with Encoder. Do not upload movement sketches to a powered drivetrain.
2. Open studio/dist/RoboPathStudio.html locally. Set Robot and Arena, then drag anchors and handles. Choose heading and speed. Play the preview and save JSON. Export StudioRun.ino into a folder named StudioRun. Review the generated constants and check clearance and reachable speeds. Never treat simulation time as a guaranteed deadline.
3. Follow docs/tuning/README.md and the hardware checklist. Legacy custom bench exports accept A on Mega USB at 115200 to arm and start once. D34 must have a closed NC loop. ! trips stop. Reset and re-establish the starting pose before restarting. Before any live test verify the independent power cutoff. Never send Studio packets to an ASCII command console.
4. For passive USB telemetry use the Telemetry example. For a moving sketch use the ESP32 bridge USB with the ESP32UART example or a generated sketch. See protocol/README.md.
5. Read docs/api, docs/localization and docs/autonomous before extending. Source review is under docs/research. Run sh references/fetch.sh into the empty references checkout area only if you want upstream snapshots. No upstream build is required.

## Rebuild from source

Use a Linux shell with C++11, Arduino CLI and arduino:avr installed. Use Node 22+ and npm for Studio. Test dependencies include Python Playwright with Chromium and websockets 16.0. PlatformIO Core builds esp32dev.

    (cd studio && npm ci && npm run check && npm run lint && node build.cjs --pages)
    scripts/test.sh
    python studio/autotune_test.py
    python studio/portal_test.py
    python studio/tuning_test.py
    python studio/smoke.py
    python tools/test_relay.py
    scripts/mega.sh
    (cd firmware/ESP32 && PLATFORMIO_SETTING_ENABLE_TELEMETRY=no pio run)
    (cd firmware/Arduino && zip -qr ../../RoboPath-0.5.0.zip RoboPath)

Set CHROMIUM to an installed browser executable if needed. Generated build trees, cached packages and third-party checkouts are excluded. Studio runtime has no npm dependencies.
