#pragma once
#include "Odometry.h"
namespace rp {
// Raw cumulative pod counts, heading from an independent onboard IMU.
// Scale conversion is applied before rotational compensation.
struct Tracking {
  Scale parallel, perpendicular;
  float parallelY = 0, lateralX = 0, headingSign = 1;
  IMU *sensor = nullptr;
  float previous = 0;
  int32_t lastA = 0, lastB = 0;
  bool valid() const {
    return parallel.valid() && perpendicular.valid() &&
           isfinite(parallelY + lateralX) && fabsf(parallelY) <= 1 &&
           fabsf(lateralX) <= 1 && fabsf(headingSign) == 1;
  }
  bool begin(IMU &imu, int32_t a = 0, int32_t b = 0) {
    float rate = 0;
    if (!valid() || !imu.sample(.01f, previous, rate) || !isfinite(previous))
      return false;
    sensor = &imu;
    lastA = a;
    lastB = b;
    return true;
  }
  bool read(int32_t a, int32_t b, float dt, float sx, float sy, float sh,
            Pose &delta) {
    float yaw, rate;
    if (!sensor || !sensor->sample(dt, yaw, rate) || !isfinite(yaw + rate))
      return false;
    float dh = wrap(yaw - previous) * headingSign * sh;
    previous = yaw;
    if (fabsf(dh) > .5f)
      return false;
    float dx = parallel.distance(int32_t(uint32_t(a) - uint32_t(lastA))) * sx;
    float dy =
        perpendicular.distance(int32_t(uint32_t(b) - uint32_t(lastB))) * sy;
    lastA = a;
    lastB = b;
    delta = twoPods(dx, dy, dh, parallelY, lateralX);
    return delta.valid();
  }
};
} // namespace rp
