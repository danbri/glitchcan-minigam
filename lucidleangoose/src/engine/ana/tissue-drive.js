// The motor stores 36 proximal paths per side, then 35 tendons per hand,
// then four shoulder girdle paths per side. See rummage/paths.mjs and
// d3/hand.rs. Each muscle belly contributes once, on its own side.
// Equal means are a regional estimate until the field labels individual
// fascicles. Tendon-only regions and the unmodelled intrinsic foot stay passive.
import { muscleCount } from './anatomy-gpu.js'
import hands from './hand-table.json' with { type: 'json' }

const proximal = {
  neck: [34,35], shoulder: [0,1,2,3,4,5], chest: [6],
  'upper back': [31], 'broad back': [7], abdomen: [30,32,33],
  'upper arm front': [8,9,10], 'upper arm back': [11,12],
  seat: [14,15], 'thigh front': [13,17,18,19,20], 'thigh inner': [16],
  'thigh back': [21,22,23], calf: [24,25,26,28,29], shin: [27],
}
const girdle = { 'upper back': [0,3], chest: [1,2] }
const intrinsic = new Set([3,4,8,9,13,14,18,19,21,22,23,24,34])
export function pathGroups(groups) {
  const count = hands.pulls.length
  if (count !== 35 || muscleCount !== 72 + 2*count + 8) throw Error('Review tissue path order')
  return groups.flatMap(name => [0,1].map(side => {
    if (name === 'hand' || name === 'forearm') {
      return hands.pulls.flatMap((_,i) => intrinsic.has(i) === (name === 'hand') ? [72 + side*count + i] : [])
    }
    if (name === 'foot' || name.startsWith('sinew ')) return []
    if (!Object.hasOwn(proximal, name)) throw Error('Unknown tissue group ' + name)
    return proximal[name].map(i => i + 36*side)
      .concat((girdle[name] ?? []).map(i => i + 72 + 2*count + 4*side))
  }))
}

// Keep both sides of each region consecutive in the appended bulk lanes.
export const trunkGroups=['chest','abdomen']
export const trunkChannels=pathGroups(trunkGroups).flat()

// Reference only. The actor reads the last committed pose directly on GPU.
export function workOf(groups, activation) {
  if (activation.length !== muscleCount) throw Error('Expected the complete path activation vector')
  return Float32Array.from(pathGroups(groups), paths => paths.length ?
    paths.reduce((sum,i) => sum + Math.max(0, Math.min(1, activation[i])), 0) / paths.length : 0)
}

// One activation snapshot per actor feeds the wave and bulk passes.
// Both consumers must agree on the order stored in the tissue asset.
export function tissueDrive(device, copyActivation) {
  let key, ready, input, output, bulk, dispatch, closed = false
  async function prepare(groups) {
    const map = pathGroups(groups)
    const lanes = map.concat(trunkChannels.map(i=>[i]))
    const cases = lanes.map((paths, i) => {
      const terms = paths.map(j => 'clamp(act[' + j + '],0.,1.)')
      const value = terms.length ? '(' + terms.join('+') + ')/' + terms.length + '.' : '0.'
      return 'case ' + i + 'u: { work[i] = ' + value + '; }'
    })
    const code = `
      @group(0) @binding(0) var<storage,read> act:array<f32>;
      @group(0) @binding(1) var<storage,read_write> work:array<f32>;
      @compute @workgroup_size(64) fn regions(@builtin(global_invocation_id) id:vec3u) {
        let i = id.x;
        switch i { ${cases.join('\n')} default: {} }
      }`
    const label = 'Ana · tissue recruitment'
    const pipeline = await device.createComputePipelineAsync({
      label, layout: 'auto', compute: { module: device.createShaderModule({ label, code }), entryPoint: 'regions' },
    })
    if (closed) throw Error('Tissue drive closed')
    const U = GPUBufferUsage
    input = device.createBuffer({ label, size: 4*muscleCount, usage: U.STORAGE | U.COPY_DST })
    // Preserve the compact region table for the wave shader. The bulk
    // solver additionally takes individual paths from the same tick.
    bulk = device.createBuffer({ label, size: 4*lanes.length, usage: U.STORAGE | U.COPY_SRC })
    output = device.createBuffer({ label, size: 4*map.length, usage: U.STORAGE | U.COPY_SRC | U.COPY_DST })
    const bind = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [input,bulk].map((buffer,binding) => ({ binding, resource: { buffer } })),
    })
    dispatch = () => {
      const cmd = device.createCommandEncoder({ label })
      copyActivation(cmd, input)
      const pass = cmd.beginComputePass({ label })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, bind)
      pass.dispatchWorkgroups(Math.ceil(lanes.length / 64))
      pass.end()
      cmd.copyBufferToBuffer(bulk,0,output,0,output.size)
      device.queue.submit([cmd.finish()])
    }
    dispatch()
    return output
  }
  return {
    get bulk() { return bulk },
    bind(groups) {
      const order = JSON.stringify(groups)
      if (ready && key !== order) throw Error('Mismatched tissue group order')
      key = order
      return ready ??= prepare(groups)
    },
    update() { dispatch?.() },
    close() { closed = true; dispatch = null; input?.destroy(); output?.destroy(); bulk?.destroy() },
  }
}
