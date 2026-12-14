// node tests/field-work.mjs
// Squibb's production field compiler and stereo upload path against a recording
// WebGPU queue, excluding rasterization. One real simulation per animated pair.
import { World } from '../src/engine/index.js'
import { dragon } from '../src/worlds/dragon.js'
import { fieldDevice, fieldEye } from './support/field-device.js'

globalThis.GPUBufferUsage ??= { UNIFORM: 1, STORAGE: 2, COPY_DST: 4 }
const eyes = [-0.032, 0.032].map((dx) => fieldEye([5.6 + dx, 4.55, 16.7], [0, 3.22, 1.35]))
const world = new World()
dragon(world)
const p = world.dragon.anatomy.program
const frames = 240
console.log(p.count, 'operands,', p.groups.length, 'regions,', frames, 'pairs per trial')
for (const mode of ['portable', 'standard']) {
  const renderer = fieldDevice(p, mode)
  const scenarios = {
    idle: () => p.update(),
    eyes: (i) => p.update({ eyeColor: [1, i % 2 ? 0.31 : 0.33, 0.02] }),
    jaw: (i) => p.update({ jaw: (i % 90) / 90 }),
    living: () => world.step(1 / 60),
  }
  for (const [scene, step] of Object.entries(scenarios)) {
    const timings = []
    let bytes = 0,
      right = 0,
      writes = 0,
      workgroups = 0,
      dispatches = 0
    for (let i = -120; i < frames; i++) {
      const t = performance.now()
      step(i)
      for (const eye of eyes) {
        const work = renderer.render(eye)
        if (i < 0) continue
        bytes += work.shapes + work.regions
        if (eye === eyes[1]) right += work.shapes + work.regions
        writes += work.writes
        dispatches += work.dispatches
        workgroups += work.workgroups
      }
      if (i >= 0) timings.push(performance.now() - t)
    }
    timings.sort((a, b) => a - b)
    console.log(mode, scene, {
      medianCpuMs: +timings[frames / 2].toFixed(3),
      fieldBytes: Math.round(bytes / frames),
      rightFieldBytes: Math.round(right / frames),
      writesInclCamera: +(writes / frames).toFixed(2),
      dispatches: dispatches / frames,
      workgroups: workgroups / frames,
    })
  }
  renderer.dispose()
}
world.dispose()
