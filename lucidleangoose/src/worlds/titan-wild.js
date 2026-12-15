// The wild forest of Titan round Drift City and at Drift's destinations: Drift's wild trees (scene.wgsl
// treeParams, the `wild` branch: one slot every 6.5 m, kept where a hash is under the biome's tree density
// wildTreeDens; six kinds by biome) placed by the same rules from the same generator (titan-gen.js), and drawn
// as instances of the baked nature-forms (nature-forms.js) round the eye.
//
// Drift draws six alien kinds as SDFs (broadleaf crown, jellyfish tree, palm, glow stalks, dead tree, shrub).
// Here every kind is a baked broadleaf, wood, conifer or shrub form, scaled to Drift's crown radius and trunk
// height and tinted from Drift's flora: a BAKED MESH stand-in at every distance, not yet the SDF the convergence
// rule asks for near the eye (a field fleet per kind, field-fleet.js, is the next step; docs/titan-world-20261214.md
// section 11.11). Tiles of 208 m (Drift's BIG block) are planned once and cached; a few are planned a frame.
import { Color, InstancedMesh, MeshStandardMaterial, Object3D, Quaternion, Vector3 } from 'three'
import { FORMS, FORM_INDEX, bakeForm, formGeometry } from './nature-forms.js'

export const TS = 6.5 // Drift's tree slot (scene.wgsl TS)
const NWI4 = 768 * 4 // Drift's NWI * 4: the slot ids wrap with the 20 km world
export const TILE = 208 // metres: 8 Drift cells, 32 x 32 slots

// Drift's kinds (treeParams sp): crown radius R (m) and trunk height th (m) from two hashes, as Drift's switch.
export const KINDS = Object.freeze([
  { name: 'broadleaf', form: 'broad-a', R: [2.3, 4.0], th: [2.2, 3.0] },
  { name: 'jellyfish tree', form: 'wood-a', R: [1.8, 2.8], th: [1.2, 1.0] },
  { name: 'palm', form: 'wood-b', R: [2.6, 3.4], th: [7.0, 4.0] },
  { name: 'glow stalks', form: 'shrub-b', R: [0.35, 0.5], th: [4.0, 3.0] },
  { name: 'dead tree', form: 'conifer', R: [1.5, 2.5], th: [3.0, 3.0] },
  { name: 'shrub', form: 'shrub-a', R: [0.9, 1.6], th: [0.3, 0] },
])

/**
 * The wild trees of one tile (tx, tz: tile index; local metres x east, z south of the generator's anchor):
 * [{ x, z, base, R, th, kind, s }] (base: the ground under the tree; s: Drift's scale hash, 0.85 to 1.3).
 * Only Drift's wild cells (outside the city, no landmark) carry them.
 */
export function wildTiles(gen, tx, tz, out = []) {
  const C = gen.C,
    cells = TILE / C
  const mix = (a, b, t) => a + (b - a) * t
  for (let cz = tz * cells; cz < (tz + 1) * cells; cz++)
    for (let cx = tx * cells; cx < (tx + 1) * cells; cx++) {
      const o = gen.baseAt(gen.wrapS(cx), gen.wrapS(cz))
      if (!o.wild || o.typ !== 5) continue
      for (let k = 0; k < 16; k++) {
        const idx = cx * 4 + (k % 4),
          idz = cz * 4 + (k >> 2)
        const ix = gen.wrapN(idx, NWI4),
          iz = gen.wrapN(idz, NWI4)
        const x = (idx + 0.5 + (gen.hsh(ix, iz, 56) - 0.5) * 0.35) * TS,
          z = (idz + 0.5 + (gen.hsh(ix, iz, 57) - 0.5) * 0.35) * TS
        const tv = gen.terrainAt(x, z)
        if (!(gen.hsh(ix, iz, 58) < gen.wildTreeDens(tv[0], tv[1], tv[2], tv[3], x, z))) continue
        const w = gen.biomeW(tv[2], tv[3])
        const h = gen.hsh(ix, iz, 62),
          h55 = gen.hsh(ix, iz, 55),
          h59 = gen.hsh(ix, iz, 59)
        const oasis = w.des > 0.3 && gen.oasisAt(x, z)[0] < 120
        let sp
        if (oasis) sp = 2
        else if (w.des * w.mid > 0.4) sp = 3
        else if (w.mnt > 0.4 || (w.fo > 0.5 && tv[0] > 160 && h < 0.7)) sp = 1
        else if (w.swp * w.mid > 0.4 && h < 0.5) sp = 4
        else if (w.bad * w.mid > 0.4) sp = 5
        else sp = h < 0.25 ? 1 : 0
        const K = KINDS[sp]
        out.push({ x, z, base: tv[0], R: mix(K.R[0], K.R[1], h59), th: K.th[0] + K.th[1] * h55, kind: sp, s: mix(0.85, 1.3, gen.hsh(ix, iz, 60)), h: gen.hsh(ix, iz, 53) })
      }
    }
  return out
}

/** Drift's flora colours (scene.wgsl material 4 for the crowns: ochres, maroons, olive; glow stalks lit) as a tint. */
export function wildTint(t, c) {
  const h = t.h * 6.283
  if (t.kind === 3) return c.setRGB(0.9 + 0.5 * Math.sin(h), 1.6, 1.4 + 0.4 * Math.sin(h + 2))
  if (t.kind === 4) return c.setRGB(0.55, 0.42, 0.36)
  return c.setRGB(1.25 + 0.35 * Math.sin(h), 0.62 + 0.2 * Math.sin(h + 2.1), 0.95 + 0.4 * Math.sin(h + 4.2))
}

/**
 * Trees and reach from a vertex budget: 9,000 trees to 420 m on a computer (1.5 M vertices), fewer and nearer
 * below it, the area kept in proportion (the bench at phone size: 9,000 trees made the scene pass 3.1 times
 * slower in software WebGPU; titan-world doc 11.11).
 */
export function wildBudget(vertices = 1_500_000) {
  const k = Math.min(1, Math.max(0.15, (vertices || 1_500_000) / 1_500_000))
  return { max: Math.round(9000 * k), radius: Math.round(420 * Math.sqrt(k)) }
}

/**
 * The forest round the eye for one generator. place(x, z, h) -> frame metres (the landscape's own map onto the
 * sphere); tilt(x, z, q) -> the sphere's up there as a quaternion; parent: the group the instances go in (the
 * landscape's frame). Options: radius (m), near (m: the finer bake inside it), max (instances), governor.
 * Without radius and max, both follow the governor's vertex budget (wildBudget).
 */
export function createWildForest(gen, { parent, place, tilt, radius, near = 140, max, governor = null, name = 'Titan wild forest' } = {}) {
  const b = wildBudget(governor?.budgets?.vertices)
  radius ??= b.radius
  max ??= b.max
  const pool = governor?.pool?.('titan-wild', { kind: 'geometry' }) ?? null
  // One material a kind (each kind has its own form, so no extra draw): Drift's crowns let light through
  // (material 4 s.trans = 1: the key seen through a back-lit crown, gpu-mesh.js translucency) and glow after dark
  // (s.emi: sparse tips, the glow stalks' bulbs; gpu-mesh.js frondGlow, userData.frond = Drift's kind sp).
  const materials = {}
  KINDS.forEach((K, sp) => {
    const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, name: name + ' ' + K.name })
    m.userData.translucent = 1
    m.userData.frond = sp
    materials[K.form] = m
  })
  const kinds = [...new Set(KINDS.map((k) => k.form))]
  const geo = {}
  for (const f of kinds) geo[f] = { near: formGeometry(bakeForm(FORMS[FORM_INDEX[f]], 2)), far: formGeometry(bakeForm(FORMS[FORM_INDEX[f]], 3)) }
  const meshes = {}
  for (const f of kinds)
    for (const band of ['near', 'far']) {
      const m = new InstancedMesh(geo[f][band], materials[f], max)
      m.name = name + ' ' + f + ' ' + band
      m.count = 0
      m.frustumCulled = false
      m.userData.reflect = false
      parent.add(m)
      meshes[f + '/' + band] = m
    }
  const tiles = new Map()
  const stats = { tiles: 0, trees: 0, drawn: 0, planMs: 0, vertices: 0 }
  const o = new Object3D(),
    c = new Color(),
    q = new Quaternion(),
    turn = new Quaternion(),
    Y = new Vector3(0, 1, 0)
  let last = null
  function tileOf(tx, tz) {
    const k = tx + ',' + tz
    let t = tiles.get(k)
    if (!t) {
      const t0 = performance.now()
      t = wildTiles(gen, tx, tz)
      stats.planMs += performance.now() - t0
      tiles.set(k, t)
    }
    return t
  }
  /** eye: local { x, z, alt } (metres above the ground). Plans at most `budget` new tiles a call. */
  function update(eye, budget = 2) {
    const on = eye && eye.alt < radius
    if (!on) {
      if (last) for (const m of Object.values(meshes)) m.count = 0
      last = null
      stats.drawn = 0
      return false
    }
    // redraw when the eye has moved a sixth of the radius or a tile arrived
    const r = radius
    const t0 = Math.floor((eye.x - r) / TILE),
      t1 = Math.floor((eye.x + r) / TILE),
      u0 = Math.floor((eye.z - r) / TILE),
      u1 = Math.floor((eye.z + r) / TILE)
    let planned = 0,
      missing = 0
    for (let tz = u0; tz <= u1; tz++)
      for (let tx = t0; tx <= t1; tx++) {
        if (tiles.has(tx + ',' + tz)) continue
        if (planned < budget) tileOf(tx, tz), planned++
        else missing++
      }
    if (!planned && last && Math.hypot(eye.x - last.x, eye.z - last.z) < r / 6) return false
    last = { x: eye.x, z: eye.z }
    const counts = {}
    for (const m of Object.values(meshes)) m.count = 0
    let drawn = 0
    for (let tz = u0; tz <= u1; tz++)
      for (let tx = t0; tx <= t1; tx++) {
        const list = tiles.get(tx + ',' + tz)
        if (!list) continue
        for (const t of list) {
          const d = Math.hypot(t.x - eye.x, t.z - eye.z)
          if (d > r || drawn >= max) continue
          const K = KINDS[t.kind]
          const m = meshes[K.form + '/' + (d < near ? 'near' : 'far')]
          if (m.count >= max) continue
          // the bake's height stands for the crown and trunk: Drift's trunk height plus its crown (2.6 R)
          const form = FORMS[FORM_INDEX[K.form]]
          const k = ((t.th + 2.6 * t.R) / form.height) * t.s
          const wide = t.kind === 3 ? 0.35 : 1
          o.position.fromArray(place(t.x, t.z, Math.max(t.base, 0)))
          o.quaternion.copy(tilt(t.x, t.z, q)).multiply(turn.setFromAxisAngle(Y, t.h * 6.283))
          o.scale.set(k * wide, k, k * wide)
          o.updateMatrix()
          m.setMatrixAt(m.count, o.matrix)
          m.setColorAt(m.count, wildTint(t, c))
          m.count++
          drawn++
        }
      }
    let vertices = 0
    for (const [key, m] of Object.entries(meshes)) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      counts[key] = m.count
      vertices += m.count * m.geometry.attributes.position.count
    }
    stats.tiles = tiles.size
    stats.drawn = drawn
    stats.vertices = vertices
    stats.missing = missing
    stats.counts = counts
    pool?.report?.({ bytes: drawn * 76, vertices })
    // forget tiles far behind (the cache holds about four times the drawn area)
    if (tiles.size > 4 * (t1 - t0 + 1) * (u1 - u0 + 1))
      for (const k of tiles.keys()) {
        const [tx, tz] = k.split(',').map(Number)
        if (tx < t0 - 2 || tx > t1 + 2 || tz < u0 - 2 || tz > u1 + 2) tiles.delete(k)
      }
    return true
  }
  return {
    update,
    stats,
    meshes,
    dispose() {
      for (const m of Object.values(meshes)) (m.removeFromParent(), m.dispose())
      for (const g of Object.values(geo)) (g.near.dispose(), g.far.dispose())
      for (const m of Object.values(materials)) m.dispose()
      pool?.dispose?.()
    },
  }
}
