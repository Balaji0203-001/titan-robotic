#pragma once
#include <Arduino.h>
// Example values only. Calibrate your actual robot. Units: metres/radians/seconds.
namespace Quickstart {
constexpr uint8_t STOP_PIN=34; // NC stop input to GND.
constexpr uint8_t PWM_PINS[3]={5,6,7};
constexpr uint8_t DIR_PINS[3]={22,23,24};
constexpr uint8_t ENC_A_PINS[3]={2,3,18};
constexpr uint8_t ENC_B_PINS[3]={26,27,28};
constexpr bool MOTOR_INVERTED[3]={false,false,false};
constexpr bool ENCODER_REVERSED[3]={false,false,false};
constexpr float LENGTH_M=.32f, WIDTH_M=.32f, DIAMETER_M=.10f;
constexpr uint16_t ENCODER_PPR=600;
constexpr uint8_t ENCODER_MODE=1;
constexpr float ENCODER_RATIO=1.f, MOTOR_RPM=120.f;
constexpr uint8_t PWM_CAP=70;
constexpr float SPEED_MPS=.15f, ACCEL_MPS2=.25f, BRAKE_MPS2=.28f;
constexpr float TURN_RADPS=.6f, ALPHA_RADPS2=1.f;
constexpr float POSITION_GAIN=2.f, HEADING_GAIN=3.f;
constexpr float WHEEL_GAIN=.018f, INTEGRAL_GAIN=.003f;
constexpr float TEST_CM=10.f, TEST_DEG=15.f;
}
