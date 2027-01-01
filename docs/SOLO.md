# Solo 2027 · Development guide

Source baseline is the supplied ABU Robocon 2027 Rulebook V1.1, Redline V1.1 and Appendix V1.1, October 2026. This is a planning and bench tool. Check subsequent organizer decisions and equipment inspection requirements before competing. Rulebook text prevails over the appendix (§1.3 of the appendix). The redline identifies revisions. Deleted material was excluded from the rule search. PDF text extraction loses drawings, colors, table layout and some line breaks. Consult original pages for interpretation.

## Workflow

1. Open the standalone Studio file. Solo opens a Red TR route from the inside ground start toward the Sky grid, stopping short. It does not acquire an object. Team selection mirrors the route and heading. A and B are local labels for outside and inside zones. Assign the other robot a different start. Selecting BR loads a stairs approach. Retry loads a separate L1 example. Undo reverts a selection. Study allows inspection without export.
2. Measure actual wheel geometry and enter it under Robot in metres. Use Solo for the full starting envelope, including protrusions. Defaults are illustrative. The footprint is centered on the tracked pose and remains rectangular and fixed throughout the route. Path coordinates use metres internally and mm in the numerical editor. Set heading in degrees from +X, positive CCW.
3. Paths supports five connected segments. Keep each estimated segment below 20 seconds. The trace compares nominal and simulated positions. Speed, braking, heading lag and slip require validation. To plan on a surveyed image, switch to Custom bench field. Custom mode disables competition checks and retains the older serial examples. Never use those controls in a match.
4. Check each flag before exporting. A green line indicates no conflict found at sampled poses. It does not prove a safe or legal trajectory. The simulator checks oriented rectangles at both planned and modeled positions with planned heading. It checks field edges, dividers, opponent territory, initial Sky footprints, occupied building spots entered in Score, pillars, starts and selected level transitions. No continuous collision proof, robot-to-robot prediction, payload sweep, actual Earth layout or changing mechanism projection. The conservative export policy blocks stairs, ramps and L2 until hardware-specific transitions are available. These are software restrictions. The rules allow some of these maneuvers.
5. Review the generated sketch with power isolated. Use the matching 0.5.0 library. Do not mix branch-specific pin assignments. The generated code is a drive-only demonstration. It uses no serial commands, radio stack or TR–BR link. The old ESP32 bridge and all legacy examples are bench tools.
6. Score is an offline practice ledger. Select correct layers bottom up and record valid transfers by physical ID once. Editing earlier entries is a manual correction. Use Undo to reverse mistaken entries, especially if they unlocked the permanent mandate. Lowercase Sky retains its previous credit after a neutral flip. Visible-color tie count excludes it. The ledger trusts operator observations of releases, validity, contact, timing and stable first enshrinement. It cannot adjudicate violations. Save JSON to preserve the ledger, route and settings.

## Drawing register

Origin at the lower left of Appendix Fig. 3.1, +X right, +Y up. All coordinates here are nominal mm. A rectangle uses its lower-left corner. Reflect a red rectangle with xBlue = 11000 − xRed − width. Rulebook §14 supplies the surface colors. Spot IDs are Studio labels.

| Drawing | Geometry |
|---|---|
|3.1–3.2|11000 square. Ground starts x=0 and 800, y=0, side 700. Storage x=0, y=10000, size 2000 by 1000.|
|3.2 and Rulebook Fig. 4|Sky shared area (4900,650), side 1200. Twelve 200 cells on a 5×5 pattern with the center empty. Mustika shared (5000,9250), side 1000.|
|3.3, 3.6–3.8|Red transition x=1500–2500. Three 300 runs from y=2800 and four 150 rises reach transfer y=3700–4700. Ramp horizontal run 3500 from y=4700 to 8200. L1 height 600.|
|3.3, 3.9–3.10|L1 outer (2500,2500), side 6000 with 30 perimeter barrier inside. Floor side 5940. Passages at transfer. Retry (3300,7770), side 700. Two shared areas x=5000–6000, y=2530–3280 and 7720–8470.|
|3.3–3.4|Six 500 L1 spots at combinations of x=2530,5250,7970 and y=2530,7970. L2 (4000,4000), side 3000, height 900. Four shared corner spots at x,y=4000 or 6500. L2 has no stairs.|
|3.5|Pillar centers (5500,9750) and (5500,5500). Diameter 270, heights above their surfaces 500 and 800. Top elevations 500 and 1700. Receptacles Ø180 by 100 deep.|

## Referee and hardware checklist

- §§3–4. Setup 60 s, play 180 s. No early finish. TR is manual or automatic. BR is autonomous. Ground contact by BR is limited to ascent or retry. TR stays on ground or in transfer, including all projections. TR cannot place on transfer while touching ground. Lift and carry. Limits TR three blocks and BR two. Never mix blocks and Mustika. Direct support by BR before release is mandatory for Mustika. BR must be on L2 to place an L2 Sky.
- §§5–7. Wait for retry acknowledgement. TR returns to ground start. BR may retry at L1 only after prior full L1 entry. Held blocks may remain, carried Mustika is removed. Earth failure is distinct from forced retry. Do not push objects, interfere, displace towers or move a lifted Sky to another tower. Referees resolve restoration.
- §§8–9. Each valid transfer earns 5 once. L1 layers earn 10, 20 and 40, L2 doubles them. Earth points remain with the placing team. Sky points follow valid face changes. Two concurrent complete towers including a shared one unlock permanent mandate. Only the first valid stable Mustika awards 250. Stop at the buzzer. Exclude held objects from final placement credit. Tie order is mission, visible Sky, L2 blocks, L1 blocks, judges.
- §§11–12. Start envelope 700 cube, extended 1400 × 1000 × 1200. Both robots combined ≤60 kg including batteries, match controllers and cables. Check setup-only exclusions. Battery nominal total ≤24 V, actual circuit maximum ≤42 V, pressure ≤600 kPa. Read prohibited sources and laser restrictions in full. No TR–BR communication. BR external inputs are limited to authorized start and referee-controlled Freeze/Resume. Each robot needs its own accessible red hardwired STOP. Remote emergency stop is prohibited.
- §13 and Appendix §2. Allow for ±5% field and object tolerances unless overridden. Earth and Sky mass tolerances are ±20%. Survey the actual build and recheck all clearances. No tolerance is added to robot limits.

## SoloInputs and Mega wiring

Use default Mega pins in WIRING.md. Reserve D30 for a local momentary start to ground, D31 for freeze feedback (open/high requests freeze), D32 for a separate resume pulse to ground and D34 for NC feedback from the independent hardwired STOP. Inputs are pull-ups. Use verified isolated or logic-compatible interfaces. Keep motor power physically disconnected during commissioning. The generated sketch accepts a new start press after release. Boot with start held cannot launch. Freeze zeros drive commands. Closing D31 alone cannot resume. Release D32 and apply a fresh pulse only with referee authorization. The physical cutoff must remove hazardous energy independently of firmware. D34 is feedback only.

The inputs do not implement the mandatory remote receiver. BR needs a tested permitted receiver for Freeze/Resume and a hardware design that pauses all actuators, including every mechanism. D31 alone cannot provide this guarantee. The route timer starts on accepted start and includes freezes. It is a backup only. A late start needs a reduced time budget. Match end remains the actual buzzer. Retry sketch defaults to zero time and will not arm. A proper retry design must preserve elapsed match time and validate restart eligibility. No physical device was tested.

## Mega status LED

Reserve the built-in D13 LED. Steady light means armed. While idle the LED is off. Count short pulses in each two-second group.

| Pulses | Check |
|---|---|
| 1 | Freeze active or D34 open |
| 2 | Start refused. Release D30, check freeze, resume, time budget and D34 |
| 3 | Sensor error. Isolate power, check the MPU6050 and tracking system, then restart while stationary |
| 4 | Other latched fault. Isolate power and diagnose before retrying |

Use a separate tested cutoff. These diagnostic indicators do not replace a stop circuit or a competition freeze receiver.
