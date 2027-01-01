#pragma once
#include "../core/Base.h"

namespace rp {
// Positive sequence B rises before A, matching the D2/D3 tutorial.
// At A rising add if B is high. At B rising add if A is low.
inline void opticalRise(Counter &count, bool risingA, bool otherHigh) {
  count.edge(risingA, otherHigh);
}
#if defined(__AVR_ATmega2560__)
namespace optical {
constexpr uint8_t forwardA = 3, forwardB = 2, sideA = 19, sideB = 18;
inline Counter *&axis(bool side) {
  static Counter *counts[2] = {};
  return counts[side];
}
template <bool Side, bool RisingA, uint8_t Other> void rise() {
  bool high = *portInputRegister(digitalPinToPort(Other)) & digitalPinToBitMask(Other);
  opticalRise(*axis(Side), RisingA, high);
}
template <bool Side, uint8_t A, uint8_t B> void attach(Counter &count) {
  axis(Side) = &count;
  pinMode(A, INPUT_PULLUP);
  pinMode(B, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(A), rise<Side, true, B>, RISING);
  attachInterrupt(digitalPinToInterrupt(B), rise<Side, false, A>, RISING);
}
inline void begin(Counter &forward, Counter &side) {
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    attach<false, forwardA, forwardB>(forward);
    attach<true, sideA, sideB>(side);
  }
}
} // namespace optical
#endif
} // namespace rp
