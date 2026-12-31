#pragma once
#include <RoboPath.h>
#include "Constants.h"
// Mega 2560 with MD30C only. TB6612FNG requires a different motor adapter.
inline RobotConfig buildRobotConfig(){
  RobotConfig c;
  c.setDriveType(HOLONOMIC_3,Quickstart::LENGTH_M,Quickstart::WIDTH_M,Quickstart::DIAMETER_M);
  c.cap=Quickstart::PWM_CAP;
  c.minimum=0;
  c.speed=Quickstart::SPEED_MPS;
  c.accel=Quickstart::ACCEL_MPS2;
  c.brake=Quickstart::BRAKE_MPS2;
  c.turn=Quickstart::TURN_RADPS;
  c.alpha=Quickstart::ALPHA_RADPS2;
  for(uint8_t i=0;i<3;i++){
    rp::Wheel &w=c.w[i];
    w.pwm=Quickstart::PWM_PINS[i];w.dir=Quickstart::DIR_PINS[i];
    w.a=Quickstart::ENC_A_PINS[i];w.b=Quickstart::ENC_B_PINS[i];
    w.ppr=Quickstart::ENCODER_PPR;w.mode=Quickstart::ENCODER_MODE;
    w.ratio=Quickstart::ENCODER_RATIO;w.maxRPM=Quickstart::MOTOR_RPM;
    w.inverted=Quickstart::MOTOR_INVERTED[i];
    w.reverse=Quickstart::ENCODER_REVERSED[i];
  }
  return c;
}
inline rp::Tuning buildTuning(){
  rp::Tuning t;
  t.position=Quickstart::POSITION_GAIN;t.heading=Quickstart::HEADING_GAIN;
  t.wheel=Quickstart::WHEEL_GAIN;t.integral=Quickstart::INTEGRAL_GAIN;
  return t;
}
