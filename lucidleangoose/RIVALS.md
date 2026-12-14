# Rivals

[Watch the foreleg hold](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?match=wild&grab) with both coats visible. Try 0.5× speed to see Silver pull against Red’s jaw, roll and skid. [Give the lighter fox the initiative](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?match=silver&view=red&grab) to see the hold fail.

* **Grapple** asks the selected fox to try a foreleg hold on contact. Select the fox under **Anatomy**. During a committed move the next cue waits for separation. A cue requests an attempt. The opponent can resist or break free.
* **Spar** cues a conventional challenge. In [the clearing](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring) the first encounter starts with a shoulder charge. Autonomous play includes both types of challenge, feints and sidesteps. The camera pulls back for a long slide. Manual orbit takes over until you reset the view.
* **Sound** starts with a tap on the speaker. Tap it and then **Grapple** to hear the next hold. The short yelps and sustained cry are excerpts of [Rabe19’s woodland recording](https://commons.wikimedia.org/wiki/File:Rufe_nachts_im_Wald.ogg). The timing and distress interpretation are artistic choices. A slower body impact, a rasp, breathing, paw strikes and disturbed soil use generated sounds. See the [clip times and reuse terms](public/wildlife/audio/README.md).

## What happens during a hold

Red tries to take Silver’s foreleg. A bite requires contact and suitable distance and height. The [grip solver](src/worlds/spar-grapple.js) applies equal and opposite horizontal forces. The holder pushes against the ground and drives a turn. The other fox brakes against the soil. Fatigue, mass, strength and purchase affect the result. A shared point guides the jaw and the wrist of the raised foreleg. When the hold ends, both bodies keep their velocities. A successful throw can add a short lift scaled by the work of the turn. Gravity, ground friction and the animal’s recovery then determine how far it slides.

With [12 kg Red against 3 kg Silver](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?match=red&grab), the first turn covers about 180°. Silver leaves at 3.16 m/s horizontally, rises about 13 cm and travels about 1.88 m in the first 0.66 s including flight and sliding. [Reverse the roles](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?match=silver&grab) for a comparable throw. These deliberately extreme presets also remove the lighter fox’s coat. The 9.5 kg versus 4.2 kg preset keeps both coats. At separation, [loose tufts](src/worlds/spar-debris.js) inherit each coat’s pigment and velocity. Air drag slows them. Ground contact kicks up moss and dirt that bounce and settle.

## Compare the same collision in both directions

| Preset in Anatomy | Red | Silver |
| --- | --- | --- |
| [Red 9.5 vs 4.2 kg](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?match=wild) | Strength 1.47, full coat | Strength 0.81, full coat |
| [Red 12 vs 3 kg](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?match=red) | All four sliders at maximum | All four at minimum |
| [Silver 12 vs 3 kg](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?match=silver) | All four at minimum | All four at maximum |
| [Default pair](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?match=stock) | 6 kg | 7.8 kg |

Selecting a matchup restarts the encounter and changes those four parameters on both animals. It keeps other edits such as pigments and field structure. A matchup link also applies its preset when opened. The presets deliberately vary multiple factors. Change an individual slider to isolate one of them.

In the Red 12 vs 3 kg preset the first impact transfers about 7.5 N·s over the first 91 ms. The contact contribution to velocity is about 2.5 m/s on the 3 kg fox versus 0.63 m/s on the 12 kg fox. Traction also acts during this interval. The lighter fox moves roughly 0.72 m from its position at impact in the first 0.55 seconds, including the initial slide and the recovery. With the roles reversed, the lighter animal moves about 0.69 m. These are repeatable simulation examples, not measured animal behaviour.

## Try a controlled change

Open [Anatomy](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?body). Choose **Red fox** or **Silver fox**. Drag a number vertically, drag its slider or tap the number to type. Change one setting at a time. The two models keep separate edits while the page stays open. Undo operates on the current selection. Save a copy in Live edit or Nodes before reloading.

| Control | Red | Silver | What changes |
| --- | ---: | ---: | --- |
| Mass | 6 kg | 7.8 kg | Inertia, weight, the traction limit, compression under load, takeoff and the girth of the body and legs |
| Strength | 1 | 1.08 | Available muscle force and the work of leg extension |
| Fat pad | 1 | 1.23 | Abdominal thickness, inertia and spring response relative to the torso |
| Fur length | 1 | 1.14 | Extent of Gaussian guard hairs. Set to zero or hide **Fur · Gaussian splats** in Layers to see the underlying SDF |

Activation shows the largest current drive among the selected animal’s opposing muscle groups and leg extensor. Peak force shows the recent peak of normal pressure or grip load in newtons with a short decay so a brief impact is visible. Both foxes experience the same contact magnitude. Their resulting accelerations differ.

In a repeatable first approach with Silver at its defaults, increasing Red’s mass from 6 to 12 kg while leaving strength at 1 changes the simulated rise of the body origin from about 8.7 to 4.3 cm. Live inputs can produce different encounters. The comparison in `tests/spar-world.test.js` starts the same sequence twice at 120 physics steps per second. These figures describe the simulation. They are not measurements of real foxes.

## Inspect the body

* [Red in Live edit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?sexpr) and [Silver in Live edit](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=20#sparring?view=silver&sexpr) open the editable S-expressions. Jump to **Parameters → mass**, then look up **Mantle**, **Foreleg**, **Hindleg**, **Collar**, **Jaw** or **Brush**. The Map and Graph show the same field definitions.
* The stock [Red](public/wildlife/red-fox.sexpr) and [Silver](public/wildlife/silver-fox.sexpr) files are generated with `node scripts/spar-export.mjs`. Import a saved field to restore that fox. The scene identifies the fox by `sparringActor`. Loading a body does not restore the clock or a past contact.
* [Live edit](LIVE-EDIT.md) and WebMCP address models `sparring` and `sparringSilver`. The XPath for the selected fox’s mass is `/scene/params/mass/value`. Changing actors through Anatomy keeps the current bout running.
* In [Agent controls](AGENTS-CONTROL.md), `redFox` and `silverFox` accept cues `spar` and `grapple`. The browser keeps integrating motion between commands. Settings → Agent controls shows the current readings.

```js
const { api, world } = window.lucidGoose
const path = '/scene/params/mass/value'
const { revision } = await api.get(path)
await api.put(path, 8, revision)
const { signals } = world.controls.sense(world.character.id)
console.log(signals.mass, signals.weight, signals.velocity, signals.contactForce)
```

The signals `grip` and `caught` give the hold weights on the two animals. `gripForce` is the current tension in newtons. `releaseSpeed` is the horizontal speed in m/s of the last release experienced by this animal as the held fox. `tumble` controls the roll onto one side.

World coordinates use metres with Y up. Weight is the scalar gravitational force. The ground force vector is horizontal traction. Contact force is the normal plus tangential force on this fox. Impulse is the time integral of the normal pressure over the first 91 ms of an encounter, in N·s. The latest impact remains available until the next impact or reset. Skid, stagger and fatigue are unitless fractions. Tissue is the abdominal offset in the fox’s local frame, in metres. Position, velocity and force vectors use XYZ order.

## What drives what

1. [Behaviour and dynamics](src/worlds/spar-physics.js) run locally on the CPU at a fixed 120 Hz. The controller chooses initiative using mass, strength, recent exertion, balance and previous challenges. A lunge commits to a heading so the defender can evade it. Individual seeded Perlin signals vary approach, posture and timing. Simplified opposing actuators have activation and relaxation times, a force–velocity relationship and an estimated force–length curve. Friction bounds traction. Extensor work launches the body, gravity brings it down, and a compliant contact with a separation limit applies equal and opposite horizontal forces. Load beyond the available support reduces steering and applies sliding friction. An off-centre force changes yaw.
2. [Anatomy](src/worlds/spar-body.js) specializes the existing Lucid fox. Both animals use the same mirrored leg definitions with independent left and right activation, joint targets and flex. The challenging forepaw aims for the opponent’s shoulder subject to a limit on extension. The defender can spread its feet to brace or lose its footing. Head clearance, shoulder loading, neck lag and a delayed tail response express the impact. An inertial spring offsets a soft abdominal pad. Independent noise channels vary gaze, breathing phase, ears and delayed tail motion.
3. WebGPU raymarches the posed, bounded SDFs. [The coat](src/worlds/spar-coat.js) uses elongated, procedurally seeded Gaussian splats attached to the moving field primitives. The CPU updates their anchors, direction and compression. WebGPU projects and blends them with scene depth. A short undercoat and curved guard hairs share 5,644 Gaussian records per animal, reduced to 1,411 in Lite. Longer tufts use multiple tapered segments. The face, paws and ears retain a shorter coat. Surface attachment is approximate where multiple shapes blend. A shared breeze moves fur and leaves. Landings, skids and takeoffs disturb leaf litter. [The sound mix](src/worlds/spar-audio.js) follows the same simulation events after opt-in.
4. The live graph stores body structure, materials and control values. The controller, force solver, pose functions and tuft generator live in JavaScript. The S-expression alone cannot play the encounter. The two foxes share a template within this scene. Applying it to another species still requires matching joint landmarks, contact dimensions, pose channels and coat regions.

## Limits and next steps

The simulation uses a body-level contact proxy with posed limbs. The foreleg uses two-link inverse kinematics. The bite has a single shared target and the roll uses a damped pose. Teeth, joints and individual hairs have no independent contact solver. It has no calibrated anatomical tendon paths, articulated joint torque solver, independent contact manifold for each foot, volumetric fat simulation, hair-to-hair collision or learned animal behaviour. Some foot slip or visible intersections can occur. For a closer wildlife shot, first compare planted feet, joint limits and recoil against reference footage. Then add a constrained skeleton, per-paw contacts and muscle paths across the joints. Let the fields follow those anchors and reserve the splats for appearance.

Run `npm test` for the model and physics checks. After `npm run build`, run `npm run test:spar` with a WebGPU-capable Chromium at `/usr/bin/chromium` or set `CHROMIUM`. The browser test simulates touch and exercises the Lite world, both editors and the direct links. Its offscreen frames do not measure phone performance.
