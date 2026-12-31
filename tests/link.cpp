#include "communication/Link.h"
#include "mechanisms/Sequence.h"
#include <cassert>
using namespace rp;
int state = 0;
void set(int v) { state = v; }
int main() {
  Frame f, g;
  assert(crc((const uint8_t *)"123456789", 9) == 0x29b1);
  int n = f.make(2, 9, nullptr, 0);
  for (int i = 0; i < n; i++)
    assert(g.push(f.b[i], i) == (i == n - 1));
  f.b[4] ^= 1;
  for (int i = 0; i < n; i++)
    assert(!g.push(f.b[i], i + 10));
  for (int i = 0; i < 900; i++)
    assert(!g.push(255, i + 60));
  RobotConfig c;
  c.setDriveType(X_DRIVE);
  RoboRobot r;
  r.begin(c);
  r.arm();
  Sequence s;
  s.setOutput(set, 1).waitMs(100);
  assert(s.begin(r));
  s.update(r, 0);
  assert(state);
  r.emergencyStop();
  s.update(r, 1);
  assert(!state && !s.running);
}
