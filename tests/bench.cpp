#include "Bench.h"
#include <cassert>
using namespace rp;
int main() {
  Calibration a;
  a.forwardScale = 1.1f;
  a.leftScale = .8f;
  a.yawScale = 1.2f;
  a.delay = .1f;
  assert(a.approach(.5, 1) < 1);
  a.leftSpeed = .1;
  assert(a.constrainSpeed(Point(0, .3)).len() < .101);
  RobotConfig c;
  c.setDriveType(HOLONOMIC_3);
  RoboRobot r;
  assert(r.begin(c, a));
  r.step(.01, Pose(1, 2, .1));
  assert(fabs(r.getPose().h - .12) < .001);
  Bench b;
  PathChain route;
  b.ready = true;
  assert(!b.choose(r, 4, false, 0, false) && !b.choose(r, 5, true, 0, false) &&
         !b.choose(r, 8, false, 0, false));
  assert(!b.choose(r,5,false,0,false,125));
  assert(!b.choose(r,8,false,0,true,60));
  assert(b.choose(r,5,false,0,false,60) && b.level==60);
  assert(!b.choose(r,5,false,1,false,100));
  b.tick(r, route, Pose(), 1, true);
  assert(!r.armed());
  b.tick(r, route, Pose(), 2, false);
  b.tick(r, route, Pose(), 10, true);
  assert(r.armed());
  b.tick(r, route, Pose(), 350, true);
  assert(!r.armed() && b.phase == 4);
  assert(b.choose(r, 1, false, 500, false));
  b.tick(r, route, Pose(), 501, false);
  b.tick(r, route, Pose(), 502, true);
  b.tick(r, route, Pose(), 503, false);
  assert(!r.armed());
  assert(b.choose(r, 7, false, 1000, false));
  b.tick(r, route, Pose(), 1001, false);
  for (int j = 0; j < 1800; j += 40) {
    b.heartbeat = 1010 + j;
    b.tick(r, route, Pose(), 1010 + j, true);
  }
  assert(b.phase == 3 && !r.armed());
}
