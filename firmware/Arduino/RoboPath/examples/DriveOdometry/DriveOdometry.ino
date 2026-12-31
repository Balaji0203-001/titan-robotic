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

    if (ch == 'A' && robot.arm()) {
    }
  }
  static unsigned long t;
  if (millis() - t >= 100) {
    t = millis();
    Pose p = robot.getPose();
    Serial.print(p.x);
    Serial.print(",");
    Serial.print(p.y);
    Serial.print(",");
    Serial.println(p.h);
  }
}
