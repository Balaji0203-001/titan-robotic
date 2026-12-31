#include "localization/Tracking.h"
#include <cassert>
using namespace rp;
struct Sensor : IMU {
  float h = 0;
  bool ok = true;
  bool sample(float, float &yaw, float &rate) override {
    yaw = h;
    rate = 0;
    return ok;
  }
};
int main() {
  Sensor s;
  Tracking t;
  t.parallel.radius = t.perpendicular.radius = .3f / pi;
  t.parallelY = .1f;
  t.lateralX = .05f;
  s.h = pi - .1;
  assert(t.begin(s));
  s.h = -pi + .1;
  Pose d;
  assert(t.read(-20, 10, .01, 1, 1, 1, d));
  assert(d.len() < 1e-5 && fabsf(d.h - .2) < 1e-5);
  assert(t.read(80, 210, .01, 1.2, .9, 1, d));
  assert(fabs(d.x - .12) < 1e-5 && fabs(d.y - .18) < 1e-5);
  s.ok = false;
  assert(!t.read(0, 0, .01, 1, 1, 1, d));
}
