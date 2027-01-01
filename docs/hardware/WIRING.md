# Mega bench wiring and validation

These are software defaults, subject to the exact board revisions. Disconnect motor power during wiring, programming and sensor tests. Use a rated independent power cutoff that removes energy from drives and mechanisms even during an MCU hang. Secure the chassis and any loads. Fit appropriate fusing, conductors and driver cooling for the measured stall currents. Provide hardware pull-downs to keep PWM inactive at reset. Validate logic levels against the exact datasheets before connection.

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

## Legacy drive-wheel feedback examples only

Do not combine this older table with the optical pod wiring above.

| Wheel | Mega PWM → MD30C PWM | Mega DIR → MD30C DIR | Encoder A → Mega | Encoder B → Mega |
|---|---:|---:|---:|---:|
|1|5|22|2|26|
|2|6|23|3|27|
|3|7|24|18|28|
|4|8|25|19|29|

Use only the first three rows for tri-omni. Select the driver's external sign-magnitude PWM/DIR input where applicable. Join logic grounds, connect each motor only to its driver motor terminals, and feed the driver from the appropriately rated motor supply. Do not power a motor or solenoid from a controller pin. Stop means zero PWM. Confirm brake/coast behavior for your driver revision. No software-selectable brake is assumed.

| Additional input or device | Connection |
|---|---|
| Stop feedback | NC auxiliary contact from Mega D34 to GND, INPUT_PULLUP. Opening while armed trips software stop. Keep the independent cutoff. |
| Grip command | D35 to active-high buffered power stage with inactive pull-down and suitable inductive suppression. Zero must be the safe state. |
| Contact example | D36 to ground on contact. Use independent end stops where motion could injure. |
| MPU6050 | SDA 20, SCL 21 through appropriate bidirectional level interface and pull-ups. Verify supply, address 0x68 and Z sign. |
| Mega TX2 D16 | Through 5 V to 3.3 V UART level translator to ESP32 RX2 GPIO16 on a compatible esp32dev |
| Mega RX2 D17 | From ESP32 TX2 GPIO17 through compatible 3.3 V to 5 V buffer. Common ground. Check variant pin availability and avoid supply backfeeding. |

## Encoder electrical variants

Read the Orange model label. Open collector needs pull-ups to a permitted receiver rail, chosen for sink current and edge rise time. Push-pull requires compatible levels or a translator. Differential A± and B± require a matching line receiver and appropriate termination. Never tie negative pairs to ground by assumption. Verify A/B phase at the receiver with a scope. The drive-wheel examples use plain inputs. Optical ×2 uses INPUT_PULLUP.

D2, D3, D18–21 provide six external interrupt lines. Serial1 uses 18/19. I²C uses 20/21. The legacy drive encoder binding counts A rising or both A edges and reads B by port. The standalone x4 decoder needs both edges on both pins, with prev initialized to (A<<1)|B. It detects skipped Gray states, not all losses. x4 is rejected by the default binding. Seven encoders with I²C exceed this plan. Use external quadrature counters or separately validated ESP32 PCNT offload. A grouped pin-change ISR would need a port snapshot, XOR and bounded dispatch. Neither alternative is implemented here.

At 600 PPR and 2750 shaft rpm expect 27,500 events/s per encoder at ×1, 55,000 at ×2 and 110,000 at ×4. Four ×1 channels leave about 145 CPU cycles per event at 16 MHz before control tasks. This is a budget calculation, not a sustainable rating. For high speeds prefer hardware counters until measured.

## Sign-off checklist (all pending)

- [ ] Confirm isolation, E-stop power interruption, polarity, logic levels and inactive outputs at boot/reset with scope. Check power removal separately from D34.
- [ ] With motor power off, turn each wheel forward ten times. Compare signed counts to ten times effective CPR. Compare Encoder sketch against a quadrature generator/reference counter at increasing rates with all channels, serial and IMU traffic. Document worst missed count rate.
- [ ] Confirm D34 opens, aborts and cannot self-rearm. Verify !, reset, sensor disconnect, overload, wrong phase, jam, stale manual packet and stalled loop on a secured, current-limited fixture.
- [ ] Log executionUs, overruns(), ISR load, control interval histogram, supply sag, temperature, peak current and stack watermark. Set validated speed limits. An MCU hang needs independent protection.
- [ ] Test each drive axis separately on a stand. Then test slow moves in a clear enclosure with a spotter at the cutoff. Measure RMS and worst final pose over repeated loaded runs in both directions. Check the swept footprint and mechanism interlocks before any competition run.

References for verification include https://docs.arduino.cc/hardware/mega-2560/ , https://docs.wokwi.com/parts/wokwi-arduino-mega , https://makerselectronics.com/wp-content/uploads/2025/08/MD30C-Users-Manual.pdf and https://docs.espressif.com/projects/esp-techpedia/en/latest/esp-friends/get-started/try-firmware/try-firmware-hardware/esp32.html . Check your actual revisions.
