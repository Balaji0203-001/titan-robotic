#include "RoboPath.h"
#include <cassert>
using namespace rp;
struct Gyro : IMU {
  bool sample(float, float &h, float &rate) override { h = rate = 0; return true; }
};
int main() {
  Gyro gyro;
  Tracking pods;
  pods.parallel.ppr = pods.perpendicular.ppr = 400;
  pods.parallel.mode = pods.perpendicular.mode = 2;
  pods.parallel.radius = pods.perpendicular.radius = .025f;
  assert(pods.begin(gyro));
  RobotConfig cfg;
  cfg.setDriveType(MECANUM);
  RoboRobot robot;
  assert(robot.begin(cfg, Calibration(), &pods, false));
  Counter &a = robot.parallelCount, &b = robot.sideCount;
  for (int i=0; i<400; ++i) {
    opticalRise(a,false,false); // B rises while A low
    opticalRise(a,true,true);   // A rises while B high
  }
  assert(a.read()==800 && b.read()==0);
  for (int i=0; i<400; ++i) {
    opticalRise(b,true,false);
    opticalRise(b,false,true);
  }
  assert(a.read()==800 && b.read()==-800);
  Pose d;
  assert(pods.read(a.read(),b.read(),.01f,1,1,1,d));
  assert(fabs(d.x-.05f*pi)<1e-6f && fabs(d.y+.05f*pi)<1e-6f);
  pods.perpendicular.reverse=true;
  assert(pods.perpendicular.distance(-800)>0);
  cfg.serial1=true;
  RoboRobot conflict;
  assert(!conflict.begin(cfg,Calibration(),&pods,false));
  cfg.serial1=false;
  pods.parallel.mode=1;
  RoboRobot mixed;
  assert(!mixed.begin(cfg,Calibration(),&pods,false));
}
