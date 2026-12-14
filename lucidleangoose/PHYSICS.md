# Physics and constraints

Lucid Goose uses metres, seconds, positive Y up and world-space collision dimensions. `World.step(dt)` advances both animation and its `world.physics` instance. Call it once per frame with elapsed simulation seconds. The default rigid-body solver takes fixed 1/120 s steps. It runs 20 steps for a 1/6 s frame, accumulating fractional steps across frames. A single call advances at most 30 steps and drops any excess time. These are simulation rates, independent of achievable display rates.

## Attaching a rigid body

A body's initial pose comes from its Three.js object, including transformed parents. Give each ancestor a uniform scale to preserve orientation. Account for that scale in the dimensions of the collision shape. After registration the simulation owns the pose. Animate a child or apply forces through the returned cannon-es body.

```js
import { Physics } from './src/engine/physics.js'

const physics = new Physics({ gravity: [0, -9.81, 0] })
physics.add(mast, { id: 'mast', shape: 'box', halfExtents: [0.1, 2, 0.1] })
const body = physics.add(probe, { id: 'probe', shape: 'sphere', radius: 0.3, mass: 1 })
physics.link({ type: 'distance', a: 'mast', b: 'probe', distance: 2 })
const stopWind = physics.beforeStep((dt, time) => { body.force.x += 2 * Math.sin(time) })
// Each frame
physics.step(elapsedSeconds)
// On teardown
stopWind()
physics.dispose()
```

On a scene node, place the shape options in `body` and use the node ID for constraints. The example above would use a top-level `constraints` array containing the same link object. Mass defaults to zero for a static body. The other shapes are a Y-up infinite `plane` and a Y-axis `cylinder` with `radius` and full `height`. Optional body properties include `velocity` as a triple, `fixedRotation`, `linearDamping` and `angularDamping`.

| Link | Parameters |
| --- | --- |
| distance | Centre-to-centre `distance` defaults to the initial separation |
| point | Local `pivotA` and `pivotB` triples default to body origins |
| hinge | Same pivots, plus required local `axisA` and `axisB` triples |
| lock | Holds the initial relative orientation and offset |

Links suppress collision between their two endpoints by default. Set `collideConnected: true` to enable it. Each link accepts `maxForce` and returns the underlying cannon-es constraint. Use `physics.bodies.get(id)` for a body, `physics.world` for the native world and `physics.remove(id)` to unregister the body and its links.

## SDF contact

Set `collider: "sdf"` on an SDF node, or call `const unregister = physics.addSDF(mesh, { restitution: 0.15, friction: 0.3 })`. Any object implementing `distanceAt(worldPoint)` in world metres can serve as a field. Unregister it with `unregister()`.

After every rigid-body step, dynamic spheres sample the field at their centres. For penetration, a central-difference gradient projects them out, then bounce and friction adjust velocity. This is approximate one-way contact. The field receives no impulse and its surface velocity is ignored. It does not generate native cannon-es contact events. Very fast motion can cross thin geometry between samples. Nonuniform SDF scaling can inflate the collision envelope. Use a smaller `dt` and increase `maxSteps` together for faster objects. The cost scales with the number of registered fields times dynamic spheres.

## Lucid gait adapter for portable graphs

The gallery and the `lucid` world node use the [Lucid runtime](LUCID.md), with independent clocks, phase drivers, local physics, parameter edits and state export. The adapter below drives the simpler converted SDF in Pip. Use a rigid-body proxy for contact between the larger Lucid fields and other world objects. The `collider: "sdf"` path requires a portable graph with CPU distance evaluation.

The adapter reads the `physics.bodies`, `distanceConstraints`, `positionConstraints` and `rig.phase` subset used in [Chunky Walk](https://danbri.github.io/glitchcan-minigam/lucid/#physics.chunky-walk). It runs a separate local-space XPBD particle solver so the resulting SDF can itself move as a rigid object.

```js
import { createSDF, fromLucid } from './src/engine/sdf.js'
import { createLucidRig } from './src/engine/physics-lucid.js'

const mesh = createSDF(fromLucid(doc))
const rig = createLucidRig(doc, mesh)
world.add('walker', mesh)
world.animate((time, dt) => rig.step(dt))
rig.params.walkSpeed = 2
```

Each body must have a matching `phys_NAME` transform. Numeric phase drivers accept constants, parameters, time and multiply expressions. Followers support step, sin, cos, triangle and linear waveforms. The solver uses the document's timestep, iterations, damping, gravity, ground height, radii and compliance. It holds undriven lateral coordinates of vertically targeted feet at their starting values to support the body. This port omits body-to-body collisions, wall bounds, restitution and other Lucid rig features. The output can differ from the original solver. To integrate with the rigid world, register the animated mesh as a one-way SDF field.

## Procedural water example

`createBuoy({ physics, position: [x, waterY, z], heightAt })` in [buoy.js](./src/worlds/buoy.js) builds a moored hull supported at four wave samples and a swinging payload on a point constraint. The callback `heightAt(x, z, seconds)` returns absolute surface elevation. Attach the returned group to an identity parent. Its geometry uses metres and its dynamics assume Earth-like gravity. The instrument is automatically updated by the physics clock. Call `buoy.dispose()` on removal.

In [Whale Sound](./src/worlds/arctic.js), the [66-second swim](./src/worlds/whale-run.js) follows a cubic Hermite path. Position and velocity match the [ballistic breach](./src/worlds/breach.js) below the surface at each end. Gravity is 9.81 m/s² and one second of playback at 1× is one simulation second. The humpback is kinematic. Its skinned spine, pectorals and flukes combine a travelling swimming stroke with the independent pitch and roll of the torso.

The six breaths start at points sampled on the moving skin. The [plume](./src/worlds/whale-plume.js) retains the blowhole velocity as droplets rise, disperse and fall. The WebGPU water shader approximates the submerged silhouette, wake and smoother patches of water left behind by a dive. [Web Audio](./src/whale-audio.js) synthesizes stereo ambience, calls and short event cues on demand. Cues fire once when the simulation crosses their start time. Jumping to a chapter skips intervening cues.

During setup, the emitter samples the moving skin at 48 Hz to find points rising through the waterline. Drops leave with part of the skin velocity and fall under gravity. A separate plume along the flank models re-entry. Two travelling wave fronts run on the same clock. A vertex shader displaces the ocean, and `heightAt` evaluates the same elevation at the four floats. The buoy responds to those waves but does not feed forces back into the sea. The waves and mist approximate a breach without solving the fluid volume.

Run `node --test tests/physics.test.js tests/breach.test.js tests/whale*.test.js` for the simulation, geometry and integration checks.
