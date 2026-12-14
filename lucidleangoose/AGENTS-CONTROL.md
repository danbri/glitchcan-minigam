# Creature and crowd control

An agent sends short-lived goals. The world continues simulating between messages. Bramble speaks and blinks locally. Squibb senses the viewer, follows a ballistic lure and controls his own posture through the instinct graph. Remote messages have no access to graph edits, clocks or physics objects.

## Read simulation signals

Open **Settings → Avatar → Live senses** or append `?senses` after a character route, for example `#crumble?senses`. The panel shows accepted goals and simulation readings. The underlying API uses radians for yaw and bearing. The panel shows degrees. Try this in the browser console.

```js
const controls = window.lucidGoose.world.controls
console.log(controls.list())
const id = controls.list()[0]
console.log(controls.sense(id))
```

`list()` returns controllable IDs in this world. `sense(id)` returns a detached JSON snapshot or `null` for unknown or background actors. Inspect `agent`, `time` in simulation seconds, `mode`, `seq`, `remainingMs`, supported `intents`, optional `cue` name and `signals`. All built-in actors report `signals.state`. Nonfinite readings become `null`. Built-in signals exclude spoken text, scene documents, camera coordinates and device data.

| ID | Accepted goals | Simulation signals |
| --- | --- | --- |
| `squibb` | look, lure | Heat, impact, fury, alert, fire, blink, jaw and active lure position, bounces and age. A flight adds air and landing. |
| `crumble` | cue `stomp` | Alert, speed, distance walked, impact and whether the last step was heavy |
| `redFox`, `silverFox` in [Rivals](RIVALS.md) | cues `spar`, `grapple` | Role, opponent distance, position, velocity, mass, weight, strength, muscle activation, ground traction, contact force, normal impulse, grip, caught, grip force, release speed, tumble, fatigue, stagger, skid and abdominal displacement |
| `fox`, `foxStreet` | cue `rustle` | Alert and speed |
| `gull`, `gullStreet` | cue `swoop` | Alert, wing fold and bank |
| `bramble` | look, say, emotion, gesture | Speaking flag, emotion, gaze, blink, jaw, smile and ear movements |
| `swift-0` | look, move | World position, wing effort, steering offsets, lift and bank |

In `#crumble`, both `bramble` and `crumble` accept goals in the same scene. Bramble also reports speed and alertness. Docklands adds `position` in local map metres `[x,y,z]` with Y up, `yaw` in radians from +Z toward +X and `nearby`. Proximity reports named actors on visible layers within 40 metres, sorted nearest first. Each reading gives an agent ID, straight-line 3D `distance` in metres and horizontal `bearing` in radians relative to the actor heading. Zero means straight ahead. Walls do not block proximity. Squibb's lure remains in dragon-local coordinates. The swift reports coordinates before the render origin shift.

## Subscribe a procedural controller

In a Docklands world with Squibb and the street fox, this controller cues the fox once each time Squibb approaches within 18 metres.

```js
let close = false
const stop = controls.observe('foxStreet', ({agent, signals, seq}) => {
  const near = signals.nearby.some(a => a.agent === 'squibb' && a.distance < 18)
  if (near && !close) {
    controls.receive({agent, seq: seq + 1, sentAt: Date.now(), ttlMs: 800, cue: 'rustle'})
  }
  close = near
}, {hz: 4})
// Call stop() to disconnect.
```

`observe` runs on simulation updates at most 4 times per wall-clock second by default. Choose an integer rate from 1 to 30 Hz. A slow asynchronous callback skips samples until its promise settles. Errors disconnect the observer. There is no backlog. Removing an actor or disposing the world drops its observers.

For a remote AI, connect an authenticated host transport explicitly. A trusted host can use `controls.observe(id, sample => host.sendObservation(sample), {hz: 2})` with its own authorized destination. The callback should return the send promise. The viewer and XMPP input bridge send no observations automatically. Use a single writer per actor, with either local decisions or remote intents.

## Try a local controller

In the browser viewer, get the current world with `const world = window.lucidGoose.world`. The viewer exposes `window.lucidGoose.bindXMPP(client, {from, agent})`. No connection is opened by default. On Saffron Reach the lead swift is `swift-0`, accepting `move` and `look`. The rest fly autonomously.

Use the existing `world.controls` for a character world. When constructing your own world, call `world.controls = attachAgentControls(world)` once after adding all characters and wildlife. The helper registers its update and disposal with the world.

```js
const controls = world.controls
let seq = controls.status('bramble').seq
function send(fields) {
  return controls.receive({
    agent: 'bramble', seq: ++seq, sentAt: Date.now(), ttlMs: 1200, ...fields
  })
}

send({ look: [.7, .2], emotion: 'curious', gesture: 'ears', say: 'Is that a carrot?' })
// A later decision can yield explicitly. Otherwise the goals expire.
setTimeout(() => send({ release: true }), 800)
```

For the caldera use Squibb's own stream.

```js
const agent = 'squibb'
const seq = world.controls.status(agent).seq + 1
world.controls.receive({agent, seq, sentAt: Date.now(), ttlMs: 1600,
  look: [-.6, .2], lure: [3, 0, 8]})
```

Squibb's local sensing can override a remote gaze. The lure lands within the game's existing bounds. Remote Bramble speech uses the silent animation track. Audio permissions stay local.

## Packet contract

Each actor has one trusted writer. Send JSON objects with an exact registered `agent` ID, a strictly increasing nonnegative safe integer `seq`, the sender's Unix time `sentAt` in milliseconds and an integer `ttlMs` between 1 and 5000. Keep clocks approximately synchronized. A future timestamp up to 250 ms ahead is clamped to receipt time. Larger skew, stale packets, bad values, unsupported channels and unknown fields reject the entire packet. `receive` returns a boolean. Sequence gaps are allowed. Preserve the sequence across reconnects, including after expiry and release.

| Field | Value | Behavior |
| --- | --- | --- |
| `look` | `[x,y]` in −1…1 | Right and up are positive. Both characters support this. |
| `move` | `[x,z]` in −1…1 | Custom drivers can accept a steering request capped at unit length. |
| `say` | 1–256 characters | Bramble starts a new line, including Speaker cues. |
| `emotion` | neutral, happy, curious, sad, angry, surprised, thinking, sleepy | Set Bramble's expression. |
| `gesture` | nod, shake, tilt, blink, ears, bounce, lookaway, wink | Trigger a local Bramble gesture. |
| `lure` | `[x,y,z]`, each within ±100 | Throw the existing lure toward that point in Squibb's world. |
| `cue` | `rustle`, `swoop` or `stomp` | Only the actor’s own cue is accepted. Local cooldowns still apply. |
| `release` | `true`, alone alongside metadata | Immediately drop pending and held goals. |

The newest value per field wins between updates. Each field expires independently. A greeting cannot prolong an old movement request. Held directions ease in and brake over the last 35% of the lifetime, up to 350 ms. Refresh them before braking begins, for example at 4 Hz with a 1 s lifetime. Movement stops at expiry. Already started lines, gestures, cues and lure flights continue locally, and expression changes remain until replaced. A suspended tab checks age before dispatching pending actions.

Inspect `controls.status(id)` for `{mode, seq, remainingMs}`. Modes are `remote` and `local`. Call `controls.release(id)` for immediate local handoff. Unbind the transport to prevent subsequent fresh packets from taking over.

## Optional XMPP input

Supply an already connected and authenticated client with the `@xmpp/client` stanza interface. The adapter opens no connection and sends no traffic. Configure the exact trusted full JID, including its resource. Keep credentials outside scene files.

```js
import { bindXMPP } from './src/engine/agent-control.js'

const unbind = bindXMPP(client, world.controls, {
  from: 'pilot@example.org/controller',
  agent: 'bramble'
})
// On disconnect or local override
function takeBack() {
  unbind()
  world.controls.release('bramble')
}
```

Use a direct chat message with one JSON packet as body text. The adapter ignores other senders, agents, group chat, XEP-0203 delayed delivery, malformed JSON and bodies over 2048 characters. Authentication, sender authorization, clock synchronization and rate limits belong to the host. Each actor should have a single sequence authority. Call `unbind()` when changing controllers. World disposal detaches listeners.

## Crowds

Use an independent scheduler or register additional actors on an attached controller. The scheduler visits up to `budget` crowd slots per update, spread across the requested cadences. Only actively directed actors receive per-frame remote updates. Keep local perception and route planning in `idle` and integrate movement, collision response and pose at the world's normal physics rate.

```js
import { AgentControls } from './src/engine/agent-control.js'

const controls = new AgentControls({ budget: 80 })
const remove = controls.register('walker-7', {
  idle(elapsed) { walker.chooseRoute(elapsed) },
  move(x, z, dt) { walker.steer(x, z, dt) },
  release(key) { if (key === 'move') walker.resumeRoute() }
}, { hz: 4, remote: true })
world.animate((_, dt) => controls.update(dt))
world.cleanup(() => controls.dispose())
// Call remove() if this walker leaves earlier.
```

Give a custom driver a synchronous `sense()` method returning JSON-safe signals. Return only data intended for the observer. Set `remote: false` for background actors. Default cadence is 4 Hz, with integer rates from 1 to 30. The default crowd budget is 128 slots per update. At 60 updates per second, 1,000 local actors at 4 Hz average about 67 slots per frame. An overloaded scheduler rotates fairly and drops excess catch-up work. Idle elapsed time is capped at one second. Held `look(x,y,dt)` and `move(x,z,dt)` steps are capped at 100 ms. A movement driver receives `move(0,0,0)` on release. `release(key)` is optional. Other driver methods receive the corresponding field value once.

For deterministic tests inject `new AgentControls({now: () => milliseconds})`. Wall-clock time governs expiry and simulation seconds passed to `update(dt)` govern steering and idle cadence. Options `maxTTL` and `skew` are milliseconds.
