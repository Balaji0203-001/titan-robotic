# Design correspondences

Independent implementations. Source paths relative to Pedro-Pathing/PedroPathing at the pinned revision. See inventory.tsv for the declaration index.

- core/src/main/java/com/pedropathing/paths/curves/bezier/BezierCurve.java BezierCurve get, closestParameter
- core/src/main/java/com/pedropathing/paths/PathTracker.java PathTracker advance, current
- core/src/main/java/com/pedropathing/algorithm/Foresight.java Foresight calculatePath
- revhub/src/main/java/com/pedropathing/revhub/localizers/ThreeWheelLocalizer.java ThreeWheelLocalizer update
- revhub/src/main/java/com/pedropathing/revhub/localizers/TwoWheelLocalizer.java TwoWheelLocalizer update
- core/src/main/java/com/pedropathing/controllers/PIDController.java PIDController calculate, reset
- revhub/src/main/java/com/pedropathing/revhub/drivetrains/Mecanum.java Mecanum computeWheelPowersUnnormalized
- core/src/main/java/com/pedropathing/math/Pose.java Pose plus
- core/src/main/java/com/pedropathing/math/Vector2D.java Vector2D distance
- core/src/main/java/com/pedropathing/paths/PathSegment.java PathSegment heading
- revhub/src/main/java/com/pedropathing/revhub/localizers/Encoder.java Encoder getDeltaPosition

Path uses BezierCurve and PathSegment concepts. RoboRobot combines Foresight and PathTracker roles. Point and Pose correspond to Vector2D and Pose. Kinematics generalizes the Mecanum mixing role. Dead wheel functions correspond to TwoWheelLocalizer and ThreeWheelLocalizer. Counter replaces the Encoder role. PID uses explicit dt. Studio independently implements the Visualizer/src/model/curve.ts createCurve role. Protocol, safety, scheduler, storage, MD30C, simulator, code generation and tuning helpers are original designs with no asserted upstream method.
