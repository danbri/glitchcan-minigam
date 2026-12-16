# Squibb's airborne leg goals, 16 December 2026

Try the [flight studio](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon?view=flight)
or the [front view](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon?view=flight-front).
The studio, patrol and rooftop stand all write the leg pose through `createSquibbWings`.
This updates [the anatomy record](squibb-anatomy-20261215.md#115-not-done).

## Why change the legs

The driver set the wrist and paw separately. Measure the distance between the panel's joint centres
after `applyFlightPose` at e6c6cd8. Sample `sampleFlight(i / 60)` over the patrol where `air === 1`.
The length from wrist to forepaw was 0.313 m. The hock to hind paw distance was 0.525 to 0.586 m.
The table gives 0.56 m and 1.01 m. The shorter distal segments made the tuck look compressed.

## Goals and motion

Solve two goals per limb pair at rig creation using `limbIK` from `whole-body.js`. Each target is
relative to the current shoulder or hip. The hand and foot angles are absolute in the limb plane.
The field measures joint rotation around +X. The solver measures it from down toward +Z, so it takes
the opposite limits. The field mirrors the right chain, including its offsets.

| Limb | Slow flight at 12 m/s (x, y, z in m), angle in rad | Fast flight at 27 m/s |
| --- | --- | --- |
| Fore | (0.95, −1.95, 0.85), −0.04 | (0.90, −1.74, 0.72), 0 |
| Hind | (0.60, −1.45, −1.97), −0.80 | (0.52, −1.00, −2.18), −0.96 |

These are design estimates. Between the two speeds, interpolate joint angles by squared speed as an
estimate of air load. Clamp outside that range. Build the complete chain from the moving root at each
step. The same rest points also anchor the anatomy panel. This keeps all 12 segments at their table
lengths in full flight, including a bank. Fore and hind bends have opposite signs. The wing clock,
muscle integration, heave, pitch and flight path still use the existing model.

## Shape check

In the reference glide, keep the wing geometry, sampling grid and all other channels fixed. Replace
only the elbow, wrist, knee, hock and paw offsets with the 22 m/s solution. Compute `massProperties`
with `sampleParts(program, 0.12)` and `sheetMoments(glidePose(doc).membrane)` from `squibb-mass.js`.
For the first test, the forepaw X goals were 0.65 m and 0.60 m. This move into the chest reduced
the foreleg volume assigned by the SDF sampler by 15%. Moving both goals 0.30 m outward reduced
that loss to 7%. The resulting fore and hind volumes are within the existing coarse grid tolerance.

| Pose | Forelegs, m³ | Hindlegs, m³ | Centre of mass z, m |
| --- | ---: | ---: | ---: |
| Reference glide | 5.6678 | 11.1629 | −0.5310 |
| Narrow tuck | 4.8038 | 11.4722 | −0.5239 |
| Wider tuck | 5.2773 | 11.4722 | −0.5187 |

The flyer retains the existing mass table and pitch. The 12 mm difference in centre of mass along
the body is a pose estimate, with no feedback to trim or the beat.

## Verification and scope

Run `node --test --test-isolation=none tests/squibb*.test.js tests/pause-freeze.test.js tests/patrol.test.js`.
The leg checks use six speeds, both bank signs, both sides, a partial transition and the grounded pose.
They verify wrist to forepaw length of 0.56 m and hock to paw length of 1.01 m in flight.

This is constrained kinematic control of the airborne legs. The flight driver still carries the trunk.
As `air` changes, a smooth blend with the existing ground planner can still change the apparent bone
lengths. At zero the ground pose stays unchanged. The next step needs a load-bearing landing with real
contacts, leg muscles, a folded wing posture and a transfer of support. Inspect clearance to the moving
wing and body in stereo before changing the targets further.
