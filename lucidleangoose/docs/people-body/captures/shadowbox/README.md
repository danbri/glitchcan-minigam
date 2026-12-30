# Shadowbox arm comparison

These captures show a **local experiment** with support lengths measured from the bone SDF. The public Holosuite preview still uses its previous arm solver. The experiment kept the motor, masses, poses, tissue topology and wave parameters unchanged. The arm muscle check measures the displacement of corners of the muscle field relative to their own skeletal binding. It does not certify anatomical correctness.

| 0.30 s | 0.50 s |
| --- | --- |
| ![Both elbows in guard](shadowbox-overhead-72.png) | ![Both elbows during Shadowbox](shadowbox-overhead-120.png) |

Chromium SwiftShader, 390 × 844. The camera was rotated over the torso. These early captures use the phone step button every four ticks. The numeric replay uses batches of up to eight ticks. The later reported frames were measured separately.

| Check | [Previous](box.csv) | [SDF support](box-support.csv) |
| --- | ---: | ---: |
| Samples exceeding 35 mm of arm tissue displacement | 11/20 | 0/20 |
| Right muscle corner failures | 16/20 | 3/20 |
| Left muscle corner failures | 10/20 | 0/20 |
| Largest right muscle displacement | 34.72 mm | 30.13 mm |
| Largest left muscle displacement | 30.74 mm | 29.05 mm |
| Lowest cell volume as a fraction of rest | 0.300 | 0.289 |

The right arm exceeded 30 mm at ticks 1964, 1972 and 1980. A right forearm cell compressed too far at tick 2572. All 22 [Star stretch samples](star-support.csv) passed. The [previous Star stretch run](star.csv) also passed.

A later experiment enforcing a hard 30% volume floor produced 19.41 mm of bone attachment error at tick 72 against a 2 mm limit. That variant was rejected. Neither version was deployed.
