#include "RoboPath.h"
#include <cassert>
#include <cstdio>
#include <initializer_list>
using namespace rp;
void run(RoboRobot &r, Kinematics &k) {
  for (int i = 0; i < 3000 && r.isBusy(); i++) {
    float d[4];
    for (int j = 0; j < 4; j++) {
      r.measured[j] = r.target[j] + .002f * sinf(i + j);
      d[j] = r.measured[j] * .01f;
    }
    r.step(.01, k.forward(d));
  }
  if (r.fault() || r.isBusy())
    fprintf(stderr, "fault %d %.2f %.2f %.2f t %.2f\n", r.fault(),
            r.getPose().x, r.getPose().y, r.getPose().h, r.getPathProgress());
  assert(r.fault() == OK && !r.isBusy());
}
int main() {
  for (int type = 0; type < 3; type++) {
    RobotConfig c;
    c.setDriveType(DriveType(type));
    Kinematics k;
    k.begin(c);
    RoboRobot r;
    assert(r.begin(c) && !r.moveForwardCm(20) && r.arm());
    for (auto p : {Pose(.4, 0, 0), Pose(.4, .4, 0), Pose(0, .4, 0), Pose(),
                   Pose(0, 0, 90), Pose(.4, .4, 0)}) {
      assert(r.moveToCm(100 * p.x, 100 * p.y, p.h));
      run(r, k);
      assert((r.getPose() - p).len() < .02 &&
             fabs(wrap(r.getPose().h - p.h * deg)) < .05);
    }
    Path a;
    a.addBezier(Point(.4, .4), Point(.8, .4), Point(.8, .8));
    assert(r.followPath(a));
    run(r, k);
    PathChain circle;
    for (int i = 0; i < 4; i++) {
      float h = i * pi / 2;
      Point o(.4, .8);
      a.addBezier(o + Point(.4, 0).rotated(h), o + Point(.4, .221).rotated(h),
                  o + Point(.221, .4).rotated(h), o + Point(0, .4).rotated(h));
      assert(circle.add(a));
    }
    assert(r.followPath(circle));
    run(r, k);
    r.manual(Pose(.1, 0, 0));
    for (int i = 0; i < 25; i++)
      r.step(.01, Pose());
    assert(r.fault() == LINK);
    r.acknowledge();
    assert(r.arm());
    r.moveForwardCm(50);
    for (int i = 0; i < 100; i++) {
      for (float &v : r.measured)
        v = 0;
      r.step(.01, Pose());
    }
    assert(r.fault() == ENCODER);
    r.acknowledge();
    assert(r.arm());
    r.step(.2, Pose());
    assert(r.fault() == OVERRUN);
  }
}
