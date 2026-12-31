#pragma once
#include <RoboPath.h>
// Field coordinates: +X forward, +Y left, positive heading counterclockwise.
// Sample is NOT a Robocon competition path. Physical starting pose is (0,0,0).
inline PathChain buildExamplePath(){
  PathChain chain;
  Path straight;
  straight.addLine(Point(0,0),Point(.20f,0));
  straight.setConstantHeading(0);
  straight.setMaxVelocity(.12f);
  straight.setMaxAcceleration(.20f);
  straight.brake=.20f;straight.timeout=10.f;
  chain.add(straight);
  Path curve;
  curve.addBezier(Point(.20f,0),Point(.28f,0),Point(.28f,.12f),Point(.20f,.20f));
  curve.setLinearHeading(0,rp::pi/2.f);
  curve.setMaxVelocity(.10f);
  curve.setMaxAcceleration(.20f);
  curve.brake=.20f;curve.timeout=12.f;
  chain.add(curve);
  return chain;
}
