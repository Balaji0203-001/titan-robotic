# Frames and odometry

X forward, Y left, positive yaw CCW. The initial body axes coincide with field axes at zero yaw. Each wheel row is [ux, uy, x·uy − y·ux] / radius. Multiply body velocity by this row to get wheel rad/s. A common scale factor limits all outputs. The precomputed least-squares inverse maps wheel angle increments back to body displacement. Poorly conditioned wheel layouts amplify noise even if invertible.

Three omni wheels start on +X, then 120° and 240° CCW. Positive motion is tangential CCW. Length is twice the mount radius. Four wheels use front left, front right, rear left, rear right. X-drive rolling axes point toward +X with lateral signs −,+,+,−. Mecanum uses the same sign pattern with a roller factor. Verify roller placement and invert individual motor and encoder directions independently.

For pods convert each signed count difference with Scale.distance. twoPods(parallel,lateral,dh,parallelY,lateralX) removes rotation at signed offsets. threePods(left,right,lateral,gap,lateralX) assumes symmetric parallel wheels. Odometry.update integrates a constant body twist through the half-angle sinc factor. Fusion.update takes encoder heading change, absolute yaw, gyro rad/s, dt and sample age. Align zero first. Reject stale or divergent samples. Set bias exactly once. The MPU6050 adapter integrates Z rate only and drifts. No absolute yaw reference is provided by that adapter.

To feed pods to navigation, setLocalizer with a static bool callback taking float dt and Pose& delta. Write the output from twoPods or threePods and return delta.valid() only after freshness checks. Drive speed feedback is still required. Do not share a drive ISR pin with a tracking pod. The standalone pod examples use the pins instead of drive encoders.
