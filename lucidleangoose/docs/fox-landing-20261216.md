# Pack fox paw height and load

The size-4 fox crossed the paw-height limit twice in three of 4,493 measured
limb cycles on base `cbeaa04`. The first entry carried zero load in each case.
The solver made contact and applied a normal impulse on the second entry.

From `lucidleangoose`, run these commands.

```sh
node scripts/fox-landing.mjs
node scripts/fox-landing.mjs --case 3 -0.8 4.5 false
node scripts/fox-landing.mjs --case 2 0 4.5 false
node --test --test-isolation=none tests/fox-feet.test.js
```

The scan runs 144 cases at 60 Hz. It uses seeds 1 through 6, world speeds
1, 2.4, 6 and 9 m/s, and turn rates 0 and ±0.8 rad/s. It runs each case
with paw planting on and off. Each run has 2 s of warm-up and 6 s of
sampling. The case command takes the seed, the world turn rate in rad/s,
the simulation speed in m/s, and the paw-planting setting. At size 4 the
world speed is twice the simulation speed.

The slip tracker counts an entry when the paw channel is at or below
5 mm above the ground and the actor is grounded. This is 20 mm in world
space at size 4. A cycle starts and ends in the middle of swing. The
tracker keeps a cycle when its first entry is after warm-up, at least
two samples are in the height band and the next mid-swing occurs. The trace records contact,
stance command, candidate count and normal impulse after each solver
substep. It includes the frame before the first recorded entry.

All three cases used simulated paws at 9 m/s. Frame numbers start at
zero and substep numbers start at one. The heights in the table are paw
channel offsets in simulation millimetres. The normal forces are in
newtons on the simulation body before size scaling.

| Seed | Turn (rad/s) | Paw | First entry frame (mm) | Second entry frame (mm) | First loaded substep | Force at first loaded substep (N) | Force at end of frame (N) |
|---:|---:|---|---:|---:|---:|---:|---:|
| 3 | −0.8 | Right fore | 121 (+2.856) | 123 (−3.789) | 9 of 10 | 83.07 | 151.19 |
| 3 | −0.8 | Left fore | 123 (+4.044) | 127 (−8.834) | 5 of 10 | 40.89 | 235.39 |
| 2 | 0 | Left fore | 135 (+2.864) | 137 (−3.336) | 9 of 10 | 79.39 | 149.53 |

Between the two entries, the paw rose above 5 mm for one frame on the
right turn paw, three frames on the left turn paw, and one frame on the
straight path. Through those gaps the contact flag stayed clear and
the candidate count stayed constant. Each second entry added one
candidate and produced a positive normal impulse. The gait was already
in stance at the first entry in all three cases.
