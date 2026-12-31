// Arduino IDE opens this file and compiles Tune.ino as another sketch tab.
#if !defined(__AVR_ATmega2560__)
#error "Select Arduino Mega 2560 (RoboPath's current robot backend is AVR-specific)"
#endif
#include <RoboPath.h>
#include "Constants.h"
#include "RobotHardware.h"
#include "Paths.h"
RoboRobot robot;
bool robotReady=false;
uint8_t tuneMode=0;

void printCommands(){
 Serial.println(F("RoboPath TeamCode (Arduino Mega 2560 / MD30C)"));
 Serial.println(F("Modes: 1=drivetrain 2=localization 3=foresight 0=normal"));
 Serial.println(F("H=help A=arm G=example path F=forward L=left O=turn"));
 Serial.println(F("X=stop D=disarm !=ESTOP R=ack Z=reset pose ?=gains"));
 Serial.println(F("+=wheel gain up -=down [ ]=heading { }=position"));
 Serial.println(F("W=EEPROM save E=load. Motion requires NC D34 and separate A then movement."));
}
void setup(){
 Serial.begin(115200);
 robotReady=robot.begin(buildRobotConfig());
 if(robotReady) robotReady=robot.useStopPin(Quickstart::STOP_PIN);
 if(!robotReady){Serial.println(F("CONFIG ERROR: check pins/board"));return;}
 robot.tuning=buildTuning();
 printCommands();
 if(!robot.interlock()) Serial.println(F("NC INTERLOCK OPEN - cannot arm"));
}
void loop(){
 if(!robotReady)return;
 robot.update();
 for(uint8_t i=0;i<12&&Serial.available();i++){
  char key=char(Serial.read());
  if(key=='\r'||key=='\n'||key==' ')continue;
  if(key=='!'){robot.emergencyStop();Serial.println(F("ESTOP LATCHED"));}
  else if(key=='D'){robot.disarm();Serial.println(F("DISARMED"));}
  else if(key=='X'){robot.stop();Serial.println(F("STOPPED (still armed)"));}
  else if(key=='R'){if(!robot.armed())robot.acknowledge();Serial.println(F("ACK attempted"));}
  else if(key=='H')printCommands();
  else if(key=='A'){
   Serial.println(robot.arm()?F("ARMED; separate motion command required"):F("ARM REFUSED"));
  }else if(key=='Z'){
   if(robot.armed()||robot.isBusy())Serial.println(F("DISARM before pose reset"));
   else{robot.setPoseCm(0,0,0);Serial.println(F("Pose reset; check physical origin"));}
  }else if(key=='G'){
   if(!robot.armed()||robot.isBusy())Serial.println(F("Path refused: arm/idle first"));
   else{PathChain path=buildExamplePath();
    Serial.println(robot.followPath(path)?F("Demo path started"):F("Path rejected"));}
  }else if(key>='0'&&key<='3')selectTuneMode(uint8_t(key-'0'));
  else if(key=='?')printTuningValues();
  else if(key=='F'||key=='L'||key=='O')startTuneTrial(key);
  else if(key=='+'||key=='-'||key=='['||key==']'||key=='{'||key=='}')adjustTuning(key);
  else if(key=='W'||key=='E')persistTuning(key);
 }
 printTuneTelemetry();
}
