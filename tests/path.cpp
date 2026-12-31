#include "pathing/Path.h"
#include <cassert>
using namespace rp;
int main() {
  Path p;
  p.addLine(Point(), Point(2, 0));
  assert(fabs(p.length() - 2) < .001);
  assert(fabs(p.derivative(.3).x - 2) < .001);
  assert(fabs(p.closest(Point(.2, 1)) - .1) < .001);
  p.setLinearHeading(179 * deg, -179 * deg);
  assert(fabs(p.heading(.5) - pi) < .001);
  p.addBezier(Point(), Point(1, 2), Point(2, 0));
  assert(fabs(p.at(.5).y - 1) < .001 && p.curvature(.5) < 0);
  p.reverse();
  assert(p.p[0].x == 2);
  PathChain q;
  assert(q.add(p) && !q.add(p));
}
