#include <RoboPath.h>
#include <communication/Link.h>
RoboRobot robot;
rp::Link linkPort;
void setup() {
  Serial.begin(115200);
  RobotConfig c;
  c.setDriveType(MECANUM);
  robot.begin(c);
  robot.useStopPin(34);
}
void loop() {
  robot.update();
  linkPort.update(Serial, robot, millis());
}