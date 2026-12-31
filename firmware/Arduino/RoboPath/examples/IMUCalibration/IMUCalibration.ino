#include <RoboPath.h>
rp::MPU6050 imu;
bool ok;
void setup() {
  Serial.begin(115200);
  ok = imu.begin();
}
void loop() {
  static unsigned long t;
  static float total;
  static int n;
  if (!ok || n >= 500 || millis() - t < 10)
    return;
  t = millis();
  float yaw, rate;
  if (!imu.sample(.01, yaw, rate)) {
    ok = false;
    Serial.println("IMU fault");
    return;
  }
  total += rate;
  if (++n == 500)
    Serial.println(total / n, 6);
}