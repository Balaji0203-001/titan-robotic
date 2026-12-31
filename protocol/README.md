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
