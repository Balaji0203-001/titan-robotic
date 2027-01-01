// Passive Mega 2560 localization test. No motor pins are driven.
// Forward A/B D3/D2, left A/B D19/D18. MPU6050 SDA/SCL D20/D21.
#include <RoboPath.h>
rp::Counter forwardTicks, leftTicks;
rp::Tracking pods;
rp::Odometry od;
rp::MPU6050 imu;
bool ok = false;
uint32_t last;
void setup() {
  Serial.begin(115200);
  pods.parallel.ppr = pods.perpendicular.ppr = 400;
  pods.parallel.mode = pods.perpendicular.mode = 2;
  pods.parallel.radius = pods.perpendicular.radius = .025f; // Measure in metres.
  pods.parallelY = pods.lateralX = 0; // Replace with measured offsets.
  if (!imu.begin() || !pods.begin(imu)) {
    Serial.println(F("MPU6050 unavailable"));
    return;
  }
  rp::optical::begin(forwardTicks, leftTicks);
  Serial.println(F("x_m,y_m,heading_deg"));
  last = micros();
  ok = true;
}
void loop() {
  uint32_t now = micros(), elapsed = now - last;
  if (!ok || elapsed < 20000) return;
  last = now;
  int32_t f, l;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    f = forwardTicks.read();
    l = leftTicks.read();
  }
  float dt = elapsed * 1e-6f;
  rp::Pose delta;
  if (!pods.read(f, l, dt, 1, 1, 1, delta) || !od.update(delta, dt)) {
    ok = false;
    Serial.println(F("Sensor error"));
    return;
  }
  Serial.print(od.pose.x, 4);
  Serial.print(',');
  Serial.print(od.pose.y, 4);
  Serial.print(',');
  Serial.println(od.pose.h / rp::deg, 2);
}
