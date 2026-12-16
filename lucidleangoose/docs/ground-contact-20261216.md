# Ground contact: a planted foot holds, the legs carry the body (2026-12-16)

The fault: in the shared anatomy engine (`src/engine/characters/anatomy.js`) a planted foot did not hold and the
legs did not carry the weight. The fox's simulated paw slid 0.24 to 0.83 of the stride (record
`docs/fox-body-20261216.md` sections 6 and 7), Crumble's foot 0.60 to 0.71, the loris's 0.32 to 0.42; touchdowns
bounced (1.1 to 1.7 a stance); the people's trunk is a kinematic root (`docs/people-body-20261216.md`).

This pass adds an opt-in stance contact to `anatomy.js` (`body.contact.solve`). The fox and Crumble use it by
default now. The loris does not (section 5). The people do since the second pass (section 8); turns (section 7) and
the fox's gallop (section 9) are in the second pass too.

## 1. Method

All of it is in `anatomy.js` and turns on with `body.contact.solve` (an object of options, or `true`). Without it
the old spring contact runs unchanged, so a character moves over by adding one option.

**Contact as a constraint, not a spring.** At each substep, semi-implicit Euler:
1. Joint rates and trunk rates are integrated from torques and gravity, with the old contact springs off.
2. Contact candidates are found: a limb end below the ground, or one already holding and within `gap` of it, or one
   that will reach the ground in this substep (speculative contact: a landing foot stops at the surface, so it does
   not go in and spring out).
3. Projected Gauss-Seidel over the limbs (`iterations`, 3 for the fox and Crumble). For each limb, first the normal
   row: a scalar impulse, `λn ≥ 0`. Then the two tangential rows, a 2x2 solve clamped to the friction cone
   `|λt| ≤ μ λn`. The normal is soft: the implicit spring-damper of the pad, with compliance `γ = 1/(h (c + h k))`
   and a target `k pen / (c + h k)` (scaled by `soft.k`, `soft.c`), so the trunk does not ring on a hard contact.
   (A first try solved the 3x3 block together. When the block's `λn` came out negative it dropped all three, so a
   foot 4 cm in the ground had no force. Normal first, then friction, fixed it.)
4. The impulse acts on the limb's joint rates through the chain's Jacobian columns and each joint's inertia, and on
   the trunk's height, pitch and roll (and x, z in free mode). So the trunk is not a kinematic root while it
   stands: the stance legs hold it up through their joints, and the joints through their muscles.
5. A sticking end holds an anchor in the ground's frame (the anchor moves at `-speed` on the treadmill). A
   Baumgarte term (`beta`) pulls the end back to the anchor. Past the cone the end slides and the anchor follows it.
6. Positions are integrated from the corrected rates.

**Stance controller (virtual model, in the trunk frame).** The muscles must agree with the contact, or the contact
fights them. For each stance limb:
- Set points from damped least squares, `θt = θc' + Jᵀ(JJᵀ + λ²I)⁻¹(Δx − J(θc' − θ))`, with a null-space pull to
  the CPG angles (`null`). `Δx` is the trunk height and pitch correction (capped by `reach`; `press: 0` never asks a
  holding end up off the ground). While the body stands still (gait level < 0.1) `Δx` also holds the end at its
  neutral place horizontally.
- A feed-forward torque `−Jᵀ f` for the limb's weight share, turned into activation through the agonist's capacity.
  The share follows `sin(π phase / D)^profile` and is divided by the support share of the gait cycle (flight
  phases of a gallop carry no weight).
- `trunkDamping` multiplies the trunk's damping, and `reflex` scales the stretch reflexes of stance joints.

**Swing planner.** A swing end follows a Cartesian path in the actor frame from the lift-off point to a foothold at
`neutral + S/2`: a cubic Hermite with the ground's velocity at both ends (swing-leg retraction: the foot lands
moving back at ground speed, so the contact has nothing to stop), a straight lift first (`swingClear`), and a lift
height `H = clamp(lift S, liftMin span, liftMax span)`.

**Measure.** `scripts/stance-contact.mjs` (new) steps a body in Node. For each stance it measures the end's world
travel from mid-swing to mid-swing over the stride (slip), the touchdowns in the stance (an end that leaves the
ground by more than 1 % of the leg and comes back counts again), and the sag `(nominal height − mean trunk y) / leg
length`. `scripts/fox-slip.mjs` has `--sim` (the simulated paw, `plant: false`) and `--spring` (the old contact).
`scripts/fox-body-bench.mjs` has `--spring`.

API (additive):
- `createAnatomy(body)`: `body.contact.solve` turns the solver on; `anatomy.contactStats` gives
  `{ contacts, sliding }` (null on springs).
- `fox-body.js`: `FOX_SOLVE`; `createFoxBody({ solve, plant })`: `solve: false` gives the old contact, `plant: false`
  turns off the drawn-paw correction.
- `crumble-c-body.js`: `CRUMBLE_SOLVE`; `createCrumbleC({ solve })`.
- `loris-body.js`: `LORIS_SOLVE = false`; `createLoris({ solve })` and `lorisSim({ solve })` to try it.

## 2. Numbers before and after

Node, seeds 1 to 3 averaged. Before: the spring contact (today's master, `--spring`). Raw output in
`docs/ground-contact/` (`*-before.*`, `*-after.*`; `measure-all.sh` was the scratch driver).

### The fox, simulated paw (`fox-slip.mjs --sim`; `fox-sim-before.txt`, `fox-sim-after.txt`)

| size, speed | slip before | slip after | touchdowns before | touchdowns after |
|---|---|---|---|---|
| 1, 0.5 m/s trot | 0.238 | 0.060 | 1.00 | 1.11 |
| 1, 1.2 m/s trot | 0.392 | **0.051** | 1.25 | **1.02** |
| 1, 3 m/s gallop | 0.827 | 0.071 | 1.17 | 1.55 |
| 1, 4.5 m/s gallop | 0.801 | 0.100 | 1.17 | 1.34 |
| 4, 1 m/s trot | 0.270 | **0.035** | 1.43 | **1.00** |
| 4, 2.4 m/s trot | 0.572 | 0.069 | 1.68 | 1.15 |
| 4, 6 m/s gallop | 0.849 | 0.085 | 1.13 | 1.52 |
| 4, 9 m/s gallop | 0.846 | 0.117 | 1.13 | 1.45 |
| duel, 20 s | 0.685 | 0.279 | | |
| encounter, 7 foxes, 20 s | 0.997 | 0.339 | | |

Trunk sag (`stance-contact.mjs`, leg length the limb span; `fox-stance-*.txt`):

| fox | sag before | sag after |
|---|---|---|
| standing | 1.7 % | **0.01 %** |
| 0.5 m/s | 5.4 % | −0.8 % |
| 1.2 m/s | 3.3 % | −0.7 % |
| 3 m/s | 6.8 % | 1.5 % |
| 4.5 m/s | 7.2 % | **14 %** (worse) |

The trot meets the slip target (< 0.05) at 1.2 m/s and size 4, and is near it at 0.5 m/s. The gallop is 0.07 to
0.12, with 1.3 to 1.6 touchdowns a stance, and the 4.5 m/s gallop sags 14 % of the leg. A turn at 0.8 rad/s still
slides at a slow walk (size 1, 0.5 m/s: 0.29 to 0.23; size 4, 1 m/s: 0.47 to 0.41): a turn moves the frame under
the paw and the treadmill anchor does not follow the turn (`fox-sim-turn-*.txt`).

### The fox, drawn paw (`fox-slip.mjs`; the paw that is seen)

`plantPaws` (drawing only) stays, as a small correction. Drawn slip was under 0.005 before and is under 0.016 now,
one touchdown a stance (`fox-drawn-*.txt`). What changed is how far the drawing must move the paw from the simulated
one: 0.054 to 0.156 m before, 0.037 to 0.094 m now (size 1); 0.20 to 0.59 m before, 0.145 to 0.33 m now (size 4).
In the fight the drawn slip fell from 0.616 to 0.515 of the stride (duel) and from 0.411 to 0.372 (encounter). The
fight's sliding is now mostly in the sparring script's moves (lunges, turns at the hold), not the contact.

### Crumble (`stance-contact.mjs`; `crumble-stance-*.txt`)

| Crumble | slip before | slip after | touchdowns before | after | sag before | after |
|---|---|---|---|---|---|---|
| standing | | | | | −4.0 % | **−0.2 %** |
| 1.55 m/s | 0.601 | **0.026** | 1.00 | **1.00** | −2.8 % | −0.2 % |
| 3.10 m/s | 0.687 | **0.037** | 1.31 | **1.00** | −2.0 % | −0.2 % |
| 4.65 m/s | 0.713 | **0.023** | 1.15 | **1.00** | −2.2 % | −0.4 % |

All four targets are met for Crumble (slip < 0.05, the worst stance ≤ 0.081, one touchdown a stance, sag < 2 %).
(Negative sag: the trunk stands a little above its nominal height.)

### The loris (not moved)

Spring: slip 0.32 / 0.36 / 0.42 at 0.05 / 0.10 / 0.15 m/s, touchdowns 1.56 / 1.24 / 1.00
(`loris-stance-before.txt`). The best solved try (Crumble's settings): 0.25 / 0.16 / 0.12, touchdowns 1.0 to 1.3.
Not the target, so `LORIS_SOLVE = false` and the loris keeps its springs (section 5).

### Friction cone (`tests/ground-contact.test.js`)

A fox stands in free mode and a steady force pushes its trunk forward. With 0.2 of its weight the paws move
0.008 m; with 0.4, 0.023 m; with 0.8 the paws slide 1.6 m. The test asks < 0.012 m at 0.2 W and > 1 m at 2 W.

## 3. CPU

Node, one core of this VM (`fox-body-bench.mjs`, `bench-*.json`; `stance-contact.mjs` per character).

| | before | after |
|---|---|---|
| duel, 2 fox anatomies, ms a frame (median) | 0.50 | 0.88 |
| encounter, 7 pack foxes, ms a frame (median) | 1.17 | 1.94 |
| one fox at 1.2 m/s, ms a frame | 0.17 | 0.37 |
| Crumble, ms a frame | 0.17 to 0.20 | 0.28 |
| duel allocation, KB a frame | 560 | 771 |

The solver costs about 1.7 to 2 times the spring contact. Seven foxes at 1.9 ms are inside the 5 ms Quest budget
(`src/engine/budgets.js`), but with less room for the rest of the frame. Ways to cut it are in section 5.

## 4. Pictures

Headless Chromium, WebGPU on SwiftShader, 390 x 844 at device scale 2 (software rendering: pictures only).
`scripts/fox-body-browser.mjs` (the duel and the encounter) and `scripts/ground-contact-browser.mjs` (new, #crumble
from the side, with the anatomy layers).

Each pair: master (the spring contact) on the left, this pass on the right. The two runs do not show the same
moment of the fight (the sparring script runs on page time before the capture starts), so compare stance and
footing, not poses.

![The duel, before and after](img/ground-contact-duel-before-after-20261216.jpg)

![The duel with the anatomy panel on the red fox, before and after](img/ground-contact-duel-anatomy-before-after-20261216.jpg)

![Crumble from the side, before and after](img/ground-contact-crumble-before-after-20261216.jpg)

![Crumble's bones, muscles and joints, before and after](img/ground-contact-crumble-anatomy-before-after-20261216.jpg)

![The encounter from the low view, after](img/ground-contact-encounter-low-after-20261216.jpg)

The pictures show no new fault (feet on the ground, no body in the ground, no page errors). They cannot show slip:
the numbers in section 2 do. In the duel the foxes crouch for most of the bout; their trunk is 0.245 m on the solver
and 0.262 m on the springs (Node, 20 s, nominal standing height 0.337 m), so the solver lets the crouch go 1.7 cm
lower.

## 5. What is not done

- **The loris is not moved.** Its grip on a branch (`withGrip`, the substrate) is a different contact, and the
  solver with Crumble's settings gives 0.12 to 0.25 of the stride. It needs its own settings and a contact that
  knows the branch's normal.
- **The people are not moved.** (Done in the second pass: section 8.) `person-body.js` drives each joint with `whole-body` `drive.angle` and a servo
  (`drive.pd`), which overrides the stance controller's set points, and its trunk is kinematic. To move them: let the
  stance controller set `drive.angle` for stance limbs (or turn the servo off for them), make the trunk dynamic in y,
  pitch and roll, and give the foot two contact points (heel and ball) or a contact patch. The three faults in the
  goose-crowds skill ("A weight-bearing biped") are what the solver fixes: one point at the toe (still true), the
  implicit damper on the hip (gone with the solver), a stiff sideways grip (the cone replaces it).
- **The fox's gallop** (second pass: cause measured, section 9) still has 1.3 to 1.6 touchdowns a stance and slip 0.07 to 0.12, and at 4.5 m/s the trunk sags
  14 % of the leg: the support share of a gallop is low and the feed-forward does not hold the trunk through the
  flight phases.
- **Turning at a walk still slides** (0.23 to 0.41; second pass: section 7): the anchor is in the treadmill frame, which does not turn.
- **Whole-body's support polygon is not used.** The stance controller is in `anatomy.js` and keeps the trunk over
  the feet with its own `Δx`; it does not read `whole-body.js`'s polygon or margin. A climber's body
  (`whole-body.js`, free mode) on the solver has not been tried.
- **The trunk still has extra damping** (`trunkDamping` 10 for the fox, 3 for Crumble). Without it the soft normal
  rings.
- **Lateral pushes** roll the fox: its legs are planar hinges with no abduction, so a sideways force has no joint to
  resist it except the trunk's roll.
- **Cost**: the solver is about 2 times the spring. Cheaper: 2 iterations at a walk, the solver only on the near
  bodies, the Jacobian columns reused across iterations (now built once a substep).
- **plantPaws stays** as a correction of 0.04 to 0.09 m (size 1); it is no longer the only thing that keeps the paw
  still.
- Options tried and kept off by default (`release`, `blend`, `clear`, `retract`, `vmc`, `vertical`, `predict`,
  `swingNull`, `legDamping`, `accept`): see the whole-body skill, "Stance contact".

## 6. Tests

`tests/ground-contact.test.js` (4 tests, about 2 s). It fails on master (the solver and `scripts/stance-contact.mjs`
do not exist there) and passes now:
- the fox and Crumble default to the solver (`contactStats` is not null);
- the fox's simulated paw: slip < 0.1, touchdowns < 1.6, sag < 3 % at 1.2 m/s, and also at 3 m/s;
- Crumble: slip < 0.05 (worst < 0.1), touchdowns ≤ 1.05, sag < 2 % walking and standing;
- the friction cone: 0.2 W holds (< 0.012 m), 2 W slides (> 1 m).

## 7. Second pass: the ground turns under a turning body

The anatomy's frame is the actor's (a treadmill): the ground moved at `-speed` along z only. In a turn the anchor
of a held foot stayed in that frame, so a held foot was carried round with the body. Now `step()` takes the frame's
motion over the ground: `turn` (rad/s about +Y), `drift` ([vx, vz], m/s) and `pivot` ([x, z], the turn's axis in the
actor frame). The ground's velocity at an actor point (x, z) is

    v = (-vx - turn (z - pz),  -speed - vz + turn (x - px))

and both the anchor (it moves with the ground each substep) and the contact's tangential target use it, in the
solver and in the spring contact (`groundVel` in `anatomy.js`). With no `turn` and no `drift` nothing changes: the
fox and Crumble straight-line numbers are the same to the last digit (`stance-2/fox-stance-after.txt`,
`stance-2/crumble-stance-after.txt`). The loris passes neither, so it is not changed.

Users: `fox-body.js` passes its yaw rate (`input.turn`, 0 when airborne; pivot at the trunk's middle);
`person-body.js` passes the root's turn and move and the pelvis's sway (section 8).

**A limb with no abduction joint takes only the along-body part of the turn.** The fox's legs are planar hinges.
With the whole turn its anchor asked the paw to move sideways, which no joint can do: the paw skidded and landed
again (size 1 trot at 0.5 m/s: 0.23 to 0.29 slip, 1.11 to 1.67 touchdowns). Now a limb without `ab` gets
`gVel[0] = -vx` (no turn part); a limb with abduction (the people) gets all of it.

Fox, simulated paw, turning at 0.8 rad/s (`fox-slip.mjs --sim --turn 0.8`; `ground-contact/fox-sim-turn-before.txt`,
`stance-2/fox-sim-turn-after.txt`), slip of the stride / touchdowns a stance:

| | before | after |
|---|---|---|
| size 1, 0.5 m/s trot | 0.23 / 1.11 | 0.234 / 1.28 |
| size 1, 1.2 m/s trot | 0.102 / 1.02 | 0.103 / 1.00 |
| size 1, 3 m/s gallop | 0.071 / 1.55 | 0.066 / 1.52 |
| size 1, 4.5 m/s gallop | 0.101 / 1.34 | 0.087 / 1.33 |
| size 4, 1 m/s trot | 0.407 / 1.00 | 0.419 / 1.38 |
| size 4, 2.4 m/s trot | 0.187 / 1.15 | 0.183 / 1.15 |
| size 4, 6 m/s gallop | 0.093 / 1.52 | 0.085 / 1.50 |
| size 4, 9 m/s gallop | 0.121 / 1.45 | 0.115 / 1.45 |

So the fox's slow turning trot is **not** fixed: what is left is the sideways part. A paw 0.2 m from the turn's
axis at 0.8 rad/s moves 0.16 m/s sideways; over a 0.5 s stance that is 0.08 m, 0.15 of a 0.55 m stride. A planar
leg cannot follow it. Fix: abduction on the fox's legs (`withAbduction`, as the people have), with `fox-body.js`'s
own `forward`/`reachPaw` (planar now) taught the abduction. The people, who have abduction, hold their feet in a
turn (section 8: turning on the spot, feet move 0.0 mm).

## 8. Second pass: the near people on the stance contact

`person-body.js` now puts each near person on the solver (`PERSON_SOLVE`: 3 iterations, soft normal k 4 c 2, trunk
damping 1, null-space pull 1, height control `vmc` with omega 12, no swing planner (the gait planner places the
feet), servo on). What changed:

- **The trunk is the simulation's** in height, pitch and roll when the person stands or walks (`sit` < 0.05). The
  planner's pelvis height is the height goal, and its rate is fed forward to the height control (`heightV`). Seated,
  the trunk is the planner's again (kinematic).
- **Stance joints belong to the stance controller.** In `anatomy.js` a joint in stance takes no `drive.angle` or
  `drive.torque`; with `solve.servo` the drive's servo aims at the stance set point; the null-space goal is the
  drive's angle (the planner's), not the CPG's.
- **A rolling sole** (`limb.sole`: heel, a middle point preferred by 5 mm, ball). The contact is on the lowest point
  (with a hysteresis of 0.3 % of the leg); the anchor moves to the new point on a roll. One point at the ankle or toe
  pierced the ground 4 to 10 cm or tipped the foot onto the ball early.
- **The gait clock is the planner's**: stride and stance share from `gaitShape`, the legs' phases from the planner's
  phase. Standing (speed < 0.1 or walk < 0.5) both legs are put in the middle of their stance; a leg left in swing by
  a stopped clock carried nothing and the body fell 18 cm. A standing leg with no contact reaches down 3 % of the
  leg (`REACH`): a foot 7 mm over the ground under a rolled pelvis never touched.
- **The frame's motion** from the root's move and turn and the pelvis's sway (section 7).
- **Rate feed-forward on the servo** (`RATE_FF` 0.5 of the servo's damping times the set point's rate): a swing
  foot lagged 3 to 6 cm and landed early.
- **The catch**: past 4 % of the leg under the planner's height an outside spring takes part of the weight (its
  share is counted, `assist`); past 10 % the body is set back on the planner's pose (`falls`). Without the catch 13
  to 22 of 28 walkers fell in 8 s.
- **The crowd pivots on the planner's feet** (`system.js` `pivotOnFoot`, `p.planFeet`), not the body's: a held
  foot turned the root about itself, the root's move moved the held foot again, and a walker stalled at 0.07 m/s
  (`tests/characters.test.js`, "tools", failed until this).
- **Bodies**: Quest 4 to 2, phone 4 to 2, desktop 12 to 6 (`titan-crowd.js`, `street-crowd.js`), for the cost below.

Numbers (Node; `scripts/person-body-measure.mjs`, `measureContact` in the same file; files in
`ground-contact/people-cpu/`):

| | master (kinematic trunk) | stance contact |
|---|---|---|
| legs carry the weight (vertical ground force over body weight) | 0 (no contact) | 1.00 (0.99 to 1.00) |
| held-foot slip to 0.9 of the stance, median of 14 walkers | no contact | 2.8 mm (p90 3.2 cm) |
| touchdowns a stance, median (p90) | no contact | 1.0 (1.23) |
| pelvis against the planner, median | 0 (set) | -1.4 cm to +1.2 cm |
| drawn planted-foot slide p50 / p95, adult | 0.5 / 2.0 cm | 0.3 / 0.8 cm |
| drawn slide p50 / p95, child | 1.2 / 7.5 cm | 0.1 / 0.8 cm |
| drawn slide p95 turning, adult / elder / child | 5.0 / 5.1 / 7.7 cm | 1.5 / 2.0 / 0.9 cm |
| turning on the spot, a held foot in the world | carried round | 0.0 mm |
| knee in stance p50, adult / elder / child / android (deg) | 15.5 / 18.6 / 19.5 / 15.4 | 16.4 / 26.4 / 12.0 / 22.6 |
| knee in swing max (deg) | 60.8 / 60.5 / 73 / - | 61.4 / 62.6 / 69.6 / 68.4 |
| joints against the planner, median of the worst | 3.7 to 6.5 cm | 7.4 to 15.4 cm |
| falls, 7 walkers x 5 s, 0.8 to 1.2 of their pace | - | 0 |
| the catch's share of the weight, mean (worst walker) | - | 2.2 % (12.8 %, seed 4 at 1.2 of pace) |
| ms a body, Node, 60 Hz measure | 0.13 to 0.17 | 0.33 to 0.57 |

**Knees: not all in the 15 to 20 degree band.** The adult's stance knee is 16.4; the elder's is 26.4, the child's
12.0 and the android's 22.6. The pelvis height follows the planner (median within 1.2 cm), so the knee is set by
where the held foot is against the hip (the touchdown point and the sole's roll), not by the planner's knee angle.
Swing knees stay in their band (61 to 70).

**Fast walks**: at 1.2 to 1.4 of a person's pace the catch carries up to 12.8 % of the weight, and one walker
(seed 3, 1.4 of pace) fell 1 to 2 times in 5 s. The crowd walks at up to about 1.3 of the pace (`system.js`: mood,
noise, going home). Falls are caught and the body is set back on the planner's pose, so it is not seen as a fall,
but it is not yet right.

CPU (`scripts/people-body-cpu.mjs --seconds 40`, titan market_1, 72 Hz, the crowd update median / p95, ms):

| | master, 3 runs | 4 bodies | 3 bodies | 2 bodies | final defaults |
|---|---|---|---|---|---|
| Quest | 4.88 to 5.06 / 5.7 to 6.9 (4 bodies, 0.64 to 0.69 ms) | 5.86 / 8.6 (1.48 ms) | 5.68 / 10.0 (1.25 ms) | 5.32 / 8.2 (0.85 ms) | 4.96 / 6.2 (2 bodies, 0.75 ms) |
| phone | 3.87 to 4.36 (4 bodies, 0.63 to 0.78 ms) | 4.70 (1.34 ms) | 4.38 (1.08 ms) | 4.19 (0.78 ms) | 4.06 / 5.1 (2 bodies, 0.75 ms) |
| desktop | 10.2 to 10.7 (12 bodies, 1.9 to 2.1 ms) | 13.1 (12 bodies, 4.29 ms) | | | 10.48 / 12.1 (6 bodies, 2.14 ms) |

One body on the solver costs 0.36 to 0.40 ms against 0.16 to 0.17 ms kinematic (2.3 times). With the final
defaults (`people-cpu/stance-final-2.json`) the crowd update is 4.96 ms median at Quest, 4.06 at phone and 10.48 on
desktop, against 4.88 to 5.06, 3.87 to 4.36 and 10.2 to 10.7 ms on master in this VM: the same cost to within the
run-to-run spread, with half as many near anatomies. (`stance-final.json` is an earlier run with 4 phone bodies.) Fewer substeps were tried and do not
work: at 400 or 300 Hz a child's light foot rang and fell. The stand-in in this VM measured master at 4.88 to 5.06
ms, not the 4.74 ms in the task: the VM's load varies, so compare columns of the same run only.

Pictures (headless Chromium, `npm run build` served from the worktree, 900 x 600 at device scale 2, 35 s after
load; no page errors):

![Titan market, people standing and walking on the stance contact](img/people-stance-titancity-market-20261216.jpg)

![London market, 150 people](img/people-stance-london-market-20261216.jpg)

Live pages (after the next Pages build):
- https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&tier=phone
- https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?chars=150&view=market

## 9. Second pass: the fox's gallop, the measured limit and its cause

Targets: slip < 0.05, 1.0 touchdown a stance, sag < 2 % of the leg at 4.5 m/s. Measured now (unchanged from the
first pass): slip 0.102, 1.36 touchdowns, sag 14.0 %. Probe (`stance-2/fox-gallop-probe.txt`, a scratch harness
on `measureStance`):

- **Cause of the sag: the muscles are too weak for a gallop's stance share.** At 4.5 m/s the stance share is 0.28.
  The feed-forward torque a stance joint asks is more than all its agonists can give in 23 % of the stance samples
  (p90 1.62 times the capacity); at 1.2 m/s 1.5 %, at 3 m/s 7 %. With every fox muscle's peak force times 1.5 the sag
  is 4.2 % and the slip 0.053; times 2, sag 3.6 %, slip 0.059.
- **Trunk damping** 20 (now 10) gives slip 0.040, 1.05 touchdowns, sag 6.1 %; 30 gives 0.039, 1.10, 8.2 %. The
  height control (`vmc`) makes it worse (sag 16 to 19 %). Stiffer normal (k 40), more iterations (6) and reflex 1
  each help a little (sag 8 to 11 %).
- **Best combination tried**: muscles times 2, trunk damping 20, 5 iterations: at 4.5 m/s slip 0.043, 1.13
  touchdowns, sag 2.4 %; at 3 m/s slip 0.045, 1.18, sag 0.5 %. Near the targets but not at them: the paw still
  bounces once in about eight stances.

Not committed as a default: doubling the fox's muscle strength changes every other fox motion (the pounce, the
duel, the standing sag) and needs its own check against the species table (`tetrapods` skill), and the bounce is not
gone. Next: the strength of the fox's limb muscles from a source (peak ground force of a galloping canid, about 2
to 3 body weights a leg) instead of a guess, then the touchdown bounce (the swing planner's landing velocity).

## 10. Second pass: tests and what is still not done

`tests/people-stance.test.js` (3 tests, about 6 s; fails on master: no `measureContact`, no contacts):
walking (3 people, straight and turning at 0.6 rad/s): slip median < 12 mm, touchdowns <= 1.1, legs carry 0.95 to
1.05 of the weight, pelvis within 3 cm; turning on the spot: a held foot moves < 1 cm in the world; 7 walkers x 5 s:
no falls, the catch's mean share < 3 %. `tests/person-body.test.js`: the tracking bound 0.08 to 0.15 m (the
joints follow the held feet, not the planner, in stance). Full suite: see the commit message.

Not done:
- The fox's slow turning trot (section 7: needs abduction) and the gallop (section 9: muscle strength, bounce).
- Stance knees of the elder, child and android outside 15 to 20 degrees (section 8).
- Fast walks lean on the catch (section 8).
- Task 4: the stance controller does not read `whole-body.js`'s support polygon; trunk damping is still needed
  (fox 10, Crumble 3, people 1).
