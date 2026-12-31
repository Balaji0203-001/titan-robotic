#pragma once
#include "../storage/Tuning.h"
#include <string.h>
namespace rp {
struct Frame {
  uint8_t b[54] = {};
  uint8_t pos = 0;
  uint32_t last = 0;
  uint8_t make(uint8_t id, uint8_t seq, const void *data, uint8_t n) {
    if (n > 48 || (!data && n))
      return 0;
    b[0] = 0xa5;
    b[1] = id;
    b[2] = seq;
    b[3] = n;
    if (n)
      memcpy(b + 4, data, n);
    uint16_t c = crc(b + 1, n + 3);
    b[n + 4] = c;
    b[n + 5] = c >> 8;
    return n + 6;
  }
  bool push(uint8_t x, uint32_t now) {
    if (now - last > 60)
      pos = 0;
    last = now;
    if (!pos && x != 0xa5)
      return false;
    b[pos++] = x;
    if (pos == 4 && x > 48) {
      pos = 0;
      return false;
    }
    if (pos < 4 || pos < 6 + b[3])
      return false;
    uint8_t n = pos;
    pos = 0;
    return crc(b + 1, n - 3) == (b[n - 2] | uint16_t(b[n - 1]) << 8);
  }
};
} // namespace rp
