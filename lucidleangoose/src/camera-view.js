// The cameras of agents, stories and installations on the person's screen:
// markers in the world (a frustum glyph where each camera is, with its owner's
// name) and one inset (picture-in-picture) at a low size and rate under the
// memory governor. Both are off in XR by default. Registry and rules:
// src/engine/cameras.js; design: docs/cameras-20261214.md.
import { Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { frustumGlyph, insetBudget, insetBytes, markerSize } from './engine/cameras.js'
import { fieldStage } from './engine/field-gpu.js'
import { floatingOrigin } from './engine/floating-origin.js'
import { sharedGovernor } from './engine/governor.js'

const COLOURS = { agent: 0xffb02e, story: 0xc58cff, installation: 0x4fd6ff, person: 0xf4f4f4, character: 0x7ee081 }

/**
 * player: the Player; cams: the camera registry; unitsPerMetre(): world units a metre.
 * Call frame() after each drawn frame and from the XR loop. dispose() removes everything.
 */
export function cameraView(player, cams, { unitsPerMetre = () => 1, parent = document.body } = {}) {
  const group = new Group()
  group.name = 'camera-markers'
  const glyphs = new Map()
  const labels = new Map()
  const v = new Vector3()
  const layer = document.createElement('div')
  layer.className = 'camera-markers'
  layer.setAttribute('aria-hidden', 'true')
  Object.assign(layer.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '4' })
  parent.append(layer)

  function glyphFor(e) {
    const key = Math.round(e.object.fov) + ':' + e.object.aspect.toFixed(2)
    let g = glyphs.get(e.id)
    if (g && g.userData.key === key) return g
    if (g) {
      g.geometry.dispose()
      g.removeFromParent()
    }
    g = new Mesh(
      frustumGlyph(e.object.fov, e.object.aspect),
      new MeshBasicMaterial({ color: COLOURS[e.owner.kind] ?? 0xffffff, fog: false }),
    )
    g.userData.key = key
    g.renderOrder = 10
    group.add(g)
    glyphs.set(e.id, g)
    return g
  }
  function labelFor(e) {
    let el = labels.get(e.id)
    if (!el) {
      el = document.createElement('span')
      Object.assign(el.style, {
        position: 'absolute',
        transform: 'translate(-50%, -130%)',
        font: '600 12px/1.2 system-ui, sans-serif',
        color: '#111',
        background: '#' + (COLOURS[e.owner.kind] ?? 0xffffff).toString(16).padStart(6, '0'),
        padding: '2px 6px',
        borderRadius: '8px',
        whiteSpace: 'nowrap',
      })
      layer.append(el)
      labels.set(e.id, el)
    }
    const text = e.owner.label + ' · ' + e.name + (e.purpose === 'look' ? '' : ' (' + e.purpose + ')')
    if (el.textContent !== text) el.textContent = text
    return el
  }

  function markers() {
    const w = player.world
    const xr = !!player.xr
    const show = !!w && cams.markers.on && (!xr || cams.markers.xr)
    if (w && group.parent !== w.scene) w.scene.add(group)
    group.visible = show
    layer.hidden = !show || xr
    const list = show ? cams.markerList() : []
    const keep = new Set(list.map((e) => e.id))
    for (const [id, g] of glyphs)
      if (!keep.has(id)) {
        g.geometry.dispose()
        g.material.dispose()
        g.removeFromParent()
        glyphs.delete(id)
      }
    for (const [id, el] of labels)
      if (!keep.has(id)) {
        el.remove()
        labels.delete(id)
      }
    if (!show) return
    const eye = player.camera.position.toArray()
    const s = unitsPerMetre()
    for (const e of list) {
      const g = glyphFor(e)
      e.object.updateMatrixWorld()
      g.position.setFromMatrixPosition(e.object.matrixWorld)
      g.quaternion.setFromRotationMatrix(e.object.matrixWorld)
      g.scale.setScalar(markerSize(g.position.toArray(), eye, s))
      if (xr) continue
      const el = labelFor(e)
      v.copy(g.position).project(player.camera)
      el.hidden = Math.abs(v.z) > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1
      if (el.hidden) continue
      el.style.left = ((v.x + 1) * innerWidth) / 2 + 'px'
      el.style.top = ((1 - v.y) * innerHeight) / 2 + 'px'
    }
  }

  // ---------- one inset: a second WebGPU stage on its own small canvas
  const box = document.createElement('figure')
  Object.assign(box.style, {
    position: 'fixed',
    right: '8px',
    bottom: '88px',
    margin: '0',
    zIndex: '5',
    background: '#000',
    border: '2px solid #ffb02e',
    borderRadius: '6px',
    overflow: 'hidden',
    pointerEvents: 'none',
  })
  box.hidden = true
  const canvas = document.createElement('canvas')
  // style.css makes every canvas fixed and full-window; this one sits in its box.
  Object.assign(canvas.style, { display: 'block', position: 'static', inset: 'auto', cursor: 'default' })
  const caption = document.createElement('figcaption')
  Object.assign(caption.style, { font: '600 11px/1.3 system-ui, sans-serif', color: '#fff', padding: '2px 6px' })
  box.append(canvas, caption)
  parent.append(box)
  const inset = { stage: null, starting: false, last: 0, world: null, origin: null, budget: null, error: null, pool: null, frames: 0 }

  function stopInset() {
    inset.stage?.dispose()
    inset.stage = null
    inset.pool?.report({ bytes: 0 })
  }
  function insets(now = performance.now()) {
    const e = cams.inset()
    if (!e) {
      box.hidden = true
      if (inset.stage) stopInset()
      inset.budget = null
      return
    }
    const gov = sharedGovernor()
    const st = gov.stats()
    const budget = (inset.budget = insetBudget({
      tier: st.tier,
      pressure: st.pressure.level,
      quality: st.pressure.quality,
      xr: !!player.xr,
      software: !!player.stage?.software,
      allowXR: false,
    }))
    if (!budget.on) {
      box.hidden = true
      if (!budget.paused) stopInset()
      return
    }
    inset.pool ??= gov.pool('camera-inset', {
      kind: 'texture',
      stats: () => ({ camera: cams.inset()?.id ?? null, frames: inset.frames, ...(inset.budget ?? {}) }),
    })
    box.hidden = false
    caption.textContent = e.owner.label + ' · ' + e.name
    if (canvas.width !== budget.width || canvas.height !== budget.height) {
      canvas.width = budget.width
      canvas.height = budget.height
      canvas.style.width = budget.width + 'px'
      canvas.style.height = budget.height + 'px'
    }
    if (!inset.stage) {
      if (inset.starting || inset.error) return
      if (!inset.pool.room(insetBytes(budget))) return
      inset.starting = true
      fieldStage(canvas, (err) => {
        inset.error = String(err?.message || err)
      })
        .then((s) => (inset.stage = s))
        .catch((err) => (inset.error = String(err?.message || err)))
        .finally(() => (inset.starting = false))
      return
    }
    if (now - inset.last < 1000 / budget.hz || inset.stage.busy) return
    inset.last = now
    const world = player.world
    if (inset.world !== world) {
      inset.world = world
      inset.origin = floatingOrigin(world.originOptions)
    }
    e.object.aspect = budget.width / budget.height
    e.object.updateProjectionMatrix()
    // The inset has its own floating origin: the person's frame keeps its own.
    // The markers are hidden in it: the inset camera sits at the apex of its own glyph.
    const saved = world.floatingOrigin
    const shown = group.visible
    world.floatingOrigin = inset.origin
    group.visible = false
    try {
      inset.stage.render(world, e.object, true)
      inset.frames++
    } catch (err) {
      inset.error = String(err?.message || err)
      stopInset()
    } finally {
      world.floatingOrigin = saved
      group.visible = shown
    }
    inset.pool.report({ bytes: insetBytes(budget) })
  }

  return {
    group,
    inset,
    frame(now) {
      if (!player.world) return
      if (cams.update()) player.stillFrame = null
      markers()
      if (!player.immersive) insets(now)
      else box.hidden = true
    },
    status() {
      return {
        markers: { ...cams.markers, shown: [...glyphs.keys()] },
        inset: {
          camera: cams.inset()?.id ?? null,
          budget: inset.budget,
          running: !!inset.stage,
          frames: inset.frames,
          error: inset.error,
        },
      }
    },
    dispose() {
      stopInset()
      for (const g of glyphs.values()) g.geometry.dispose()
      group.removeFromParent()
      layer.remove()
      box.remove()
    },
  }
}
