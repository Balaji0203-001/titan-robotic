// No fabricated calibration. Uses live encoder and drive-odometry values.
// Real field measurements must be compared with telemetry before tuning.
void selectTuneMode(uint8_t mode){
 if(mode>3)return;
 if(robot.armed()||robot.isBusy()){Serial.println(F("DISARM to switch tuning modes"));return;}
 tuneMode=mode;
 if(mode==0)Serial.println(F("Normal TeamCode mode"));
 if(mode==1){
  Serial.println(F("DRIVETRAIN: verify direction, wheel speed and deadband."));
  Serial.println(F("Use F/L/O and log wheel rad/s; existing MotorTest provides raw tests."));
 }
 if(mode==2){
  Serial.println(F("LOCALIZATION: measure real travel and angle independently."));
  Serial.println(F("Compare x/y/heading; update calibrated Constants.h offline."));
 }
 if(mode==3){
  Serial.println(F("FORESIGHT: check stopping, heading and path completion."));
  Serial.println(F("Use F/L/O or G sample Bezier path from known origin."));
 }
 if(mode)Serial.println(F("After safety checks send A, then separate F/L/O/G."));
}
void printTuningValues(){
 Serial.print(F("position="));Serial.print(robot.tuning.position,4);
 Serial.print(F(" heading="));Serial.print(robot.tuning.heading,4);
 Serial.print(F(" wheel="));Serial.print(robot.tuning.wheel,5);
 Serial.print(F(" integral="));Serial.println(robot.tuning.integral,5);
}
void startTuneTrial(char key){
 if(!tuneMode||!robot.armed()||robot.isBusy()){
  Serial.println(F("Trial refused: select mode, arm and idle"));return;
 }
 bool ok=false;
 if(key=='F')ok=robot.moveForwardCm(Quickstart::TEST_CM);
 if(key=='L')ok=robot.moveLeftCm(Quickstart::TEST_CM);
 if(key=='O')ok=robot.rotateByDeg(Quickstart::TEST_DEG);
 Serial.println(ok?F("Short trial started"):F("Trial rejected"));
}
void adjustTuning(char key){
 if(robot.armed()||robot.isBusy()){
  Serial.println(F("DISARM before gain adjustment"));return;
 }
 rp::Tuning old=robot.tuning;
 if(key=='+')robot.tuning.wheel+=.001f;
 if(key=='-')robot.tuning.wheel-=.001f;
 if(key=='[')robot.tuning.heading-=.1f;
 if(key==']')robot.tuning.heading+=.1f;
 if(key=='{')robot.tuning.position-=.1f;
 if(key=='}')robot.tuning.position+=.1f;
 if(!robot.tuning.valid()){
  robot.tuning=old;Serial.println(F("Gain outside safe allowed range"));
 }
 printTuningValues();
}
void persistTuning(char key){
 if(robot.armed()||robot.isBusy()){
  Serial.println(F("DISARM before EEPROM access"));return;
 }
 if(key=='W')Serial.println(robot.saveTuning()?F("Four gains saved"):F("Save failed"));
 if(key=='E'){
  Serial.println(robot.loadTuning()?F("Four gains loaded"):F("No valid gains in EEPROM"));
  printTuningValues();
 }
}
void printTuneTelemetry(){
 if(!tuneMode)return;
 static uint32_t last=0;
 uint32_t now=millis();
 if(uint32_t(now-last)<200)return;
 last=now;
 Pose p=robot.getPose(),v=robot.getVelocity();
 // T,mode,x_m,y_m,heading_deg,vx_mps,vy_mps,yaw_radps,progress,
 // wheel0_radps,wheel1_radps,wheel2_radps,fault,overruns
 Serial.print(F("T,"));Serial.print(tuneMode);
 Serial.print(',');Serial.print(p.x,4);
 Serial.print(',');Serial.print(p.y,4);
 Serial.print(',');Serial.print(p.h/rp::deg,2);
 Serial.print(',');Serial.print(v.x,4);
 Serial.print(',');Serial.print(v.y,4);
 Serial.print(',');Serial.print(v.h,4);
 Serial.print(',');Serial.print(robot.getPathProgress(),3);
 for(uint8_t i=0;i<3;i++){Serial.print(',');Serial.print(robot.measured[i],3);}
 Serial.print(',');Serial.print(int(robot.fault()));
 Serial.print(',');Serial.println(robot.overruns());
}
