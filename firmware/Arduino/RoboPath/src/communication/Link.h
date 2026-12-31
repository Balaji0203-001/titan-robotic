#pragma once
#include "../RoboPath.h"
#include "Frame.h"
namespace rp {
struct Link {
  Frame rx, tx;
  uint32_t last = 0;
  uint8_t seq = 0;
  template <class Port> void update(Port &port, RoboRobot &r, uint32_t now) {
    for (int j = 0; j < 48 && port.available(); j++)
      if (rx.push(port.read(), now)) {
        uint8_t *b = rx.b, ack = 0;
        if (b[1] == 2 && !b[3]) {
          r.emergencyStop();
          ack = 1;
        }
        if (b[1] == 4 && b[3] == sizeof(Tuning) && !r.armed()) {
          Tuning t;
          memcpy(&t, b + 4, sizeof(t));
          if (t.valid()) {
            r.tuning = t;
            ack = 1;
          }
        }
        uint8_t n = tx.make(3, b[2], &ack, 1);
        if (port.availableForWrite() >= n)
          port.write(tx.b, n);
      }
    if (now - last < 100)
      return;
    last = now;
    Pose p = r.getPose(), v = r.getVelocity();
    float values[] = {p.x,
                      p.y,
                      p.h,
                      v.x,
                      v.y,
                      v.h,
                      r.measured[0] * 30 / pi,
                      r.measured[1] * 30 / pi,
                      r.measured[2] * 30 / pi,
                      r.measured[3] * 30 / pi,
                      r.getPathProgress()};
    uint8_t data[48];
    memcpy(data, values, 44);
    data[44] = r.fault();
    data[45] = r.armed();
    data[46] = r.isBusy();
    data[47] = 1;
    uint8_t n = tx.make(1, seq++, data, 48);
    if (port.availableForWrite() >= n)
      port.write(tx.b, n);
  }
};
} // namespace rp
