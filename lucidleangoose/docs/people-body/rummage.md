# Rummage: learn to take an apple core out of a bin

Started 22 December 2026. Status: first experiment passed. [Live page](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/rummage/) · [Code](https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose/rummage)

Next step, Ana in 3D on her own feet: [`rummage-ana.md`](rummage-ana.md) · [page](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/rummage/ana.html).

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

## Result, 22 December: practice beats the script on every set

1,000 unseen cases in each row, the same cases for each controller, all from the standing rest pose. One hour of practice (51.6 million
control steps, 4 CPU cores). The script had 20 minutes of tuning on practice cases (63 generations). A win counts only if no overlap
of bodies passes 3 mm at any time.

| cases | policy | script | difference (95%) | reflex only | policy without touch |
|---|---:|---:|---:|---:|---:|
| Practice range | 93.8% | 39.3% | +54.5 ± 3.1 | 0.0% | 0.3% |
| New bin heights | 93.2% | 33.3% | +59.9 ± 3.1 | 0.0% | 5.9% |
| New core places | 68.8% | 7.9% | +60.9 ± 3.0 | 0.0% | 0.2% |
| New strengths | 87.8% | 31.5% | +56.3 ± 3.1 | 0.0% | 0.2% |
| All three new | 61.9% | 6.2% | +55.7 ± 3.2 | 0.0% | 1.4% |

New ranges: bin height 54-60 or 72-78 cm (practice 61-71); core place in the outer 15% at each side (practice 20-80%); strength 65-80% or
120-140% (practice 85-115%).

**Behaviour that nobody programmed.** With a can on top of the core, the hand can take the can, throw it out, and go back for the core.
With zero skin friction it can still scoop the core with hooked digits.

**A fault found and corrected.** In a first test (overlap allowed) the policy won 96.3%, 96.0%, 74.4%, 89.6% and 62.0%
([table](rummage/exam.md)). A check of Newton's second law on the core showed rare jams with overlaps up to 31 mm and false force spikes:
the AVBD contact stiffness grew to 1e9. With a limit of 1e5 the share of trials with an overlap above 3 mm fell from 14% to 5%. The policy was
practised with the old limit and tested with the new one. In the hold phase, contact lift agrees with the motion of the core to about 1%.
Short force spikes at impacts remain. Check: `rummage/src/bin/honest.rs`.

**What this does not show.** One practice run with one random seed. One design of script; a better design can score higher. The outer core
places are still weak.

Records: [practice log](rummage/practice.log) · [script tuning](rummage/script-tuning.txt)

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

## Reproduce

```sh
cd lucidleangoose/rummage
export RUSTFLAGS="-C target-cpu=native"; cargo build --release; mkdir -p runs
./target/release/check                    # solver, grip, and no grip without friction
./target/release/train runs/x 60 1        # practice, 60 minutes, seed 1
./target/release/script 20                # tune the script
./target/release/exam ../docs/studies/rummage/policy.bin 1000
./target/release/honest ../docs/studies/rummage/policy.bin
RUSTFLAGS="" cargo build --release --lib --target wasm32-unknown-unknown --target-dir target/web
```
