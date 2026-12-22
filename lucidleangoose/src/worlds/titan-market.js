// Drift City's night market as content on the shared engine (#titancity): the stalls of Drift's marketSDF (a counter
// with a glowing top strip, four posts, an awning striped in a neon colour and white, two lamps over the front) and
// its tea stall (propSDF case 1, baked in titan-forms.js), goods on the counters by kind, warm light pooled on the
// paving, and the paving itself (Drift's 3 m pavers of open lots). Everything is data for the mesh pass: boxes and
// spheres as instances with a colour each, the lamps and strips as emitters (emissive.js: their nits through the
// exposure of the world's light). The counter follows Drift’s SDF. A folded canvas strip replaces each box of the awning.
// Only the tea stall is a bake (sdf-mesh.js), as before.
// Values from drift-city/src/scene.wgsl: marketSDF (sizes), materials 21 (counter), 22 (awning), 23 (lamps), the
// open-lot ground (pavers 0.26, 0.245, 0.23 on a 3 m grid), the road lamp pools (zoneLamp, exp(-0.35 d²)) and
// neonColor. Docs: docs/compositor-20261215.md, section 14.

/** Drift's neon palette (scene.wgsl neonColor), linear. */
export const NEON_LINEAR = Object.freeze([
  [1, 0.12, 0.5],
  [0.1, 0.85, 1],
  [1, 0.55, 0.08],
  [0.45, 1, 0.2],
  [0.65, 0.25, 1],
  [1, 0.1, 0.12],
])
/** Drift's market stall (marketSDF), metres; the stall's front (its lamps) toward local +z. */
export const STALL = Object.freeze({
  counter: [2.5, 1, 1.1],
  post: { x: 1.3, z: 0.75, h: 2.4, w: 0.09 },
  awning: { w: 2.9, d: 1.9, t: 0.08, y: 2.3, slope: 0.22, stripes: 12 },
  lamp: { x: 0.7, y: 2.0, z: 0.95, r: 0.13 },
  top: { y: 0.95, h: 0.1 },
})
const WOOD = [0.3, 0.18, 0.1] // material 21
const POST = [0.09, 0.08, 0.07]
const WHITE = 0.85 // the awning's white stripes (material 22)
const LAMP = [1, 0.3, 0.1] // material 23's emission colour
/** The colour of the stall lamps' light on what is round them (Drift's lamp pools: zoneLamp of Chinatown). */
export const LAMP_LIGHT = Object.freeze([1, 0.42, 0.2])
/** Drift's awning cloth lets light through (scene.wgsl material 22: trans 0.5): its share lit from behind. */
export const AWNING_TRANSLUCENCY = 0.5
// Drift's goods colours (facadeFx shop windows: 0.5 + 0.5 cos(2 pi ((0, 0.33, 0.67) + k)), mixed with grey)
const goodsColour = (k) => [0, 0.33, 0.67].map((o) => 0.5 * 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(6.2831 * (o + k))))
const rainbow = (k) => [0, 0.33, 0.67].map((o) => 0.5 + 0.5 * Math.cos(6.2831 * (o + k)))

/**
 * The pieces of a plan's markets in the block's tangent frame (metres from (cx, cz), y up from the block plane):
 * { boxes, produce, awnings, cylinders, strips, lamps, lanterns, pools, floors, tea } where each item is
 * { x, y, z, sx, sy, sz, ry, rx, tint } (a box or sphere centred at y, a cylinder or a floor standing on y).
 */
export function marketPieces(plan, cx = 0, cz = 0) {
  const out = { boxes: [], produce: [], awnings: [], cylinders: [], strips: [], lamps: [], lanterns: [], pools: [], floors: [], tea: [] }
  const markets = plan.markets ?? []
  for (const m of markets) out.floors.push({ x: m.x - cx, y: 0.02, z: m.z - cz, sx: 24, sy: 1, sz: 16, ry: 0, rx: 0, tint: [1, 1, 1] })
  for (const st of plan.stalls) {
    const c = Math.cos(st.ry),
      s = Math.sin(st.ry)
    // local (x, z) of the stall to the block frame (front +z rotated by ry)
    const P = (x, y, z, sx, sy, sz, tint, extra = {}) => ({ x: st.x - cx + c * x + s * z, y, z: st.z - cz - s * x + c * z, sx, sy, sz, ry: st.ry, rx: 0, tint, ...extra })
    const h = st.s
    // the light the lamps pool on the paving in front (Drift's lamp pools: zoneLamp of Chinatown, 1, 0.36, 0.18)
    out.pools.push(P(0, 0.04, 1.5, 4.2, 1, 3.2, [1, 0.42, 0.2]))
    if (st.kind === 'tea') {
      out.tea.push({ x: st.x - cx, z: st.z - cz, ry: st.ry, s: h })
      out.lamps.push(P(0, 2.1, 0, 0.42, 0.42, 0.42, [1, 0.55, 0.22]))
      continue
    }
    const [cw, ch, cd] = STALL.counter
    out.boxes.push(P(0, ch / 2, 0, cw, ch, cd, WOOD))
    // The fascia is timber with inset panels, worn kickboard and a brass rail.
    const timber = [0.147, 0.058, 0.039], brass = [0.69, 0.39, 0.118]
    for (let bay=-1; bay<=1; bay++) {
      out.boxes.push(P(bay*.805, .5, cd/2+.009, .745, .686, .018, timber))
      out.boxes.push(P(bay*.805, .5, cd/2+.022, .666, .590, .011, [0.29, 0.112, 0.051]))
    }
    out.boxes.push(P(0,.074,cd/2+.026,cw,.148,.052, POST))
    out.boxes.push(P(0,.891,cd/2+.025,cw,.028,.05,brass))
    out.strips.push(P(0, STALL.top.y + STALL.top.h / 2, 0, cw + 0.03, STALL.top.h, cd + 0.03, rainbow(h * 2 + 0.17 * st.colour)))
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const z = sz * STALL.post.z
      const height = STALL.awning.y - z * STALL.awning.slope - 0.03
      out.boxes.push(P(sx * STALL.post.x, height / 2, z, STALL.post.w, height, STALL.post.w, POST))
    }
    // the awning: stripes along x, sloping down toward the front (y = 2.3 - 0.22 z)
    const A = STALL.awning
    const neon = NEON_LINEAR[st.colour % 6].map((v) => v * 0.7)
    const sw = A.w / A.stripes
    for (let k = 0; k < A.stripes; k++) out.awnings.push(P(-A.w / 2 + (k + 0.5) * sw, A.y, 0, sw, A.t, A.d * 1.02, k % 2 ? [WHITE, WHITE, WHITE] : neon, { rx: Math.atan(A.slope) }))
    for (const sx of [-1, 1]) out.lamps.push(P(sx * STALL.lamp.x, STALL.lamp.y, STALL.lamp.z, 2 * STALL.lamp.r, 2 * STALL.lamp.r, 2 * STALL.lamp.r, LAMP))
    // goods on the counter by kind
    const top = ch
    if (st.kind === 'crates')
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.78
        out.boxes.push(P(x, top + 0.12, 0.05, 0.62, 0.24, 0.48, [0.36, 0.23, 0.12]))
        for (const sign of [-1,1]){
          out.boxes.push(P(x,top+.254,.05+sign*.235,.62,.066,.018,timber))
          out.boxes.push(P(x+sign*.307,top+.254,.05,.017,.066,.453,timber))
        }
        out.boxes.push(P(x,top+.14,.303,.176,.088,.017,brass))
        // Two staggered layers in the tray. Keep the silhouette readable
        // even when the top row is only a few pixels tall.
        const tint = [[0.95, 0.31, 0.034], [0.43, 0.62, 0.10], [0.82, 0.064, 0.042]][Math.floor(h * 7 + i) % 3]
        for (let row = 0; row < 2; row++) {
          for (let a = 0; a < 4 - row; a++) for (let b = 0; b < 3 - row; b++) {
            const c = a - 1.5 + row * 0.5
            const d = b - 1 + row * 0.5
            const shade = 0.9 + 0.1 * Math.cos(17 * c + 5 * d + i + h)
            if (row) out.boxes.push(P(x + .145*c, top + .484, .05 + .145*d, .008, .046, .008, timber, { rx: .27 }))
            out.produce.push(P(x + 0.145 * c, top + 0.31 + 0.096 * row, 0.05 + 0.145 * d,
              0.142, 0.14, 0.14, tint.map(v => v * shade)))
          }
        }
      }
    else if (st.kind === 'jars')
      for (let i = 0; i < 8; i++) out.cylinders.push(P(-0.95 + (i % 4) * 0.62 + (i > 3 ? 0.3 : 0), top, i > 3 ? -0.2 : 0.22, 0.16, 0.24 + 0.08 * ((i * 7) % 3), 0.16, goodsColour(h + i * 0.13)))
    else if (st.kind === 'bowls') {
      for (let i = 0; i < 5; i++) out.cylinders.push(P(-1 + i * 0.42, top, 0.25, 0.3, 0.09, 0.3, i % 2 ? [0.86, 0.84, 0.8] : [0.2, 0.55, 0.6]))
      out.cylinders.push(P(0.75, top, -0.18, 0.46, 0.36, 0.46, [0.12, 0.12, 0.13]))
    } else if (st.kind === 'lamps')
      // paper lanterns for sale, hung under the awning's front edge, in the neon colours
      for (let i = 0; i < 4; i++) out.lanterns.push(P(-1.05 + i * 0.7, 1.62 + 0.08 * (i % 2), 0.62, 0.26, 0.34, 0.26, NEON_LINEAR[(st.colour + i + 1) % 6]))
  }
  return out
}

/**
 * The stall lamps of a market as a grid of point lamps for the mesh pass (gpu-mesh.js lampGrid), in the market's
 * own frame (metres from its centre, x along the rows, y up from the paving, z across the aisle): one lamp each side
 * of a stall (x = column pitch +- side), the columns -half..half, the two rows at z = +-rowZ (the lamps under each
 * row's front edge), the awnings over them (awningY at the stall's middle, falling by slope a metre toward the front,
 * depth either side; the lamps inset from the front edge). r: the lamp's radius (its light is radiance x r^2 / d^2).
 */
export const MARKET_LAMPS = Object.freeze({
  pitch: 3.1,
  half: 2,
  side: STALL.lamp.x,
  y: STALL.lamp.y,
  rowZ: 3.6 - STALL.lamp.z,
  awningY: STALL.awning.y,
  inset: STALL.lamp.z,
  slope: STALL.awning.slope,
  depth: STALL.awning.d / 2,
  r: STALL.lamp.r,
  colour: LAMP_LIGHT,
})

/** Drift's open-lot paving (1.5 m slabs, grout, worn stones) drawn on a canvas: 256 px for 6 m (two pavers each way). */
export function drawPaving(doc) {
  const S = 256
  const cv = doc.createElement('canvas')
  cv.width = cv.height = S
  const g = cv.getContext('2d')
  // display levels of Drift's (0.26, 0.245, 0.23) under a warm wash; the mesh pass lights the albedo
  g.fillStyle = '#8c8680'
  g.fillRect(0, 0, S, S)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const v = 118 + Math.floor(rnd() * 30)
      g.fillStyle = `rgb(${v + 8},${v + 2},${v - 6})`
      g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60)
    }
  // A narrow bevel, iron inclusions and abrasion. Baked once, so these
  // follow the ground through pans and mip filtering at a distance.
  for (let i = 0; i < 21000; i++) {
    const pale = rnd() > 0.54
    g.fillStyle = pale ? 'rgba(248,231,199,.13)' : 'rgba(24,31,47,.15)'
    g.fillRect(rnd() * S, rnd() * S, 0.55 + 2.7 * rnd() ** 6, 0.4 + 1.4 * rnd())
  }
  g.fillStyle = 'rgba(231,217,205,.26)'
  for (let i = 0; i < S; i += 64) {
    g.fillRect(i + 1, 0, 1, S)
    g.fillRect(0, i + 1, S, 1)
  }
  g.strokeStyle = '#474340'
  g.lineWidth = 1.4
  for (let k = 0; k <= 4; k++) {
    g.beginPath()
    g.moveTo(k * 64, 0)
    g.lineTo(k * 64, S)
    g.moveTo(0, k * 64)
    g.lineTo(S, k * 64)
    g.stroke()
  }
  return cv
}

/** A soft round pool of light (Drift's exp(-0.35 d²) across the quad), white on black; alpha = light. */
export function drawPool(doc) {
  const S = 64
  const cv = doc.createElement('canvas')
  cv.width = cv.height = S
  const g = cv.getContext('2d')
  const img = g.createImageData(S, S)
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const x = ((i + 0.5) / S - 0.5) * 4.2,
        y = ((j + 0.5) / S - 0.5) * 3.2
      const a = Math.exp(-0.35 * (x * x + 2.2 * y * y)) * (1 - Math.min(1, Math.max(0, (Math.hypot(x / 2.1, y / 1.6) - 0.85) / 0.15)))
      const k = 4 * (j * S + i)
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255
      img.data[k + 3] = Math.round(255 * a)
    }
  g.putImageData(img, 0, 0)
  return cv
}
