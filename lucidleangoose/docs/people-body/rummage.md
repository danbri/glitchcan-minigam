# Rummage: learn to take an apple core out of a bin

Started 22 December 2026. Status: work in progress. [Live page](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/rummage/) · [Code](https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose/rummage)

## Direction (the owner's words, December 2026)

> For now lets work on the scriptable muscle dolls following the directions recently initiated and the on-gou solver. In
> particular learning walks dances runs etc to control physically modeledcbodies (biped animals cars etc.), where
> environment/ ecosystem, gravity, body, interactionx etc successfully box in its options such that it can't appear to do
> most impossible things, only foolish things, and this hives us an integration layer where physical skills eg "fishing",
> collecting apple cores from trashcans, winning dance-offs, whatever... can be grown in world via ml, and provide more
> capabilities for higher level intelligence and whims to engage. This is a v v important and powerful design area, and
> success would serve us well.

On 2026-12-22 the owner also warned about ineffective busywork in the earlier studies, and about a guide that turns people
away from muscle research. So: the skill comes first. Fast SDF rendering, one common API, Quest and phones come later.

## The experiment (approved: "begin the experiment you outline")

One muscle-driven trunk and arm on a fixed pelvis, one open bin, a few loose objects.

1. The policy controls only muscle excitation. It senses only touch, joint position and speed, and muscle load.
   It does not get the place of the bin or of the core.
2. It must find the core by touch, hold it, and lift it over the rim.
3. Tests use bin heights, object places and arm strengths that practice did not include.
4. The comparison is a scripted reach with the same senses and the same muscles, tuned on the same practice cases.
   **If practice does not beat the script on the new cases, the experiment failed, and this page will say so.**

Standing balance comes after that.

## Preliminary numbers (22 December, 100 cases for each row; the 1,000-case test with a better tuned script follows)

Policy after about 15 minutes of practice on 4 CPU cores; script after less than 1 minute of tuning. All trials start from the
standing rest pose and get the same cases.

| cases | policy | script | difference (95%) | reflex only | policy without touch |
|---|---:|---:|---:|---:|---:|
| Practice range | 36% | 16% | +20 ± 12 | 0% | 0% |
| New bin heights | 42% | 18% | +24 ± 12 | 0% | 0% |
| New core places | 24% | 3% | +21 ± 9 | 0% | 0% |
| New strengths | 51% | 23% | +28 ± 12 | 0% | 0% |
| All three new | 17% | 1% | +16 ± 8 | 0% | 0% |

The script is not tuned enough yet, so this is not the final comparison.

## What the controller has

- **Drive:** 12 muscles (six antagonist pairs). Excitation = posture reflex + the policy's drive. The reflex carries the weight of a
  nominal arm and damps motion; it uses joint angle and speed only. This is a change from the first plan (excitation alone):
  without it, five minutes of practice gave no wins. The script has the same weight support.
- **Senses:** joint angles and speeds, muscle load, touch force on seven zones, side force on the two digit tips, two slow
  averages of touch, the arm pose at the last touch, and time. No place of the bin or the core.
- **Practice:** proximal policy optimisation. 70% of the trials start part-way (hand near or around the core, or over the bin).
  A judge that sees the true state gives the reward. The policy never sees that state.

## Limits

Flat side view. Fixed pelvis, no balance. Two rigid digits with one joint each. Muscles have activation delay and force-length and
force-velocity limits, but no stretching tendon. The arm does not collide with the trunk. The physics runs on the CPU
(Rust; WebAssembly in the page), not yet on WebGPU.
