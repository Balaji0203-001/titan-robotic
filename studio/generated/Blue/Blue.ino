// Solo 2027 V1.1 | Blue TR | drive-only bench candidate
// D30 local start, D31 freeze (open), D32 resume. D34 hardwired stop feedback.
// Arrange separate physical power cutoff. Validate on stand. No remote stop.
#include <Solo2027.h>
#include <RoboPath.h>
rp::Tracking pods; rp::MPU6050 imu;
RoboRobot robot;
rp::SoloInputs gate;
PathChain route;
void setup(){
 gate.begin();
 RobotConfig c;
 c.setDriveType(MECANUM, 0.32, 0.32, 0.1);
 c.speed = 0.3;
 c.accel = 0.45;
 c.brake = 0.5;
 c.turn = 1;
 c.alpha = 2;
 c.cap = 96;
 rp::Calibration profile;
 profile.forwardScale=1;
 profile.leftScale=1;
 profile.yawScale=1;
 profile.forwardSpeed=0.45;
 profile.leftSpeed=0.4;
 profile.forwardBrake=0.6;
 profile.leftBrake=0.5;
 profile.lateralKp=2;
 profile.delay=0.04;
 profile.turnBrake=1.8;
 profile.forwardFF=1;
 profile.leftFF=1;
 profile.turnFF=1;
 const float trim[4]={1,1,1,1};
 for(int i=0;i<c.n;i++){
  auto &w=c.w[i];
  w.maxRPM=120*trim[i];
  w.inverted=(0>>i)&1; w.reverse=(0>>i)&1;
 }
 pods.parallel.ppr=400; pods.perpendicular.ppr=400;
 pods.parallel.mode=pods.perpendicular.mode=2;
 pods.parallel.radius=50/2000.0f; pods.perpendicular.radius=50/2000.0f;
 pods.parallel.reverse=false; pods.perpendicular.reverse=false;
 pods.headingSign=1; pods.parallelY=0/1000.0f; pods.lateralX=0/1000.0f;
 imu.address=0x68; imu.bias=0*rp::deg;
 if(!imu.beginStationary()||!pods.begin(imu)){robot.sensorFailure();return;}
 if(!robot.begin(c,profile,&pods,false)||!robot.useStopPin(34))return;
 // Optical x2. Forward A/B D3/D2, left A/B D19/D18. Reserve UART1.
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
