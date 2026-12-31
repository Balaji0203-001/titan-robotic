#include "RoboPath.h"
#include <cassert>
using namespace rp;
bool stale(float, Pose &) { return false; }
int main() {
  RobotConfig c;
  c.setDriveType(MECANUM);
  c.w[2].dir = 16;
  assert(!c.valid());
  c.setDriveType(MECANUM);
  RoboRobot r;
  assert(r.begin(c));
  assert(r.setLocalizer(stale));
  assert(r.arm());
  r.step(.01, Pose());
  assert(r.fault() == SENSOR && !r.arm());
  r.acknowledge();
  r.setLocalizer(nullptr);
  assert(r.arm());
  Path p;
  p.addLine(Point(), Point(1, 0));
  p.timeout = .03f;
  assert(r.followPath(p));
  assert(!r.moveLeftCm(20));
  r.pause();
  for (int i = 0; i < 8; i++)
    r.step(.01, Pose());
  assert(r.isBusy());
  r.resume();
  for (int i = 0; i < 6; i++)
    r.step(.01, Pose());
  assert(r.fault() == TIMEOUT);
  r.acknowledge();
  r.arm();
  r.manual(Pose(NAN, 0, 0));
  assert(r.fault() == INVALID);
}
