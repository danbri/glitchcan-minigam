// Where a character's soft body is solved: on the CPU (SoftXpbd, xpbd.js) until a WebGPU field renderer
// draws the character, then on the GPU (SoftSolverGPU, lucid/core/physics/xpbd-gpu.js) with no readback.
// The field renderer (field-gpu.js regionBatch.encode) calls program.gpuSkin.encode(encoder, shapes, device)
// for each batch it draws: the first call of a frame encodes the frame's solver step (the host poses and the
// frame time gathered by advance), then every call writes the solved points into that batch's primitive
// records (the model's skin, matched to primitives by node id). The WebGL2 stage never calls it, so there the
// CPU path stays. Design: docs/gpu-soft-physics-20261215.md, sections 4 and 5.
import { SoftSolverGPU } from '../../../../lucid/core/physics/xpbd-gpu.js'
import { SKIN } from '../../../../lucid/core/physics/soft-model.js'

/** Skin entries of a model for one compiled field program: { kind, a, b, c, d, slot, r } per matched primitive. */
export function skinEntries(model, program) {
  const slots = new Map()
  for (const g of program.groups) g.shapes.forEach((s, k) => s.id && slots.set(s.id, { slot: g.offset + k, shape: s }))
  const out = []
  for (const e of model.skin) {
    const hit = slots.get(e.shape)
    if (!hit) continue
    const want = { [SKIN.taper]: 'taper', [SKIN.membrane]: 'membrane', [SKIN.bell]: 'bell', [SKIN.sweep]: 'sweep' }[e.kind] ?? null
    const type = hit.shape.type === 'cone' ? 'taper' : hit.shape.type // a capped cone takes a taper's skin
    if (want && type !== want) throw Error('Soft skin: ' + e.shape + ' is not a ' + want)
    out.push({ kind: e.kind, a: e.a, b: e.b ?? e.a, c: e.c, d: e.d, slot: hit.slot, r: e.r })
  }
  return out
}

/**
 * cpu: the SoftXpbd that holds the host poses and steps on the CPU path. onMode(mode): called with 'gpu'
 * when the GPU takes over (the owner stops stepping cpu, and grows its bounds by the parts' reach).
 */
export function softRunner(cpu, { onMode = () => {}, gpuModel = null } = {}) {
  // gpuModel: the same description compiled for the GPU tier (finer); it starts from its rest state and
  // takes no host poses from the CPU solver (a model with kinematic points uses one model for both).
  const model = gpuModel ?? cpu.model
  const shared = model === cpu.model
  let mode = 'cpu',
    solver = null,
    device = null,
    pending = 0
  const runner = {
    get mode() {
      return mode
    },
    get solver() {
      return solver
    },
    /** The frame's time on the GPU path (the CPU path's owner steps cpu itself). */
    advance(dt) {
      if (mode === 'gpu' && dt > 0) pending = Math.min(0.1, pending + dt)
    },
    /** Give a compiled field program a GPU skin for this model. */
    attach(program) {
      const entries = skinEntries(model, program)
      program.gpuSkin = {
        entries,
        encode(encoder, shapes, dev) {
          if (dev !== device) {
            // first draw, or a new device after a loss: start from the CPU state
            solver?.destroy()
            device = dev
            solver = new SoftSolverGPU(dev, model, { initial: shared ? cpu : null })
            pending = 0
            if (mode !== 'gpu') {
              mode = 'gpu'
              onMode('gpu')
            }
          }
          if (pending > 0) {
            if (shared) solver.setHost(cpu.A, cpu.U)
            solver.step(encoder, pending)
            pending = 0
          }
          if (entries.length) solver.skin(encoder, shapes, entries)
          return entries.length > 0
        },
      }
      return entries
    },
    dispose() {
      solver?.destroy()
      solver = null
    },
  }
  return runner
}
