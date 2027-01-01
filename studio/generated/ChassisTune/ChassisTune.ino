// Practice only. Isolate motor power before setup. D30 hold, D34 stop feedback.
#include <Bench.h>
#include <RoboPath.h>
rp::Tracking pods; rp::MPU6050 imu;
RoboRobot robot; rp::Bench bench; PathChain route;
void setup(){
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
 if(!imu.beginStationary()||!pods.begin(imu)){robot.sensorFailure();bench.begin(41196);return;}
 if(!robot.begin(c,profile,&pods,false)||!robot.useStopPin(34))return;
 // Optical x2. Forward A/B D3/D2, left A/B D19/D18. Reserve UART1.
 robot.tuning.position=2;
 robot.tuning.heading=3;
 robot.tuning.wheel=0.018;
 robot.tuning.integral=0.003;
 robot.setPoseCm(115,35,90);
 Path p; p.speed=c.speed; p.accel=c.accel; p.brake=c.brake;
 p.addBezier(Point(1.15,0.35),Point(1.15,1.2),Point(2.15,1.4),Point(2.95,1.4));
 p.setLinearHeading(90*rp::deg,0*rp::deg);
 if(!route.add(p)){robot.emergencyStop();return;}
 p.addBezier(Point(2.95,1.4),Point(3.55,1.4),Point(4.1,1.25),Point(4.52,1.25));
 p.setLinearHeading(0*rp::deg,0*rp::deg);
 if(!route.add(p)){robot.emergencyStop();return;}
 bench.biasMicroDps=roundf(imu.bias/rp::deg*1e6f);
 bench.begin(41196);
}
void loop(){bench.update(robot,route,Pose(1.15,0.35,90*rp::deg));}
