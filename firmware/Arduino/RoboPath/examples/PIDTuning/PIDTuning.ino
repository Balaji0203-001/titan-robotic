#include <RoboPath.h>

RoboRobot robot;
void setup() {
  Serial.begin(115200);
  RobotConfig c;
  c.setDriveType(HOLONOMIC_3);
  robot.begin(c);
  robot.useStopPin(34);
}
void loop() {
  robot.update();
  if (Serial.available()) {
    int ch = Serial.read();
    if (ch == '!')
      robot.emergencyStop();
    if (ch == 'D')
      robot.disarm();
    if (ch == 'R')
      robot.acknowledge();
    if (!robot.armed() && ch == '+')
      robot.tuning.wheel += .001f;
    if (!robot.armed() && ch == '-')
      robot.tuning.wheel -= .001f;
    if (ch == 'A' && robot.arm()) {
      robot.moveLeftCm(20);
    }
  }
  static unsigned long t;
  if (millis() - t >= 50) {
    t = millis();
    Serial.print(robot.target[0]);
    Serial.print(",");
    Serial.println(robot.measured[0]);
  }
}
