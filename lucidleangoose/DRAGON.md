# Squibb and Bramble

Go to `#dragon?nodes` and choose **Templates**. Open **Wings**, **WingArm** or **Skull** to inspect the anatomy. Click **Parameters** to edit proportions, pigments and movement. **World** runs the encounter, **Body** isolates the anatomy and **Lure** shows the crystal. Use **Instinct** and **Cast lure** together to see live sensor values. Set **temper** to zero for a calm reaction. **Apply** updates the scene for this session. Download either a JSON or S-expression document and drop it back onto the app to reopen the encounter.

## How Instinct connects to patrol

Open `#dragon?nodes=instinct` or `#patrol?nodes=instinct`. **Anatomy** and **Instinct** are two views of the same Lucid document. The preview runs a separate Cinder Rift encounter. Select **World**, then **Cast lure**. The default graph takes the stronger of heat and impact, multiplies it by **temper** to get **fury**, and scales that result by **wings** and **intensity** to produce **display** and **flame**. The [controller](src/worlds/dragonMind.js) supplies live inputs, smooths the response and times the fire. The value next to **Parameters** reports live fury.

The [patrol controller](src/worlds/patrol.js) moves the actor through map coordinates and supplies joint channels to the local field. The flight includes scripted fire and wing displays. On the street, a visible lure slows the walk while the reaction graph drives the encounter. Downloading the field preserves the anatomy and reaction graph. The route, gait and flight code travel with the project source in the ZIP.

## Take Squibb into Docklands

Select **Patrol with Squibb** in World 2 or open `#patrol`. **Flight** jumps to a chapter without discarding your edits. Click the flame to breathe fire and the speaker to hear the roar, wingbeats and landing impacts. Select **Cinema** to cycle through **Chase** and **Above**. Drag and pinch to change the offset of the [tracking camera](src/worlds/flight-camera.js).

| Chapter | Direct link | Movement |
| --- | --- | --- |
| Tree line | `#patrol?act=trees` | Squibb snaps at a tree. Trunks recoil and leaves tumble across the street. |
| Pavilion leaps | `#patrol?act=leap` | Descend to the street, turn and spring back onto the roof. |
| Tower climb | `#patrol?act=climb` | Bank up to the 200 m tower and settle on the roof. |
| One Canada Square | `#patrol?act=summit` | Land on a fictional maintenance deck atop the pyramid, fan out the wings and let out two blasts of fire. |
| Power dive | `#patrol?act=dive` | Drop between the towers and return to the tree line. |
| Street patrol | `#patrol?act=walk` | The diamond casts a lure. Squibb brakes, reacts and continues on foot. |

The [69-second route](src/worlds/sky-route.js) is choreographed in local map metres. A Hermite curve specifies position and velocity between contacts. The short leaps use 9.81 m/s² downward acceleration. A [pose driver](src/worlds/flight-pose.js) animates mirrored SDF joints with independent strokes, membrane lag and inverse kinematics. Footfalls counterrotate during pivots. The [tree solver](src/worlds/reactive-trees.js) responds to actual proximity, descent and wing motion. The [street gait](src/worlds/gait.js) advances by distance. The route and camera clearance checks use the supplied map and default anatomy. They do not provide dynamic obstacle avoidance for other buildings or larger edited wings.

The patrol and Cinder Rift use the same SDF. Applying edits to the anatomy in either scene makes them available in the other for this session. Use `#patrol?layers` or `#dragon?layers` to inspect the hierarchy. Expand **Squibb → Skull → Crown → Great Horn**. Solo that definition to see how one branch produces both horns. Use **Restore** before editing. The remote agent name is `squibb`. Existing links to the earlier JSON and S-expression filenames remain valid. A custom older file retains its original anatomy and may lack the gait channels.

## Where Squibb came from

The earliest Squibb I could trace in this repository is the [14 December 2026 import](https://github.com/danbri/glitchcan-minigam/commit/743431dd0f418fbff8612dc7ce6f9e2989275e1a). Its [review](https://github.com/danbri/glitchcan-minigam/blob/743431dd0f418fbff8612dc7ce6f9e2989275e1a/lucidleangoose/docs/lean-review-claude-chat-20261214.md#L3) describes a v28 Codex build. The name and [procedural anatomy](https://github.com/danbri/glitchcan-minigam/blob/743431dd0f418fbff8612dc7ce6f9e2989275e1a/lucidleangoose/scripts/fields/build.mjs#L29-L75) were already there. The generator builds the silhouette from repeated SDF parts, including a skull and articulated wings. The [source registry](src/engine/sources.js) credits the project. Both Varkesh downloads match the corresponding Squibb files byte for byte.

There are other dragons in the history, including [the older graph gallery](https://github.com/danbri/glitchcan-minigam/commit/223094704d2fb94c50034e2a4ff9927626902525) and [Draggo](https://github.com/danbri/glitchcan-minigam/commit/ee57215212a89f8118be1e1637f4b0ed250349ab). I found no dependency on those assets or a vendored dragon in Squibb's generator. Git history here starts after the original design work. It cannot identify an earlier chat or rule out artistic references.

## Anatomy

- [Squibb in Lucid text](public/dragon/squibb.sexpr) and [JSON](public/dragon/squibb.json) contain the full graph. Its root expands to 1,285 primitives in 399 raymarching regions. Of those regions, 300 use smooth unions. The 57 definitions include a separate lure. Earlier instinct-only files are upgraded when opened.
- [Bramble in Lucid text](public/dragon/bramble.sexpr) and [JSON](public/dragon/bramble.json) describe an original portrait made from 180 primitives in 77 regions. Go to `#donkey?nodes` to edit it.
- The [graph constructors](scripts/fields/) are a convenient way to generate repeated patterns. Run `node scripts/fields/build.mjs` to regenerate both formats. The viewer imports JSON directly, so save any hand edits before regenerating.

A `ref` binds its arguments in the caller's scope. Nested references inherit that scope. A `mirror` expands the same subtree on both sides of a local plane. Inside it, `sideX`, `sideY` or `sideZ` has value +1 or −1 for each mirrored axis. Squibb’s two wings share all dimensions. In WingArm a live gust multiplies a sine with a different phase on each side. Set **wingFlutter** to 0 to see them lock together. Bramble’s ears have independent motion channels.

[compileField](src/engine/field-program.js) resolves these graphs into bounded signed fields. [WebGPU compute](src/engine/field-shader.js) prepares ray intervals. Proxy boxes launch rays, then the shader traces the surface, estimates normals, shades it and writes the hit depth. The character has no polygon skin. The caldera and flame use separate WGSL passes. [CPU queries](src/engine/field-sample.js) evaluate the same regions for distance tests and picking.

The bounded format uses `fieldVersion: 1`. It supports spheres, ellipsoids, boxes, toruses, capsules, round cones, rounded tapers, variable-radius curves and thick triangular membranes. Use local translations, YXZ Euler rotations in degrees and uniform scaling. A union collects independent regions. Each local blend, intersection or subtraction accepts up to 24 primitive operands. An ordinary union, group, mirror or template inside a smooth union can supply multiple operands to that same blend. Nested Boolean operations are rejected. The compiler limits an assembly to 8,192 expanded primitives. This is a Lucid dialect with additional operations. Older readers can require changes.

## Sculpt a curved form

Open **Templates → GreatHorn** to inspect one side of the crown. Open **Crown** to see how the same horn is transformed and mirrored. Use **Parameters → hornSplay** to change both angles together. On Bramble, **Bridge** blends the forehead, nose and cheeks into one surface. **LowerLip** shows a moving curve driven by jaw, width, lip seal and smile.

Use **Add node → Sweep** in a bounded field. The spine is a quadratic Bézier from `start` through a bend set by `control` to `end`. The three components of `radii` are positive radius controls along that same quadratic. The middle control pulls the profile in or out. It need not lie on the finished surface. The sweep interpolates `material.color` to the optional `material.endColor`. Each input can use live channels.

```json
{
  "fieldVersion": 1,
  "root": {
    "type": "sweep",
    "params": {
      "start": [0, -0.7, 0],
      "control": [0.8, 0, 0],
      "end": [0.3, 0.8, 0],
      "radii": [0.24, 0.15, 0.012]
    },
    "material": {
      "finish": "horn",
      "color": [0.03, 0.054, 0.096],
      "endColor": [0.56, 0.364, 0.164]
    }
  }
}
```

At each sample, the CPU and WGSL implementations estimate the minimum of `length(p - B(t)) - R(t)` on the span. They test both ends and use four bounded Newton iterations. For tight hooks split the stroke into short spans to avoid missing a nearer point. The `brush` helper in [kit.mjs](scripts/fields/kit.mjs) joins successive spans at shared midpoints in position and radius, keeping a common tangent. It emits ordinary editable sweep nodes.

Use a local `smoothUnion` with a positive `k` for tissue that should flow into adjacent forms. The shader blends pigment and emission with the same weights as the distance blend and computes normals from the resulting field. Keep rigid teeth and articulated parts in separate regions when they need to move independently. In a mixed world, bounded actors inherit parent transforms and visibility and write depth alongside the other layers. Surface lighting is evaluated in the actor's own frame.

## Live inputs

[Dragon behaviour](src/worlds/dragonMind.js) runs at 120 simulation steps per second. Move the pointer, approach the face or throw the lure. Range, direction and bounce noise trigger tracking, inhalation, committed aim and fire. A tail solver maintains link lengths and ground contact. This models the encounter, with no general pathfinding or scene occlusion sensing. Sound is opt-in.

In `#donkey`, select **Write a line**. Try `[curious] Is that a *carrot*? [ears] [pause:350] [happy] Hello! [nod]`. The [speech controller](src/engine/speaker.js) queues text, interprets cues, schedules mouth shapes and applies damped movement. The architecture draws on the [talking avatar reference](https://claude.ai/artifact/Pbm9Xn27itTKp1r5f19CwV). The donkey and its native WGSL backend are original. Browser speech synthesis is optional and platform-dependent. Mouth timing is approximate and can drift from synthesized audio. Your browser may use a network voice.


## Headset rendering

Quest and Adreno default to the portable WebGPU path for Squibb, Bramble and other bounded fields. This renderer projects a conservative rectangle for each region, reconstructs a local ray, intersects it with the region bounds and marches the live distance function. It uses the same pose, smooth Boolean operations, pigment blending, materials and projected hit depth as the oriented-box path. It avoids the compute-generated box buffer, face winding and dynamically indexed normal offsets. For long limbs and membranes, the portable renderer fits an oriented box and intersects both the projected rectangle and the ray interval with the original bounds. Both eyes reuse the same posed bounds. Cone slopes and membrane bases are calculated before tracing. These changes reduce empty work while keeping the original fields and smooth joins.

On Android and detected headsets, the viewer draws two reference objects to a 48 × 24 target at initialisation and checks for coloured pixels. A missing result triggers a retry with the other pipeline. Explicit `?fields=portable#dragon` or `?fields=standard#dragon` pins that path for comparison. **Settings → Copy performance report** includes the results. The diagnostic reads only synthetic test pixels.

Run `npm run test:fields` after building. It draws each animal with and without its field while keeping the rest of the scene intact. This detects a missing body even when its shadow or Gaussian fur still draws.
