# Twelve walkers on Hampstead Heath, Earth −1

[Mira](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira&exercise=walk) · [Ruth](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ruth&exercise=walk) · [Anya](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=anya&exercise=walk) · [Robin, 120 kg](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=robin&exercise=walk)

[Canary Wharf at street level](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=eye) · [Titan market](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan). These two standalone WebGPU studies share the Heath walkers. The main worlds still have their own crowds. Without WebGPU a still shows the scene.

### Inside a person

Tap a body or choose **People**. **Find** centres the camera on its last sampled position. Drag or pinch the uncovered part of the scene. The URL carries the name, place and preset view, with a fresh simulation on reload. Picking uses a projected torso segment, so an occluded person may need the menu.

[Nell at the Titan café](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=cafe&person=nell) · [Alma at Quay Coffee](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=coffee&party=4&person=alma) · [Finn at Fruit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=entrance&person=finn&paused=1) · [Mira approaching a raised cable protector](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=crossing&person=mira&strip=1&paused=1)

* **Now** shows the current role, attention target, head turn, site, reaction and location. **Plan** separates the assigned purpose, timed decisions, reservations and steering. **Body** shows profile, clothing, tissue depth, left and right foot loads, forward speed relative to the support, hip height and right knee moment.
* [The inspector](../../scripts/heath-inspect.mjs) samples the GPU at most five times a second during steady playback. It reads [the plaza buffers](../../src/engine/characters/heath-plaza.js) and the selected pair of leg records. A target can change before the head finishes turning. The closest mapped site can be unrelated to the current errand. The first paused frame precedes social decisions.
* [Profiles](../../scripts/heath-presets.mjs) define mass, proportions, tissue, swing and pace. [Appearance](../../scripts/heath-appearance.mjs) and [clothes](../../scripts/heath-wardrobe.mjs) modify two underlying human meshes. Nell's dark ball and a separate oval behind Alma and Anna were extra wool geometry. Both additions are removed.
* The [shared map](../../scripts/heath-places.mjs) lists known service points in local metres with their purposes. Everyone knows them. It has no live London map or knowledge graph connection. The café, station, benches and service points are still authored. Other shopfronts can be scenery.
* [GPU steering](../../scripts/heath-promenade.mjs) uses positions, reservation ownership, rate of approach, predicted separation, till proximity, a flyby and support feedback. The Titan planner checks a pending need against matching open sites ordered by distance. It excludes reservations and people within 1.35 m. Once committed, a visitor keeps the goal until service or closure. If Fruit closes, watch Finn release the slot and check alternatives. No sale is counted for an interrupted visit. There is no reasoning about menu text or speech.
* [The gait](../../src/engine/characters/heath-gait.js) and [balance model](../../src/engine/characters/reflex-balance.js) determine the forward displacement by integrating force, gravity, pressure and moment. Stride phase, nominal pace and lift profiles are supplied. Joint geometry recovers from the hip and ankle endpoints. Steering supplies heading and the world-space pivot. [Rest](../../src/engine/characters/heath-rest.js) includes explicit seat support. The escalator carries passengers along a prescribed path. This is a reduced model. The [VBD volume](vbd.md) runs separately.

| Person | kg | Canary Wharf assignment | Titan assignment |
|---|---:|---|---|
| Mira | 110 | Head down to the Tube | Find a gift |
| Leon | 110 | Arrive on the up escalator | Find lunch |
| Robin | 120 | Talk with Nell | Same |
| Ruth | 118 | Meet Jules at the bench | Meet Jules by Cloth |
| Eli | 64 | Leave the station | Find a gift |
| Anya | 61 | Present a phone at Quay Coffee | Find lunch |
| Nell | 82 | Talk with Robin | Same |
| Omar | 96 | Commute or join a party of three or four | Find fabric |
| Jules | 93 | Stay on the bench and notice Ruth | Browse Cloth and notice Ruth |
| Ian | 85 | Commute or join a party of four | Find lunch |
| Alma | 77 | Accompany Anya unless solo | Find fabric |
| Finn | 104 | Gifts, commute and alternate counters | Lunch, initially at Fruit |
| Dev | 72 | Serve at Coffee, based on Eli | Serve at Noodles |
| Anna | 82 | Prepare at Coffee, based on Alma | Prepare at Noodles |
| Jane | 97 | Serve at Gifts, based on Ruth | Serve at Fruit |
| Saleh | 88 | Prepare at Gifts, based on Omar | Prepare at Fruit |

The staff use alternate profile parameters and face indices. Roles, when to seek the next errand, conversational turns and hand gestures are rules or timers. The case of a closed shop changes visitor access. Staff remain in place. Agents can keep checking when all matching stalls are busy. Goals repeat on compressed time.

### Surprises and cost

* With `CHROMIUM=/usr/bin/chromium`, run `node scripts/heath-encounters.mjs --titan --strip` and repeat with `--hz=72` or `--closure`. [The raised protector](../../src/engine/characters/heath-threshold.js) is placed in world space 1.75 m ahead. Any walker can encounter it. The same bevel drives the surface, heel and toe, footprint slope and swing requests. Its 32 mm rise is a limited terrain test. Arbitrary stairs and sharp risers remain open.
* On the first implementation, sampling a tangent and using height directly under the hips led to 103 mm overextension for Ruth at 20.4 s. Foot-length sensing, rising with support, and a flexion reserve reduced sampled overreach to zero. At 15 and 72 Hz steering, the highest loaded pad was 33.08 and 33.77 mm above baseline including pad compliance. No falls in 30 s. Closing Fruit two seconds in released Finn's reservation. That run still needed 1.17 m total forced separation across the cast.
* A previous run caught Anya losing support at 17.33 s beside the Titan table. Shortened reach in crowds and predictive steering around both chairs are now in place. `--titan --long --hz=12.5` ran 90 s of full dynamics with zero failed supports, overreach or forced corrections. The closest passing hip was 1.17 m from the café centreline. This samples a particular trajectory.
* `node scripts/heath-steering.mjs --titan --hour` uses synthetic hip travel. A visitor previously escaped to x = 19.29 m. The additional frontage rule reduced the largest absolute x among moving visitors to 7.12 m. The synthetic run still needed 632 separation corrections totalling 25.50 m. The planner still has quadratic neighbour searches.
* `node scripts/heath-streets-smoke.mjs --visibility` compares fixed 820 × 548 captures with `cull=0` and the GPU [visibility pass](../../scripts/heath-visibility.mjs). All six pairs matched byte for byte in Chromium SwiftShader. The counts below include colour and shadow passes together. Every person still thinks and simulates. Geometry savings alone cannot establish a frame rate. Use `--inspect` and `--titan-view` for touch selection, roster, camera, state and interaction checks.

| View | All triangles | With visibility checks |
|---|---:|---:|
| Wharf café | 1,181,126 | 234,974 |
| Station | 1,181,126 | 316,458 |
| Coffee party of four | 1,181,126 | 774,686 |
| Gifts | 1,181,126 | 734,974 |
| Plaza | 1,181,126 | 1,113,378 |
| Titan market | 1,169,210 | 478,410 |

### At the counters

[Quay Coffee with four visitors](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=coffee&party=4) · [Wharf Gifts](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=gifts)

Twelve people use the square and four staff work behind the two counters. Pick Solo, Pair, Trio or Four at Quay Coffee. This starts a new scene. Replay starts the same encounter again and keeps your camera. Watch the phone and the light on the till. The cashier follows customers and the second worker tends the stock. The pair can set off together. The larger parties split up as some members head for the Tube. One returning passenger alternates between the two kiosks. The café friends take turns gesturing and looking at each other. Try Gull flyby to interrupt them.

The WebGPU controller knows where the counters are. It estimates the handset position from the hip, arm and forearm and requires alignment for 180 ms, 25–410 mm in front of the plate and within 180 mm of its centre in the other two axes. Leaving without a scan is possible. The two QR patterns encode camera links. The simulated phone uses proximity, without decoding pixels or making a payment. The staff use gestures. There is no stock transfer, speech or autonomous shift planning. Titan has two staffed market counters, with different geometry and no London payment task.

### Leaving the counter

At 8–15 s in [the group of four](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=coffee&party=4), each departing visitor checks for someone already crossing their first step. They compare space on both sides, take the clearer arc and keep that choice through load transfer. Steering eases in as one leg takes 85–96.5% of the load. The world transform still supplies yaw. The contact model supplies the pivot. There is no joint-level yaw torque solver.

The check projects the same loaded support point from each leg into the square on consecutive samples, dropping swings, changes of contact pad and loads below 15% of body weight. This measures drift of the solver contact in mm per sample, not shoe mesh deformation or total slip per stride. Forced separation measures a different quantity, summed across the entire cast from 8–15 s. Run `PARTY=4 node scripts/heath-encounters.mjs --hz=72` with Chromium available. Omit the rate for 15 Hz. The body integration rate stays at 240 Hz.

| Quay Coffee case | Steering samples/s | Worst drift (mm/sample) | Forced separation (m) |
|---|---:|---:|---:|
| Previous pair at 3d370e0 | 15 | 67.27 | 0.250 |
| Previous pair with missed scan | 15 | 56.49 | 2.101 |
| Solo | 15 | 5.51 | 0 |
| Pair, trio and four | 15 | 6.81 | 0 |
| Pair with missed scan | 15 | 3.77 | 0 |
| Four | 72 | 3.10 | 0 |
| Four | 90 | 1.32 | 0 |

The first alternative steered around the companion but let the torso pivot while both feet carried weight. Peak drift rose to 121 mm. Waiting for load transfer fixed the pair but left the fourth visitor in the way. Checking clearance again at departure and reserving the lane next to the counter fixed that case and the solo crossing with Ruth. On Titan, Anya slowed at the café and repeatedly planted too far ahead, falling backwards at 17.3 s. Shorter steps at low requested speeds restored support. Using more of the west aisle brought forced travel in that 30 s test down from 614 to 75 mm at 15 Hz. Ian and Anya still needed three corrections there. The 72 Hz Titan run needed none. Update frequencies here are simulation inputs on SwiftShader. No headset timing was taken.

### Meetings and trips

[Tube station](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=entrance) · [Café](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=cafe) · [Shops](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=entrance)

The GPU street controller reads the walker’s actual progress, velocity and loaded pivot. It knows the coordinates of the chairs, people, station lanes and stall fronts. The gait controller senses the ground, leg separation and external impulses. When room narrows, it asks for less speed and shorter arm swings, with gravity and the integration rate unchanged. For a stop it waits for load transfer, gathers the other foot and pushes off from the rear heel to restart. The two café seats are occupied at initialisation. The gestures use motor targets, the station carries passengers on a moving support frame, and the controller recycles riders below the floor. There is no full underground simulation, seat discovery, grasping or speech recognition.

Run from lucidleangoose with `CHROMIUM` pointing at Chromium.

* `node scripts/heath-steering.mjs --hour` ran a simulated hour at 15 Hz with synthetic hip travel. An early version bunched passengers after 26 minutes. Giving the down escalator a queue and spacing the up lane produced 294 descents and 294 exits, zero direction reversals on the slopes, visible lane switches or deadlocks. The returning shopper faced the coffee and gift registers on 10 approaches each. That test has no hands and counts approaches only. The smallest inter-rider gaps on the two slopes were 2.40 and 1.60 m. Fixed lane geometry is a design choice for this interpretation of the plaza. The clock does not persist across reloads.
* The last resort for a missed encounter is horizontal separation of 56 cm shoulder discs. In that hour, 112 corrections added up to 4.80 m across the cast. These corrections can slide feet. Turning about a load-weighted pivot reduces slip during unimpeded turns. This synthetic test skips the load gate and tracks the shoppers too. Neither went longer than 56 s between route goals.
* `node scripts/heath-encounters.mjs` and the same command with `--titan` run 30 s of actual GPU dynamics at 240 Hz, sampling at 15 Hz. Check the transitions, minimum spacing, foot reach, dropped ticks and any failed supports. The first restart fell backwards. Adding a preparatory push and a little more knee bend fixed the sampled falls and overextension. The missed-scan control starts Anya 61 cm further from the till. Only the gift till accepts a scan.
* `HEATH_SHOTS=/tmp/streets node scripts/heath-streets-smoke.mjs` captures the two plazas, counter, station, table, eye and overhead views. Use `--counter` for party size and Replay at 360 px. Tests were in Chromium SwiftShader. These are standalone studies, without a Quest frame-rate claim.

### Face and hair review

The generated front portraits slipped across the original eye and mouth geometry in oblique views. We removed that projection and its network request. Mira keeps the original likeness. Other profiles vary the landmarks of the same two source heads. Hair now deforms continuously at coincident seams, and glasses follow the centre of the face. The eyes and cheeks respond to attention and impacts with small shader deformations and shading. Both families still share recognisable features and a resting expression. There is no facial muscle solver.

Run `HEATH_SHOTS=/tmp/heads node scripts/heath-wardrobe-smoke.mjs --heads` with WebGPU Chromium. Inspect front, oblique and profile for every person before accepting further changes. Check fringe, jaw, glasses, eyelids and the neckline. Ordinary clothes are the default. The specialist outfits and older captures below document earlier experiments.

Choose **Person** and **Outfit** separately. Mira and Leon retain the original F and M depth and mass settings. Each adult has independent settings for tissue support and chest support. Auto gives F everyday support walking and sports support running, and M light support. Either form can choose any setting. Change one while playing to see the tissue settle. No change to resting thickness is needed.

The [cast](../../scripts/heath-presets.mjs) shares two source meshes. Each fit varies trunk length, limb proportions, shoulder and pelvic breadth, girth, face, colouring, hair and the seven soft regions. Limb lengths in the contact solver are still shared. Robin's original-clothes rest height is about 1.85 m including shoes. Shape is an artistic fit. Arm excursion and preferred pace are independent of mass, tissue and support parameters.

### What moves

The GPU integrates a pair of layers at each site. Relative shear engages additional stiffness and damping. A separate spring and damper restrain the superficial chest layer relative to the ribs. This approximates bra support without simulating a textile mesh. F running also transmits 90% of chest displacement to the surface. The work uniforms and fatigues attenuate that contribution again. Titan uses a hard shell, with the instrument panel, hoses, collar and pack on a single rigid transform. No layer drives it.

The local support weights follow approximate BodyParts3D sections over the quadriceps, calf, upper arm and glutes. They do not resolve individual fibres. Separate rotors for pelvic and thoracic rotation, pelvic tilt and gaze follow delayed leg separation, support loads, arm motion and pitch. These secondary motions do not feed back into the planar gait. The ankle still has a timed swing and the leg uses a two-link geometric solve. Gravity, ground contacts, capacity limits, impacts and the delayed guard alter the outcome.

### Checks

Run `CHROMIUM=/usr/bin/chromium GAIT_PERSON=mira node scripts/heath-gait.mjs` and substitute each name in lower case. [24 new trials](heath-cast.json) cover two 10 s gaits per adult, including a volley and tennis ball. [The earlier measurements](heath-profiles.json) used the old support model. Mira's two-stride running RMS displacement in the outer chest layer fell from 39.50 to 3.76 mm and the upper arm from 57.31 to 20.81 mm. This measures the layer relative to its support, before local skin and clothing weights. It is not a clinical measurement. The first 120 and 118 kg running trials lost vertical support at 6.35 and 7.12 s. Above 110 kg the exercise now maintains the same available leg force per kilogram. Both then completed the trial. This strength assumption needs independent calibration.

### Original fits and earlier captures

[Walk with the current F outfit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=walk&form=F&model=human) · [Run with the current M outfit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&exercise=run&form=M&model=human)

On the [Heath entrance](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/) choose **F walk**, **F run**, **M walk** or **M run** under **Clothed humans**. From Live balance, open the menu and select **Model or view → Clothed human**. Both use the [110 kg profiles](heath-gait.md#four-starting-profiles), with earlier clothes in the archived MP4. Their mesh reference thicknesses stay fixed as the sliders change.

## Models and rights

Both source models and the adapted meshes with textures are licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

* **F** uses [Free 018 Kana Walk](https://sketchfab.com/3d-models/free-018-kana-walk-f465652729944a66aed790cd88fa0b0f) by [ddd](https://sketchfab.com/endonoriko). [Original GLB via Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-070/f465652729944a66aed790cd88fa0b0f.glb). 10,753 vertices and 19,422 triangles.
* **M** uses [MALE CHARACTER V10](https://sketchfab.com/3d-models/male-character-v10-6da835cb255146fb9efdf0bc8ae1cf09) by [prajivtv](https://sketchfab.com/prajivtv). [Original GLB via Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-001/6da835cb255146fb9efdf0bc8ae1cf09.glb). 25,586 vertices and 42,712 triangles.

Lucid Goose changes the reference posture, scale, limb alignment, shoe fit, joint weights, materials and lighting. The [asset builder](../../scripts/build-heath-human.py) reads the original geometry, normals, texture coordinates, joint weights and inverse bind matrices. It omits the animation tracks. The textures stay in their source formats. Both bodies share the [live simulation](heath-gait.md) and its limits.

Download both GLBs into one folder using the names in the links. With Python, NumPy and SciPy, run the following commands from lucidleangoose. The first command checks both SHA-256 digests and the embedded licences.

```sh
python3 scripts/build-heath-human.py /path/to/glbs
node scripts/build-heath-screen.mjs
```

## Outfits

Open [Outfits on the Heath](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=titan&form=F). Pick **Outfit** at the top right. Pause to compare the same step, drag to orbit, or choose Run at the bottom. Switch F and M in the drawer. **Link to loop** includes the outfit. Both forms can wear every design. The original outfit remains the default for existing links.

[See all twenty fits](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/wardrobe.jpg). The image combines WebGPU frames with F walking and M running. The original faces and hands are adapted from the two CC BY 4.0 models credited above. These are fictional designs. The surgeon wears theatre scrubs. Seniority has no universal uniform marking.

| Design | Walk | Details |
| --- | --- | --- |
| Titan Drift | [F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=titan&form=F) · [M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=titan&form=M) | Open pressure helmet, shoulder plates, hoses, life support pack and gloves |
| Business, 2027 | [F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=business&form=F) · [M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=business&form=M) | Tailored jacket, lapels, cuffs, scarf or tie and leather shoes |
| Martial arts | [F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=gi&form=F) · [M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=gi&form=M) | Loose crossover gi, belt and divided hem |
| Field fatigues | [F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=fatigues&form=F) · [M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=fatigues&form=M) | Camouflage, cargo pockets, beret and boots |
| Silk robes | [F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=silk&form=F) · [M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=silk&form=M) | Bound edges, wide sleeves, sash and trailing split skirt |
| Swimming | [F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=swim&form=F) · [M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=swim&form=M) | Competitive racing suits, goggles, cap and pool slides |
| UK surgeon | [F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=surgeon&form=F) · [M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=surgeon&form=M) | Operating theatre scrubs, cap, ID and stethoscope |
| Fire brigade | [F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=fire&form=F) · [M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=fire&form=M) | Turnout coat, reflective bands, helmet, gloves and breathing apparatus |
| UK police | [F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=police&form=F) · [M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=police&form=M) | Patrol jacket, checked hat band, camera, radio and duty belt |
| Baker | [F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=baker&form=F) · [M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?outfit=baker&form=M) | Double-breasted whites, toque and apron |

### Construction and limits

On selection, [the pattern builder](../../scripts/heath-wardrobe.mjs) cuts away the source clothing, keeps the head and hands and creates a fitted rest mesh on the CPU. It uses millimetre sections in the atlas frame. [The cutter](../../scripts/heath-cut.mjs) packs 24-byte vertices and removes faces that collapse after quantisation. Each loaded person retains one active vertex and index pair. Textures, pipelines and body state survive an outfit change.

The [WebGPU shader](../../scripts/heath-human.mjs) fits the same surface to the live body for light and camera passes. Seven tissue regions, moving joints, fabric lag and air drag affect the fit. The first test left a gap above the gi shoes and let a raised knee emerge through the apron. The finished cut bridges the ankle, bends the apron over the leading thigh and lets the lower hem hang. The robe uses a separate trailing panel and a clearance check near the hand. The solver has no general cloth self-contact or two-way load transfer. Pack weight is visual. Fast turns and extreme slider settings may still show intersections.

The F meshes use 19,655–41,859 triangles per pass and M uses 27,186–48,838, including head and hands. The light and camera draw separately. No Quest timing is available. The [geometry tests](../../tests/heath-wardrobe.test.js) check both soles, dimensions, weight bounds and that the original source survives all ten changes. The [browser test](../../scripts/heath-wardrobe-smoke.mjs) swaps all ten outfits in three views per form, checks share links and resumes with a volley. The 60 captured poses are spot checks.

```sh
node scripts/build-heath-screen.mjs
node --test tests/heath-wardrobe.test.js
export CHROMIUM=/usr/bin/chromium
d=$(mktemp -d)
HEATH_SHOTS="$d" node scripts/heath-wardrobe-smoke.mjs
montage "$d"/{F,M}-front-{titan,business,gi,fatigues,silk}.jpg "$d"/{F,M}-front-{swim,surgeon,fire,police,baker}.jpg -tile 5x4 -background '#e7e5db' -geometry 330x466+1+1 -quality 93 docs/studies/picture-house/wardrobe.jpg
```

## Compare the motion

[Download the 5 s comparison](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/walk-run-gallop.mp4) · [Run the lioness at quarter speed](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lion.html?speed=0.25)

The movie also uses [Free strong lioness - 4k](https://sketchfab.com/3d-models/free-strong-lioness-4k-84d56e6cfcf247cb8fe468312f371677) by [Pebegou](https://sketchfab.com/Pebegou), adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We packed the mesh, adjusted the pads and supplied the motion. See the [lioness model and checks](../studies/picture-house/lion.md). The [capture script](../../scripts/heath-motion-sample.mjs) advances each demo in 1/48 s steps after warmup. The 120 frames play at 24 fps. Each camera follows its own subject. Compare timing and shape, as the panels use different scales.

Pause the human, drag to the side and change **Model or view**. Both forms can walk, run or stand. The garments belong to the textured surfaces. There is no independent cloth solve on these two models. The simulation moves the surface using the same joint and tissue state as the anatomical view. Switching views preserves the time and loads. The source hand weights set a relaxed finger pose before the build joins the fingers to the forearm. The face, gaze, hair and grip remain fixed. The bodies are separate surface fits to a common rig. The fit does not recover an individual's internal anatomy.

The first fit let the shin rotate parts of each sole. The builder now transfers that weight to the foot below the ankle. [Both shoes on each form](../../tests/heath-human.test.js) reach the resting plane 82 mm below the ankle at heel and forefoot. The narrow heel uses the same two contact pads as the trainer. Footwear-specific contact, dynamic toe flexion and shoe deformation remain open. At 74 kg the walking peak of 1,429 N in the [30 s trials](heath-gait.md#walking-references) is still high.

## What runs where

| Stage | Clothed humans | Lioness |
| --- | --- | --- |
| Motion | WebGPU advances the reduced body at 240 simulated Hz. Sensing and recruitment use the same state as contact. A phase controller still schedules swing and lift-off. | JavaScript schedules four paw loads, integrates vertical motion and solves the joint angles by inverse kinematics. |
| Surface | GPU vertex weights and seven local tissue responses. The same vertices cast a depth shadow and draw the surface. | GPU skinning and shadow from the joint matrices. |
| Host | JavaScript sets controls and time, decodes textures once and submits work. No per-frame body readback. | JavaScript uploads the posed matrices each frame. |

The human simulation currently assigns one GPU invocation to a walking body. This limits parallelism within one character. The main integration loop and the binding passes have fixed connections. They do not yet provide an editable network like [Houdini 21](https://www.sidefx.com/docs/houdini21.0/muscles/overview.html).

The [loaded calf test](calf-bench.md) now runs in a separate WebGPU workgroup per leg, with one lane per tissue section. The next step is to bind those sections to the anatomy. The [longer plan](muscle-walk.md#towards-houdini-21) calls for replaceable stages with explicit input and output buffers. A delayed feedback edge must carry sensed state into the next solve so the graph cannot apply a load twice.

## Verification

Chromium with SwiftShader passed both human forms, two camera directions, close head views, paused changes, running impacts and a phone viewport. The lioness test sampled 500 phases. Each paw landed once and the greatest loaded height error was 0.097 mm under the planned contact constraint. These software tests give no Quest frame rate. A no-WebGPU check downloaded the MP4 from both failure screens and compared the bytes. The controller still needs force, yaw and head stabilisation work.

```sh
export CHROMIUM=/usr/bin/chromium
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-screen-smoke.mjs --human
node scripts/lion-browser.mjs
node scripts/heath-downloads.mjs
# Optional rebuild of the comparison. Requires ffmpeg.
node scripts/heath-motion-sample.mjs
```

## What actually survives conversion

The [offline builder](../../scripts/build-heath-human.py) targets those two particular
GLBs and checks their file hashes. It writes a local packed mesh format, LGH1.
The first 16 bytes hold the signature and little-endian counts for vertices,
indices and images. Each 24-byte vertex holds three signed 16-bit positions
in tenths of a millimetre, a signed side and material code, four signed normal
bytes, two half-float UV coordinates and eight bytes for the binding and flags.
The index buffer and length-prefixed images follow. The importer discards
the original animation clips. It does not infer anatomy from clothing.

| Layer | Where it lives | What is shared |
| --- | --- | --- |
| Adapted reference meshes | [F](../studies/picture-house/heath-human-F.bin) and [M](../studies/picture-house/heath-human-M.bin) | Within each family the surface topology, UV layout and source likeness remain recognisable |
| Cast and outfits | [Profiles](../../scripts/heath-presets.mjs), [faces](../../scripts/heath-faces.mjs), [garments](../../scripts/heath-wardrobe.mjs) | Ana and Mira2 build on the same F head, with separate sculpt offsets, hair, colours and accessories |
| Dynamics | [Spatial body](../../src/engine/characters/avbd-body.js) | A separate 11-link physical model with mass, reach and shoulder height per profile, fixed leg lengths and simplified actuators |
| Clothed view | [Vertex and material code](../../scripts/heath-human.mjs) | GPU weights and rest-space tailoring fit the surfaces to the live body |
| SDF and splat views | [Local primitives](../../src/engine/characters/reflex-bind.js) and [field renderer](../../scripts/heath-screen.mjs) | Hand-authored shapes bound to the same solved frames. They omit the detailed skin, face and clothes |
| Fitted Gaussian surface | [GPU sampler](../../src/engine/characters/heath-samples.js) | The solo AVBD study samples the posed triangles, including the clothing and face |

See [fitted surface measurements](surface-splats.md) and the [plaza shoe checks](heel-to-toe.md).
The street renderer uses the indexed meshes. The original garment geometry
still supplies shadows in the solo surface comparison.
