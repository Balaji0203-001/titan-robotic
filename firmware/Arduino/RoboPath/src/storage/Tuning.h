#pragma once
#include "../core/Base.h"
#ifdef __AVR__
#include <EEPROM.h>
#endif
namespace rp {
inline uint16_t crc(const uint8_t *b, uint16_t n) {
  uint16_t v = 0xffff;
  while (n--) {
    v ^= uint16_t(*b++) << 8;
    for (int i = 0; i < 8; i++)
      v = (v & 0x8000) ? (v << 1) ^ 0x1021 : v << 1;
  }
  return v;
}
struct Tuning {
  float position = 2, heading = 3, wheel = .018f, integral = .003f;
  bool valid() const {
    return position > 0 && position <= 10 && heading > 0 && heading <= 12 &&
           wheel >= 0 && wheel <= 1 && integral >= 0 && integral <= 1;
  }
};
struct Record {
  uint16_t version = 1;
  Tuning data;
  uint16_t checksum = 0;
  uint16_t digest() const {
    return crc(reinterpret_cast<const uint8_t *>(&data), sizeof(data));
  }
  bool valid() const {
    return version == 1 && checksum == digest() && data.valid();
  }
#ifdef __AVR__
  bool save(Tuning t) {
    if (!t.valid())
      return false;
    data = t;
    checksum = digest();
    EEPROM.put(0, *this);
    return true;
  }
  bool load(Tuning &t) {
    EEPROM.get(0, *this);
    if (!valid())
      return false;
    t = data;
    return true;
  }
  void erase() { EEPROM.update(0, 0); }
#endif
};
} // namespace rp
