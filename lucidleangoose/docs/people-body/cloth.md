# Moving cloth for Ana: sleeves and shirt tail

**State, 23 December 2026: stopped. Nothing of this is in the live app.** Branch `wip/cloth`. Only Ana, only in the app (WebGPU), not in the study pages.
The next step is the last part of this file: folds that are computed before and mixed by the joint angles.

## Why the live solver stopped
Two of three agreed attempts at the elbow were made, and both failed a limit. The third was not made (decision of the coordinator).

| Attempt | Threads along, round (limit 5 %) | Bias (goal about 15 %) | Movement at rest in 3 s (limit 0.5 mm) | Compute passes for a picture |
|---|---|---|---|---|
| Room only | 27.4, 36.8 % | 31.9 % | 9.70 mm | 114 |
| 1. Pinched points go with the bones, and a dry threshold | 81.9, 142.8 % | 112.1 % | 5.40 mm | 114 |
| 2. Dry threshold only | 3.8, 3.1 % | 21.5 % | not measured | 114 |
| Not an attempt: 8 rounds in place of 2, room as before, only until 2.6 s | 1.7, 2.5 % | 13.2 % | not measured | 354 |

- The third attempt was to be more rounds. They pass the stretch limits in the first 2.6 s, but they need three times the compute passes. The limit for the cost is +10 % on a desktop, so it would probably fail there, and the frame rate of the app comes first.
- The cost on a real graphics chip was never measured. This is an expectation and not a result.
- **Standing still also fails: 2.76 mm at one place of the sleeve in 3 s, limit 0.5 mm.**
- Not measured with the solver of today: dance, push, 30 against 60 pictures a second, cost.
- What is good and stays useful: the cut of the garment into even grids, the form for the contact, and the checks. The solver with 8 rounds can compute shapes before, where the time does not matter.

The parts from here to "Switch and fallback" describe the first solver (XPBD). The second one is vertex block descent; its state is in the skill.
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

## Design: folds computed before, mixed by the joint angles
A plan. No code exists. All costs below are counted from the design and are not measured, if the text does not say so.

**Idea.** The solver computes the shirt for a few postures, one time, away from the page. The file keeps, for each point, how far the cloth lies from the place that the bones give it. The page mixes these shapes by the joint angles, in the vertex stage. There is no compute pass and no state: the same posture always gives the same cloth. So the shirt cannot shake at rest, and 30 and 60 pictures a second give the same folds.

**Why not on the points of today.** The points of the live shirt are too far apart for a fold. Measured on the finished mesh, middle length of an edge: upper sleeve 21 mm, armpit 17 mm, chest and back 12 mm, waist 10 mm, elbow 8 mm. A fold of 25 mm needs a point each 6 to 9 mm. So the sleeves, the trunk and the tail become the even grids that `garment.js` already cuts; the trunk grid is new. Collar, shoulder part, placket and rolled cuffs stay as they are.

| Grid | Points | Triangles |
|---|---:|---:|
| Two sleeves, 48 × 42 each | 4,032 | 7,872 |
| Trunk from the belt to the armpit, 104 × 32 (new) | 3,328 | 6,448 |
| Tail, 104 × 18 | 1,872 | 3,536 |
| Together | 9,232 | 17,856 |
| What they replace in the shirt of today, about | 6,100 | 10,400 |

**Shapes.** The rest shape has the arms down.

| Joint | Shapes | Grids |
|---|---|---|
| Elbow, each arm | bent 45, 90, 130 degrees | sleeve |
| Arm up, each arm | forward 90, to the side 90, over the head 160 degrees | sleeve, and the half of the trunk on that side |
| Trunk | turned 30 degrees to the right, to the left, bent forward 45 degrees | trunk and tail |

- Between two angles of the elbow only the two shapes beside it are mixed. The arm and the trunk are added to that.
- **Each joint is solved as one slow movement from rest to its end, and the shapes are taken on the way.** Then a fold of one shape is the same fold in the next, and it moves. Shapes that are solved one by one have folds in other places, and a mix of them only fades.
- Right and left are solved apart, so that the two sleeves are not mirror images.
- The stored way is in the rest frame of the bones, so it turns with the arm.

**Data.** 8 bytes for a point and a shape: three numbers of 16 bits for the way, one of 16 bits for the new normal.

| Step | Shapes × points | In graphics memory |
|---|---:|---:|
| 1. Sleeves, elbow only | 12,096 | 97 kB |
| 2 and 3. With arm up, trunk and tail | 49,776 in all | 398 kB |

The download is not larger than that; how much gzip saves is not measured. The file of the clothes today is 770 kB, with its picture. The rest place, weights and colour of the new points come on top: about 3,100 points more than today at 84 bytes, 260 kB.

**Cost for a picture.**
- Processor: 15 weights from joint angles that the page already has. Too little to measure.
- Vertex stage: one read of 8 bytes and about 12 multiply and add for each active shape. The blend of six bones takes 72 for each point today. The shirt is drawn two times (shadow and colour). Worst case, with all shapes of a point active: 5 on a sleeve and 6 on the trunk, 51,360 reads for each pass, together 0.8 MB for a picture. Standing or walking: about half.
- Compute passes: none (the solver: 114 or 354).
- Pixels: no change. The painted wrinkles of today (`cloth3` in `skin.js`) fade where real folds are.
- Expected: well under the limit of +10 % on a desktop. **This must be measured on a real graphics chip before it is on for everyone.** Phones keep the shirt of today until a phone is measured.

**Hem of the shirt and turn-ups of the trousers.** This movement does not exist yet: it was the agreed fallback and was not built. Plan:
- Each of the three rings (hem, two turn-ups) swings as one piece, to the side and forward. The page keeps 6 springs, 12 numbers, on the processor. They are driven by the acceleration of the pelvis or the shin.
- The springs use the exact solution of a damped spring for the time of the picture, so that 30 and 60 pictures a second agree.
- Start value for the speed: a hanging strip of cloth of the same free length. 100 mm below the belt gives 1.9 swings a second, 150 mm at the trousers gives 1.6. The free lengths are our choice.
- No new data: the share of a point comes from its distance to the hem, which the mesh has already (`hem`), and at the trousers from its height.
- Limit: the tail lies only 4 mm off the trousers. So the movement goes outward freely and inward at most 2 mm.
- Cost: about 6 multiply and add for each point of the shirt and the trousers.

**Limits.** The same as for the solver, not changed: no point deeper than 2 mm in the form, threads at most 5 %, bias about 15 %, movement at rest under 0.5 mm in 3 s, 30 and 60 pictures a second within 5 mm, cost at most +10 % on a desktop. They count at each stored shape, at angles between two shapes (20, 65 and 110 degrees), and at two postures that mix joints: arm up with a bent elbow, and turned trunk with one arm forward.

**What this cannot do.** The cloth does not hang back, does not swing at the sleeves and does not feel an object, the floor or a hand. Two joints together are a sum, and the true cloth is not: the armpit with a bent elbow is the likely fault. Another body or another shirt needs its own shapes. Whether a mix looks like cloth is a question for the eye and not for these numbers.

**Order, each with its own stop.**
1. Hem and turn-ups. No data, the smallest risk, and a person sees them first.
2. Sleeves with the three shapes of the elbow. Pictures at 0.6, 1.5 and 3 m beside the shirt of today. If they do not look better there, stop.
3. Arm up.
4. Trunk and tail.

A switch (`cloth=folds`) shows it; without it, and after any error, the shirt of today stays. The solver has not yet shown that 8 rounds keep the limits to the end of a bend and at the other joints. That is the first thing to test in step 2. It needs a run of the browser check with software graphics, so it waits until the machine is free or runs on GitHub.
