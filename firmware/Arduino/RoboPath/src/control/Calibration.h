#pragma once
#include "../core/Base.h"
namespace rp {
// Body frame. Distances in m, yaw in radians. Never scale independent pod
// deltas.
struct Calibration {
  float forwardFF = 1, leftFF = 1, turnFF = 1;
  float forwardScale = 1, leftScale = 1, yawScale = 1;
  float forwardSpeed = 2, leftSpeed = 2, forwardBrake = 5, leftBrake = 5;
  float lateralKp = 0, delay = 0, turnBrake = 8;
  bool valid() const {
    return forwardFF >= .5f && forwardFF <= 2 && leftFF >= .5f && leftFF <= 2 &&
           turnFF >= .5f && turnFF <= 2 && forwardScale >= .25f &&
           forwardScale <= 4 && leftScale >= .25f && leftScale <= 4 &&
           yawScale >= .25f && yawScale <= 4 && forwardSpeed >= .02f &&
           forwardSpeed <= 2 && leftSpeed >= .02f && leftSpeed <= 2 &&
           forwardBrake >= .05f && forwardBrake <= 5 && leftBrake >= .05f &&
           leftBrake <= 5 && lateralKp >= 0 && lateralKp <= 10 && delay >= 0 &&
           delay <= .5f && turnBrake >= .05f && turnBrake <= 8;
  }
  Pose correct(Pose d) const {
    return Pose(d.x * forwardScale, d.y * leftScale, d.h * yawScale);
  }
  // Distance needed after a command delay followed by constant deceleration.
  float approach(float distance, float deceleration) const {
    float lag = delay * deceleration;
    return sqrtf(lag * lag + 2 * deceleration * fmaxf(0, distance)) - lag;
  }
  float directional(Point unit, float forward, float left) const {
    float x = unit.x / forward, y = unit.y / left;
    return 1 / sqrtf(fmaxf(1e-8f, x * x + y * y));
  }
  Point constrainSpeed(Point v) const {
    float ratio = directional(v, forwardSpeed, leftSpeed);
    return v * fminf(1, ratio);
  }
};
} // namespace rp
