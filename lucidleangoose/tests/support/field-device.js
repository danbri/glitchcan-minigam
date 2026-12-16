import { Matrix4, PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import { regionBatch } from '../../src/engine/field-gpu.js'

export function fieldEye(position, target = [0, 0, 0], fov = 38.5) {
  const camera = new PerspectiveCamera(fov, 16 / 9, 0.08, 520)
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.position.fromArray(position)
  camera.lookAt(...target)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const clip = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const state = new Float32Array(36)
  clip.toArray(state)
  camera.position.toArray(state, 16)
  state[33] = 0.0005
  return { clip, state }
}

// Recreate WebGPU typed array subrange rules and keep a persistent mirror
// of the received field data. This measures queue traffic, not GPU time.
export function fieldDevice(program, fieldMode, flipped = false) {
  const buffers = {}
  const noop = () => {}
  const pipe = { getBindGroupLayout: noop }
  const counters = {
    regionOffset: 0,
    boxOffset: 0,
    workgroups: 0,
    camera: 0,
    shapes: 0,
    regions: 0,
    writes: 0,
    dispatches: 0,
    draws: 0,
    count: 0,
  }
  const traffic = { ...counters }
  const rest = { data: null, bytes: 0, writes: 0 }
  const device = {
    createBuffer({ size, label }) {
      const key = {
        'Field actor camera': 'camera',
        'Lucid field parameters': 'shapes',
        'Local Boolean operations': 'regions',
        'Computed ray intervals': 'intervals',
      }[label]
      // the rest frames (field-rest.js) are the compile's rest pose, not a record of the pose now: kept apart
      if (label === 'Field rest frames') {
        rest.data = new Float32Array(size / 4)
        return { key: null, data: rest.data, destroy: noop }
      }
      buffers[key] = new Float32Array(size / 4)
      return {
        key,
        destroy: () => {
          delete buffers[key]
        },
      }
    },
    createBindGroup: ({ entries }) => entries,
    queue: {
      writeBuffer({ key, data: own }, offset, data, start = 0, n = data.length - start) {
        if (own) {
          rest.bytes += n * 4
          rest.writes++
          return own.set(data.subarray(start, start + n), offset / 4)
        }
        buffers[key].set(data.subarray(start, start + n), offset / 4)
        traffic[key] += n * 4
        traffic.writes++
      },
    },
  }
  const pass = {
    setPipeline: noop,
    setBindGroup(index, bindings) {
      this.bindings = bindings
    },
    dispatchWorkgroups(n) {
      traffic.dispatches++
      traffic.workgroups += n
      for (const { binding, resource } of this.bindings) {
        if (binding === 2) traffic.regionOffset = resource.offset ?? 0
        if (binding === 4) traffic.boxOffset = resource.offset ?? 0
      }
    },
    end: noop,
    draw(verts, n) {
      traffic.draws++
      traffic.count = n
    },
  }
  const encoder = { beginComputePass: () => pass }
  const gpu = { device, fieldDraw: () => pipe, compute: pipe, fieldMode }
  const batch = regionBatch(gpu, program, flipped)
  return {
    buffers,
    traffic,
    rest,
    render({ state, clip }, perRegion = true) {
      Object.assign(traffic, counters)
      rest.bytes = rest.writes = 0
      batch.encode(encoder, state, clip, null, 0, perRegion)
      batch.draw(pass)
      return traffic
    },
    dispose: batch.dispose,
  }
}
