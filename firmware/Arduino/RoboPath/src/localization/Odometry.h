#pragma once
#include "../core/Base.h"
#if defined(ARDUINO) && defined(__AVR__)
#include <Wire.h>
#endif
namespace rp {
struct IMU {
  virtual bool sample(float dt, float &yaw, float &rate) = 0;
};
#ifdef __AVR__
struct MPU6050 : IMU {
  uint8_t address = 0x68;
  float angle = 0, bias = 0;
  bool reg(uint8_t r, uint8_t v) {
    Wire.beginTransmission(address);
    Wire.write(r);
    Wire.write(v);
    return Wire.endTransmission() == 0;
  }
  bool begin() {
    Wire.begin();
    Wire.setWireTimeout(3000, true);
    Wire.beginTransmission(address);
    Wire.write(0x75);
    if (Wire.endTransmission(false) ||
        Wire.requestFrom(address, uint8_t(1)) != 1 || Wire.read() != 0x68)
      return false;
    if (!reg(0x6b, 1) || !reg(0x1b, 0) || !reg(0x1a, 3))
      return false;
    delay(100); // Sensor startup only, before any actuator is enabled.
    return true;
  }
  // At boot, before enabling outputs. A nonzero measured override skips fitting.
  bool beginStationary() {
    if (!begin()) return false;
    if (bias != 0) return isfinite(bias);
    float mean=0, sum=0;
    for (int i=1;i<=250;i++) {
      float yaw, rate;
      delay(8);
      if (!sample(0,yaw,rate) || fabsf(rate)>5*deg) return false;
      float d=rate-mean;
      mean+=d/i;
      sum+=d*(rate-mean);
    }
    if (sum/249 > .25f*deg*deg) return false;
    bias=mean;
    return true;
  }
  bool sample(float dt, float &yaw, float &rate) override {
    Wire.beginTransmission(address);
    Wire.write(0x47);
    if (Wire.endTransmission(false) ||
        Wire.requestFrom(address, uint8_t(2)) != 2)
      return false;
    uint16_t h = Wire.read();
    rate = int16_t((h << 8) | Wire.read()) * (deg / 131) - bias;
    angle += rate * dt;
    yaw = angle;
    return true;
  }
};
#endif
struct Fusion {
  float weight = .15f, bias = 0, threshold = .45f, heading = 0;
  bool update(float encoderDelta, float yaw, float gyro, float dt, float age) {
    if (!(dt > 0 && age >= 0 && age < .1f && weight >= 0 && weight <= 1) ||
        !isfinite(encoderDelta + yaw + gyro + bias + heading))
      return false;
    float predict = heading + encoderDelta;
    float err = wrap(yaw - predict);
    if (fabsf(err) > threshold ||
        fabsf((gyro - bias) * dt - encoderDelta) > threshold)
      return false;
    heading =
        predict + weight * (err + (gyro - bias) * dt - encoderDelta) * .5f;
    return true;
  }
};
inline Pose twoPods(float parallel, float lateral, float dh, float parallelY,
                    float lateralX) {
  return Pose(parallel + parallelY * dh, lateral - lateralX * dh, dh);
}
inline Pose threePods(float left, float right, float lateral, float gap,
                      float lateralX) {
  return gap > 0 ? twoPods((left + right) / 2, lateral, (right - left) / gap, 0,
                           lateralX)
                 : Pose(0, 0, NAN);
}
struct Odometry {
  Pose pose, velocity;
  bool update(Pose delta, float dt) {
    if (!delta.valid() || !(dt > 0 && isfinite(dt)))
      return false;
    float u = delta.h / 2;
    Point d = delta.rotated(pose.h + u) * (fabsf(u) < .0001f ? 1 : sinf(u) / u);
    velocity = Pose(d * (1 / dt), delta.h / dt);
    pose = Pose(pose + d, pose.h + delta.h);
    return pose.valid() && velocity.valid();
  }
  void correct(Pose p, float gain) {
    if (p.valid() && gain >= 0 && gain <= 1)
      pose = Pose(pose + (p - pose) * gain, pose.h + gain * wrap(p.h - pose.h));
  }
};
} // namespace rp
