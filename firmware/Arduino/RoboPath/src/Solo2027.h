#pragma once
#include "RoboPath.h"
namespace rp {
// Drive-only. Start and resume are deliberate rising events, never boot levels.
// Supply remaining time from the match clock when commissioning a retry.
struct SoloInputs {
  bool started = false, frozen = false, ended = false;
  bool startReady = false, resumeReady = false;
  uint32_t epoch = 0;
  void tick(RoboRobot &robot, const PathChain &route, uint32_t now, bool start,
            bool freeze, bool resume, uint32_t budget = 180000UL) {
    if (ended)
      return;
    if (!started) {
      if (!start)
        startReady = true;
      if (!start || !startReady)
        return;
      startReady = false;
      if (freeze || resume || budget == 0 || budget > 180000UL || !robot.arm())
        return;
      if (!robot.followPath(route)) {
        robot.disarm();
        ended = true;
        return;
      }
      epoch = now;
      started = true;
    }
    if (!robot.armed() || !robot.isBusy() || now - epoch >= budget) {
      robot.disarm();
      ended = true;
      return;
    }
    if (freeze) {
      if (!frozen)
        robot.pause();
      frozen = true;
      resumeReady = false;
    } else if (frozen) {
      if (!resume)
        resumeReady = true;
      if (resume && resumeReady) {
        robot.resume();
        frozen = false;
        resumeReady = false;
      }
    }
  }
#ifdef __AVR__
  void begin() {
    pinMode(30, INPUT_PULLUP);
    pinMode(31, INPUT_PULLUP);
    pinMode(32, INPUT_PULLUP);
  }
  void update(RoboRobot &r, const PathChain &route,
              uint32_t budget = 180000UL) {
    tick(r, route, millis(), digitalRead(30) == LOW, digitalRead(31) == HIGH,
         digitalRead(32) == LOW, budget);
    r.update();
  }
#endif
};
} // namespace rp
