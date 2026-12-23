# Ana's clothes fitted to her body

State: 23 December 2026, branch `wip/garments`. Not on the live page. Body: `wip/ana-body` at 51cd804e.
That branch is newer now (raised shoulder 2 mm fuller at the front, new deep knee bend, new `person.js`). Before the merge, fit again and join `person.js` by hand.

## Method
The present clothes stay on the bones. A script moves their points one time, in the rest pose, and the app adds the movement when it loads.
1. `node scripts/garments/mesh.mjs . <work>/mesh.json` writes the dressed mesh. `node scripts/sdf-body/shapes.mjs <work>/rest.json rest` writes the body.
2. In the work folder: `python3 <repo>/scripts/garments/fit.py` (about 3 minutes, one or two threads), then `shoes.py shoe.npz`, then `bake.py <repo>/public/characters/ana-clothes-fit.bin`.
3. Checks: `node scripts/garments/pose.mjs . mesh.json rest,sit,...`, then `check.py rest,sit,...` and `girth.py`. Pictures: `scripts/clothes-sheet.mjs`. Cost: `scripts/clothes-cost.mjs`.

One smooth movement field covers each garment. Sewn pieces (cuffs, belt, hems, loops, collar) move almost as stiff pieces. The weave comes from the place in the rest pose, so the pattern keeps its size.

## Points inside the body
Share of points more than 1 mm inside, and the deepest point. Before is the present clothes on the new body.

| Pose | Shirt before | Shirt after | Trousers before | Trousers after | Belt after |
|---|---|---|---|---|---|
| Rest | 23.3 %, 37 mm | 0.0 %, 0 mm | 41.4 %, 54 mm | 0.1 %, 4 mm | 0 % |
| Stand | 30.2 %, 37 mm | 7.0 %, 28 mm | 42.5 %, 56 mm | 0.3 %, 4 mm | 0 % |
| Step | 23.5 %, 37 mm | 0.7 %, 13 mm | 42.1 %, 60 mm | 1.0 %, 18 mm | 0 % |
| Reach | 35.8 %, 58 mm | 13.5 %, 55 mm | 40.8 %, 54 mm | 0.1 %, 4 mm | 0 % |
| Arm | 25.4 %, 42 mm | 2.7 %, 41 mm | 41.4 %, 54 mm | 0.1 %, 4 mm | 0 % |
| Twist | 27.7 %, 40 mm | 0.9 %, 18 mm | 42.7 %, 54 mm | 0.1 %, 4 mm | 0 % |
| Knee | 25.1 %, 77 mm | 5.0 %, 80 mm | 43.3 %, 77 mm | 6.2 %, 80 mm | 0 % |
| Sit | 24.6 %, 70 mm | 6.7 %, 73 mm | 46.2 %, 74 mm | 15.3 %, 71 mm | 0 % |
| Crouch | 24.1 %, 53 mm | 7.5 %, 48 mm | 51.0 %, 64 mm | 24.1 %, 54 mm | 3.2 %, 5 mm |
| Bend | 24.6 %, 49 mm | 4.2 %, 37 mm | 40.1 %, 54 mm | 0.1 %, 4 mm | **60.5 %, 30 mm** |

- The table was measured just before the last change at the collar. After it, only rest was measured again (same result).
- Not counted: the skin and the shoes, the cloth between the touching thighs, and the collar above 1.47 m.
- Where two parts of the body press on each other (thigh and belly, arm and trunk) no cloth can be outside both. These points are in the numbers; how many they are is not measured.

## Girths at rest, mm, as a tape lies

| Place | Skin | Present clothes | Fitted | Room |
|---|---|---|---|---|
| Chest | 958 | 927 | 1058 | 100 |
| Waist | 779 | 743 | 887 | 108 |
| Hip, trousers | 1025 | 964 | 1099 | 74 |
| Thigh | 630 | 569 | 718 | 88 |
| Knee | 384 | 410 | 465 | 81 |
| Calf | 373 | 372 | 445 | 71 |
| Upper arm | 302 | 290 | 361 | 59 |
| Forearm at the cuff | 254 | 306 | 322 | 69 |

The target was 60 to 100 mm for the shirt, and 20 to 40 mm for the trousers at hip and thigh. The chest is at the upper limit. The trousers have about twice the target. No pattern source is checked yet, so the target is our choice.

## Shoes
Plain flat shoes replace those with a heel. They are made from the foot of the body. The sole is 16 mm thick.
**Height error:** in the solver the bare foot stands on the floor. The sole is drawn from 0 to 16 mm over the floor, in the place of the foot. A real shoe would lift her by 16 mm. The upper is up to 1 mm inside the foot at its worst point.

## Faults
1. **Collar:** a torn edge of the inner collar shows on the left of the neck. One change was tried (hold these points in place); the fault stayed.
2. **Belt in a forward bend:** 60 % of its points are inside the body.
3. Sit and crouch, trousers; reach, shirt: see the table.
4. **A fit in several poses at the same time failed.** It gave better numbers (sit: trousers 15.3 to 4.5 %; bend: belt 60.5 to 0 %), but the seat, the front of the trousers and the calves became large bulges and the shirt tail tore. It is not used. The numbers alone did not show this.

## Cost
Triangles: 80,712 before, 83,789 after (+3.8 %). Data file: 163 kB. The time for a picture is **not measured**: the first try read no process times, and the second was stopped to free the machine.
