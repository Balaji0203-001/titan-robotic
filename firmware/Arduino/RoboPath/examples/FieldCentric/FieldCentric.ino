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
    if (ch == 'F')
      robot.manual(Pose(.1, 0, 0), true);
    if (ch == 'A' && robot.arm()) {
      robot.manual(Pose(.1, 0, 0), true);
    }
  }
}
