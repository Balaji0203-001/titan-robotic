# Embedded API

Include RoboPath.h. The entry classes are exported globally. Helpers are in rp. One static RoboRobot per Mega owns four possible ISR slots. Do not move it, destroy it or rebind those pins. No heap allocation is required by the Mega navigation loop.

| Call or type | Contract |
|---|---|
| RobotConfig.setDriveType(type, length, width, diameter, roller) | metres and radians. Call before editing w[i]. Set maxRPM to effective loaded wheel RPM at cap. Default cap 96/255. Set minimum below cap. Set timerMask bit N to reserve timer N and serial flags for occupied UARTs. |
| Wheel | center and axis are in the robot frame. Set ppr per encoder revolution, mode 1 or 2, ratio encoder turns per wheel turn, radius in m, inverted for output and reverse for counts. |
| begin(config), useStopPin(34), arm() | check each bool. Configuration is copied once. Assign stop input while disarmed. arm clears count deltas. No automatic arming. |
| update() | call every pass, no delay. Nominal 10 ms motion period, interlock every pass, >50 ms interval while armed trips. Telemetry scheduled separately. |
| setPoseCm(x,y,degrees), getPose(), getVelocity() | setter only when idle. Getters return field SI pose and field m/s plus rad/s. |
| moveForwardCm, moveBackwardCm, moveLeftCm, moveRightCm | body-relative offsets at command time. |
| rotateToDeg, rotateByDeg, moveToCm(x,y,h) | shortest angular error. Split turns over 180°. Position targets are absolute. |
| followPath(path or chain) | by value internally. Reject busy or disarmed. isBusy includes paused paths. getPathProgress returns current segment parameter. Check fault() after completion. |
| manual(Pose velocity, field, scale) | overrides path and should be refreshed well within 200 ms. Body input is transformed at receipt. stick shapes a scalar joystick input. |
| pause, resume, stop, disarm | pause zeros outputs and freezes path timeout. stop cancels while retaining arm. disarm clears arm. Cancel a Sequence via its own cancel(robot). |
| emergencyStop, acknowledge | latched stop. Restore interlock, explicitly acknowledge and rearm. Configuration faults require corrected startup. |
| saveTuning, loadTuning, factoryReset | Mega only, disarmed. EEPROM address zero, version 1 and CRC over four floats. Same ABI only. Factory reset invalidates version. |
| setLocalizer(fn), correctPose(obs,gain) | set callback while disarmed, supply a fresh body delta or return false. Corrections interpolate field pose with shortest angle. |
| step(dt,delta) | host injection point. Supply measured wheel rad/s first. Do not mix with hardware update. |

Fault values 0 OK, 1 configuration, 2 emergency stop, 3 motion timeout, 4 encoder, 5 overrun, 6 invalid, 7 manual link lost, 8 sensor, 9 reserved limit. Any latching fault zeros the drives. Software stop depends on MCU progress.
