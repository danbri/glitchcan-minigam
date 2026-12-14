// Draw calls and triangles of one WebGPU submission, for the performance
// report and the headset menu (gpu-timing.js lines and brief).
// tagTopology(device) records each render pipeline's primitive topology;
// countDraws(encoder, counts) counts the draws of every render pass that the
// encoder begins. Indirect draws are counted, but their triangles are not
// known on the CPU. Cost: a few closures per pass and one Map lookup per draw.
// Why: skills/quest-webxr/SKILL.md ("Draw calls and triangles").

const topologies = new WeakMap()

/** Wrap createRenderPipeline(Async) so that pipelines remember their topology. Idempotent. */
export function tagTopology(device) {
  if (!device || device.__topologyTagged) return device
  const sync = device.createRenderPipeline,
    async = device.createRenderPipelineAsync
  const tag = (pipeline, desc) => {
    if (pipeline && typeof pipeline === 'object')
      topologies.set(pipeline, desc?.primitive?.topology ?? 'triangle-list')
    return pipeline
  }
  if (typeof sync === 'function')
    device.createRenderPipeline = (desc) => tag(sync.call(device, desc), desc)
  if (typeof async === 'function')
    device.createRenderPipelineAsync = (desc) => async.call(device, desc).then((p) => tag(p, desc))
  device.__topologyTagged = true
  return device
}

/** Triangles drawn by `vertices` vertices of `instances` instances with a topology. */
export function trianglesOf(topology, vertices, instances = 1) {
  const v = Math.max(0, vertices | 0),
    n = Math.max(0, instances ?? 1)
  if (topology === 'triangle-strip') return Math.max(0, v - 2) * n
  if (topology === 'triangle-list' || topology == null) return Math.floor(v / 3) * n
  return 0 // points and lines
}

export function drawCounts() {
  return { draws: 0, indirect: 0, triangles: 0, passes: 0 }
}

function countPass(pass, counts) {
  let topology = null
  const { setPipeline, draw, drawIndexed, drawIndirect, drawIndexedIndirect } = pass
  pass.setPipeline = (pipeline) => {
    topology = topologies.get(pipeline) ?? null
    return setPipeline.call(pass, pipeline)
  }
  pass.draw = (vertexCount, instanceCount = 1, ...rest) => {
    counts.draws++
    counts.triangles += trianglesOf(topology, vertexCount, instanceCount)
    return draw.call(pass, vertexCount, instanceCount, ...rest)
  }
  pass.drawIndexed = (indexCount, instanceCount = 1, ...rest) => {
    counts.draws++
    counts.triangles += trianglesOf(topology, indexCount, instanceCount)
    return drawIndexed.call(pass, indexCount, instanceCount, ...rest)
  }
  if (drawIndirect)
    pass.drawIndirect = (...args) => {
      counts.draws++
      counts.indirect++
      return drawIndirect.apply(pass, args)
    }
  if (drawIndexedIndirect)
    pass.drawIndexedIndirect = (...args) => {
      counts.draws++
      counts.indirect++
      return drawIndexedIndirect.apply(pass, args)
    }
  counts.passes++
  return pass
}

/** Count the draws of every render pass begun on this command encoder. */
export function countDraws(encoder, counts = drawCounts()) {
  const begin = encoder.beginRenderPass
  encoder.beginRenderPass = (desc) => countPass(begin.call(encoder, desc), counts)
  return counts
}
