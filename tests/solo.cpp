#include "Solo2027.h"
#include <cassert>
using namespace rp;
int main() {
  RobotConfig c;
  c.setDriveType(MECANUM);
  RoboRobot r;
  assert(r.begin(c));
  Path p;
  p.addLine(Point(), Point(0, .4));
  PathChain route;
  assert(route.add(p));
  SoloInputs gate;
  uint32_t t = 0xffffff00UL;
  gate.tick(r, route, t, true, false, false);
  assert(!r.armed());
  gate.tick(r, route, t, false, false, false);
  gate.tick(r, route, t, true, true, false);
  assert(gate.refused && !r.armed());
  gate.tick(r, route, t, false, false, false);
  gate.tick(r, route, t, true, false, false);
  assert(r.isBusy() && !gate.refused);
  gate.tick(r, route, t + 10, true, true, false);
  assert(gate.frozen);
  gate.tick(r, route, t + 20, true, false, true);
  assert(gate.frozen);
  gate.tick(r, route, t + 30, true, false, false);
  gate.tick(r, route, t + 40, true, false, true);
  assert(!gate.frozen);
  gate.tick(r, route, t + 179999, true, true, false);
  assert(r.armed());
  gate.tick(r, route, t + 180000, true, true, false);
  assert(!r.armed() && gate.ended);
  gate.tick(r, route, t + 180100, true, false, false);
  assert(!r.armed());
}
