# Holosuite balance lab

[Open the latest policy paused with gauges](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?lab=1&levels=1&paused=1).
Use the PPO menu to pin a round for comparison. Only rounds listed in the current [weight catalogue](../../../ana-preview/holosuite/weights/index.json) are available.
On a phone use **Body → Spirit levels**. The four bars measure roll in world space. Positive means the right side is higher. They saturate at 30° for display. The numbers continue beyond that. Pitch is positive forward, and knee bends are right then left. Head angles come from its own axes. The other roll readings use pairs of joint centres. Shoulder pitch uses the chest frame.

## Connect to the running tab

Use a WebMCP-capable browser with an assistant connected to that tab. Keep the page visible for control. The Body panel reports tool registration. A registration alone cannot connect a remote assistant. The app opens no network listener. The tools act on the local trial only. They cannot edit weights, set joint targets or start training.

| Tool | Input | Reading or effect |
| --- | --- | --- |
| `holosuite_balance` | `{}` | Loaded round, tick, settings, tilt, support, velocity and peaks |
| `holosuite_stance` | `{"samples":5}` | Last 1–60 displayed frames. Sole centres, right load fraction, knee bends, pitch, calf and splenius activations and PPO terms |
| `holosuite_muscles` | `{"match":"soleus"}` or `{"limit":150}` | IDs, CTRNN excitation, integrated activation and solver tension |
| `holosuite_joints` | `{"match":"knee"}` | Angles, rates and five filtered network inputs. Omit the filter for all 82 axes |
| `holosuite_trace` | `{"samples":30,"id":12}` | Up to 60 recent displayed frames and optional muscle history. Restart clears it |
| `holosuite_trial` | `{"action":"step","ticks":12}` | Advance 1–48 ticks and pause. Other actions are play, pause and restart. Restart clears props |

With `?lab=1`, the same tools are available in the laptop's DevTools console even without a WebMCP host. Run the following in the Holosuite tab.

```js
const read = async (name, args = {}) => {
  const reply = await window.holosuite.call('holosuite_' + name, args)
  if (reply.isError) throw Error(reply.content[0].text)
  return reply.structuredContent
}
async function opening(limp = false, cues = {}) {
  await read('trial', { action: 'restart', limp, cues, strengthPercent: 100 })
  const frames = []
  for (const ticks of [1, 11, 24, 24, 36]) {
    const state = await read('trial', { action: 'step', ticks })
    const { muscles } = await read('muscles', { limit: 150 })
    const { joints } = await read('joints', { match: 'knee' })
    const { frames: [feedback] } = await read('stance')
    frames.push({ state, muscles, joints, feedback })
  }
  return frames
}
const baseline = await opening()
const passive = await opening(true)
const cued = await opening(false, { stand: 1, steady: 1, brace: 0.5 })
await read('trial', { action: 'restart', limp: false, cues: {} })
```

Use Balance on flat ground with zero wind and boot load. Cues replace the entire high-level input mix. They persist until cleared or the motion changes. A cue is a network input with no guarantee of a learned response. Changing strength affects all active muscles. Relax leaves passive tissues and contacts in place.

## Interpret the opening

At Ana's reference scale 12 ticks are 50 ms. The initial pose has no measured forces. A displayed sample is the last completed tick of that frame. Several ticks can pass between frames. The joint sensors are normalized and filtered before integration, while the reported angles and velocities are the resulting physical state. Tension is in solver units and can include passive contributions.

The Balance tool weights **all** ground contacts by normal impulse and reports mass centre minus pressure centre. The Stance tool uses **only the feet** and gives the opposite sign in `pressureMinusComXZ`. Positive X means foot pressure is ahead of the mass centre. Each unloaded sole has a null centre. Pairs are right then left. The tool reads sampled frames, so use explicit steps for comparisons. PPO reads every completed transition.

## Quiet standing feedback

The [same function](../../src/engine/ana/stance-feedback.js) scores the physical result in PPO and the lab. In other movements the tool gives a hypothetical quiet-stance reading. It never controls the body. The assumptions below are tunable training hypotheses.

- Pressure favours roughly shared loads and a plantar centre near the estimated capture point. This is the horizontal mass centre plus velocity times the square root of height divided by gravity. A forward pressure shift can brake forward drift but worsen backward drift.
- Bend favours 5–14° on both knees. A locked knee or a deep squat reduces the score. Head favours level pitch. All three terms fade with loss of foot support, extra support elsewhere or low mass centre.
- Calf cost increases when pressure leads the capture point while the body drifts backward. It uses the mean activation of both gastrocnemius heads and soleus on each side. Neck cost increases when splenius capitis is active with the head tilted back beyond 8°. These costs fade from 300 to 600 ms. There is no fixed muscle target.
- The bonus rate is 0.22 × pressure + 0.14 × bend + 0.10 × head − 0.06 × calf cost − 0.05 × neck cost. Training multiplies this rate by the body's step duration alongside existing stability, effort and impact terms. Paired controls receive identical scoring. Neither a high bonus nor delayed floor contact counts as a completed stand.

Held-out comparisons report mean terms over the opening and full windows (about 0.3 and 1.4 seconds). In these terms `head` means pitch quality. The outer `head` field still measures peak head contact. Compare policies within a single assessment because scores before this curriculum omit the additional terms.

## Check a release against the recorder

Run `node scripts/holosuite-stance.mjs` in `lucidleangoose` with Playwright and Chromium installed. Set `CHROMIUM` to the executable path if needed. The first optional argument is a build directory such as `dist/holosuite`. The second is a round in that build's menu.

The check loads the latest shipped policy by default. It compares the dressed app's lab calls with an independent deterministic training replay every 50 ms across the opening, including the fade of the recruitment costs. Each output line contains one measured frame. It uses software WebGPU and writes no weights. Run this separately from training when investigating disagreements between Holosuite and the recorder.

## Does Ana use head feedback?

Run `node scripts/ana-head-feedback.mjs` from `lucidleangoose` for the latest downloaded policy or pass a round from the menu. This runs the reference body on level ground in Chromium software WebGPU. It verifies the policy digest, starts a fresh body for every condition, and writes one JSON line per 50 ms of simulated time through 600 ms. It leaves the checkpoint, training and viewer unchanged.

| Condition | Change from the intact policy |
| --- | --- |
| `vision` | Disconnect the four visual inputs from all 120 central cells |
| `headGravity` | Disconnect three components of gravity in the head frame |
| `headMotion` | Disconnect head angular velocity, linear velocity and specific force |
| `neck` | Disconnect five signals on each of the three neck axes |
| `allFour` | Disconnect the above 31 signals together |
| `scmSilent` | Silence only the two sternocleidomastoid paths |
| `spleniusSilent` | Silence only the two splenius capitis paths |
| `neckSilent` | Silence excitation of bilateral sternocleidomastoid and splenius capitis |
| `silent` | Silence excitation of all 150 muscles |

The intact trace includes filtered sensor readings from the last decision, then integrated activation and solver tension for selected paths. `peakDelta` is the largest absolute change in integrated activation across all muscles versus the intact trial at the same time. Multiply by 100 for percentage points. Hip height is in metres, forward mass-centre speed in m/s and angles in degrees. Negative pitch means backward. Passive forces remain. These are closed-loop comparisons, so later changes include downstream mechanical effects. The controller can still use other signals, including pelvis orientation and local muscle feedback.

The head camera samples the procedural floor, sky and props at 16 × 12. Each horizontal half contributes object salience and pooled contrast. The two halves share a viewpoint. Pooling discards explicit vertical position and horizon slope. The Vision L/R readout in the room shows only object salience. A blank room can have zero salience and changing contrast. Check all four values before concluding the camera is idle.

### Reference opening on rounds 912 and 944

Measured on level ground with no cues, props or pushes. At 250 ms the largest activation change across 150 muscles when all four input groups were disconnected was 0.63 percentage points on round 912 and 0.67 on round 944. The vision-only change was 0.24 points on each. This measures sensitivity in one scenario. It cannot establish sensory usefulness under a shove or in a visually rich environment.

World angles at 600 ms, in degrees, follow the Holosuite spirit levels. These are head orientations relative to gravity, distinct from joint angles relative to the chest.

| Active paths silenced | 912 pitch | 912 roll | 944 pitch | 944 roll |
| --- | ---: | ---: | ---: | ---: |
| None | −76.1 | −37.4 | −86.5 | −36.2 |
| Sternocleidomastoid pair | −64.9 | −0.3 | −73.6 | +4.5 |
| Splenius capitis pair | +12.6 | −38.1 | −0.7 | −34.9 |
| Both pairs | +7.2 | +4.6 | +0.5 | +5.2 |

On round 944 the right and left sternocleidomastoid activations were 14.8% and 10.0% at 600 ms. The [stance reward](../../src/engine/ana/stance-feedback.js) directly scores head pitch only. The active model's neutral flexion moment arms for paths 34/70 and 35/71 are about +17.3 and −64.7 mm. Multiplying by their nominal 240 and 310 N capacities gives about +4.1 and −20.1 N·m per side before force-length, velocity or activation effects. These values describe the model, not human reference measurements. Check the attachment geometry and missing contributors before using a reward change to compensate for this leverage difference.

## Can feedback beat the same effort played back?

A relaxed body can show how much support muscle tension supplies. A higher hip alone cannot distinguish a controller correcting a fall from a braced body tipping over. Run `node scripts/ana-balance-controls.mjs` in `lucidleangoose` to compare the latest locally published policy with two controls. Supply a round from the menu as the optional argument. This offline test uses Chromium software WebGPU. It never saves training state or changes Holosuite.

Each two-second run starts from the same reference body and flat floor. After 200 ms of quiet stance, apply a 5 N·s chest impulse over 100 ms, forward, backward, right or left. The policy gets no advance cue. Each group also includes an undisturbed trial.

- **Live** lets all 150 muscle excitations follow the CTRNN throughout.
- **Replay** supplies the exact tick-by-tick excitation sequence recorded in the live undisturbed trial. It preserves the timing of muscle commands while removing the response to the shove.
- **Held** keeps the last pre-shove excitation of each muscle constant. It tests how far sustained bracing alone can go.

All three retain activation delays, force-length and force-velocity effects, passive tissues, contact and gravity. Equal commands can therefore produce different forces. The check verifies the applied impulses, identical pre-shove observations, the control commands on every tick and exact reproduction of the undisturbed trajectory by replay.

Only the 1.7 seconds after the impulse count. `hold` is the longest uninterrupted period that meets the existing foot support, height, uprightness, movement and contact criteria. `standing` requires a continuous second through the finish. `quality` averages the continuous balance score. `grounded` is time since reset at the first low, floor-supported state after the impulse. An absent grounding event is insufficient evidence of standing. Compare each push with its matched replay. A useful controller should also improve across varied directions, timings and body parameters.

### First matched push results

Mean longest continuous hold **after** the push, across four directions. The undisturbed runs are excluded. The [individual trials](balance-controls.jsonl) include both quiet and pushed results from software WebGPU.

| Policy | Live | Replay | Held |
| --- | ---: | ---: | ---: |
| 980 | 224 ms | 223 ms | 233 ms |
| 1008 | 176 ms | 176 ms | 152 ms |

On 1008, live and replay hold durations matched for every direction. On 980, live gained one 240 Hz tick on the forward push and matched replay in the other three directions. Mean continuous quality differed by less than 0.0002 for each policy versus replay. Every live trial reached the floor within two seconds, including both quiet trials. These comparisons give little evidence of effective correction for this particular set of disturbances. The 1.4-second assessment can end before a falling body reaches the floor.
