#pragma once
#include "RoboPath.h"
#include "communication/Frame.h"
namespace rp {
// Separate development firmware. USB selects one trial. Only D30 starts it.
// Never include this in a Solo competition sketch.
struct Bench {
  Frame in, out;
  uint32_t heartbeat = 0, selected = 0, began = 0, last = 0;
  uint16_t tag = 0;
  int32_t biasMicroDps = 0;
  uint8_t level = 100;
  uint8_t mode = 0, phase = 0, seq = 0;
  bool ready = false, released = false;
  Pose origin, previous;
  float travel = 0;
  int32_t initial = 0;
  // 9 body drive, 10 field drive and 11 bounded hold step.
  uint32_t driveTime = 0;
  uint8_t direction = 0;
  bool steering() const { return mode == 9 || mode == 10; }
  void steer(RoboRobot &r, uint8_t command, uint32_t now) {
    if (!steering() || phase != 2) return;
    if (command > 6 || (direction && now - driveTime > 180)) {
      finish(r,4);
      return;
    }
    direction = command;
    driveTime = now;
    if (!command) r.stop();
  }
  Pose driveVector() const {
    return Pose(direction==1 ? .1f : direction==2 ? -.1f : 0,
                direction==3 ? .1f : direction==4 ? -.1f : 0,
                direction==5 ? .35f : direction==6 ? -.35f : 0);
  }
  // Same body-frame feedback gains as the follower, with conservative caps.
  Pose holdVector(const RoboRobot &r, Pose q) const {
    Point e = (Point(.05f,0)-q).rotated(-q.h);
    float lateral = r.cal.lateralKp > 0 ? r.cal.lateralKp : r.tuning.position;
    Point u(e.x*r.tuning.position,e.y*lateral);
    float yaw = wrap(5*deg-q.h);
    float limit = fminf(.16f,r.cal.approach(fabsf(yaw),fminf(r.cfg.alpha,r.cal.turnBrake)));
    return Pose(u.limited(.08f),clip(yaw*r.tuning.heading,-limit,limit));
  }
  void finish(RoboRobot &r, uint8_t result) {
    r.disarm();
    direction = 0;
    phase = result;
    released = false;
  }
  bool choose(RoboRobot &r, uint8_t test, bool held, uint32_t now, bool route, uint8_t power = 100) {
    if (phase==1 || phase==2 || (power!=100 && (test<5 || test>7 || (power!=60 && power!=80))) || !ready || held || r.armed() || r.fault() != OK || !r.interlock() ||
        !test || test > 11 || (test <= 4 && test > r.cfg.n) ||
        (test == 8 && !route))
      return false;
    direction = 0;
    level = power;
    mode = test;
    phase = 1;
    released = false;
    selected = heartbeat = now;
    return true;
  }
  void tick(RoboRobot &r, const PathChain &route, Pose start, uint32_t now,
            bool held) {
    if (phase != 1 && phase != 2)
      return;
    if (!r.interlock() || r.fault() != OK || now - heartbeat > 300) {
      finish(r, 4);
      return;
    }
    if (phase == 1) {
      if (now - selected > 10000) {
        finish(r, 4);
        return;
      }
      if (!held) {
        released = true;
        return;
      }
      if (!released)
        return;
      if (mode == 8)
        r.setPoseCm(start.x * 100, start.y * 100, start.h / rp::deg);
      else
        r.setPoseCm(0, 0, 0);
      if (!r.arm()) {
        finish(r, 4);
        return;
      }
      origin = previous = r.getPose();
      travel = 0;
      began = now;
      phase = 2;
      if (mode <= 4)
        initial = r.counts[mode - 1];
      if (mode == 8 && !r.followPath(route)) {
        finish(r, 4);
        return;
      }
    }
    if (!held || !r.armed()) {
      finish(r, 4);
      return;
    }
    uint32_t age = now - began;
    Pose q = r.getPose();
    travel += (q - previous).len();
    previous = q;
    if (!q.valid() || !isfinite(travel)) {
      finish(r, 4);
      return;
    }
    if (steering()) {
      if (travel > .60f || fabsf(q.h) > 120*deg ||
          (direction && now-driveTime > 180)) {
        finish(r,4);
      } else if (age >= 12000) {
        finish(r,3);
      } else if (direction && !r.manual(driveVector(),mode==10)) {
        finish(r,4);
      }
      return;
    }
    if (mode==11) {
      if (travel > .25f || q.len() > .13f || fabsf(q.h) > 20*deg)
        finish(r,4);
      else if (age >= 6000)
        finish(r,3);
      else if (!r.manual(holdVector(r,q)))
        finish(r,4);
      return;
    }
    if (mode <= 4) {
      int i = mode - 1;
      int32_t ticks = int32_t(uint32_t(r.counts[i]) - uint32_t(initial));
      if (age >= (r.wheelFeedback ? 900 : 450) ||
          fabsf(float(ticks)) >= r.cfg.w[i].cpr() * 2) {
        finish(r, 3);
        return;
      }
      if (r.wheelFeedback && age >= 400 && ticks == 0) {
        finish(r, 4);
        return;
      }
      // Bounded positive jog. Direction must be verified visually on a stand.
      r.motor[i].write(fminf(1, 48.f / r.cfg.cap));
      return;
    }
    if (mode == 8) {
      if (!r.isBusy()) {
        finish(r, 3);
        return;
      }
      if (age >= 30000 || travel > 6) {
        finish(r, 4);
        return;
      }
      return;
    }
    if (travel > .45f || fabsf(q.h) > .85f) {
      finish(r, 4);
      return;
    }
    if (age >= 1700) {
      finish(r, 3);
      return;
    }
    if (!r.manual(Pose(mode == 5 ? .18f : 0, mode == 6 ? .18f : 0,
                       mode == 7 ? .4f : 0), false, level/100.f))
      finish(r, 4);
  }
#ifdef __AVR__
  void begin(uint16_t fingerprint) {
    tag = fingerprint;
    pinMode(30, INPUT_PULLUP);
    Serial.begin(115200);
    ready = true;
  }
  void update(RoboRobot &r, const PathChain &route, Pose start) {
    if (!ready)
      return;
    uint32_t now = millis();
    bool held = digitalRead(30) == LOW;
    if (phase == 2 && (!held || now - heartbeat > 300 || (direction && now-driveTime > 180)))
      finish(r, 4);
    r.update();
    for (int j = 0; j < 32 && Serial.available(); j++)
      if (in.push(Serial.read(), now)) {
        uint8_t *b = in.b;
        if (b[1] == 34 && b[3] == 0) {
          finish(r, 4);
          continue;
        }
        if (b[1]==36 && b[3]==4 && b[4]==uint8_t(tag) &&
            b[5]==uint8_t(tag >> 8) && b[6]==mode) {
          steer(r,b[7],now);
          continue;
        }
        if ((b[3] != 3 && !(b[1]==32 && b[3]==4)) || b[4] != uint8_t(tag) || b[5] != uint8_t(tag >> 8))
          continue;
        if (b[1] == 33 && b[6] == mode)
          heartbeat = now;
        if (b[1] == 32)
          choose(r, b[6], held, now, route.count > 0, b[3]==4 ? b[7] : 100);
      }
    tick(r, route, start, now, held);
    if (now - last < 40 || Serial.availableForWrite() < 54)
      return;
    last = now;
    uint8_t data[48] = {};
    memcpy(data, &now, 4);
    memcpy(data + 4, r.counts, 16);
    // Jog packets carry motor counts if present. All other pod packets carry
    // raw tracking counts.
    if (r.pods && (!r.wheelFeedback || mode == 0 || mode > 4 || phase != 2)) {
      memset(data + 4, 0, 16);
      memcpy(data + 4, &r.podA, 4);
      memcpy(data + 8, &r.podB, 4);
      memcpy(data + 12, &biasMicroDps, 4);
      data[16]='R'; data[17]='P'; data[18]=5; data[19]=0;
    }
    Pose q = r.getPose(), v = r.getVelocity();
    float values[] = {q.x, q.y, q.h, v.x, v.y, v.h};
    memcpy(data + 20, values, 24);
    memcpy(data + 44, &tag, 2);
    data[46] = (phase << 4) | mode;
    data[47] = uint8_t(r.fault()) | (held ? 64 : 0) | (r.interlock() ? 0 : 128);
    uint8_t n = out.make(35, seq++, data, 48);
    Serial.write(out.b, n);
  }
#endif
};
} // namespace rp
