# Loris grip on the shared stance solver, 2026-12-16

The slow loris now uses the same contact solver as the fox and Crumble. The studio
uses it for both climbing animals and the ground walker. The animal's speed and
gait have not changed.

## Branch contact

The first support was level at 1.232 m. At the animal's start the drawn branch
reaches about 1.2235 m. The pads could hover 8.5 mm over the bark even if the
solver held them still. Both studio supports now use the upper common tangent of
the two end spheres of the drawn round cone. The first animal starts 1.85 m from
the true branch origin to keep its original world position along z.

The limbs grip near the crown of the branch, at 6 and 7 mm either side of the
centre. The solver works in the support's local frame. Each grip keeps its
anchor while in stance and within 4 mm of the surface. It cannot pull the
body into the branch. Three or four supporting limbs share the load equally.
An early arrival in the last 30% of swing starts stance immediately. The stretch
reflex gain is half the species default and the gait imposes no joint angles
through the null space. The previous settings for Crumble unloaded limbs during
the long overlapping grips. Extra friction in a trial caused one animal to keep
a hand down in defence, so it was discarded.

## Measurements

Run `node scripts/stance-contact.mjs loris --spring` and
`node scripts/stance-contact.mjs loris` from the Lucid Goose directory.
Seed 1, 60 Hz, 3 s warm-up, 8 s measured. Slip is the horizontal range of
the simulated pad on the branch during a stance divided by stride length.
The test uses the same contact tolerance in both runs.

| m/s | Stances | Spring slip | Solved slip | Worst solved | Touchdowns before / after | Solved sag |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.05 | 9 | 32.4% | 2.4% | 4.2% | 1.56 / 1 | −0.11% |
| 0.10 | 21 | 36.0% | 2.4% | 5.4% | 1.24 / 1 | −0.06% |
| 0.15 | 33 | 42.2% | 2.4% | 6.1% | 1.00 / 1 | −0.08% |

Negative sag means the trunk is above its nominal height, by a fraction of the
limb length. Standing sag went from 3.0% to −0.71%. The higher speeds are stress
tests. The normal climb peaks near 0.05 m/s.

The solved contact at 1/1440 s cost about 0.55–0.60 ms per frame in a paired
Node trial at 0.15 and 0.05 m/s. At 1/720 s the same trial took 0.33–0.35 ms,
with mean slip 2.4% in both cases. The older springs took about 0.30 ms at
1/1440 s. The solved body now uses 1/720 s. This divides frames at 60, 72 and
90 Hz into 12, 10 and 8 equal steps.

With 72 and 90 Hz inputs, mean slip at 0.05 m/s was 2.9% and 3.6% for seed 3,
3.8% and 3.1% for seed 8, and 2.8% and 3.6% for seed 13 on the ground. Each
had one touchdown per stance. All three kept three contacts when grooming
after 3 s. These are CPU simulations. Headset performance remains unmeasured.

Run `node --test --test-isolation=none tests/loris-grip.test.js tests/tetrapod.test.js`.
The checks include weight carried by the limbs, release, support plane alignment,
height, stillness, defence, and both levels of the field.

## Limits

The grip uses the tangent at the crown. Individual fingers curl visually.
There is no separate contact for each finger, no grip under the branch, and
no model of the change of gravity direction on an incline. Turning at the
end of the branch still rotates the animal in place.
