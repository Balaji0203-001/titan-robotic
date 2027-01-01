// Mega 2560. No motor outputs or IMU needed. Turn one shaft by hand.
// Forward A (white) D3, B (green) D2. Left A D19, B D18. No Serial1.
#include <RoboPath.h>
rp::Counter forwardTicks, leftTicks;
constexpr uint16_t PPR = 400, COUNTS_PER_TURN = 2 * PPR;
int32_t zeroForward = 0, zeroLeft = 0;

void setup() {
  Serial.begin(115200);
  rp::optical::begin(forwardTicks, leftTicks);
  Serial.println(F("400 PPR x2 = 800 ticks/turn. Send Z to zero both."));
  Serial.println(F("forward_ticks,left_ticks,forward_turns,left_turns"));
}

void loop() {
  static uint32_t last = 0;
  uint32_t now = millis();
  if (now - last < 50) return;
  last = now;
  int32_t f, l;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    f = forwardTicks.read();
    l = leftTicks.read();
  }
  if (Serial.available()) {
    char key = Serial.read();
    if (key == 'z' || key == 'Z') {
      zeroForward = f;
      zeroLeft = l;
    }
  }
  f = int32_t(uint32_t(f) - uint32_t(zeroForward));
  l = int32_t(uint32_t(l) - uint32_t(zeroLeft));
  Serial.print(f); Serial.print(',');
  Serial.print(l); Serial.print(',');
  Serial.print(float(f) / COUNTS_PER_TURN, 4); Serial.print(',');
  Serial.println(float(l) / COUNTS_PER_TURN, 4);
}
