# Ana’s hands and layer visibility

28 December 2026 · [Try Hands](https://danbri.github.io/glitchcan-minigam/ana-preview/studio/?v=1a207978#ana?do=hands&view=hands) · [Model and references](hands.md)

## Current runtime

Every task now supplies both palms and all 30 moving finger segments from the 49-link simulation. The actor rejects incomplete data on load and task switches. The rendering palette accepts no substitute grip for this body. The reduced Orchard thumb correction and decorative dance gestures have been removed. The hand bench holds the torso in place for isolation. The sports, Bin, Dance and Orchard tasks simulate the body freely.

The shared SDF mirror reflects local shapes. The two sets of joint frames move independently. Over 120 frames each of running, boxing with an external push, Bin, Orchard, Dance and Moods, the maximum separation between each simulated finger origin and its corresponding SDF carrier was under 0.23 mm on both sides. This measures registration only. The fitted bone fields and approximate muscle routes remain distinct from the mechanical model.

Previously the muscle view painted the outer hand mesh as a solid envelope and suppressed the bones beneath it. Hands now use the muscle and tendon distance fields. Only skin and fat can occlude the whole hand. The face still uses a simplified muscle surface.

## Independent digit control

[Build 1a207978](https://github.com/danbri/glitchcan-minigam/commit/1a20797866610b49709283ea090e4a86127bd503) deletes the grouped torque distributor, its pinch template and the live Script option. The arm network retains compressed observations for compatibility. Its three digit outputs and shared squeeze output are discarded. The articulated solver also rejects digit requests at the joint-pair boundary. The hand policy receives the full 23-axis state of the manipulating hand and requests 20 separate efforts through the tendon allocator. The left hand is free during manipulation. The same bilateral model is used in every activity.

The saved Contact policy was trained on Bin. No new PPO weights were fitted for this change. The same network runs on whole fruit, with the bin-specific arm correction disabled. On approach, extensor tone and pressure feedback limit premature closure. In Orchard the arm receives external touch separately from the finger network's self-contact signal. The previous success video was removed. The trainer now fills its replay bank with independent hand rollouts. Do not reinstate a three-digit teacher.

Both thumbs have passive resistance to stretching the first web space and to extending the knuckle through straight. The web joins the index metacarpal head to a point a quarter along the proximal thumb. These are estimated tissue parameters. The first web test checks mirrored excursions and the gradient of its elastic energy. The thumb still has a simplified two-axis base with fixed roll. The visible hand surface is a fitted articulated mesh with approximate tissue motion. The torso and limbs share the SDF. The body tissue simulation ends at the wrist.

### Results from standing

- Default Bin lifted at tick 64 and later lost the core. At 30 Hz the right thumb tip spent 32% of the first 180 frames more than 10° in extension. Knuckle extension and tip extension are separate measures.
- Across the six standard Orchard starts, the right index was isolated in 3 of 1,920 reaching frames. The earlier result was 1,705 of 2,142. The left count was zero in both runs. The high trial ended early after the fruit escaped. Zero of six picked and no falls. This one posture measure does not establish a natural grasp.
- Picnic had five grips, four rim clearances, two carries, zero crate landings and zero falls on the 24 consecutive challenge layouts. The previous build reported four landings. The original three demonstration layouts also failed. Two selected successful examples (211 and 131, two papers each) now precede those same three layouts. The test verifies the successful transfers and reports the three prior outcomes separately. The selected examples are excluded from the challenge score.

To repeat, use the tests and commands below plus `node scripts/ana-cleanup-eval.mjs` and `cargo test --locked --features hands --manifest-path rummage/Cargo.toml --lib --bin finger_ppo --test hand_audit`. The live controller reports 20 active right digit channels during manipulation and zero after release. Tests inject full excitation into the discarded slots and check for identical joint angles, speeds and tendon activation.

### Both hands in the independent build

These are captures from Chromium with SwiftShader WebGPU. The standard Bin and Orchard tasks ran under the default policy. Each row holds the same simulation state for the two cameras. The watch marks the free hand. Run `node scripts/ana-hand-webgpu.mjs app /tmp/ana pick --palm` for the first fruit. Omit `--palm` for the high fruit. The extended index in Bin at tick 36 and the high reach at tick 70 show why the narrow threshold above cannot serve as a complete naturalness test.

| 30 Hz trial | Right | Left |
|---|---|---|
| First apple · palm · 30 | ![First apple · palm, right](hands/independent/pick-30-right.png) | ![First apple · palm, left](hands/independent/pick-30-left.png) |
| First apple · palm · 60 | ![First apple · palm, right](hands/independent/pick-60-right.png) | ![First apple · palm, left](hands/independent/pick-60-left.png) |
| High apple · 24 | ![High apple, right](hands/independent/pick-24-right.png) | ![High apple, left](hands/independent/pick-24-left.png) |
| High apple · 70 | ![High apple, right](hands/independent/pick-70-right.png) | ![High apple, left](hands/independent/pick-70-left.png) |
| Bin approach · 36 | ![Bin approach, right](hands/independent/bin-36-right.png) | ![Bin approach, left](hands/independent/bin-36-left.png) |
| Bin grip · 58 | ![Bin grip, right](hands/independent/bin-58-right.png) | ![Bin grip, left](hands/independent/bin-58-left.png) |

## Earlier hand motion during Bin and Orchard

Build [31df711f](https://github.com/danbri/glitchcan-minigam/commit/31df711f) uses the interpolated hand sample for both the joint frames and surface response. The tet volume ends above the wrist. The hand meshes share the fitted wrist boundary with the body field. Each hand has its own passive surface response in `src/engine/ana/hand-tissue.js`.

- MCP and PIP flexion change relief at the corresponding joint heads. Extensor force changes the height of the tendon ridges between the wrist and each knuckle. Fine creases use the same joint frames in the skin shader.
- Pressure on the pad and back of each of 16 segments is measured separately. Each side yields under load and releases gradually. Sideways friction is excluded from normal compression.
- A damped spring at each palm responds to acceleration. Recruitment increases its stiffness. The wrist seam stays fixed. Reduced motion suppresses inertial lag.

These are approximations of surface motion. Contact still uses the solver's shapes. Surface displacement cannot move the bones, improve a grasp or change what the controller senses.

### Matched WebGPU captures

The columns show the same physics tick from opposite sides. The watch identifies the left hand. These are the regular activities with the default controllers. The high apple is crop index 2. The render check compares all 588 link values before and after each camera change.

| Task and tick at 30 Hz | Right | Left |
|---|---|---|
| Bin 36 · entering the bin | ![Right hand reaching into the bin](hands/bin-36-right.png) | ![Left hand behind Ana](hands/bin-36-left.png) |
| Bin 58 · lifting the core | ![Right hand holding the apple core](hands/bin-58-right.png) | ![Left hand beside Ana](hands/bin-58-left.png) |
| Orchard 24 · reaching | ![Right hand opening](hands/pick-24-right.png) | ![Left hand near the hip](hands/pick-24-left.png) |
| Orchard 70 · high apple | ![Right index finger passing the apple](hands/pick-70-right.png) | ![Left hand at the high reach](hands/pick-70-left.png) |

### Measured motion

Peak surface displacement and change since the first tick are measured in the hand's rest frame, excluding rigid movement and joint rotation. The pad column is the largest compression amplitude of any pad before spatial weighting. All values are mm over 100 ticks.

| Task | Side | Peak displacement | Change since tick 1 | Pad compression |
|---|---|---:|---:|---:|
| Bin | Right | 2.60 | 2.17 | 1.45 |
| Bin | Left | 1.79 | 0.57 | 0.05 |
| Orchard | Right | 1.92 | 1.67 | 0.09 |
| Orchard | Left | 1.75 | 0.41 | 0.03 |

The default Bin trial lifted the core and dropped it. All six Orchard trials from quiet standing missed, including the high apple above. The index finger extends as the other digits curl. The controller still needs work on opening the hand around the apple and retaining contact.

The Orchard check counts frames where the index MCP flexes less than 10° while the other three finger MCPs each flex more than 20°. The practised controller met this criterion in 1,705 of 2,142 reaching frames on the right and zero on the left. The script did so in 814 of 2,077 frames on the right and zero on the left. Neither controller picked an apple in these trials. The right peak pad forces across cases ranged from 0.10 to 1.80 N with the practised controller and 21.06 to 26.50 N with the script. These include self-contact. They cannot establish fruit contact by themselves.

Run from `lucidleangoose` with the built studio as the first argument. Append `--hardware` to require a hardware adapter.

```sh
node tests/hand-tissue.test.js
node scripts/ana-hand-skills.mjs --crop
node scripts/ana-hand-webgpu.mjs app /tmp/ana bin
node scripts/ana-hand-webgpu.mjs app /tmp/ana pick
```

## Wrist and palm in Relax

Both images use the same camera in Chromium WebGPU at 460 × 640, 75 simulation steps of 1/30 s after opening Hands in the orchard. The camera looks at (0.365, 1.113, 0.165) m from an offset of (0.108, −0.17, 0.49) m. The hand nearer the camera is Ana’s right.

| Before · d2ead864 | After · d40e084f |
|---|---|
| ![Right wrist and relaxed fingers before the change](hands/wrist-d2ead864.png) | ![Same hand after fitting the joint and adjusting muscle effort](hands/wrist-d40e084f.png) |

| Measurement | Before | After |
|---|---:|---:|
| Right wrist depth at rest | 51.2 mm | 36.9 mm |
| Left wrist depth at rest | 44.1 mm | 37.1 mm |
| Right wrist flexion in Relax | −7.1° | −1.7° |
| Right MCP flexion, index through little finger | 32°, 33°, 36°, 43° | 16°, 19°, 23°, 29° |

Depth here measures the triangles crossing the joint plane of the baked mesh before posing. The two sides had different densities and a coarse edge could meet two shorter edges at the forearm. The bake now splits those faces and shares vertex indices. It samples the same forearm and palm distance field for both sides, fading into the freely moving thumb and fingers. The outline of the palm heel is shallower. Hands still render as articulated meshes. Contact uses the solver's existing shapes.

The Hands exercise now asks for a little extensor effort in Relax. The end joints respond to tendons and gravity. Other tasks share the surface change and retain their own muscle commands. This comparison does not measure learned grip success or soft tissue motion.

Run `node tests/wrist.test.js` from `lucidleangoose` to check both seams, field normals, seven cross-sections and the return to Relax after making a fist. After changing the field or the bake, regenerate with `node scripts/garments/mesh-file.mjs && node scripts/garments/start-file.mjs`.

## Archived comparison before migration

Hands uses the articulated solver. Bin, Dance and Orchard use the reduced 17-link model. Both can draw ten digits. Only Hands simulates all ten independently.

In a 180-frame Orchard run with the published h03 policy (trial 0 at 30 Hz), the largest separations between the visible knuckles and the origins of the three physical proxies were 8.1 mm for the index, 22.6 mm for the middle and 38.0 mm for the thumb. The middle finger stands in for a three-digit group and the thumb proxy has one pivot for the entire thumb. These distances quantify the difference between representations. They do not measure cartilage clearance or apple penetration.

The reduced display distributes the two finger bends over four fingers, fits a thumb to the proxy tip, and shifts the right digit bases by 8 mm. The left hand follows the forearm in a mirrored relaxed shape. In Orchard, an additional passive contact adjustment of up to 15° displaced a visible joint by as much as 21.3 mm relative to the same frame without that adjustment. The adjustment has no reciprocal effect on the solver or fruit. A convincing picture of a grip therefore cannot establish physical grasp success.

![Six seconds of right knuckle offsets, passive contact and coupled wrist limits](ana-hand-audit.svg)

The largest thumb offset occurs near five seconds as contact correction ends. Wrist side bend stayed between −19.3° and 0°, always more than 3° from the coupled stops. Flexion was −29.8° to 41.9° and forearm turn −26.3° to 4.5°. The WIP default Orchard policy gave a 40.0 mm peak thumb offset and a 21.1 mm peak contact shift on the same trial. The chart uses the published checkpoint. One trial cannot exclude joint limit problems elsewhere.

## What Mirror does

| Representation | Right | Left |
|---|---|---|
| Fitted bone SDF | 27 source bones in 16 rigid fields | Same fields reflected in local Z, winding reversed and placed on left matrices |
| Skin SDF | Palm and digit carriers 45–60 | Reflected local geometry on 77–92, with independent transforms |
| Muscle SDF | A grouped hand volume plus tendons | Mirrored cage with left bone indices |
| Hands solver | 23 axes and 34 tendon actuators | Same counts, independent state and contacts |
| Reduced mechanical SDF and 84 paths | Palm, two finger proxies and thumb. Ten paths attach to the palm or digits | Forearm mirror only. No independent palm, digit fields or hand insertions |

The mechanical model in `src/engine/characters/muscle-body/osteology.js` pairs forearms with a `mirror` node. Its three metacarpal rods and three digit rods are contact and attachment proxies. Wrapping them in Mirror would reuse right-hand link IDs because there are no matching left links in this model. Real bilateral control requires the missing links, contacts and tendon state. Voluntary motion remains muscle driven. No controller or pose was changed in this audit.

The detailed solver reflects offsets with S = diag(1,1,−1), rotations with S R S and rotation axes with −S. Thumb opposition and knuckle rolls follow this convention. The scripted test mirrors a moving hand with design asymmetry disabled, checks all 69 hand primitives and perturbs only the left index tip to detect shared transforms. The baked hand muscle group has 74 cells and 184 unique corners. All nonzero weights map to the matching left carrier across 16 hand frames and the radius and ulna. These checks establish side and carrier consistency. They do not validate the physical attachment sites against a scan.

## Bone counts and lengths

Each side has eight carpals, five metacarpals and fourteen phalanges, excluding variable sesamoids. The carpals and metacarpals II–V form a single rigid palm. Metacarpal I moves with the thumb. Twelve finger phalanges and the two thumb phalanges complete the 15 moving digit links. There are no independent intercarpal glides or palm cupping joints. Extra rotation carriers and rendering half-rotations are excluded from these counts.

The table uses the straight hand frames in millimetres, measured in each palm frame with the left Z coordinate reflected. The first point is the MCP knuckle or thumb CMC base.

| Digit | Right base (x, y, z) | Segment 1 | Segment 2 | Segment 3 |
|---|---|---:|---:|---:|
| Index | 19.27, −84.63, 0 | 44.78 | 26.14 | 17.73 |
| Middle | 0, −81.52, 0 | 48.62 | 31.07 | 19.74 |
| Ring | −15.81, −76.95, −0.96 | 44.60 | 30.16 | 19.56 |
| Little | −30.86, −75.67, −3.85 | 37.29 | 21.39 | 17.00 |
| Thumb | 15.54, −21.57, −10.05 | 45.88 | 35.83 | 28.88 |

Finger columns are proximal, middle and distal. Thumb columns are metacarpal, proximal and distal. The final length includes the soft tip. The bone fitting script uses 78% of that length for the distal finger bone and 82% for the thumb. The fitted source geometry, contact capsules, analytic skin SDF, and dressed hand mesh are different representations. These figures measure model consistency only. Several proportions and moment arms are design estimates, and the attribution of the length ratios remains unverified in [the original record](hands.md).

## Joint constraints and muscle placement

Each detailed hand has a forearm turn (−85° to 80°), wrist flexion (−65° to 75°) and deviation (−30° to 20°). Maximal flexion or extension halves the available deviation. Each finger has MCP flexion and spread, PIP flexion and DIP flexion. Maximum knuckle bend reduces spread by 75%. A soft ligament resists DIP flexion past 0.85 × PIP + 14°. Thumb CMC has two axes, with a fixed additional roll through the chain. The thumb MCP and IP have one each.

| Axis in degrees | Index | Middle | Ring | Little |
|---|---:|---:|---:|---:|
| MCP bend | −25…88 | −25…90 | −25…92 | −25…95 |
| MCP spread | −20…25 | −20…20 | −20…20 | −28…20 |
| PIP | −5…103 | −5…103 | −5…103 | −5…103 |
| DIP | −8…78 | −8…78 | −8…78 | −8…78 |

Thumb CMC across the palm spans −27…26°, CMC away from the palm −21…21°, MCP −10…58° and IP −15…78°. Stops have finite stiffness and damping. The settings sliders are narrower requests. They do not lock joint angles.

Each side has 20 finger groups, eight thumb groups, four wrist groups and two forearm groups. Deep finger flexors act through the DIP, superficial flexors stop at the PIP, and intrinsic groups combine MCP flexion with IP extension and spread. The mechanical tendons use moment arms and excursion. The displayed polylines from `play.rs` approximate their routes and lack individual anatomical origins, insertions and wrapping surfaces. In the detailed model the force computation does not use the rendered muscle volumes. In the reduced model, the ten wrist and digit paths attach to coarse right-side fields. Two additional dedicated paths serve pronation and supination.

The Hands inspector now reads all 46 hand axes and all 68 tendon states from the WASM snapshot. It reports current coupled ranges, activation, force and fibre ratio. Selecting a muscle in the measurement overlay shows the approximate route. The former inspector silently omitted these channels. The separate 80-slot body signal array is unchanged.

### Checks

Eight paired gestures, each restarted and stepped for 1.25 s, sampled every 15 ticks for 160 paired snapshots. Maxima below compare the default analytic skin primitives, live WASM links and exported straight frames. Differences below a millimetre describe agreement of the tables and transforms, with no implication of clinical precision.

| Maximum | Right | Left |
|---|---:|---:|
| Digit joint to SDF primitive origin | 0.2254 mm | 0.2254 mm |
| Longitudinal axis difference | 0.0015° | 0.0015° |
| Inter-joint length difference | 0.00052 mm | 0.00052 mm |
| Excursion beyond soft stops | 0.3135° | 0.3144° |

All 68 routes stayed on their own side during these gestures. The Rust tests compare each tendon’s moment arms with numerical derivatives of its excursion across all 71 body axes. They also check antagonist coverage, side and digit assignments, coupled limits, stop stiffness and the eight finger ties.

## Why Skin jumped at zero

At partial opacity the head and hand shader left holes down to the bones. At exactly zero a different branch drew the simplified fat envelope in yellow. The layer resolver simultaneously forced scalp hair off, and the eyes could jump back to full coverage. There was no one-third threshold in this code. A mobile-sized WebGPU replay reproduced the discontinuity from 5% to zero.

At the previous revision skin, fat and muscle shared coverage at the head, hands and exposed cuffs. The head and hand envelopes still lack independent per-muscle and per-fat geometry. The shader resolves four coverage samples and retains the dominant layer for picking. Scalp hair stays at its own setting. Brows and lashes fade with skin. Presets may deliberately hide hair. Lower Fat as well as Skin to expose muscle, then lower Muscles to expose bone.

## Reproduce from lucidleangoose

```sh
node scripts/ana-hand-audit.mjs
node --test tests/ana-{articulated,body-sample}.test.js
# Run against the built app. Repeat with box in place of run.
node scripts/ana-hand-webgpu.mjs app /tmp/ana run
# On a laptop with hardware WebGPU and Chromium
node scripts/ana-hand-webgpu.mjs app /tmp/ana-hardware box --hardware
cargo test --locked --manifest-path rummage/Cargo.toml --features hands --test hand_audit
node --test tests/ana-anatomy.test.js tests/person-{layers,isolation}.test.js
```

After changing the solver, regenerate the inspector metadata with `cargo run --locked --manifest-path rummage/Cargo.toml --features hands --example hand_table > src/engine/ana/hand-table.json`. Rebuild the Hands WASM and frames as described in [hands.md](hands.md). Keep the preview policy and trained controllers fixed when comparing geometry.
