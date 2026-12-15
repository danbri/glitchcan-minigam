# The slow loris on the shared tetrapod (2026-12-15)

Owner request, verbatim: "create a new creature avatar sharing tetrapod basics but in shape of a Slow Loris."

Live: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#loris (after the app is rebuilt).
Skill: `lucidleangoose/skills/tetrapods/SKILL.md` (lessons, how to add a species).

## 1. Stock-take: what the four-limbed creatures shared, and what each repeated (before this work)

| Part | Crumble (ape, 19 m as authored) | Foxes (Ken Wood, street) | Bramble (donkey) | Shared before? |
| --- | --- | --- | --- | --- |
| Simulation | `anatomy.js` `createAnatomy`: hinge chains with soft limits, Hill muscles, CPG, contacts on a treadmill, soft XPBD layer | `spar-physics.js`: point masses (one per animal; the `ape` row takes Crumble's mass and stride) | none (a portrait rig, `speaker.js`) | `createAnatomy` was general but had one user |
| Body description | `crumble-c-body.js`: hand-written limbs, 30 named muscles, fat, gains | `SPECIES` table (mass, force, stride, radius) | `bramble-body.js` (pose of a portrait) | no: each creature wrote its own |
| Pose | the simulation | `fox-pose.js` (kinematic trot, `gait.js` `hinge`) | `bramble-body.js` (`hinge`) | only `hinge` (`src/worlds/gait.js`) |
| Field document | `scripts/fields/crumble.mjs` writes `public/wildlife/crumble.json` and `crumble-far.json` | `fox.sexpr` to `fox.json` (s-expression source) | `bramble.sexpr` | no; each its own builder |
| Channels from the body | `crumbleChannels`, `crumbleSignals` | `spar-body.js` | `street-bramble.js` | no |
| Light | `field-character.js` `characterState` (env 4), only for `world.crumble` | env 2/3 (animal light by species id) | portrait | no: env 4 was tied to `world.crumble` |
| Level of detail | `crumble.js` `level()`, called by `field-gpu.js` for `world.crumble` only | distance cut at 12 m in `field-actors.js` | none | no |
| Anatomy panel | `registerAnatomy` + `readAnatomy` (any `createAnatomy` simulation) | none | none | yes, general |
| Material | `hair` finish (Turing stripes, displacement in metres: Crumble's scale) | `fur` finish | `fur`, `flesh` | the IR is shared; finishes per look |
| Picking, contact | `field-pick.js` (any field object), `contact.js` (any body) | same | same | yes, general |

Repeated work: every creature wrote its own body table, its own channel map and its own field builder; Crumble's
tuned control constants (posture, damping, joint limits, reflex gains, substep) lived only in his body table; the
character light and the level-of-detail call were wired to one global (`world.crumble`).

## 2. What is shared now

`src/engine/characters/tetrapod.js` is one parametric four-limbed animal:

- **Skeleton**: trunk (length, radius, shoulder and hip width), two girdles (the hind girdle's height is solved
  so that the trunk stands level on the rest limbs: `girdles`), four limbs of three segments (rest angle, joint
  limits, sweep, lift, extend, raise for the alert pose, push), five digits per hand and foot, neck and head
  (pitch and yaw limits), a tail shape. Limb order hindL, foreL, hindR, foreR (the CPG order of `anatomy.js`).
- **Muscles and fat**: `limbMuscles` generates a flexor and an extensor per joint under Crumble's names (delt,
  lat, bic, tri, ffl, fex, glu, hfl, vas, ham, calf, tib, nek, nflex), so the anatomy panel names them with no new
  code; force from body weight; fat pads from the species table, in the soft layer.
- **Control and time**: `REFERENCE` is Crumble's tuned set (as authored at 19 m; a test checks it against
  `crumbleAuthored`); `similar(spec)` scales it to the species by dynamic (Froude) similarity: times by
  sqrt(lambda), rates by 1/sqrt(lambda), stiffness per inertia by 1/lambda. For the loris lambda is about 0.011.
- **Gait**: stride and duty per species and per animal (`individual(seed)`: stride, duty, speed, phase, tempo,
  handedness); the first joint's sweep is solved from stride x duty so that the feet do not slide;
  `supportAtLeast(gait, 3)` checks the plan; on a branch the hands and feet come in to the branch (`grip`).
- **Skin**: `tetrapodShapes`, `tetrapodChannels`, `tetrapodSignals`, `tetrapodPrim`, `tetrapodField` build the
  field document (near and far) from the species table and the live simulation.
- **Behaviour**: `createRoutine` (weighted behaviours with per-animal durations, `after`, cues).

Users: the **slow loris** (`src/worlds/loris-body.js`, the first species built on it) and **Crumble**:
`crumbleChannels` and `crumbleSignals` are now `tetrapodChannels` and `tetrapodSignals` (plus his glow); the
channel values are equal to the old code (checked); the Crumble/fox agent then scaled Crumble to 2/3 by the same
similarity and checks `REFERENCE` against the authored body.

Engine changes, all default-off for the old creatures:
- `anatomy.js`: `body.armature`; a held pose (`pose`, `poseWeight` in `step`: freeze, groom, defend); the branch
  grip hold (a planned stance limb stays "down" within `gripReach`, with no extra force: see section 5);
  `seg.extend` (a stance extension term); `body.tissueRate` (soft tissue frequency by similarity).
- `field-actors.js`: any field whose object has `userData.fieldCharacter` is lit as a character (env 4), not only
  `world.crumble`; `field-gpu.js` calls `level()` on every `world.fieldCharacters` entry.
- `materials.js`: the `eye` finish (character id 14): a dark wet cornea with a sharp glint, and the tapetum: an
  amber emission whose level is the paint's emission (the `shine` channel, set from the angle between the torch,
  the head's forward axis and the eye) and whose disc fades towards the edge (`pow(dot(n, view), 6)`).

Not shared yet (next steps, not done here): the foxes still use their point-mass model and the kinematic
`fox-pose.js`; Crumble's body table is still hand-written (it could be a `tetrapodBody` species if his limb rest
angles and muscle moment arms are expressed in the species table); `scripts/fields/crumble.mjs` still builds
his documents itself (`tetrapodPrim` makes the same primitive kinds); `crumble-c-body.js` now has its own
`similar(body, L)` for whole-body scaling beside `tetrapod.js` `similar(spec)` for the constants: one of them
should call the other.

## 3. The slow loris

`src/worlds/loris-body.js`: proportions of *Nycticebus coucang*, 1 kg, trunk 0.13 m between the girdles (skin
about 0.25 m head and body), fore limb 0.149 m, hind limb 0.162 m (near-equal), opposable thumb and hallux, a
reduced second finger, the fourth digit the longest, vestigial tail, dark dorsal stripe, dark eye rings, a pale
stripe between the eyes, small rounded ears in the fur.

Behaviours (per animal: seed, tempo, durations): **climb** (hand over hand, speed swells and holds),
**pause** (a slow look round: the eyes catch the torch), **groom** (one hand to the face, the head down, a licking
rhythm), **freeze** (the joint angles of the moment held by the reflexes), **defend** (up on the hind feet, the
arms over the head, the head down between them; a freeze follows).

### Primitives: exact ones inside, ellipsoids only on the visible coat

Exact (round cones / capsules): every limb bone (2 per limb), every digit (40), the dorsal stripe, the crown, the
pale blaze, the tail, every muscle belly (inner: the x-ray draws them; the coat hides them, `skin.muscles: false`).
Spheres (exact): the two eyes and the nose.
Ellipsoids, each with its reason:

| Shape | Why an ellipsoid |
| --- | --- |
| chest, loin | the coat over the rib cage and the belly is a smooth oval volume; two ellipsoids make the long body with no seam |
| scruff | the thick fur of the nape between head and shoulders |
| belly, rump (fat) | soft-layer fat particles: the fat model of `anatomy.js` is an ellipsoid on a particle |
| cheekL, cheekR (fat) | the same, in the head frame |
| skull, muzzle | the round head and the short muzzle are ovals of fur |
| ringL, ringR | the dark eye rings are flat ovals of fur round the eyes |
| earL, earR | small rounded ears, mostly in the fur |
| hand and foot pads | the palm and sole are flattened ovals |

## 4. Placement and links

- Studio: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#loris (three lorises at night: two on
  branches, one on the ground; a torch held at the eye).
- Views (`view=`, the deep-link key of docs/controls-20261215.md section 6; `loris.js` reads it):
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#loris?view=front ,
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#loris?view=side ,
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#loris?view=climb ,
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#loris?view=ground ,
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#loris?view=defend (cues the defence),
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#loris?view=groom (cues grooming),
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#loris?view=night ,
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#loris?view=tree .
  `follow=loris1` (or 2, 3) follows one.
- Long press on a loris: the card "Slow loris" with the Anatomy button (checked headless).
- `list_characters`: loris1, loris2, loris3 with cues freeze, defend, groom, climb (`steer_character`).
- The multiverse map: a pocket place "Slow loris" (`src/multiverse.js`).
- Not done: a loris in a tree of #moglob (Greenwich Park, Mudchute) or the Ken Wood glade. `addLoris(world, parent,
  ...)` takes any parent group whose +z runs along a branch (y = 0 on the bark), so a placed scene can use it.

## 5. Gait results and the grip lesson

Measured in Node (`createLoris`, 60 s per run, behaviours cued in turn, seeds 1, 2, 7): on a branch, three or
more limbs are down for 90 to 92 % of the climbing time (never fewer than two); on the ground 100 %. Freeze,
groom and pause: 99 to 100 %. Defence: two limbs (it stands on its hind feet, by design). Trunk pitch stays below
0.1 rad while climbing.

What failed on the way (details in the skill):
- A grip that pulls (negative normal force) or adds friction made the trunk dive (pitch 1.4 rad). The hold now
  carries no force: a planned stance limb within `gripReach` of the bark counts as down and is not lifted.
- The fore elbow bent the wrong way until the rest angles put the elbow back (rest -0.25, 0.6, 0.85).
- Gains not scaled for size launched the body: Crumble's constants must go through `similar()`.
- Faster than about 0.07 m/s the trunk collapsed with `extend` -0.45; the climb speed is capped near 0.06 m/s
  (lorises are slow).
- A more flexed, lower stance (tested) lowered the body by only 1.5 cm and cost 5 % of the three-limb time: kept
  the old angles and made the skin longer and the upper limbs fuller instead.

## 6. Cost (software GPU: Dawn's SwiftShader adapter, headless Chromium; not a phone)

SDF pass, 390 x 844, one figure alone, the figure's height on screen 600 px (near), 200 px (middle), 60 px
(far, the far documents), `scripts/crumble-studio.mjs` cost jobs (median wall time per frame, includes readback):

| Figure | Primitives (groups) | Near, 600 px | Middle, 200 px | Far, 60 px (far document) |
| --- | --- | --- | --- | --- |
| Slow loris | 52 (9); far 22 (8) | 33.9 s | 3.39 s | 0.12 s |
| Red fox (`fox.json`) | 96 (36) | 20.5 s | 2.24 s | 0.18 s |
| Crumble (`crumble.json`; far `crumble-far.json`) | 67 (9); far 25 (6) | 21.1 s | 0.90 s | 0.06 s |

(GPU time of the SDF fields pass per frame, median of 5, `?gputime=split`; SwiftShader on the CPU is about 1000
times slower than a phone GPU, so read the ratios, not the times.) The loris costs 1.6 times Crumble near and
3.8 times at middle size: more of its pixels are edge pixels (thin limbs, 40 digits in the arm and leg regions)
and its smooth-union regions hold more primitives each. Level of detail: the loris draws its far document
(22 primitives; 0.12 s here at 60 px) below 120 px on screen and its near document again above 150 px. Raising
the switch to 200 px or to Crumble's 300 px was tried and reverted: the pixel count that `level()` receives is
the render target's height, which the adaptive resolution lowers (on SwiftShader to about half), so the
studio's close views fell to the far document (no digits, ears or nose). Measure the switch on a phone before
changing it. How to run it again: the skill, "Measuring cost".

Physics CPU per 1/60 s frame in Node (median; 600 frames; this machine was also running the GPU job):
- Crumble (anatomy, CPU soft layer, channels): 0.15 ms (12 substeps).
- Slow loris on a branch: 0.37 ms; on the ground: 0.36 ms (24 substeps of 1/1440 s; the Froude value 1/6800 s
  gave the same walk at five times the cost).
- Two foxes sparring (point-mass model): 0.02 ms.

## 7. Captures (390 x 844, headless, software GPU, adaptive resolution)

| | |
| --- | --- |
| Front ![front](img/loris-front-20261215.jpg) | Side ![side](img/loris-side-20261215.jpg) |
| Climbing ![climb](img/loris-climb-20261215.jpg) | Defence ![defend](img/loris-defend-20261215.jpg) |
| Night, eye shine ![night](img/loris-night-20261215.jpg) | Grooming ![groom](img/loris-groom-20261215.jpg) |
| Long-press card ![card](img/loris-card-20261215.jpg) | Anatomy x-ray ![anatomy](img/loris-anatomy-20261215.jpg) |

## 8. What still looks wrong (honest list)

- **Too long in the leg, too tall**: it reads more like a small monkey or a dog than a loris. A real loris
  climbs with the body close to the branch and the limbs bent out to the sides; here the limbs are near
  vertical and the body stands about 12 cm above the bark. The fix is lower rest angles with lateral splay,
  which needs a new gait tuning (section 5).
- **The coat is smooth**: the `fur` finish is only a grain in the colour; there is no woolly volume. Crumble's
  `hair` finish has displacement depths in metres for a 19 m animal; a scale-aware hair finish is needed.
- **Torch colour**: the lamp of the character light is a fixed warm colour, so the coat reads orange in the
  torch; the real coat is grey-buff.
- **Face**: the dark eye rings and the pale stripe show, but weakly; the eyes and the shine are good. The
  dorsal stripe is hard to see from the side.
- **Hands and feet**: the digits are drawn (near level) but at phone size the hands read as blobs; the grip
  curl is small.
- **Grooming**: the hand comes up but does not reach the face.
- **Turning**: at the end of its run a loris turns on the spot (a yaw over 3.5 s while it pauses); the feet do
  not step round.
- **Ground**: the leaf litter is a disc with a visible edge; the tree has a bulge where the fork joins the trunk.
- **Branch contact**: the physics is a flat contact plane at the bark's top; the branch's curvature and slope
  are drawn, not simulated (the second loris's branch is tilted by its frame).
