#pragma once
#include "../core/Base.h"
namespace rp {
enum DriveType { HOLONOMIC_3, X_DRIVE, MECANUM };
struct Wheel : Scale {
  Point center, axis;
  float maxRPM = 120;
  bool inverted = false;
  uint8_t pwm = 0, dir = 0, a = 0, b = 0;
  float limit() const { return maxRPM * pi / 30; }
};
struct RobotConfig {
  Wheel w[4];
  uint8_t n = 0, cap = 96, minimum = 0;
  float speed = .3f, accel = .45f, brake = .5f, turn = 1, alpha = 2;
  uint8_t timerMask = 0;
  bool serial1 = false, serial2 = true, serial3 = false, i2c = true;
  void setDriveType(DriveType t, float length = .32f, float width = .32f,
                    float diameter = .1f, float roller = pi / 4) {
    n = t == HOLONOMIC_3 ? 3 : 4;
    if (!(length > 0 && width > 0 && diameter > 0) ||
        (t != HOLONOMIC_3 && t != X_DRIVE && t != MECANUM)) {
      n = 0;
      return;
    }
    const uint8_t pins[] = {2, 3, 18, 19};
    for (int i = 0; i < n; i++) {
      Wheel &v = w[i];
      v.radius = diameter / 2;
      v.pwm = 5 + i;
      v.dir = 22 + i;
      v.a = pins[i];
      v.b = 26 + i;
      if (n == 3) {
        float a = i * 2 * pi / 3;
        v.center = Point(length / 2, 0).rotated(a);
        v.axis = Point(0, 1).rotated(a);
      } else {
        float x = i < 2 ? 1 : -1, y = i % 2 ? -1 : 1;
        v.center = Point(x * length / 2, y * width / 2);
        v.axis = t == MECANUM ? Point(1, -x * y * tanf(roller))
                              : Point(1, -x * y) * .70710678f;
      }
    }
  }
  bool valid(bool mega = true) const {
    if ((n != 3 && n != 4) || minimum > cap || !cap ||
        !(speed > 0 && accel > 0 && brake > 0 && turn > 0 && alpha > 0) ||
        !isfinite(speed + accel + brake + turn + alpha))
      return false;
    bool used[70] = {true, true};
    used[14] = used[15] = serial3;
    used[16] = used[17] = serial2;
    used[18] = used[19] = serial1;
    used[20] = used[21] = i2c;
    for (int i = 0; i < n; i++) {
      const Wheel &v = w[i];
      if (!v.valid() || !v.axis.valid() || !v.center.valid() ||
          v.axis.len() < .0001f || !(v.maxRPM > 0) || !isfinite(v.limit()))
        return false;
      if (!mega)
        continue;
      uint8_t p = v.pwm;
      if (!((p >= 2 && p <= 13) || (p >= 44 && p <= 46)) ||
          !(v.a == 2 || v.a == 3 || (v.a >= 18 && v.a <= 21)) || v.mode == 4)
        return false;
      int timer = p >= 44             ? 5
                  : p == 4 || p == 13 ? 0
                  : p >= 11           ? 1
                  : p >= 9            ? 2
                  : p >= 6            ? 4
                                      : 3;
      if (timerMask & (1 << timer))
        return false;
      uint8_t pins[] = {p, v.dir, v.a, v.b};
      for (auto pin : pins) {
        if (pin >= 70 || used[pin])
          return false;
        used[pin] = true;
      }
    }
    return true;
  }
};
class Kinematics {
  float a[4][3] = {}, inv[3][4] = {}, limit[4] = {};
  int n = 0;

public:
  bool begin(const RobotConfig &c) {
    n = 0;
    if (!c.valid(false))
      return false;
    float g[3][6] = {};
    for (int i = 0; i < c.n; i++) {
      const Wheel &w = c.w[i];
      limit[i] = w.limit();
      a[i][0] = w.axis.x / w.radius;
      a[i][1] = w.axis.y / w.radius;
      a[i][2] = w.center.x * a[i][1] - w.center.y * a[i][0];
      for (int j = 0; j < 3; j++)
        for (int k = 0; k < 3; k++)
          g[j][k] += a[i][j] * a[i][k];
    }
    for (int i = 0; i < 3; i++)
      g[i][3 + i] = 1;
    for (int i = 0; i < 3; i++) {
      int p = i;
      for (int j = i + 1; j < 3; j++)
        if (fabsf(g[j][i]) > fabsf(g[p][i]))
          p = j;
      float b = g[p][i];
      if (!isfinite(b) || fabsf(b) < 1e-5f)
        return false;
      for (int j = 0; j < 6; j++) {
        float tmp = g[i][j];
        g[i][j] = g[p][j] / b;
        if (p != i)
          g[p][j] = tmp;
      }
      for (int j = 0; j < 3; j++)
        if (i != j) {
          float m = g[j][i];
          for (int k = 0; k < 6; k++)
            g[j][k] -= m * g[i][k];
        }
    }
    for (int j = 0; j < 3; j++)
      for (int i = 0; i < c.n; i++) {
        inv[j][i] = 0;
        for (int k = 0; k < 3; k++)
          inv[j][i] += g[j][3 + k] * a[i][k];
        if (!isfinite(inv[j][i]))
          return false;
      }
    n = c.n;
    return true;
  }
  float inverse(Pose v, float *out) const {
    float s = 1;
    for (int i = 0; i < n; i++) {
      out[i] = a[i][0] * v.x + a[i][1] * v.y + a[i][2] * v.h;
      s = fmaxf(s, fabsf(out[i]) / limit[i]);
    }
    for (int i = 0; i < n; i++)
      out[i] /= s;
    return 1 / s;
  }
  Pose forward(const float *w) const {
    float r[3] = {};
    for (int i = 0; i < n; i++)
      for (int j = 0; j < 3; j++)
        r[j] += inv[j][i] * w[i];
    return Pose(r[0], r[1], r[2]);
  }
};
} // namespace rp
