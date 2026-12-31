#include <RoboPath.h>
rp::Counter enc;
rp::Scale scale;
void edge() { enc.edge(PINE & _BV(4), PINA & _BV(4)); }

void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT);
  pinMode(26, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), edge, RISING);
}
void loop() {
  unsigned long now = millis();
  static unsigned long last = 0;

  if (now - last < 50)
    return;
  static int32_t prev = 0;
  int32_t ticks = enc.read();
  float dt = (now - last) * .001f;
  last = now;
  float rpm = scale.rpm(ticks - prev, dt);
  prev = ticks;

  Serial.println(ticks);
}