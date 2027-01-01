# RoboPath 0.3.1

## Optical encoder quick check · Mega 2560

Disconnect motor power. In Arduino IDE install RoboPath 0.3.1 and open **File → Examples → RoboPath → Encoder**. Select Mega 2560, upload, then open Serial Monitor at **115200 baud**. No IMU is required for this test.

| Tracking wheel | White A | Green B |
|---|---|---|
| Forward | D3 | D2 |
| Left / sideways | D19 | D18 |

Both inputs use pull-ups. Verify power, signal voltage and wire colours against your specific encoder label. Reserve D18/D19 for the encoder and leave Serial1 disabled. The MPU6050 uses D20/D21. The two encoders measure free tracking wheels, not motor RPM.

1. Send Z with both wheels stationary. Rotate only the forward shaft one complete turn. Expect approximately +800 or −800 in the first column and zero in the second. Return to the mark in reverse and check that the count returns near zero. Repeat with the left wheel using the second column.
2. The decoder counts A rising and B rising, so 400 pulses per channel give 800 ticks per direct shaft revolution. Enter **400** for PPR. If the wheel is geared, account for shaft turns per wheel revolution. A 50 mm direct-drive tracking wheel should report about 157.1 mm per revolution.
3. In **Tuning → Localization**, choose **2 pods + MPU6050** and **Optical ×2**. Older JSON files default to Legacy ×1. Change both PPR fields to 400 and enter the actual pod diameters. Export and upload ChassisTune again. Close Serial Monitor before connecting USB.
4. Push the robot forward and then left separately. If the reported travel is negative, use Reverse forward or Reverse left in Studio, or the corresponding REVERSE setting in TeamCode. Raw ticks remain uncorrected. If the wrong column moves, check the wheel assignments. Stop and investigate intermittent or missing counts before powered tests.


# Solo 2027
Read SOLO.md for the 0.3.1 generated routes. Legacy examples and serial controls below are bench-only.

Experimental Mega navigation library. Read WIRING.md before connecting hardware. Start with Encoder using motor power disconnected. Defaults are illustrative. In movement sketches, A on the Mega USB serial console at 115200 can immediately start motion if the D34 stop loop is closed. Use ! to trip software stop. Never connect binary Studio to an ASCII command sketch. Use Telemetry or the ESP bridge. Physical safety and timing are unverified.
