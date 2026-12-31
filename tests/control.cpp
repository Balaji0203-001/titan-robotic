#include "control/Control.h"
#include "storage/Tuning.h"
#include <cassert>
using namespace rp;
int main() {
  PID p;
  p.kp = p.ki = 1;
  assert(p.step(20, .01) == 1 && !p.integral);
  assert(fabs(p.step(2 * pi, .01, true)) < 1e-5);
  FF f;
  Fit fit;
  fit.add(1, 3);
  fit.add(2, 5);
  assert(fit.solve(f));
  f.ka = 1;
  assert(f.voltage(2, 1, 12) == .5);
  Record a;
  a.checksum = a.digest();
  Record b = a;
  assert(b.valid());
  b.data.wheel = .2;
  assert(!b.valid());
  assert(profile(0, 1, 1, 1, 1, .1) == .1f &&
         profile(1, 0, 1, 1, 2, .1) == .8f);
  StepStats s;
  s.add(.2, 1.2);
  assert(s.overshoot() > 19);
}
