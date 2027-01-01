#pragma once
#include <RoboPath.h>
#include "Constants.h"
// Mega 2560 with MD30C only. TB6612FNG requires a different motor adapter.
inline RobotConfig buildRobotConfig(){
  RobotConfig c;
  c.setDriveType(MECANUM,Quickstart::LENGTH_M,Quickstart::WIDTH_M,Quickstart::DIAMETER_M);
  c.cap=Quickstart::PWM_CAP;
  c.minimum=0;
  c.speed=Quickstart::SPEED_MPS;
  c.accel=Quickstart::ACCEL_MPS2;
  c.brake=Quickstart::BRAKE_MPS2;
  c.turn=Quickstart::TURN_RADPS;
  c.alpha=Quickstart::ALPHA_RADPS2;
  for(uint8_t i=0;i<c.n;i++){
    rp::Wheel &w=c.w[i];
    w.pwm=Quickstart::PWM_PINS[i];w.dir=Quickstart::DIR_PINS[i];
    w.maxRPM=Quickstart::MOTOR_RPM;
    w.inverted=Quickstart::MOTOR_INVERTED[i];

  }
  return c;
}
inline rp::Tuning buildTuning(){
  rp::Tuning t;
  t.position=Quickstart::POSITION_GAIN;t.heading=Quickstart::HEADING_GAIN;

  return t;
}
inline rp::Calibration buildCalibration(){
  rp::Calibration a;
  a.forwardScale=Quickstart::forwardScale;
  a.leftScale=Quickstart::leftScale;
  a.yawScale=Quickstart::yawScale;
  a.forwardFF=Quickstart::forwardFF;
  a.leftFF=Quickstart::leftFF;
  a.turnFF=Quickstart::turnFF;
  a.forwardSpeed=Quickstart::forwardSpeed;
  a.leftSpeed=Quickstart::leftSpeed;
  a.forwardBrake=Quickstart::forwardBrake;
  a.leftBrake=Quickstart::leftBrake;
  a.turnBrake=Quickstart::turnBrake;
  a.lateralKp=Quickstart::lateralKp;
  a.delay=Quickstart::reactionDelay;
  return a;
}
