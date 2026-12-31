#pragma once
#include "../core/Base.h"
namespace rp {
struct PID {
  float kp = 0, ki = 0, kd = 0, limit = 1, tau = .04f, tolerance = 0,
        integral = 0, last = 0, d = 0;
  bool fresh = true;
  void reset() {
    fresh = true;
    integral = d = last = 0;
  }
  float step(float e, float dt, bool angle = false) {
    if (!(dt > 0 && isfinite(dt) && isfinite(e)))
      return NAN;
    if (angle)
      e = wrap(e);
    if (fabsf(e) <= tolerance)
      e = 0;
    float change = angle ? wrap(e - last) : e - last;
    if (!fresh)
      d += dt / (tau + dt) * (change / dt - d);
    fresh = false;
    last = e;
    float next = clip(integral + ki * dt * e, -limit, limit);
    float output = kp * e + next + kd * d;
    if (fabsf(output) <= limit || e * output < 0)
      integral = next;
    return clip(output, -limit, limit);
  }
};
struct FF {
  float ks = 0, kv = 0, ka = 0;
  float voltage(float v, float a, float supply = 1) const {
    return supply > 0 ? ((v > 0   ? ks
                          : v < 0 ? -ks
                                  : 0) +
                         kv * v + ka * a) /
                            supply
                      : NAN;
  }
};
inline float profile(float v, float distance, float vmax, float accel,
                     float decel, float dt) {
  float goal = fminf(vmax, sqrtf(2 * decel * fmaxf(0, distance)));
  return slew(v, goal, dt * (goal < v ? decel : accel));
}
inline float stick(float x, float dead = .08f) {
  float u = clip((fabsf(x) - dead) / (1 - dead), 0, 1);
  return copysignf(u * u, x);
}
struct StepStats {
  float peak = 0, rise = -1, lastOutside = 0, error = 0;
  void add(float t, float normalized) {
    peak = fmaxf(peak, normalized);
    if (rise < 0 && normalized >= .9f)
      rise = t;
    error = 1 - normalized;
    if (fabsf(error) > .02f)
      lastOutside = t;
  }
  float overshoot() const { return fmaxf(0, peak - 1) * 100; }
};
struct Fit {
  float n = 0, x = 0, y = 0, xx = 0, xy = 0;
  void add(float speed, float volts) {
    n++;
    x += speed;
    y += volts;
    xx += speed * speed;
    xy += speed * volts;
  }
  bool solve(FF &f) {
    float det = n * xx - x * x;
    if (det <= 1e-6f)
      return false;
    f.kv = (n * xy - x * y) / det;
    f.ks = (y - f.kv * x) / n;
    return true;
  }
};
} // namespace rp
