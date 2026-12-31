#include "localization/Odometry.h"
#include <cassert>
using namespace rp;
int main() {
  Odometry o;
  assert(o.update(threePods(.9, 1.1, .1, .2, .1), 1));
  assert(fabs(o.pose.x - sinf(1)) < .0001);
  assert(twoPods(-.1, .1, 1, .1, .1).len() < 1e-6);
  Fusion f;
  f.heading = pi - .01;
  assert(f.update(.02, -pi + .01, 2, .01, 0));
  assert(f.heading > pi);
  assert(!f.update(0, 0, 0, .01, 1));
}
