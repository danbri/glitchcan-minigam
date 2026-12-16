# Ground contact: a planted foot holds, the legs carry the body (2026-12-16)

The fault: in the shared anatomy engine (`src/engine/characters/anatomy.js`) a planted foot did not hold and the
legs did not carry the weight. The fox's simulated paw slid 0.24 to 0.83 of the stride (record
`docs/fox-body-20261216.md` sections 6 and 7), Crumble's foot 0.60 to 0.71, the loris's 0.32 to 0.42; touchdowns
bounced (1.1 to 1.7 a stance); the people's trunk is a kinematic root (`docs/people-body-20261216.md`).

This pass adds an opt-in stance contact to `anatomy.js` (`body.contact.solve`). The fox and Crumble use it by
default now. The loris and the people do not (section 5).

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
- **The people are not moved.** `person-body.js` drives each joint with `whole-body` `drive.angle` and a servo
  (`drive.pd`), which overrides the stance controller's set points, and its trunk is kinematic. To move them: let the
  stance controller set `drive.angle` for stance limbs (or turn the servo off for them), make the trunk dynamic in y,
  pitch and roll, and give the foot two contact points (heel and ball) or a contact patch. The three faults in the
  goose-crowds skill ("A weight-bearing biped") are what the solver fixes: one point at the toe (still true), the
  implicit damper on the hip (gone with the solver), a stiff sideways grip (the cone replaces it).
- **The fox's gallop** still has 1.3 to 1.6 touchdowns a stance and slip 0.07 to 0.12, and at 4.5 m/s the trunk sags
  14 % of the leg: the support share of a gallop is low and the feed-forward does not hold the trunk through the
  flight phases.
- **Turning at a walk still slides** (0.23 to 0.41): the anchor is in the treadmill frame, which does not turn.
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
