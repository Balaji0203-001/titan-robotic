#pragma once
#include "../RoboPath.h"
namespace rp {
struct Sequence {
  typedef void (*Output)(int);
  typedef bool (*Input)();
  enum Kind { MOVE, WAIT, SET, UNTIL };
  struct Action {
    Kind kind;
    Pose p;
    uint32_t ms;
    Output output;
    int value;
    Input input;
  };
  Action a[12];
  uint8_t n = 0, i = 0;
  bool entered = false, overflow = false, running = false;
  uint32_t start = 0;
  Sequence &add(Action v) {
    if (n == 12 || running)
      overflow = true;
    else
      a[n++] = v;
    return *this;
  }
  Sequence &moveToCm(float x, float y, float h) {
    return add({MOVE, Pose(x, y, h), 21000, nullptr, 0, nullptr});
  }
  Sequence &waitMs(uint32_t ms) {
    return add({WAIT, Pose(), ms, nullptr, 0, nullptr});
  }
  Sequence &setOutput(Output f, int v) {
    return add({SET, Pose(), 0, f, v, nullptr});
  }
  Sequence &until(Input input, uint32_t timeout) {
    return add({UNTIL, Pose(), timeout, nullptr, 0, input});
  }
  bool begin(RoboRobot &r) {
    if (running || !n || overflow || !r.armed() || r.isBusy())
      return false;
    i = 0;
    entered = false;
    return running = true;
  }
  void cancel(RoboRobot &r) {
    running = false;
    if (!r.manualActive())
      r.stop();
    for (int j = 0; j < n; j++)
      if (a[j].output)
        a[j].output(0);
  }
  void update(RoboRobot &r, uint32_t now) {
    if (!running)
      return;
    if (!r.armed() || overflow || r.manualActive()) {
      cancel(r);
      return;
    }
    Action &v = a[i];
    if (!entered) {
      start = now;
      entered = true;
      if (v.kind == MOVE && !r.moveToCm(v.p.x, v.p.y, v.p.h)) {
        cancel(r);
        return;
      }
      if (v.kind == SET && v.output)
        v.output(v.value);
    }
    uint32_t age = now - start;
    if ((v.kind == MOVE && r.isBusy()) ||
        (v.kind == UNTIL && (!v.input || !v.input()))) {
      if (age >= v.ms) {
        r.emergencyStop();
        cancel(r);
      }
      return;
    }
    if (v.kind == WAIT && age < v.ms)
      return;
    entered = false;
    if (++i == n)
      cancel(r);
  }
};
} // namespace rp
