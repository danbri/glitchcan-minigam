import { Group, Vector3 } from 'three'
import { DriftCells, driftCell, DRIFT_CELL_SIZE as CS } from '../engine/drift-cells.js'
import { addDriftTraffic } from './drift-traffic.js'

// Drift's tangent coordinates: metres east/up/south relative to the city.
// A transfer follows the seaward side of the industrial arm. No second scene,
// crossfade or teleport. The two resident windows are completely disjoint.
function site(i, j, altitude, eye, aim) {
  const c = driftCell(i, j)
  const x = (i + 0.5) * CS + c.offx,
    z = (j + 0.5) * CS + c.offz
  return { id: c.id, x, z, altitude, camera: [x + eye[0], eye[1], z + eye[2]], target: [x, aim, z] }
}
const ports = [site(130, -141, 25, [8, 32, -97], 25), site(74, -94, 39, [-64, 53, -89], 38)]
const duration = 9
const ease = (x) => x * x * (3 - 2 * x)
export function drift(world, sun, viewpoint) {
  const start = Number(viewpoint === 'refinery')
  const cells = new DriftCells()
  // Keep unusually tall edits in frame on approach and after a reload.
  function arrival(index) {
    const p = ports[index]
    const extra = Math.max(0, (cells.edits.get(p.id)?.height ?? 0) - (index ? 80 : 51))
    const camera = [...p.camera],
      target = [...p.target]
    camera[1] += extra * 0.52
    target[1] += extra * 0.54
    camera[2] -= extra * 1.28
    return { ...p, camera, target }
  }
  const view = {
    ...arrival(start),
    min: 24,
    max: 315,
    near: 0.2,
    far: 1600,
    fov: 51,
    portraitZoom: 16,
    ground: 3.5,
  }
  cells.update(view.camera[0], view.camera[2])
  const layer = world.add('driftDistrict', new Group(), null, 'Drift buildings & quays')
  const traffic = addDriftTraffic(world, ports[start])
  const selected = ports.map((p) => p.id)
  const origin = new Vector3(),
    focus = new Vector3(),
    to = new Vector3()
  let editing = false,
    trace = false,
    queued,
    trip,
    elapsed = 0,
    reframe = false
  function changed() {
    world.revision++
    api.onchange?.()
  }
  function cancelPick() {
    api.pickRequest = queued = null
  }
  const api = (world.drift = {
    layer,
    cells,
    traffic,
    stop: start,
    progress: 0,
    get flying() {
      return !!trip
    },
    get selected() {
      return cells.cells.get(selected[this.stop])
    },
    get trace() {
      return trace
    },
    set trace(enabled) {
      trace = !!enabled
      changed()
    },
    get editing() {
      return editing
    },
    set editing(value) {
      editing = !!value && !trip
      if (!editing) cancelPick()
      changed()
    },
    select(x, z, req) {
      if (!editing || (req && req !== queued)) return false
      const c = cells.cells.get('drift/' + x + '/' + z)
      if (!c?.editable) return false
      selected[this.stop] = c.id
      changed()
      return true
    },
    setHeight(height) {
      if (trip || !this.selected || this.selected.h === height) return
      cells.edit(this.selected.id, { height })
      reframe = this.selected.id === ports[this.stop].id
      changed()
    },
    resetHeight() {
      if (trip || !this.selected) return
      cells.reset(this.selected.id)
      reframe = this.selected.id === ports[this.stop].id
      changed()
    },
    attach(canvas) {
      // Retain OrbitControls for drag/pinch. Only an unmoved single pointer
      // asks the next main pass for the exact building under the finger.
      let tap
      const controller = new AbortController()
      const on = (kind, listener) =>
        canvas.addEventListener(kind, listener, { signal: controller.signal })
      on('pointerdown', (e) => {
        tap = editing && !canvas.closest?.('.clear-view') && e.isPrimary && e.button === 0 ? e : null
      })
      on('pointermove', (e) => {
        if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 6) tap = null
      })
      on('pointercancel', () => {
        tap = null
      })
      on('pointerup', (e) => {
        if (tap?.pointerId !== e.pointerId || !editing || !layer.visible) return
        tap = null
        const r = canvas.getBoundingClientRect()
        queued = api.pickRequest = {
          x: (e.clientX - r.left) / r.width,
          y: (e.clientY - r.top) / r.height,
        }
        changed()
      })
      world.cleanup(() => {
        controller.abort()
        cancelPick()
      })
    },
    fly() {
      if (trip) return false
      editing = false
      cancelPick()
      trip = arrival(1 - this.stop)
      this.progress = elapsed = 0
      changed()
      return true
    },
    reset() {
      trip = null
      cancelPick()
      this.progress = 0
      reframe = false
      Object.assign(view, arrival(this.stop))
      traffic.root.visible = true
      traffic.move(ports[this.stop])
      cells.update(view.camera[0], view.camera[2])
      changed()
    },
    update(camera, controls, dt) {
      if (reframe) {
        const next = arrival(this.stop)
        // Apply only the difference in fit, preserving any user's orbit.
        const delta = next.target[1] - view.target[1]
        controls.target.y += delta
        camera.position.y += delta
        const offset = to.subVectors(camera.position, controls.target)
        const distance = Math.max(view.min, offset.length() + view.camera[2] - next.camera[2])
        camera.position.copy(controls.target).add(offset.setLength(distance))
        Object.assign(view, next)
        reframe = false
      }
      if (trip) {
        if (elapsed === 0) {
          origin.copy(camera.position)
          focus.copy(controls.target)
        }
        elapsed += dt
        const u = (this.progress = Math.min(1, elapsed / duration))
        const s = ease(u),
          arc = Math.sin(Math.PI * u)
        camera.position.lerpVectors(origin, to.fromArray(trip.camera), s)
        camera.position.y += arc * 114
        camera.position.x -= arc * 26
        controls.target.lerpVectors(focus, to.fromArray(trip.target), s)
        controls.target.y += arc * 12
        controls.target.x += arc * 61
        controls.target.z += arc * 21
        // Refit the same two demonstration actors only while out of sight.
        traffic.root.visible = u < 0.16 || u > 0.84
        if (u > 0.5) traffic.move(trip)
        if (u === 1) {
          this.stop = 1 - this.stop
          Object.assign(view, trip)
          camera.position.fromArray(trip.camera)
          controls.target.fromArray(trip.target)
          trip = null
        }
      }
      const p = camera.position
      cells.update(p.x, p.z)
      if (!trip) {
        const c = cells.cells.get('drift/' + Math.floor(p.x / CS) + '/' + Math.floor(p.z / CS))
        if (
          c?.top > 0 &&
          Math.max(Math.abs(p.x - (c.x + 0.5) * CS), Math.abs(p.z - (c.z + 0.5) * CS)) < 11
        )
          p.y = Math.max(p.y, c.top + 5)
      }
      camera.lookAt(controls.target)
      this.onchange?.()
    },
  })
  world.animate((t) => traffic.pose(t + 5.35))
  return view
}
