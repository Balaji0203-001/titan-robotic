# RoboPath 0.3.0 · ABU Robocon Solo 2027

[Open RoboPath Studio](https://balaji0203-001.github.io/titan-robotic/) · [Download the standalone dashboard](https://github.com/Balaji0203-001/titan-robotic/raw/refs/heads/main/index.html)

Select **Tuning** for drivetrain, localization and braking tests. Simulation works without a robot. To refresh GitHub Pages after editing Studio, run `cd studio && node build.cjs --pages` and commit the root `index.html`. This build excludes the local rulebook index.

Start with the [mecanum tuning guide](docs/Mecanum-Tuning.md) for two tracking wheels and MPU6050. Use ChassisTune for practice. Run `python3 tools/replay.py` after building Studio to replay the generated example.

Read [Solo setup and limits](docs/SOLO.md) and [verification](PROJECT_STATUS.md). Build Studio with `cd studio && node build.cjs` from the project root. Open `studio/dist/RoboPathStudio.html` locally. Copy `firmware/Arduino/RoboPath` into your Arduino sketchbook libraries folder. Solo routes use physical inputs and do not use a USB console. Both robot envelopes and drive constants are editable examples. No physical validation. Do not use the ESP32 bridge or bench remote stop in a match. The BR remote freeze receiver and all-mechanism safety integration remain hardware work.

## Local rule search

The public build searches project summaries. To include your own copies of the V1.1 documents, install Poppler and run these commands from the repository root.

    python tools/index_rules.py rulebook.pdf redline.pdf appendix.pdf
    (cd studio && node build.cjs)

Keep the resulting HTML private. Delete studio/src/rules.local.json and rebuild to return to summaries.

## Legacy bench workflow only

Select Arena → Custom bench field for the earlier USB workflow. Legacy wiring guidance applies only to bench examples.

A Mega-owned navigation loop, ESP32 telemetry bridge and standalone Studio route editor. See PROJECT_STATUS.md for tested scope. Physical use requires bench validation. All dimensions, gains and speeds are examples.

1. Read docs/hardware/WIRING.md with motor power disconnected. Install RoboPath.zip using the Arduino IDE Add .ZIP Library command. Alternatively copy firmware/Arduino/RoboPath into your sketchbook libraries folder. Select Mega 2560. Start with Encoder. Do not upload movement sketches to a powered drivetrain.
2. Open studio/dist/RoboPathStudio.html locally. Set Robot and Arena, then drag anchors and handles. Choose heading and speed. Play the preview and save JSON. Export StudioRun.ino into a folder named StudioRun. Review the generated constants and check clearance and reachable speeds. Never treat simulation time as a guaranteed deadline.
3. Follow docs/tuning/README.md and the hardware checklist. Generated sketches accept A on Mega USB at 115200 to arm and start once. D34 must have a closed NC loop. ! trips stop. Reset and re-establish the starting pose before restarting. Before any live test verify the independent power cutoff. Never send Studio packets to an ASCII command console.
4. For passive USB telemetry use the Telemetry example. For a moving sketch use the ESP32 bridge USB with the ESP32UART example or a generated sketch. See protocol/README.md.
5. Read docs/api, docs/localization and docs/autonomous before extending. Source review is under docs/research. Run sh references/fetch.sh into the empty references checkout area only if you want upstream snapshots. No upstream build is required.

## Rebuild from source

Use a Linux shell with C++11, Arduino CLI and arduino:avr installed. Use Node 22+ and npm for Studio. Test dependencies include Python Playwright with Chromium and websockets 16.0. PlatformIO Core builds esp32dev.

    scripts/test.sh
    (cd studio && npm ci && npm run check && npm run lint && npm test && npm run build)
    python studio/smoke.py
    python tools/test_relay.py
    scripts/mega.sh
    (cd firmware/ESP32 && PLATFORMIO_SETTING_ENABLE_TELEMETRY=no pio run)
    (cd firmware/Arduino && zip -qr ../../../RoboPath.zip RoboPath)

Set CHROMIUM to an installed browser executable if needed. Generated build trees, cached packages and third-party checkouts are excluded. Studio runtime has no npm dependencies.
