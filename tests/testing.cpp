#include "Bench.h"
#include <cassert>
using namespace rp;
int main(){
  RobotConfig c; c.setDriveType(MECANUM);
  RoboRobot r; assert(r.begin(c));
  Bench b; b.ready=true; PathChain route;
  assert(!b.choose(r,12,false,0,false));
  for(int m=9;m<=11;++m){
    assert(b.choose(r,m,false,0,false));
    b.tick(r,route,Pose(),1,false);
    b.tick(r,route,Pose(),2,true);
    assert(r.armed());
    if(m!=11){
      r.setPoseCm(0,0,90);
      b.steer(r,1,3);
      b.tick(r,route,Pose(),4,true);
      r.step(.01,Pose());
      Kinematics k; assert(k.begin(c));
      Pose body=k.forward(r.target);
      if(m==9) assert(body.x>0 && fabs(body.y)<1e-5);
      else assert(body.y<0 && fabs(body.x)<1e-5);
      b.steer(r,0,6);assert(!r.isBusy());
      b.steer(r,4,10);
      b.heartbeat=195;b.tick(r,route,Pose(),195,true);
      assert(!r.armed() && b.phase==4);
    }else{
      Pose target(.05f,0,5*deg);
      Pose zero=b.holdVector(r,target);
      assert(zero.len()<1e-6 && fabsf(zero.h)<1e-6);
      Pose back=b.holdVector(r,Pose(.1f,0,.2f));
      assert(back.x<0 && back.h<0 && back.len()<=.08001f);
      b.heartbeat=6002;b.tick(r,route,Pose(),6002,true);
      assert(!r.armed() && b.phase==3);
    }
  }
  assert(b.choose(r,9,false,6100,false));
  b.tick(r,route,Pose(),6101,false);b.tick(r,route,Pose(),6102,true);
  b.steer(r,1,6103);b.tick(r,route,Pose(),6104,false);
  assert(!r.armed() && b.phase==4);
}
