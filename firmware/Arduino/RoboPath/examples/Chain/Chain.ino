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
      Path p;
      PathChain chain;
      p.addLine(Point(), Point(.2, 0));
      chain.add(p);
      p.addBezier(Point(.2, 0), Point(.4, 0), Point(.5, .2));
      chain.add(p);
      robot.followPath(chain);
    }
  }
}
