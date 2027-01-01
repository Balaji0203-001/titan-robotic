# Protocol 1

115200 8N1. A5 hex, ID byte, sequence byte, payload length byte (0–48), payload, low then high bytes of CRC-16/CCITT-FALSE over ID through payload. Initial FFFF, polynomial 1021, no final XOR. Little endian binary32. Parser resets after a gap over 60 ms. Sequence wraps and is echoed in acknowledgements. No authentication, retries or replay filter. Use an isolated network and one operator.

| ID | Function |
|---|---|
|1|10 Hz telemetry. Eleven floats x, y, heading, vx, vy, omega, four wheel RPM, current t. Then fault, armed, busy and protocol version bytes. SI except RPM.|
|2|Empty stop request. Latches emergency stop.|
|3|One byte ACK. 1 accepted, 0 rejected. May drop if transmit queue full.|
|4|Four floats position, heading, wheel P and wheel I. Disarmed only. No EEPROM write.|

Telemetry example uses Mega USB directly. ESP32UART and generated routes use Serial2 and reserve Mega USB for local ASCII commands. Never connect Studio to their ASCII console. ESP32 USB forwards validated frames. Connect Studio using Chromium via localhost if direct file permissions fail. No link can arm the robot through this protocol.

For Wi-Fi replace the test defines in a private local PlatformIO configuration before building the wifi environment. Do not publish credentials. The ESP32 listens on TCP 9123. Only valid stop requests pass from TCP to Mega. Use Python with websockets 16.0 and run python tools/relay.py ESP_IP from the project root. Serve only the built app directory using python -m http.server 8000 --bind 127.0.0.1 --directory studio/dist and open http://127.0.0.1:8000/RoboPathStudio.html . Select Telemetry and toggle the local relay. The WebSocket endpoint on loopback port 9124 checks browser origins and filters commands again. Telemetry loss does not stop onboard autonomous motion. Manual input expires independently.

## ChassisTune 0.5.0 USB practice firmware

ID 32 selects a trial with a two-byte profile tag and a mode byte. A fourth byte selects 60 or 80 percent for modes 5–7. Omit it for 100 percent of the capped command. Modes 1–4 jog one wheel and mode 8 tests the uploaded route. A separate local D30 press after release is required. ID 33 refreshes the heartbeat using tag and mode. ID 34 aborts with no payload. ID 35 reports milliseconds, four signed count slots, pose and velocity triples in SI units, tag, phase in the high nibble and mode in the low nibble, then status. In pod packets slot 3 carries gyro bias in microdegrees per second, slot 4 contains bytes 52 50 05 00 in hexadecimal for dashboard identification. Status bits 0–5 encode the fault, bit 6 means D30 held and bit 7 means D34 open. Bench telemetry is separate from the older ESP32 protocol.

Modes 9 and 10 use body and field drive respectively. Each starts at zero yaw. ID 36 takes the little-endian tag, mode and direction (0 stop, 1 forward, 2 reverse, 3 left, 4 right, 5 CCW, 6 CW). A direction needs refresh within 180 ms in addition to the normal heartbeat. Releasing D30 ends the trial. Mode 11 holds a 50 mm forward, 5 degree CCW target for six seconds. See the [setup guide](../docs/Start-Here.md). The USB marker and tag check compatibility and are not authentication.
