# Holosuite balance lab

[Open the latest policy paused with gauges](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?lab=1&levels=1&paused=1).
Use the PPO menu or add `&ppo=624` to pin a round for a comparison.
On a phone use **Body → Spirit levels**. The four bars measure roll in world space. Positive means the right side is higher. They saturate at 30° for display. The numbers continue beyond that. Pitch is positive forward, and knee bends are right then left. Head angles come from its own axes. The other roll readings use pairs of joint centres. Shoulder pitch uses the chest frame.

## Connect to the running tab

Use a WebMCP-capable browser with an assistant connected to that tab. Keep the page visible for control. The Body panel reports tool registration. A registration alone cannot connect a remote assistant. The app opens no network listener. The tools act on the local trial only. They cannot edit weights, set joint targets or start training.

| Tool | Input | Reading or effect |
| --- | --- | --- |
| `holosuite_balance` | `{}` | Loaded round, tick, settings, tilt, support, velocity and peaks |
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
    frames.push({ state, muscles, joints })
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

The support centre weights ground contacts by normal impulse. Its horizontal offset from the centre of mass is a diagnostic, not a stability criterion. It is absent in flight. Check the sign of forward velocity, knee extension, head and pelvis pitch, load sharing and muscle recruitment together. A moving recovery may need substantial separation. Compare matched early trajectories before changing PPO rewards.
