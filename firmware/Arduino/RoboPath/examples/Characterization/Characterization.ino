#include <RoboPath.h>
rp::Counter enc;
rp::Scale scale;
void edge() { enc.edge(PINE & _BV(4), PINA & _BV(4)); }
rp::MD30C motor;
rp::PID pid;
bool run = false;
unsigned long start;
int signDir = 1;

void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT);
  pinMode(26, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), edge, RISING);
  pinMode(34, INPUT_PULLUP);
  motor.begin(5, 22);
  motor.cap = 70;
  pid.kp = .015f;
  pid.ki = .003f;
}
void loop() {
  unsigned long now = millis();
  static unsigned long last = 0;
  static int32_t prev = 0;
  static bool latched = false;
  int key = Serial.read();
  if (key == '!' || digitalRead(34))
    latched = true;
  if (key == 'R' && !digitalRead(34) && !run)
    latched = false;
  int32_t position = enc.read();
  if (key == '!' || digitalRead(34) || now - start >= 1200 ||
      (position >= 300 || position <= -300) || latched) {
    run = false;
    motor.stop();
  }
  if ((key == 'A' || key == 'B') && !run && !latched && !digitalRead(34)) {
    signDir = key == 'A' ? 1 : -1;
    run = true;
    start = now;
    enc.read(true);
    prev = 0;
    last = now;
    pid.reset();
  }

  if (now - last < 50)
    return;

  int32_t ticks = enc.read();
  float dt = (now - last) * .001f;
  last = now;
  float rpm = scale.rpm(ticks - prev, dt);
  prev = ticks;
  if (run)
    motor.write(signDir * float(now - start) / 1200.f);
  Serial.print(motor.value * 70);
  Serial.print(",");
  Serial.println(rpm);
}