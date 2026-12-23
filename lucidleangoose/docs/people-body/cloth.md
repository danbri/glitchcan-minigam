# Moving cloth for Ana: sleeves and shirt tail

First step, 2026-12-23. Branch `wip/cloth`. Not in the live app. Only Ana, only in the app (WebGPU), not in the study pages.
Lessons for the next person: `skills/ana-cloth/SKILL.md`.

## What moves
| Piece | Grid (round × along) | Held at | Free |
|---|---|---|---|
| Right sleeve and left sleeve | 48 × 42 each | a ring 78 to 100 mm below the shoulder joint | the rest, with the rolled cuff, which can slide on the forearm |
| Shirt tail | 104 × 18 | the belt | the rest, with the hem |

The shirt above these lines, the collar, the placket and the trousers are still skin on bones. 5904 points move, with 10 964 triangles and the 4320 triangles of the two cuffs, which go with the grid.
`garment.js` cuts the pieces from her mesh when the page starts, in about 0.4 to 1 s of processor time. The old triangles were up to 50 mm long; the new grid has a point each 6 to 9 mm.

## How it works
Extended position-based dynamics (XPBD) with small steps, in compute shaders: [Macklin and others 2016](https://doi.org/10.1145/2994258.2994272), [Macklin and others 2019](https://doi.org/10.1145/3309486.3340247).
A picture is divided into groups of about 1/240 s, with 4 small steps each. The posture goes in a straight line from the last picture to this one. For each group, each point looks one time at the form and gets one plane.
Links: threads along and round, two diagonals (shear), and far links over 4 points that work only against stretch. Bend is a force from an energy.

Contact is with the dressmaker's form (`dress-form.js`), a distance function of round cones on the bones, never with triangles. Under the tail each point also has a plane on the trousers, 4 mm out. The end of the sleeve has a plane on the bare forearm.
Where two parts of the body press on each other (upper arm and forearm at a bend of more than 90 degrees, arm and trunk under the armpit), there is no free place. Flesh gives way there. So the cloth goes in up to the middle between the two.

## Values
| Value | Number | From |
|---|---|---|
| Bend | 0.08 gf·cm²/cm = 7.85 µN·m | inside 0.018 to 0.119 of 15 plain-woven cotton and polyester fabrics, Alam and Majumdar, Indian Journal of Fibre & Textile Research 44 (2019), 9-15 |
| Shear | 1.1 gf/(cm·degree) = 61.8 N/m | inside 0.31 to 4.15, same paper |
| Weight | 120 g/m² | our choice |
| Stretch | 15 kN/m | our choice; the threads are nearly stiff |
| Pressure | 10 times the load at which one square of the grid folds (Euler) | our choice. The idea that cloth under pressure folds is from [Choi and Ko 2002](https://doi.org/10.1145/566654.566624) |
| Friction 0.35, drag 5/s, inner friction 0.2 for each step, half thickness 1.5 mm | | our choices |
| Room in the cut | 16 % round the sleeve, 8 % round the cuff, 9 % along | our choice: about 40 mm round the elbow and 20 mm in length |
| Hold of the cuff | 2500/s² | our choice: the weight pulls the cuff down 4 mm |

We read the two published ranges only in search extracts. The site of the paper was not open from here. We found no table for cotton poplin itself, and none for wool twill. Before trousers are made, a person must look up wool twill.

## Results
`node scripts/cloth-check.mjs`, software WebGPU, 2026-12-23. Limits from the task, not changed. The second numbers: 99 % of the links stretch less than this, along / round.

| Case | Deepest in the form (limit 2 mm) | Largest stretch (limit 5 %), 99 % of links | Movement at rest in 3 s (limit 0.5 mm) | 30 against 60 pictures a second: most (limit 5 mm), mean | Result |
|---|---|---|---|---|---|
| Still posture | 0.00 | 8.7 %; 1.7 / 4.7 % | **0.03 mm** | 0.00, 0.00 | stretch fails |
| Standing, with balance | 0.00 | 9.6 %; 1.7 / 5.2 % | the body itself sways | 13.7 (at 0.27 s, while the cloth settles), 0.48 | stretch and rate fail |
| Elbow 0 to 130 degrees | 0.55 | 228 %; 18 / 45 % | | 27.4, 0.80 | stretch and rate fail |
| Dance, 8 s | 2.90 (0.02 % of points over 2 mm) | 39 %; 2.2 / 5.2 % | | **0.70**, 0.00 | depth and stretch fail |
| Push of 45 N·s, she falls | 8.35 (0.01 % of points over 2 mm) | 319 %; 4.1 / 9.2 % | | 33.5, 1.46 | depth, stretch and rate fail |

- In the elbow case 65 points for each picture are between upper arm and forearm. They are up to 12.8 mm in the cones, by design, and are counted apart.
- The largest stretch is at the bend of the elbow, next to the ring that holds the sleeve, and in the push at the armpit.
- 30 against 60: folds are not stable. A small difference in the posture between pictures makes a fold go left or right. The mean is small, the largest is not.

Cost, `cloth-pictures.mjs <dist> cost`, software WebGPU on a shared machine with other work, 12 pictures each, the switch on and off in turn:
moving cloth 4555 ms (median) for a picture, clothes on the bones 3611 ms. So the cloth adds about 0.9 s, or 26 %, in software. The least times (3049 and 3346 ms) are in the other order, so this number is rough. 234 compute dispatches for a picture at 60 pictures a second.

## Pictures
Before (clothes on the bones) above, after (moving cloth) below, in pairs. Built app, software WebGPU.
- 0.6 m, standing, elbow at 90 and 130 degrees: `cloth/near.jpg`
- 3 m: `cloth/far.jpg`
- Dance: `cloth/dance.jpg`
- First view: `cloth/first.jpg`

## What is still wrong
1. Stretch is over 5 % in each case. At rest it is close. At the bent elbow it is far from the limit.
2. The cloth does not feel the floor. When she lies, it goes into the floor.
3. No contact of cloth with cloth. At the elbow, sleeve and cuff go through each other and small dark slits show.
4. The form has a smooth web between arm and hip. The deepest points of the dance are in it, not in a limb.
5. The shirt from the shoulder to the ring, the collar, the placket and the trousers do not move.
6. No real device was measured. The software numbers do not tell the cost on a graphics chip.

## Switch and fallback
`#ana?cloth=move` and `#ana?cloth=still`. Without it, a touch device and the phone and Quest tiers start with the clothes on the bones; a desktop starts with moving cloth. If the solver cannot start, the page goes back to the clothes on the bones and writes the error in the console.
In code: `ana.moveCloth(true or false)`.
