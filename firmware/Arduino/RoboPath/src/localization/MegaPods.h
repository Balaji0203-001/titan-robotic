#pragma once
#include "../RoboPath.h"
#if defined(__AVR_ATmega2560__)
#include <avr/interrupt.h>
namespace rp {
// Exclusive use of PCINT0 vector. A = D53/PB0 and D51/PB2, B = D49/PL0 and
// D48/PL1.
struct MegaPods {
  RoboRobot *r = nullptr;
  volatile uint8_t last = 0;
  void begin(RoboRobot &robot) {
    pinMode(53, INPUT);
    pinMode(49, INPUT);
    pinMode(51, INPUT);
    pinMode(48, INPUT);
    ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
      r = &robot;
      last = PINB;
      PCMSK0 |= _BV(PCINT0) | _BV(PCINT2);
      PCIFR = _BV(PCIF0);
      PCICR |= _BV(PCIE0);
    }
  }
  void edge() {
    uint8_t a = PINB, b = PINL, rising = a & ~last;
    last = a;
    if (!r)
      return;
    if (rising & 1)
      r->parallelCount.edge(true, b & 1);
    if (rising & 4)
      r->sideCount.edge(true, b & 2);
  }
};
inline MegaPods &megaPods() {
  static MegaPods instance;
  return instance;
}
} // namespace rp
ISR(PCINT0_vect) { rp::megaPods().edge(); }
#endif
