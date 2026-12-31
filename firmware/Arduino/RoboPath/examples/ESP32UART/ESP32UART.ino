#include <RoboPath.h>
#include <communication/Link.h>
rp::Link linkPort;
RoboRobot robot;
void setup() {
  Serial.begin(115200);
  RobotConfig c;
  c.setDriveType(HOLONOMIC_3);
  robot.begin(c);
  robot.useStopPin(34);
  Serial2.begin(115200);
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
      robot.moveLeftCm(15);
    }
  }
  linkPort.update(Serial2, robot, millis());
}
