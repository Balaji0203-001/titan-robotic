"""Run the Studio example on a lagged ideal chassis with quantized tracking pods."""
from pathlib import Path
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
src = (root / "studio/generated/StudioRun/StudioRun.ino").read_text()
src = src.split("void loop()")[0].replace("gate.begin();", "").replace(
    "rp::MPU6050 imu;", """
struct SimGyro : rp::IMU {
  float h=0, bias=0;
  int address=0;
  bool beginStationary(){ return true; }
  bool sample(float, float &yaw, float &rate) override {
    yaw=h; rate=0; return true;
  }
} imu;""")
src += r"""
#include <cassert>
#include <cstdio>
int main() {
  setup();
  RobotConfig cfg;
  cfg.setDriveType(MECANUM,.32,.32,.1);
  rp::Kinematics k;
  k.begin(cfg);
  assert(robot.arm() && robot.followPath(route));
  float wheel[4]={}, x=0,y=0;
  int i=0;
  for(; i<3000 && robot.isBusy(); ++i) {
    float d[4];
    for(int j=0;j<4;j++){
      wheel[j]+=.15f*(robot.target[j]-wheel[j]);
      d[j]=wheel[j]*.01f;
    }
    auto t=k.forward(d);
    imu.h+=t.h;
    x+=t.x; y+=t.y;
    robot.parallelCount.ticks=uint32_t(lround(x*800/(.05*rp::pi)));
    robot.sideCount.ticks=uint32_t(lround(y*800/(.05*rp::pi)));
    robot.step(.01f, rp::Pose());
  }
  auto result=robot.getPose();
  fprintf(stderr,"Replay %.2fs, pose %.4fm %.4fm %.2fdeg, fault %d\n",
        i*.01,result.x,result.y,result.h/rp::deg,robot.fault());
  assert(!robot.fault() && !robot.isBusy());
  assert(hypot(result.x-4.52,result.y-1.25)<.02 && fabs(result.h)<.05);
}
"""
with tempfile.TemporaryDirectory() as d:
    exe = Path(d) / "demo"
    subprocess.run(["g++", "-std=c++11", "-x", "c++", "-I",
                    str(root / "firmware/Arduino/RoboPath/src"), "-", "-o", str(exe)],
                   input=src, text=True, check=True)
    subprocess.run([str(exe)], check=True)
