#include "core/Base.h"
#include <cassert>
using namespace rp;
int main() {
  assert(fabs(Point(1, 0).rotated(pi / 2).y - 1) < 1e-5);
  assert(fabs(wrap(2 * pi)) < 1e-5);
  Counter c;
  c.quad(0, 1);
  c.quad(1, 1);
  c.quad(1, 0);
  c.quad(0, 0);
  assert(c.read(true) == 4 && c.read() == 0);
  c.quad(1, 1);
  assert(c.errors == 1);
  Scale s;
  assert(fabs(s.rpm(600, 1) - 60) < .001);
  Safety a;
  assert(a.arm());
  a.trip(ESTOP);
  assert(!a.arm());
  a.acknowledge();
  assert(a.arm());
  Clock k;
  k.last = 0xfffffff0;
  assert(k.tick(10000) == 10016);
  MD30C m;
  m.ramp(1, .01, 2, 3);
  assert(m.value < .021);
  m.write(NAN);
  assert(!m.value);
}
