// Solo 2027 V1.1 | Blue TR | drive-only bench candidate
// D30 local start, D31 freeze (open), D32 resume. D34 hardwired stop feedback.
// Arrange separate physical power cutoff. Validate on stand. No remote stop.
#include <Solo2027.h>
RoboRobot robot;
rp::SoloInputs gate;
PathChain route;
void setup(){
 gate.begin();
 RobotConfig c;
 c.setDriveType(HOLONOMIC_3, 0.32, 0.32, 0.1);
 c.speed = 0.3;
 c.accel = 0.45;
 c.brake = 0.5;
 for(int i=0;i<c.n;i++){
  auto &w=c.w[i];
  w.ppr=600; w.mode=1; w.ratio=1; w.maxRPM=120;
  w.inverted=(0>>i)&1; w.reverse=(0>>i)&1;
 }
 if(!robot.begin(c)||!robot.useStopPin(34))return;
 robot.tuning.position=2;
 robot.tuning.heading=3;
 robot.tuning.wheel=0.018;
 robot.tuning.integral=0.003;
 robot.setPoseCm(985,35,90);
 Path p; p.speed=c.speed; p.accel=c.accel; p.brake=c.brake;
 p.addBezier(Point(9.85,0.35),Point(9.85,1.2),Point(8.85,1.4),Point(8.05,1.4));
 p.setLinearHeading(90*rp::deg,180*rp::deg);
 if(!route.add(p)){robot.emergencyStop();return;}
 p.addBezier(Point(8.05,1.4),Point(7.45,1.4),Point(6.9,1.25),Point(6.48,1.25));
 p.setLinearHeading(180*rp::deg,180*rp::deg);
 if(!route.add(p)){robot.emergencyStop();return;}
}
// A retry export defaults to zero. Enter only verified remaining milliseconds.
void loop(){gate.update(robot,route,180000UL);}
