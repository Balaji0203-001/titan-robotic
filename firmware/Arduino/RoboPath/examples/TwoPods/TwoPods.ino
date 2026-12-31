#include <RoboPath.h>
rp::Odometry od;
rp::Scale scale;
rp::Counter a, b, c;
void leftEdge() { a.edge(digitalRead(2), digitalRead(26)); }
void sideEdge() { b.edge(digitalRead(3), digitalRead(27)); }
void rightEdge() { c.edge(digitalRead(18), digitalRead(28)); }
rp::MPU6050 imu;
bool ok = true;
void setup() {
  Serial.begin(115200);
  scale.radius = .025;
  attachInterrupt(digitalPinToInterrupt(2), leftEdge, RISING);
  attachInterrupt(digitalPinToInterrupt(3), sideEdge, RISING);
  ok = imu.begin();
}
void loop() {
  static unsigned long last;
  unsigned long t = millis();
  if (!ok || t - last < 20)
    return;
  float dt = (t - last) * .001f;
  last = t;
  float l = scale.distance(a.read(true)), s = scale.distance(b.read(true));
  float yaw, rate;
  if (!imu.sample(dt, yaw, rate)) {
    ok = false;
    return;
  }
  od.update(rp::twoPods(l, s, rate * dt, .1, .05), dt);
  Serial.print(od.pose.x);
  Serial.print(",");
  Serial.print(od.pose.y);
  Serial.print(",");
  Serial.println(od.pose.h);
}