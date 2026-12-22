// The renderer choice (WebGPU, else WebGL2, else none), the CPU bake of field programs for WebGL2, and the
// world tools' renderer report and refusal. docs/webgl2-fallback-20261215.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Texture, Vector3 } from 'three'
import { dockWater } from '../src/engine/nature.js'
import { createRendererStatus, rendererPreference, startStage } from '../src/engine/renderer-choice.js'
import { GL_MISSING } from '../src/engine/gl-stage.js'
import { bakeSurface } from '../src/engine/field-material-gl.js'
import { compileField } from '../src/engine/field-program.js'
import { worldTools } from '../src/engine/webmcp-world.js'

const gpuStage = { kind: 'webgpu', adapter: 'swiftshader', software: true }
const glStageStub = async () => ({ kind: 'webgl2', adapter: 'WebGL2 · stub', missing: GL_MISSING })

test('WebGL2 fills only the district, follows sea level and releases the surface on exit', () => {
  const layer = new Group()
  const world = { objects: new Map([['water', layer]]), preset: { sun: [1,1,0], deep: '#345154' }, time: 0 }
  assert.equal(dockWater(world), null)
  world.londonMap = { bounds: { x0: -200, x1: 400, z0: -200, z1: 100 }, scale: .1 }
  for (const globe of [null, { seaY: (x, z) => -(x*x + z*z) / 1e7 }]) {
    world.globe = globe
    const basin = dockWater(world)
    const [mesh] = layer.children
    const { position } = mesh.geometry.attributes
    assert.equal(mesh.geometry.index.count / 3, globe ? 288 : 2)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i)
      assert.ok(x >= -20 && x <= 40 && z >= -20 && z <= 10)
      assert.ok(Math.abs(position.getY(i) - (globe?.seaY(x*10, z*10) ?? 0) / 10) < 1e-6)
    }
    const sky = new Texture()
    basin.update(sky)
    assert.ok(mesh.visible)
    const slots = mesh.material.uniforms
    const image = new Texture()
    const object = new Group()
    object.scale.set(-.1, .1, .1)
    object.position.set(12, -1, 10)
    object.rotation.y = .4
    world.waterPanel = { object, map: image, width: 12, height: 6, y: 5, z: 1, reverse: true }
    basin.update(sky)
    assert.equal(slots.panel.value, image)
    const corner = new Vector3(6, 8, 1).applyMatrix4(object.matrixWorld).applyMatrix4(slots.toPanel.value)
    assert.ok(corner.length() < 1e-6, 'the reflected top left tracks the rotated and mirrored panel')
    delete world.waterPanel
    basin.update(null)
    assert.equal(slots.panel.value, null)
    assert.equal(mesh.visible, false)
    let released = 0
    for (const item of [mesh.geometry, mesh.material, slots.mapNoise.value, image, sky])
      item.addEventListener('dispose', () => released++)
    basin.dispose()
    assert.equal(layer.children.length, 0)
    assert.equal(released, 3)
  }
})

test('rendererPreference reads ?renderer= from the query or the route hash', () => {
  assert.equal(rendererPreference('', ''), 'auto')
  assert.equal(rendererPreference('?renderer=webgl2', ''), 'webgl2')
  assert.equal(rendererPreference('', '#london?renderer=webgpu'), 'webgpu')
  assert.equal(rendererPreference('?renderer=vulkan', ''), 'auto')
})

test('startStage: WebGPU when it starts; WebGL2 with the reason when it does not; none when neither does', async () => {
  const status = createRendererStatus()
  assert.equal(status.state.active, 'none')
  assert.equal(await startStage({ status, webgpu: async () => gpuStage, webgl2: glStageStub }), gpuStage)
  assert.equal(status.state.active, 'webgpu')
  assert.equal(status.state.software, true)

  for (const [failure, pattern] of [
    [Error('This scene requires WebGPU.'), /requires WebGPU/],
    [Error('No WebGPU adapter available.'), /No WebGPU adapter/],
    [new DOMException('Simulated requestDevice failure', 'OperationError'), /requestDevice failure/],
  ]) {
    const s = createRendererStatus()
    const lines = []
    const stage = await startStage({
      status: s,
      log: (l) => lines.push(l),
      webgpu: async () => {
        throw failure
      },
      webgl2: glStageStub,
    })
    assert.equal(stage.kind, 'webgl2')
    assert.equal(s.state.active, 'webgl2')
    assert.equal(s.state.fallback, true)
    assert.match(s.state.reason, pattern)
    assert.ok(s.state.missing.length > 0)
    assert.match(lines[0], /renderer: WebGL2 \(lossy\)/)
  }

  const none = createRendererStatus()
  await assert.rejects(
    startStage({
      status: none,
      log: null,
      webgpu: async () => {
        throw Error('No WebGPU adapter available.')
      },
      webgl2: async () => {
        throw Error('no context')
      },
    }),
    /No renderer could start/,
  )
  assert.equal(none.state.active, 'none')
  assert.equal(none.state.failed, true)
  assert.match(none.state.reason, /adapter.*WebGL2 did not start: no context/)

  const forced = createRendererStatus()
  let tried = false
  await startStage({ status: forced, log: null, prefer: 'webgl2', webgpu: async () => ((tried = true), gpuStage), webgl2: glStageStub })
  assert.equal(tried, false)
  assert.equal(forced.state.active, 'webgl2')
  assert.equal(forced.state.fallback, false)

  // A repeated device loss (player.js) moves to WebGL2 with its own reason.
  const repeated = createRendererStatus()
  await startStage({ status: repeated, log: null, prefer: 'webgl2', why: 'WebGPU device lost twice within a minute (unknown)', webgpu: async () => gpuStage, webgl2: glStageStub })
  assert.match(repeated.state.reason, /lost twice/)
  assert.equal(repeated.state.fallback, true)

  const strict = createRendererStatus()
  await assert.rejects(
    startStage({ status: strict, log: null, prefer: 'webgpu', webgpu: async () => { throw Error('lost') }, webgl2: glStageStub }),
    /lost/,
  )
  assert.equal(strict.state.active, 'none')
  // The snapshot is a copy: a tool cannot change the status.
  const snap = forced.snapshot()
  snap.active = 'webgpu'
  assert.equal(forced.state.active, 'webgl2')
})

test('WebGL2 bakes the full sweep paint ramp through the rounded caps', () => {
  const program = compileField({
    fieldVersion: 1, root: {
      type: 'sweep',
      params: { start: [-1,0,0], control: [0,0,0], end: [1,0,0], radii: [.2,.2,.2] },
      material: { color: [1,0,0], endColor: [0,0,1] },
    },
  })
  const g = bakeSurface(program, 24)
  const pos = g.getAttribute('position'), col = g.getAttribute('fPaint')
  let tips = 0
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), t = Math.max(0, Math.min(1, .5 + .5 * x))
    if (x > 1) tips++
    assert.ok(Math.abs(col.getZ(i) - t) < 1e-6 && Math.abs(col.getX(i) - (1 - t)) < 1e-6)
  }
  assert.ok(tips > 0)
  g.dispose()
})

test('A field program (no triangles) bakes to a closed, coloured mesh for WebGL2', () => {
  const program = compileField({
    fieldVersion: 1,
    root: {
      type: 'union',
      children: [
        { type: 'sphere', params: { r: 0.5 }, transform: { translate: [-0.8, 0, 0] }, material: { color: [0.8, 0.5, 0.2] } },
        { type: 'sphere', params: { r: 0.4 }, transform: { translate: [0.8, 0, 0] }, material: { color: [0.2, 0.6, 0.9] } },
      ],
    },
  })
  const g = bakeSurface(program, 24)
  assert.ok(g, 'a mesh')
  const n = g.getAttribute('position').count
  assert.ok(n > 200, 'vertices: ' + n)
  assert.ok(g.index.count >= n, 'triangles')
  const pos = g.getAttribute('position'),
    col = g.getAttribute('color')
  for (let i = 0; i < n; i += 37) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const left = x < 0
    const r = Math.hypot(x - (left ? -0.8 : 0.8), y, z)
    assert.ok(Math.abs(r - (left ? 0.5 : 0.4)) < 0.08, 'on the surface: ' + r)
    // Colour from the nearest region (linear values, as the field's material).
    assert.ok(left ? col.getX(i) > col.getZ(i) : col.getZ(i) > col.getX(i))
  }
})

test('World tools report the renderer and refuse to open a world at once when no renderer started', async () => {
  const status = createRendererStatus()
  const host = {
    player: null,
    worlds: [{ id: 'london', name: 'Docklands', place: 'London' }],
    current: () => null,
    navigate() {
      throw Error('must not navigate')
    },
    renderer: () => status.snapshot(),
    loadTimeoutMs: 60000,
  }
  const api = worldTools(host)
  status.set('webgl2', { reason: 'WebGPU did not start: No WebGPU adapter available.', fallback: true, missing: GL_MISSING })
  const list = await api.call('list_worlds')
  assert.equal(list.renderer.active, 'webgl2')
  assert.equal(list.renderer.missing.length, GL_MISSING.length)
  const view = await api.call('get_view')
  assert.equal(view.renderer.active, 'webgl2')
  status.set('none', { reason: 'WebGPU did not start; WebGL2 did not start', failed: true })
  const started = Date.now()
  await assert.rejects(api.call('go_to', { world: 'london' }), /^Error: renderer-unavailable/)
  assert.ok(Date.now() - started < 1000, 'refused at once, not after the load timeout')
})
