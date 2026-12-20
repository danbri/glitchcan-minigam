# What pulls the heel during a step?

Follow-up · [Why the calf stopped pulling](calf-load.md) checks the same
instant of support and tension. The measurements below use Resist.

20 December 2026 · [Inside a stride](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html) · [Film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.mp4) · [Offline lab](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.zip) · [Measurements](achilles.json) · [Earlier tissue study](muscle-walk.md)

Watch Figure V from behind at 1.40 m/s. Read the left foot, marked L.
The ground force comes from the walking simulation. Both calf estimates
are experiments on the same motion. No subject forces were recorded.

| Pause here | What to try |
| --- | --- |
| [Frame 59](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=V&speed=1.40&angle=155&frame=59&play=0&leg=left&tendon=independent) | The left foot carries 856 N. The motor gives 59 N m while all three tendons go slack. Switching to Shared leaves that problem in place. |
| [Frame 102, Separate](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=V&speed=1.40&angle=155&frame=102&play=0&leg=left&tendon=independent) or [Shared](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=V&speed=1.40&angle=155&frame=102&play=0&leg=left&tendon=shared) | Switch between them. The soleus rises from 929 to 1,015 N as both gastrocnemius heads lose tension. The overall ankle moment changes by less than 1 N m. |
| [Frame 181](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=V&speed=1.40&angle=155&frame=181&play=0&leg=left&tendon=independent) | The motor gives 144 N m. The separate paths predict 52 N m. Use **Largest torque gap** to find this event again in this take. |

**Keep the existing controller.** Sharing a spring redistributes the load
within the calf. It does little for agreement with the walking motor.
That motor is also a model. Matching it would establish compatibility,
not human accuracy. No new torque was applied in Canary Wharf.

## What changed

The [three paths](../../src/engine/characters/triceps-surae.js) use one
activation signal. Soleus starts on the tibia. The medial and lateral
gastrocnemius start above the knee, so bending the knee shortens their
paths at a fixed ankle. Each line runs via a fixed guide to the back of
the shin and then down to a moving heel. The soleus has zero knee lever.
The signed derivatives of line length give the lever arms. Ankle moment
is total tension times the plantar flexion lever. Motor moment is the
magnitude of the Hill calf force times its own lever. Both exclude the
opposing tibialis, foot contacts and other contributions to net torque.

* **Separate** gives each path its own series elasticity to the same heel.
* **Shared** replaces the distal 14% of shin length with one spring. A
  bracketed solve balances the three branch tensions against that spring
  before advancing each belly once. This preserves neutral torque capacity
  and the reference compliance under proportional loading. The spring
  reaches capacity at 6% strain. Its length and stiffness are assumptions.
* The cutaway draws distinct envelopes. The surface and the street SDF
  still use one aggregate envelope per calf. Changes to the Achilles menu
  leave the joint motion and surface alone. Active, Half and Passive scale
  contractile pull in the tissue, while the walking motor keeps its drive.

[The Rajagopal adult model](https://doi.org/10.1109/TBME.2016.2586891)
in the [OpenSim repository](https://github.com/opensim-org/opensim-models/blob/d9b05d470b1a481c222372c85b75772faf8f7792/Models/Rajagopal/README.txt)
informs the [two heads](https://github.com/opensim-org/opensim-models/blob/d9b05d470b1a481c222372c85b75772faf8f7792/Models/Rajagopal/Rajagopal2016.osim#L6528-L6693)
and [soleus](https://github.com/opensim-org/opensim-models/blob/d9b05d470b1a481c222372c85b75772faf8f7792/Models/Rajagopal/Rajagopal2016.osim#L8653-L8696).
Its maximum isometric forces of 6,194.84, 3,115.51 and 1,575.06 N give
56.91%, 28.62% and 14.47% of capacity for soleus, medial and lateral heads.
Only those proportions set the split of each actor's own neutral capacity.
The reference has separate series elements ending at one calcaneal point.
The shared spring is our hypothesis. The guides simplify wrapping around
the condyles. Do not use these offsets for deep squats. The lateral knee
lever can reverse near 90° flexion.

## Where the models disagree

With a fixed 0.42 m shin, activation 0.48 and ankle dorsiflexion 0.05 rad,
bending from 0° to 45° left the independent soleus at 685.09 N. With a
shared spring it rose from 686.02 to 697.75 N as the spring recoiled.

Across 12 adult figures at 0.90, 1.15 and 1.40 m/s, the 8,524 displayed
poses had identical joint positions and floor forces under the two
options. The 72 Hz trials used nine substeps per pose. Of 9,401 foot
samples at or above 80 N, 1,149 had all three independent paths slack.
A loaded foot can have a quiet calf, so also compare the **8,528 samples
where the motor exceeded 20 N m**.

| Tissue model | Zero total tension in those 8,528 samples | Mean absolute difference from motor over all 9,401 loaded samples |
| --- | ---: | ---: |
| Earlier single envelope | 14 | unscored |
| Three separate paths | 542 | 21.61 N m |
| Three paths with shared spring | 548 | 21.60 N m |

All 542 separate failures had a soleus path shorter than neutral. In 437,
the soleus belly was also shortening. The single envelope and the three
paths had equal activation inputs. The ankle lever spanned 31.18–62.97 mm.
Neither variant hit a belly length guard or reversed a knee lever in the
walks. Maximum shared force imbalance was below 0.0000001 N. This checks
numerical balance only.

Next, replay the same activation through the old excursion and the guided
excursion with matched tissue material. Isolate the effects of slack length,
resistance to compression and shortening speed during heel rise before
changing torque. Hold out a speed and build. Use these same paths for
the [small volumetric reference](muscle-walk.md#towards-houdini-21).

## Export and repeat

**Save graph** writes `lucid-goose/walking-tissue/2`. For each side in
left, right order, follow `calfModel.paths[side][branch]` through each
sample's `nodes` in actor metres. The four points are origin, wrap,
guide and heel. Indices 0, 1, 2 mean soleus, medial, lateral. Each
`calves[side]` records shin-local geometry, tensions, signed knee arms,
ankle lever, estimates and motor moment. In Separate, read each branch's
own extension. Group extension there is an equivalent spring displacement.
For a common spring the proximal branch material excludes the shared part.

Muscle state is sampled before the last integration. Nodes place it on the
displayed skeleton. Vertical floor reaction averages the frame. Table bars
saturate at 2,000 N and 140 N m. Numbers show rounded values and the export
keeps full precision. The film shows the surface and dissection from three
angles. Use the interactive study for the table.

From `lucidleangoose`, with project dependencies installed, run

```sh
node --no-warnings scripts/carriers/achilles-measure.mjs > /tmp/achilles.json
cmp docs/people-body/achilles.json /tmp/achilles.json
node --test tests/triceps-surae.test.js
node scripts/phase-replay.mjs --check
```

The [build and browser checks](muscle-walk.md#repeat) cover the exported
paths, a known worst frame, shared force balance, and desktop and phone
widths. The signed derivative tests cover knee flexion from 0° to 75° and
ankle angles from −32° to 35°. All 67 focused tests passed. The 52 crossing
replays retained their earlier results, including braking and sliding
failures. Browser checks used software rendering. No headset timings.
