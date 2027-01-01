#pragma once
#include "control/Calibration.h"
#include "control/Control.h"
#include "drivetrain/Drive.h"
#include "localization/Odometry.h"
#include "localization/Tracking.h"
#include "localization/OpticalPair.h"
#include "pathing/Path.h"
#include "storage/Tuning.h"
namespace rp {
#ifdef __AVR__
struct Channel {
  Counter *counter;
  volatile uint8_t *a, *b;
  uint8_t ma, mb;
  void edge() { counter->edge(*a & ma, *b & mb); }
};
inline Channel *channels() {
  static Channel ch[4];
  return ch;
}
template <int I> void interruptEdge() { channels()[I].edge(); }
#endif
class RoboRobot {
  friend struct Bench;
  int32_t counts[4] = {};
  Calibration cal;
  Tracking *pods = nullptr;
  bool wheelFeedback = true;
  float stalled[3] = {};
  int32_t podA = 0, podB = 0;
  // Optional body displacement source. False signals stale or invalid sensors.
  bool (*localize)(float, Pose &) = nullptr;
  RobotConfig cfg;
  Kinematics k;
  MD30C motor[4];
  PID pid[4];
  Clock clock;
  Safety safety;
  Odometry odom;
  PathChain chain;
  uint8_t index = 0;
  float t = 0, elapsed = 0, ramp = 0, idle[4] = {}, linkAge = 0, settled = 0;
  Pose command, manualTarget;
  bool active = false, paused = false, remote = false, fired = false,
       ready = false;
  uint8_t stopPin = 255;
  void zero() {
    for (int i = 0; i < 4; i++) {
      if (ready && i < cfg.n)
        motor[i].stop();
      pid[i].reset();
      target[i] = idle[i] = 0;
    }
    for (float &v : stalled)
      v = 0;
    command = Pose();
    ramp = 0;
  }
  void fail(Fault f) {
    safety.trip(f);
    stop();
  }
  void start() {
    active = true;
    paused = fired = remote = false;
    elapsed = t = settled = 0;
  }
  bool move(Pose q) {
    if (!q.valid())
      return false;
    Path p;
    p.addLine(odom.pose, q);
    p.setLinearHeading(odom.pose.h, q.h);
    p.speed = cfg.speed;
    p.accel = cfg.accel;
    p.brake = cfg.brake;
    return followPath(p);
  }
  bool relative(float x, float y) {
    return move(Pose(odom.pose + Point(x * .01f, y * .01f).rotated(odom.pose.h),
                     odom.pose.h));
  }
  Pose guide(float dt) {
    Path &p = chain.paths[index];
    Pose q = odom.pose;
    elapsed += dt;
    if (elapsed > p.timeout) {
      fail(TIMEOUT);
      return Pose();
    }
    Point end = p.p[3] - q;
    t = p.length() < .0001f ? 1 : p.closest(q, t);
    if (end.len() < p.tolerance && t > .9f)
      t = 1;
    if (!fired && t >= p.marker && p.callback) {
      fired = true;
      p.callback(t);
      if (!active || paused)
        return Pose();
    }
    float remaining = p.length() - p.distance(t);
    bool blend = index + 1 < chain.count &&
                 p.tangent(1).dot(chain.paths[index + 1].tangent(0)) > .98f &&
                 fabsf(wrap(p.heading(1) - chain.paths[index + 1].heading(0))) <
                     p.angleTolerance;
    float err = wrap(p.heading(t) - q.h);
    if (!isfinite(err + remaining)) {
      fail(INVALID);
      return Pose();
    }
    if (t > .98f && end.len() < p.tolerance && fabsf(err) < p.angleTolerance) {
      settled += dt;
      if (blend || (settled >= .05f && odom.velocity.len() < .05f &&
                    fabsf(odom.velocity.h) < .12f)) {
        if (index + 1 == chain.count) {
          stop();
          t = 1;
          return Pose();
        }
        index++;
        start();
        if (!blend)
          zero();
        return command.len() > 0 ? Pose(command.rotated(q.h), command.h)
                                 : Pose();
      }
    } else
      settled = 0;
    float vmax = fminf(cfg.speed, p.speed);
    if (blend) {
      remaining += chain.paths[index + 1].length();
      vmax = fminf(vmax, chain.paths[index + 1].speed);
    }
    Point axis = p.tangent(t).rotated(-q.h);
    float braking =
        fminf(fminf(cfg.brake, p.brake),
              cal.directional(axis, cal.forwardBrake, cal.leftBrake));
    vmax = fminf(vmax, cal.directional(axis, cal.forwardSpeed, cal.leftSpeed));
    float curve = p.curvature(t);
    vmax = fminf(vmax, sqrtf(cfg.accel / (fabsf(curve) + .0001f)));
    float entry = fminf(vmax, cal.approach(remaining, braking));
    ramp = slew(ramp, entry,
                dt * (entry < ramp ? braking : fminf(cfg.accel, p.accel)));
    // A missed blend must recover the endpoint before advancing.
    bool finish = t >= 1.f || (!blend && remaining < .065f);
    Point error = (finish ? end : p.at(t) - q).rotated(-q.h);
    Point correction(error.x * tuning.position,
                     error.y *
                         (cal.lateralKp > 0 ? cal.lateralKp : tuning.position));
    Point v = correction.rotated(q.h);
    if (!finish)
      v = v + p.tangent(t) * ramp;
    float omega = fminf(
        cfg.turn, cal.approach(fabsf(err), fminf(cfg.alpha, cal.turnBrake)));
    return Pose(v.limited(vmax), clip(err * tuning.heading, -omega, omega));
  }

public:
  Counter counter[4], parallelCount, sideCount;
  float measured[4] = {}, target[4] = {};
  Tuning tuning;
  uint32_t executionUs = 0;
  bool setLocalizer(bool (*source)(float, Pose &)) {
    if (armed() || pods)
      return false;
    localize = source;
    return true;
  }
  void correctPose(Pose observation, float gain) {
    odom.correct(observation, gain);
  }
  bool begin(const RobotConfig &c, const Calibration &profile = Calibration(),
             Tracking *tracking = nullptr, bool useWheelEncoders = true) {
    if (ready)
      return false;
    if (!profile.valid() || !c.valid() || !k.begin(c)) {
      fail(CONFIG);
      return false;
    }
    if ((tracking && localize) || (!useWheelEncoders && !tracking) ||
        (tracking && (!tracking->valid() || !tracking->sensor))) {
      fail(CONFIG);
      return false;
    }
    if (tracking) {
      uint8_t mode = tracking->parallel.mode;
      bool opticalPair = mode == 2 && !useWheelEncoders;
      if (mode != tracking->perpendicular.mode || (mode != 1 && !opticalPair) ||
          (opticalPair && c.serial1)) {
        fail(CONFIG);
        return false;
      }
#if defined(ARDUINO) && !defined(__AVR_ATmega2560__)
      if (opticalPair) {
        fail(CONFIG);
        return false;
      }
#endif
      if (!useWheelEncoders) {
        for (uint8_t i=0; i<c.n; ++i) {
          uint8_t pins[] = {c.w[i].pwm, c.w[i].dir};
          for (uint8_t pin : pins)
            if (pin == 2 || pin == 3 || (opticalPair ? (pin == 18 || pin == 19)
                                                      : (pin == 26 || pin == 27))) {
              fail(CONFIG);
              return false;
            }
        }
      }
    }
    pods = tracking;
    wheelFeedback = useWheelEncoders;
    cfg = c;
    cal = profile;
#ifdef __AVR__
    void (*isr[])() = {interruptEdge<0>, interruptEdge<1>, interruptEdge<2>,
                       interruptEdge<3>};
#endif
    for (int i = 0; i < c.n; i++) {
      const Wheel &w = cfg.w[i];
      motor[i].invert = w.inverted;
      motor[i].cap = c.cap;
      motor[i].minimum = c.minimum;
      motor[i].begin(w.pwm, w.dir);
#ifdef __AVR__
      if (!wheelFeedback)
        continue;
      pinMode(w.a, INPUT);
      pinMode(w.b, INPUT);
      channels()[i] = {counter + i, portInputRegister(digitalPinToPort(w.a)),
                       portInputRegister(digitalPinToPort(w.b)),
                       digitalPinToBitMask(w.a), digitalPinToBitMask(w.b)};
      attachInterrupt(digitalPinToInterrupt(w.a), isr[i],
                      w.mode == 1 ? RISING : CHANGE);
#endif
    }
#ifdef __AVR__
#if defined(__AVR_ATmega2560__)
    if (pods && !wheelFeedback && pods->parallel.mode == 2)
      optical::begin(parallelCount, sideCount);
#endif
    if (pods && !wheelFeedback && pods->parallel.mode == 1) {
      for (uint8_t i = 0; i < 2; i++) {
        uint8_t a = 2 + i, b = 26 + i;
        pinMode(a, INPUT);
        pinMode(b, INPUT);
        channels()[i] = {i ? &sideCount : &parallelCount,
                         portInputRegister(digitalPinToPort(a)),
                         portInputRegister(digitalPinToPort(b)),
                         digitalPinToBitMask(a), digitalPinToBitMask(b)};
        attachInterrupt(digitalPinToInterrupt(a), isr[i], RISING);
      }
    }
#endif
    ready = true;
    return true;
  }
  bool useStopPin(uint8_t pin) {
    if (!ready || safety.armed || pin < 30 || pin > 43)
      return false;
    for (int i = 0; i < cfg.n; i++) {
      Wheel &w = cfg.w[i];
      if (pin == w.dir || pin == w.b)
        return false;
    }
    stopPin = pin;
#ifdef ARDUINO
    pinMode(pin, INPUT_PULLUP);
#endif
    return true;
  }
  bool interlock() const {
#ifdef ARDUINO
    return stopPin != 255 && digitalRead(stopPin) == LOW;
#else
    return true;
#endif
  }
  bool arm() {
#ifdef ARDUINO
#ifndef __AVR__
    return false;
#endif
#endif
    if (!ready || !interlock() || !tuning.valid() || safety.armed)
      return false;
#ifdef ARDUINO
    clock.last = micros();
#endif
    for (int i = 0; i < cfg.n; i++)
      counter[i].read(true);
    return safety.arm();
  }
  bool armed() const { return safety.armed; }
  Fault fault() const { return safety.fault; }
  void acknowledge() {
    if (interlock())
      safety.acknowledge();
  }
  void stop() {
    active = paused = remote = false;
    zero();
  }
  void disarm() {
    stop();
    safety.armed = false;
  }
  void emergencyStop() { fail(ESTOP); }
  void pause() {
    if (active) {
      paused = true;
      zero();
    }
  }
  void resume() { paused = false; }
  bool manualActive() const { return remote; }
  bool isBusy() const { return active || remote; }
  Pose getPose() const { return odom.pose; }
  Pose getVelocity() const { return odom.velocity; }
  float getPathProgress() const { return t; }
  uint32_t overruns() const { return clock.overruns; }
  void setPoseCm(float x, float y, float h) {
    Pose p(x * .01f, y * .01f, h * deg);
    if (!isBusy() && p.valid())
      odom.pose = p;
  }
  bool followPath(const Path &p) {
    if (!armed() || isBusy() || !p.valid())
      return false;
    chain.count = 0;
    if (!chain.add(p))
      return false;
    index = 0;
    start();
    return true;
  }
  bool followPath(const PathChain &c) {
    if (!armed() || isBusy() || !c.count || c.count > 5)
      return false;
    chain.count = 0;
    for (int i = 0; i < c.count; i++)
      if (!chain.add(c.paths[i]))
        return false;
    index = 0;
    start();
    return true;
  }
  bool moveToCm(float x, float y, float h) {
    return move(Pose(x * .01f, y * .01f, h * deg));
  }
  bool moveForwardCm(float cm) { return relative(cm, 0); }
  bool moveBackwardCm(float cm) { return relative(-cm, 0); }
  bool moveLeftCm(float cm) { return relative(0, cm); }
  bool moveRightCm(float cm) { return relative(0, -cm); }
  bool rotateToDeg(float h) { return move(Pose(odom.pose, h * deg)); }
  bool rotateByDeg(float h) {
    return move(Pose(odom.pose, odom.pose.h + h * deg));
  }
  bool manual(Pose v, bool field = false, float scale = 1) {
    if (!armed())
      return false;
    if (!v.valid() || !(scale >= 0 && scale <= 1)) {
      fail(INVALID);
      return false;
    }
    if (active)
      stop();
    remote = true;
    linkAge = 0;
    manualTarget = Pose(
        (field ? Point(v) : v.rotated(odom.pose.h)).limited(cfg.speed) * scale,
        clip(v.h, -cfg.turn, cfg.turn) * scale);
    return true;
  }
#ifdef __AVR__
  bool saveTuning() { return !armed() && Record().save(tuning); }
  bool loadTuning() { return !armed() && Record().load(tuning); }
  void factoryReset() {
    if (!armed()) {
      Record().erase();
      tuning = Tuning();
    }
  }
#endif
  void step(float dt, Pose delta) {
    if (!ready)
      return;
    if (!(dt > 0 && dt <= .05f)) {
      if (armed())
        fail(OVERRUN);
      return;
    }
    if (pods) {
#ifdef __AVR__
      ATOMIC_BLOCK(ATOMIC_RESTORESTATE)
#endif
      {
        podA = parallelCount.read();
        podB = sideCount.read();
      }
      if (!pods->read(podA, podB, dt, cal.forwardScale, cal.leftScale,
                      cal.yawScale, delta)) {
        fail(SENSOR);
        return;
      }
    } else if (!localize)
      delta = cal.correct(delta);
    if ((localize && !localize(dt, delta)) || !odom.update(delta, dt)) {
      fail(SENSOR);
      return;
    }
    if (!armed() || !isBusy() || paused)
      return;
    if (!tuning.valid()) {
      fail(INVALID);
      return;
    }
    if (remote && (linkAge += dt) > .2f) {
      fail(LINK);
      return;
    }
    Pose wanted = remote ? manualTarget : guide(dt);
    if (!isBusy() || paused)
      return;
    if (!wanted.valid()) {
      fail(INVALID);
      return;
    }
    Point body = cal.constrainSpeed(wanted.rotated(-odom.pose.h));
    Point dir = command * (1 / fmaxf(command.len(), 1e-6f));
    float rate = body.len() > command.len()
                     ? cfg.accel
                     : fminf(cfg.brake, cal.directional(dir, cal.forwardBrake,
                                                        cal.leftBrake));
    command = Pose(command + (body - command).limited(rate * dt),
                   slew(command.h, wanted.h,
                        (fabsf(wanted.h) < fabsf(command.h)
                             ? fminf(cfg.alpha, cal.turnBrake)
                             : cfg.alpha) *
                            dt));
    if (pods) {
      float goal[] = {command.x, command.y, command.h},
            sense[] = {delta.x / dt, delta.y / dt, delta.h / dt};
      for (int i = 0; i < 3; i++) {
        if (fabsf(goal[i]) > (i == 2 ? .16f : .055f) && goal[i] * sense[i] <= 0)
          stalled[i] += dt;
        else
          stalled[i] = 0;
        if (stalled[i] > .45f) {
          fail(SENSOR);
          return;
        }
      }
    }
    Pose mix = command;
#if defined(__AVR_ATmega2560__)
    if (pods && !wheelFeedback && pods->parallel.mode == 2)
      optical::begin(parallelCount, sideCount);
#endif
    if (pods && !wheelFeedback && pods->parallel.mode == 1) {
      mix.x *= cal.forwardFF;
      mix.y *= cal.leftFF;
      mix.h *= cal.turnFF;
    }
    k.inverse(mix, target);
    for (int i = 0; i < cfg.n; i++) {
      if (!isfinite(target[i] + measured[i])) {
        fail(SENSOR);
        return;
      }
      if (!wheelFeedback) {
        motor[i].ramp(target[i] / cfg.w[i].limit(), dt, 3, 5);
        continue;
      }
      if (fabsf(target[i]) > 1 &&
          (fabsf(measured[i]) < .01f || target[i] * measured[i] < 0))
        idle[i] += dt;
      else
        idle[i] = 0;
      if (idle[i] > .45f || fabsf(measured[i]) > cfg.w[i].limit() * 2) {
        fail(ENCODER);
        return;
      }
      pid[i].kp = tuning.wheel;
      pid[i].ki = tuning.integral;
      pid[i].limit = .35f;
      float u = target[i] / cfg.w[i].limit() +
                pid[i].step(target[i] - measured[i], dt);
      if (fabsf(target[i]) < .001f) {
        u = 0;
        pid[i].reset();
      }
      motor[i].ramp(clip(u, -1, 1), dt, 3, 5);
    }
  }
  void update() {
#ifdef ARDUINO
    if (!ready)
      return;
    if (armed() && !interlock()) {
      emergencyStop();
      return;
    }
    uint32_t now = micros(), us = clock.tick(now);
    if (!us)
      return;
    float dt = us * 1e-6f, d[4] = {};
    for (int i = 0; i < cfg.n; i++) {
      int32_t ticks = counter[i].read(true);
      counts[i] = int32_t(uint32_t(counts[i]) + uint32_t(ticks));
      d[i] = cfg.w[i].countRadians(ticks);
      measured[i] = d[i] / dt;
    }
    step(dt, k.forward(d));
    executionUs = micros() - now;
#endif
  }
};
} // namespace rp
using rp::HOLONOMIC_3;
using rp::MECANUM;
using rp::Path;
using rp::PathChain;
using rp::Point;
using rp::Pose;
using rp::RoboRobot;
using rp::RobotConfig;
using rp::X_DRIVE;
