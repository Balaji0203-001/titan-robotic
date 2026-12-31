#include "communication/Frame.h"
#include <Arduino.h>
#ifdef RP_SSID
#include <WiFi.h>
WiFiServer server(9123);
WiFiClient client;
rp::Frame wireless;
#endif
rp::Frame usb, mega;
void setup() {
  Serial.begin(115200);
  Serial2.begin(115200, SERIAL_8N1, 16, 17);
#ifdef RP_SSID
  WiFi.mode(WIFI_STA);
  WiFi.begin(RP_SSID, RP_PASS);
  server.begin();
#endif
}
void loop() {
  uint32_t now = millis();
  for (int i = 0; i < 64 && Serial2.available(); i++)
    if (mega.push(Serial2.read(), now)) {
      Serial.write(mega.b, mega.b[3] + 6);
#ifdef RP_SSID
      if (client.connected())
        client.write(mega.b, mega.b[3] + 6);
#endif
    }
  for (int i = 0; i < 64 && Serial.available(); i++)
    if (usb.push(Serial.read(), now))
      Serial2.write(usb.b, usb.b[3] + 6);
#ifdef RP_SSID
  if (!client.connected())
    client = server.available();
  for (int i = 0; i < 64 && client.available(); i++)
    if (wireless.push(client.read(), now) && wireless.b[1] == 2 &&
        wireless.b[3] == 0)
      Serial2.write(wireless.b, 6);
#endif
}
