#pragma once
#include "../core/Base.h"
namespace rp {
struct Path {
  Point p[4];
  float arc[17] = {};
  float h0 = 0, h1 = 0, speed = .25f, accel = .4f, brake = .45f,
        tolerance = .015f, angleTolerance = .04f, timeout = 20;
  bool tangentHeading = false;
  float (*custom)(float) = nullptr;
  void (*callback)(float) = nullptr;
  float marker = .5f;
  Point at(float t) const {
    float s = 1 - t;
    return p[0] * (s * s * s) + p[1] * (3 * s * s * t) +
           p[2] * (3 * s * t * t) + p[3] * (t * t * t);
  }
  Point derivative(float t) const {
    float s = 1 - t;
    return (p[1] - p[0]) * (3 * s * s) + (p[2] - p[1]) * (6 * s * t) +
           (p[3] - p[2]) * (3 * t * t);
  }
  Point second(float t) const {
    return (p[2] - p[1] * 2 + p[0]) * (6 * (1 - t)) +
           (p[3] - p[2] * 2 + p[1]) * (6 * t);
  }
  Point tangent(float t) const {
    Point d = derivative(t);
    return d * (1 / fmaxf(1e-7f, d.len()));
  }
  Point normal(float t) const {
    Point u = tangent(t);
    return Point(-u.y, u.x);
  }
  float curvature(float t) const {
    Point u = derivative(t);
    return normal(t).dot(second(t)) / fmaxf(1e-8f, u.dot(u));
  }
  void addBezier(Point a, Point b, Point c, Point d) {
    p[0] = a;
    p[1] = b;
    p[2] = c;
    p[3] = d;
    Point prev = a;
    for (int i = 1; i <= 16; i++) {
      Point q = at(i / 16.f);
      arc[i] = arc[i - 1] + (q - prev).len();
      prev = q;
    }
  }
  void addBezier(Point a, Point b, Point c) {
    addBezier(a, a + (b - a) * (2.f / 3), c + (b - c) * (2.f / 3), c);
  }
  void addLine(Point a, Point b) { addBezier(a, (a + b) * .5f, b); }
  float length() const { return arc[16]; }
  float distance(float t) const {
    if (!isfinite(t))
      return NAN;
    float u = clip(t, 0, 1) * 16;
    int i = int(u);
    return i == 16 ? length() : arc[i] + (u - i) * (arc[i + 1] - arc[i]);
  }
  float closest(Point q, float start = 0) const {
    float t = start;
    for (int j = 0; j < 4; j++) {
      Point e = at(t) - q, d = derivative(t);
      float den = d.dot(d);
      if (den < 1e-9f)
        break;
      t = clip(t - e.dot(d) / den, start, fminf(1, start + .15f));
    }
    return t;
  }
  void setConstantHeading(float h) { setLinearHeading(h, h); }
  void setLinearHeading(float a, float b) {
    h0 = a;
    h1 = b;
    tangentHeading = false;
    custom = nullptr;
  }
  void setMaxVelocity(float v) { speed = v; }
  void setMaxAcceleration(float a) { accel = a; }
  float heading(float t) const {
    if (custom)
      return custom(t);
    if (tangentHeading) {
      Point d = derivative(t);
      return atan2f(d.y, d.x);
    }
    return h0 + wrap(h1 - h0) * t;
  }
  void reverse() {
    Point a = p[0], b = p[1];
    addBezier(p[3], p[2], b, a);
    float h = h0;
    h0 = h1;
    h1 = h;
  }
  bool valid() const {
    for (int i = 0; i < 4; i++)
      if (!p[i].valid())
        return false;
    for (int i = 1; i <= 16; i++)
      if (!isfinite(arc[i]) || arc[i] < arc[i - 1])
        return false;
    if (length() > .0001f &&
        (derivative(0).len() < 1e-6f || derivative(1).len() < 1e-6f))
      return false;
    return speed > 0 && accel > 0 && brake > 0 && timeout > 0 &&
           tolerance > 0 && angleTolerance > 0 &&
           isfinite(length() + h0 + h1 + speed + accel + brake + timeout +
                    tolerance + angleTolerance) &&
           marker >= 0 && marker <= 1;
  }
};
struct PathChain {
  Path paths[5];
  uint8_t count = 0;
  bool add(const Path &p) {
    if (count >= 5 || !p.valid() ||
        (count && (paths[count - 1].p[3] - p.p[0]).len() > .001f))
      return false;
    paths[count++] = p;
    return true;
  }
};
} // namespace rp
