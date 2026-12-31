#include "drivetrain/Drive.h"
#include <cassert>
using namespace rp;
int main() {
  RobotConfig c;
  Kinematics k;
  float w[4];
  for (int i = 0; i < 3; i++) {
    c.setDriveType(DriveType(i));
    assert(c.valid() && k.begin(c));
    for (int j = -10; j <= 10; j++) {
      Pose v(.2f * j, .3f, j * .1f);
      float s = k.inverse(v, w);
      Pose r = k.forward(w);
      assert((r - v * s).len() < 1e-5 && fabs(r.h - v.h * s) < 1e-5);
    }
  }
  c.w[1].a = 2;
  assert(!c.valid());
  for (auto &v : c.w)
    v.axis = Point(1, 0);
  assert(!k.begin(c));
}
