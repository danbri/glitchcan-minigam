# One writer, sixteen walkers

21 December 2026 · [Direct the rehearsal at Canary Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=varied&direction=scatter&event=dragon&view=all&v=heath-fit-1) · [Same experiment in Titan market](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&stride=tendon&pace=varied&direction=scatter&event=dragon&view=all&v=heath-fit-1)

Let the dragon arrive. Choose **Hold** while people are walking. Try **Walk** or **Scatter**, then change **All 16** to **Attention** and select a name. The button with the visitor's name repeats the flyby. **Reset** starts the experiment again. On slow devices give the simulation time to advance.

[GPU fit timings and the phantom ramp fix](street-fit.md)

## Revised crossing test

The owner found the original centre-out staging slow and the controls hard to distinguish. The current study starts eight pairs across the plaza with alternating travel directions. A forward check suspends stride requests within 1.35 m of someone in a narrow corridor. This is still straight-line walking. It cannot steer around a blocked route. Walk requests 1.35–2 m, Scatter repeats the visitor and requests a longer trip with a fear response, and Hold lets momentum dissipate. All trips are limited by remaining space. Reset once people reach the edges.

The speed button toggles 2× playback (default) and 1×. Both use 120 Hz physics and the same stride length. The stage caps resolution at one render pixel per CSS pixel, reducing pixel count by 56% where the previous cap was 1.5. This leaves geometry and solver costs unchanged. Software rendering remains very slow.

Rerunning the ten-second revision test with this layout gave 16 responses before revision and zero support failures. The eight walkers advanced another 1.67–2.25 m and the eight holds advanced 0.23–0.49 m during braking. These are simulation distances. The original measurements below document the previous version.

## Original experiment

“Scatter, look at the dragon, show fear” is one structured note. It goes to the whole cast. An optional list of exceptions can change one or more fields per person. [The scene-direction skill](../../skills/scene-direction/SKILL.md) includes an example and the host interface. A single optional writer can see the whole scene once per simulated second at most. There is no model service running. This build uses a local authored direction and manual revisions.

Each observer waits for a cue from sight, another person or the assumed audible range of a loud visitor. The latter is a distance check. The actor can react without seeing the dragon. Looking directly at it still requires visibility. Fear changes the brow, eyes, jaw and speed of the head turn. The head has no physical feedback into the trunk. The flying creature is a low-detail stimulus following a fixed path.

The controller computes an individual braking point from individual response variation, current hip, room ahead, heading relative to the visitor and the west café boundary. A GPU copy supplies the next request for stride and start of braking. No script writes bone transforms. The body can still have momentum, a foot in flight and a need for a final step after a hold. Paths point away from the centre from the start. This is a staged test of different responses to a shared instruction. A real escape from a blocked route needs heading changes, neighbour avoidance and a choice of safe exits.

## Measured revision

[Recorded inputs and outcomes](director.csv) · [test](../../scripts/heath-director-check.mjs) · [compiler](../../scripts/heath-director.mjs) · [observation and attention](../../scripts/heath-attention.mjs)

In 10 simulated seconds, 16 AVBD walkers shared a single scene clock. The test sampled at 15 Hz with eight physics ticks between samples. At 3.6 s the writer issued one replacement note to hold, with eight people instructed to walk. This is a reproducible command sequence rather than model inference.

* Fourteen people responded to the initial arrival before the revision. Their chosen onsets ranged from 0.61 to 2.15 s. Mira and Leon had no qualifying cue in that period.
* All eight walk requests were 0.25 m at the follow-up sample. Their hips then ended 0.92–1.19 m beyond the position at revision. All eight holds requested zero stride. Those already moving travelled farther as they braked. Leon remained stationary within 1 mm. All 16 stayed upright. Distances are along individual lanes.
* An earlier layout lined the cast up too regularly. A first assertion also wrongly required action from an observer with no cue. The revised test checks the response conditional on cue time and verifies actual travel and retained support. The two groups are still visibly staged.

The Titan market uses the same gravity as this plaza. The [separate exterior test](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&stride=tendon&capture=2&model=human&yard=41&planet=titan&v=heath-alarm-1) changes gravity, air density and kit mass. See [other measurements and known failures](variation.md).

Run in `lucidleangoose/` with a WebGPU Chromium binary.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
node scripts/heath-director-check.mjs
node scripts/heath-streets-smoke.mjs --director
node --test --test-isolation=none tests/heath-director.test.js tests/heath-yard.test.js
```
