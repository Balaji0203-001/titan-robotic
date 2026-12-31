#include <RoboPath.h>
#include <mechanisms/Sequence.h>
rp::Sequence seq;
void grip(int v) { digitalWrite(35, v ? HIGH : LOW); }
bool contact() { return digitalRead(36) == LOW; }
RoboRobot robot;
void setup() {
  Serial.begin(115200);
  RobotConfig c;
  c.setDriveType(HOLONOMIC_3);
  robot.begin(c);
  robot.useStopPin(34);
  pinMode(35, OUTPUT);
  grip(0);
  pinMode(36, INPUT_PULLUP);
  seq.moveToCm(20, 0, 0)
      .setOutput(grip, 1)
      .waitMs(300)
      .until(contact, 1500)
      .moveToCm(20, 30, 90)
      .setOutput(grip, 0)
      .moveToCm(0, 0, 0);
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
      seq.begin(robot);
    }
  }
  seq.update(robot, millis());
}
