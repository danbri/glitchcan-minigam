// Resident upright surfaces in district metres. The render graph may be
// rebuilt, culled or shared by several spectators. Support belongs to the
// simulation and is keyed by contact (e.g. a particular paw), not a mesh.
export function movingSupports() {
  const surfaces = new Map(),
    loads = new Map(),
    versions = new WeakMap()
  function add(id, surface) {
    if (surfaces.has(id)) throw Error('Duplicate support ' + id)
    const entry = { id, surface }
    surfaces.set(id, entry)
    return surface
  }
  function at(entry, x, z) {
    const { surface: s, id } = entry
    const c = Math.cos(s.yaw),
      d = Math.sin(s.yaw)
    const dx = c * x + d * z,
      dz = c * z - d * x
    const hit = {
      id,
      localX: x,
      localZ: z,
      x: s.x + dx,
      y: s.y,
      z: s.z + dz,
      vx: s.vx + s.omega * dz,
      vy: s.vy,
      vz: s.vz - s.omega * dx,
    }
    versions.set(hit, entry)
    return hit
  }
  function sample(p, reach = 0.1) {
    let best = null
    for (const entry of surfaces.values()) {
      const s = entry.surface
      if (Math.abs(p.y - s.y) > reach || (best && s.y <= best.y)) continue
      const c = Math.cos(s.yaw),
        d = Math.sin(s.yaw),
        dx = p.x - s.x,
        dz = p.z - s.z
      const x = c * dx - d * dz,
        z = d * dx + c * dz
      if (Math.abs(x) <= s.halfWidth && Math.abs(z) <= s.halfLength) best = at(entry, x, z)
    }
    return best
  }
  function load(who, hit) {
    const entry = versions.get(hit)
    if (!entry || surfaces.get(entry.id) !== entry) return false
    loads.set(who, { entry, x: hit.localX, z: hit.localZ })
    return true
  }
  // Refresh a no-slip target in the deck frame. A contact solver still has
  // to supply enough traction. A missed target doesn't teleport the body.
  function anchor(who) {
    const p = loads.get(who)
    return p ? at(p.entry, p.x, p.z) : null
  }
  function remove(id) {
    const lost = []
    for (const [who, p] of loads)
      if (p.entry.id === id) {
        lost.push(who)
        loads.delete(who)
      }
    surfaces.delete(id)
    return lost
  }
  function evict(id) {
    for (const p of loads.values()) if (p.entry.id === id) return false
    return surfaces.delete(id)
  }
  return {
    add,
    get: (id) => surfaces.get(id)?.surface,
    sample,
    load,
    anchor,
    evict,
    remove,
    release: (who) => loads.delete(who),
  }
}

// Tangential impulse in N·s for ONE contact. Normal impulse must be earned
// from actual support. A wet deck can slip and an airborne limb gets none.
export function deckGrip(hit, body, normalImpulse, mu) {
  if (!hit || normalImpulse <= 0 || mu <= 0) return { x: 0, z: 0 }
  const x = (hit.vx - body.vx) * body.mass,
    z = (hit.vz - body.vz) * body.mass
  const ratio = Math.min(1, (mu * normalImpulse) / Math.max(1e-12, Math.hypot(x, z)))
  return { x: x * ratio, z: z * ratio }
}
