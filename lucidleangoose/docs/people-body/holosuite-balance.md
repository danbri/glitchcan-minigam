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
