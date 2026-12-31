#pragma once
#include <math.h>
#include <stdint.h>
#ifdef ARDUINO
#include <Arduino.h>
#endif
#ifdef __AVR__
#include <util/atomic.h>
#endif
namespace rp {
constexpr float pi = 3.14159265f, deg = pi / 180;
inline float clip(float x, float a, float b) {
  return x < a ? a : x > b ? b : x;
}
inline float wrap(float x) { return atan2f(sinf(x), cosf(x)); }
inline float slew(float x, float y, float step) {
  return x + clip(y - x, -step, step);
}
struct Point {
  float x, y;
  Point(float X = 0, float Y = 0) : x(X), y(Y) {}
  Point operator+(Point b) const { return Point(x + b.x, y + b.y); }
  Point operator-(Point b) const { return Point(x - b.x, y - b.y); }
  Point operator*(float s) const { return Point(s * x, s * y); }
  float dot(Point b) const { return x * b.x + y * b.y; }
  float len() const { return sqrtf(dot(*this)); }
  Point rotated(float a) const {
    float c = cosf(a), s = sinf(a);
    return Point(x * c - y * s, x * s + y * c);
  }
  Point limited(float m) const {
    float n = len();
    return n > m ? *this * (m / n) : *this;
  }
  bool valid() const { return isfinite(x) && isfinite(y); }
};
struct Pose : Point {
  float h;
  Pose(float x = 0, float y = 0, float a = 0) : Point(x, y), h(a) {}
  Pose(Point p, float a) : Point(p), h(a) {}
  bool valid() const { return Point::valid() && isfinite(h); }
};
enum Fault : uint8_t {
  OK,
  CONFIG,
  ESTOP,
  TIMEOUT,
  ENCODER,
  OVERRUN,
  INVALID,
  LINK,
  SENSOR,
  LIMIT
};
struct Safety {
  bool armed = false;
  Fault fault = OK;
  bool arm() { return armed = fault == OK; }
  void trip(Fault f) {
    armed = false;
    if (fault == OK)
      fault = f;
  }
  void acknowledge() {
    if (!armed && fault != CONFIG)
      fault = OK;
  }
};
struct Clock {
  uint32_t last = 0, period = 10000, worst = 0, overruns = 0;
  uint32_t tick(uint32_t now) {
    uint32_t d = now - last;
    if (d < period)
      return 0;
    last = now;
    if (d > worst)
      worst = d;
    if (d >= 2 * period)
      overruns++;
    return d;
  }
};
struct Counter {
  volatile uint32_t ticks = 0;
  volatile uint16_t errors = 0;
  uint8_t prev = 0;
  void edge(bool a, bool b) { ticks += a == b ? 1u : uint32_t(-1); }
  void quad(bool a, bool b) {
    uint8_t q = 2 * a + b, d = prev ^ q;
    if (d == 3)
      errors++;
    else if (d)
      ticks += ((prev >> 1) ^ b) ? 1u : uint32_t(-1);
    prev = q;
  }
  int32_t read(bool clear = false) {
    uint32_t v;
#ifdef __AVR__
    ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
      v = ticks;
      if (clear)
        ticks = 0;
    }
#else
    v = ticks;
    if (clear)
      ticks = 0;
#endif
    return int32_t(v);
  }
};
struct Scale {
  uint16_t ppr = 600;
  uint8_t mode = 1;
  float ratio = 1, radius = .05f;
  bool reverse = false;
  float cpr() const { return float(ppr) * mode * ratio; }
  float countRadians(int32_t n) const { return (reverse ? -2 : 2) * pi * n / cpr(); }
  float distance(int32_t n) const { return countRadians(n) * radius; }
  float rpm(int32_t n, float dt) const { return countRadians(n) * 30 / (pi * dt); }
  bool valid() const {
    return ppr && (mode == 1 || mode == 2 || mode == 4) && ratio > 0 &&
           radius > 0 && isfinite(cpr() * radius) && isfinite(cpr());
  }
};
struct MotorDriver {
  virtual void write(float power) = 0;
  virtual void stop() { write(0); }
};
struct MD30C : MotorDriver {
  uint8_t pwm = 0, dir = 0, minimum = 0, cap = 100;
  bool invert = false;
  float value = 0;
  void begin(uint8_t p, uint8_t d) {
    pwm = p;
    dir = d;
#ifdef ARDUINO
    digitalWrite(p, LOW);
    pinMode(p, OUTPUT);
    pinMode(d, OUTPUT);
#endif
    stop();
  }
  void write(float power) override {
    float a = isfinite(power) ? clip(power, -1, 1) : 0;
    value = (invert ? -1 : 1) * a;
#ifdef ARDUINO
    analogWrite(pwm, 0);
    digitalWrite(dir, value < 0 ? HIGH : LOW);
    if (a && minimum <= cap)
      analogWrite(pwm, minimum + int((cap - minimum) * fabsf(a) + .5f));
#endif
  }
  void ramp(float target, float dt, float up, float down) {
    if (target * value * (invert ? -1 : 1) < 0)
      target = 0;
    write(slew(invert ? -value : value, target,
               dt * (fabsf(target) > fabsf(value) ? up : down)));
  }
};
} // namespace rp
