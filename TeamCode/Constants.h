#pragma once
#include <Arduino.h>
// Example values only. Calibrate your actual robot. Units: metres/radians/seconds.
namespace Quickstart {
constexpr uint8_t STOP_PIN=34; // NC stop input to GND.
constexpr uint8_t PWM_PINS[4]={5,6,7,8};
constexpr uint8_t DIR_PINS[4]={22,23,24,25};
// Optical x2. Fixed A/B pairs D3/D2 and D19/D18. Serial1 is unavailable.
constexpr bool MOTOR_INVERTED[4]={false,false,false,false};
constexpr bool REVERSE_FORWARD=false, REVERSE_LEFT=false, REVERSE_YAW=false;
constexpr float POD_DIAMETER_M=.05f, FORWARD_Y_M=0, LEFT_X_M=0;
constexpr float GYRO_BIAS_DPS=0;
constexpr uint8_t IMU_ADDRESS=0x68;
constexpr float LENGTH_M=.32f, WIDTH_M=.32f, DIAMETER_M=.10f;
constexpr uint16_t ENCODER_PPR=400;
constexpr uint8_t ENCODER_MODE=2;
constexpr float MOTOR_RPM=120.f;
constexpr uint8_t PWM_CAP=70;
constexpr float SPEED_MPS=.15f, ACCEL_MPS2=.25f, BRAKE_MPS2=.28f;
constexpr float TURN_RADPS=.6f, ALPHA_RADPS2=1.f;
constexpr float POSITION_GAIN=2.f, HEADING_GAIN=3.f;

constexpr float TEST_CM=10.f, TEST_DEG=15.f;
}
