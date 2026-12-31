// Passive hand surface response. Targets for the fine hand tetrahedra.
// Read the same interpolated sample as hand-anatomy.js, in solver order.
// No change to links, contact geometry, forces or the inputs to the policy.
import frames from '../../../docs/studies/hands/hand-frames.json' with { type: 'json' }
import table from './hand-table.json' with { type: 'json' }
import { hypothenarBase, hypothenarRadius, reliefCount } from './hand-gpu.js'

const clamp = (x) => Math.max(0, Math.min(1, x))
const smooth = (x) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
const axes = [0, 1, 2]
export { parts as handSegments }
const parts = frames.map(({ at, r, long }) => ({
  p: at.map((v) => 1000 * v),
  long: 1000 * long,
  along: [r[1], r[4], r[7]],
  back: [r[2], r[5], r[8]],
  across: [r[0], r[3], r[6]],
}))

// Channels per side in mm. Joint, extensor and compression amplitudes are
// independent for each digit. Touch reports the pad and back separately.
const MCP = 0,
  PIP = 4,
  EXT = 8,
  PAD = 12,
  BACK = 28,
  THENAR = 44,
  LAG = 45,
  COUNT = 48
// Preserve the original two 48-channel blocks for shading and reduced motion.
// Append the two new channels together, just before the GPU spring states.
const channelIndex = (channel, side) =>
  channel === hypothenarBase ? hypothenarBase + side : COUNT * side + channel

// CPU numerical reference for isolated tests and recorded samples.
export function handResponse() {
  const values = new Float32Array(reliefCount)
  const history = [null, null]
  function step(s, dt, calm = false) {
    if (!s || s.length < 1002) {
      history.fill(null)
      values.fill(0)
      return values
    }
    for (let side = 0; side < 2; ++side) {
      const w = (side ? 33 : 4) * 12,
        sign = side ? -1 : 1
      const angle = (j) => s[956 + side * 23 + j]
      const force = (i) => clamp(s[685 + 4 * (side * 34 + i)] / table.pulls[i][1])
      const touch = (i) => Math.max(0, s[588 + side * 48 + i])
      // Acceleration at the centre of the palm includes rotation about the wrist.
      const pos = axes.map((k) => s[w + k] - 0.044 * s[w + 4 + 3 * k])
      let h = history[side]
      if (!h || dt > 0.1 || pos.some((x, k) => Math.abs(x - h.pos[k]) > 0.025 + dt * 6)) {
        h = history[side] = { pos, vel: null, x: [0, 0, 0], v: [0, 0, 0], fresh: true }
      } else if (!(dt > 0)) continue
      const response = (channel, target, time) => {
        const blend = h.fresh ? 1 : -Math.expm1(-dt / time)
        const index = channelIndex(channel, side)
        values[index] += blend * (target - values[index])
      }
      let effort = 0
      for (let i = 0; i < 4; i++) {
        const flex = smooth((angle(3 + 4 * i) + 8) / 90)
        const tension = Math.sqrt(force(5 * i + 2))
        response(MCP + i, 0.55 + 1.65 * flex, 0.024)
        response(PIP + i, 0.22 + 0.85 * smooth(angle(5 + 4 * i) / 95), 0.021)
        response(EXT + i, 0.14 + 1.05 * tension, 0.041)
        effort += Math.max(force(5 * i), force(5 * i + 1), force(5 * i + 2)) * 0.25
      }
      const thumb = Math.max(force(21), force(22), force(23), force(24))
      response(THENAR, 1.65 * Math.sqrt(thumb), 0.052)
      const ratio = s.length >= 1088 && s[1067] === 35 ? s[1071 + 10 * side] : 1
      const radial = hypothenarRadius * (1 / Math.sqrt(Math.min(1.5, Math.max(.6, ratio))) - 1)
      response(hypothenarBase, radial, .036)
      for (let i = 0; i < 16; ++i) {
        const pad = touch(3 * i),
          back = touch(3 * i + 1)
        // A soft pad yields more easily than the dorsal surface over bone.
        const depth = i === 15 ? 3 : i % 3 === 2 ? 1.85 : 1.35
        response(PAD + i, (-depth * pad) / (pad + 3.5), pad ? 0.016 : 0.045)
        response(BACK + i, (-0.65 * back) / (back + 7), back ? 0.014 : 0.032)
      }
      // Base-excited damped spring, integrated in world space. Stiffen under
      // load and use the palm frame only to express the final displacement.
      if (dt > 0 && !h.fresh && !calm) {
        const omega = 67 + 43 * effort + 18 * thumb
        const n = Math.ceil(dt * 240),
          step = dt / n
        const vel = pos.map((x, k) => (x - h.pos[k]) / dt)
        for (const k of axes) {
          const a = h.vel ? Math.max(-45, Math.min(45, (vel[k] - h.vel[k]) / dt)) : 0
          for (let j = 0; j < n; ++j) {
            h.v[k] -= step * (0.65 * a + omega * omega * h.x[k] + 0.86 * omega * h.v[k])
            h.x[k] += step * h.v[k]
          }
        }
        h.vel = vel
      } else {
        h.vel = null
        h.v.fill(0)
        h.x.fill(0)
      }
      const scale = 1000 / Math.hypot(1, Math.hypot(...h.x) / 0.003)
      for (const k of axes) {
        values[channelIndex(LAG + k, side)] =
          scale * (k === 2 ? sign : 1) * dot(h.x, [s[w + 3 + k], s[w + 6 + k], s[w + 9 + k]])
      }
      h.fresh = false
      h.pos = pos
    }
    return values
  }
  return { values, step }
}

// Scalar Ritz shape of the soft pad on the palmar side of the
// metacarpals. Canonical wrist coordinates in mm. bindHands applies
// the separate wrist fade, also included in the mass integration.
export function palmPad(x,y,z) {
  const t=clamp((-z-3)/13), u=clamp((y+86)/24)
  const bell=Math.exp(-.5*((x/30)**2+((y+42)/21)**2))
  const h=smooth(t)*smooth(u)*bell
  return [h,-x*h/900,-(y+42)*h/441+bell*smooth(t)*6*u*(1-u)/24,
    -bell*smooth(u)*6*t*(1-t)/13]
}
export const wristFade=y=>smooth(-y/18)

// Bind in the straight hand frame, mirrored once. Store height and its
// gradient, so the moving silhouette and the light use the same relief.
function influences(p, n, add) {
  const [x, y, z] = p,
    dorsal = smooth((n[2] + 0.05) / 0.8),
    palm = smooth((0.05 - n[2]) / 0.8)
  const hill = (channel, weight, u, v, du, dv) => {
    const h = weight * Math.exp(-0.5 * (u * u + v * v))
    if (Math.abs(h) < 0.001) return
    add(channel, h, ...axes.map((k) => -h * (u * du[k] + v * dv[k])))
  }
  for (let i = 0; i < 4; ++i) {
    const [a, b] = parts[3 * i].p
    const lane = a * 0.36 + a * 0.64 * (y / b)
    const width = 2.8 + 0.9 * smooth((y - b) / 70)
    const ends = smooth((y - b + 4) / 21) * smooth((7 - y) / 38)
    if (z > 0)
      hill(
        EXT + i,
        dorsal * ends,
        (x - lane) / width,
        0,
        [1 / width, (-a * 0.64) / b / width, 0],
        [0, 0, 0],
      )
    for (let j = 0; j < 2; ++j) {
      const [cx, cy, cz] = parts[3 * i + j].p
      const w = j ? 5.3 : 7.1,
        l = j ? 5.7 : 9.1
      hill(
        (j ? PIP : MCP) + i,
        dorsal * smooth((z - cz) / 6),
        (x - cx) / w,
        (y - cy) / l,
        [1 / w, 0, 0],
        [0, 1 / l, 0],
      )
    }
  }
  for (let i = 0; i < 15; ++i) {
    const b = parts[i],
      d = p.map((v, k) => v - b.p[k])
    const u = dot(d, b.across),
      v = dot(d, b.along) + 0.56 * b.long,
      w = dot(d, b.back)
    const radius = i >= 12 ? 9 : 6.6,
      length = 0.43 * b.long
    if (Math.abs(w) > 18 || Math.abs(u) > 2.4 * radius || Math.abs(v) > 2.6 * length) continue
    const back = w > 0,
      facing = dot(n, b.back) * (back ? 1 : -1)
    hill(
      (back ? BACK : PAD) + i,
      smooth(facing) * smooth(Math.abs(w) / 4),
      u / radius,
      v / length,
      b.across.map((t) => t / radius),
      b.along.map((t) => t / length),
    )
  }
  hill(THENAR, palm, (x - 17) / 13, (y + 44) / 20, [1 / 13, 0, 0], [0, 1 / 20, 0])
  // From the estimated hamate hook to MC V. Follow the oblique fibre
  // direction in the mirrored straight hand and fade before the little MCP.
  const across = .94 * (x + 21) - .34 * (y + 40)
  const along = .34 * (x + 21) + .94 * (y + 40)
  hill(hypothenarBase, palm, across / 8, along / 15,
    [.94 / 8, -.34 / 8, 0], [.34 / 15, .94 / 15, 0])
  hill(PAD + 15, palm, x / 26, (y + 46) / 23, [1 / 26, 0, 0], [0, 1 / 23, 0])
  hill(BACK + 15, dorsal, x / 26, (y + 46) / 23, [1 / 26, 0, 0], [0, 1 / 23, 0])
  // The fat pads have the most travel. Keep the wrist seam, joint heads
  // and tips anchored. Tangential motion contributes no change of height.
  const pad=palmPad(x,y,z)
  if(pad[0]>0)for(const k of axes)add(LAG+k,...pad.map(h=>n[k]*h))
}

// The original mesh uses six influences. Transfer only palm weight to
// the fifth metacarpal, leaving the wrist seam and all digit weights alone.
// The field's outer pad uses this same transform (BONE_INDEX.hypothenar).
export function bindPalm(pos, wrists, ids, weights) {
  const side = +(pos[2] < 0), palm = 45 + 32*side
  // The wrist and hand palettes share a transform. Some seam vertices
  // have both, so merge them before splitting the outer pad weight.
  const wrist = ids.indexOf(side ? 109 : 4)
  let i = ids.indexOf(palm)
  if (i < 0) i = wrist
  if (i < 0) return
  const {at,k} = wrists[side]
  const u = 1000*(at[0]-pos[0])/k, v = 1000*(at[1]-pos[1])/k
  const share = smooth((u-1)/29)*smooth((v-18)/20)
  if (!share) return
  if (wrist >= 0 && wrist !== i) {
    weights[i] += weights[wrist]
    weights[wrist] = 0
  }
  const outer = palm+16
  let j = ids.indexOf(outer)
  if (j < 0) j = weights.indexOf(0)
  if (j < 0 || share === 1) {
    if (share >= .5) ids[i] = outer
    return
  }
  ids[j] = outer
  weights[j] += weights[i]*share
  weights[i] *= 1-share
}

export function bindHands(a, wrists, stride) {
  const points = [],
    ranges = [],
    basis = []
  for (let i = 0; i < a.n; ++i) {
    if (a.part?.[i] !== 1) continue
    const side = +(a.pos[3 * i + 2] < 0),
      sign = side ? -1 : 1,
      { at, k } = wrists[side]
    const p = axes.map((j) => ((a.pos[3 * i + j] - at[j]) * 1000) / k)
    p[2] *= sign
    if (p[1] > 0 || p[1] < -210 || Math.abs(p[0]) > 105 || Math.abs(p[2]) > 100) continue
    const n = axes.map((j) => a.nor[3 * i + j])
    n[2] *= sign
    const first = basis.length,
      fade = wristFade(p[1])
    influences(p, n, (c, h, x, y, z) =>
      basis.push(channelIndex(c, side), fade * h, fade * x, fade * y, fade * z * sign),
    )
    if (basis.length === first) continue
    points.push({ at: i * stride, first, end: basis.length, scale: k * 0.001 })
    if (!ranges.length || i - ranges.at(-1)[1] > 64) ranges.push([i, i + 1])
    else ranges.at(-1)[1] = i + 1
  }
  const weights = Float32Array.from(basis)
  // Apply once to the packed rest mesh, before bone skinning in *all*
  // passes including shadows. Leave the rest data unchanged between frames.
  return {
    ranges, points, weights,
    apply(base, out, values) {
      for (const [i, j] of ranges) out.set(base.subarray(i * stride, j * stride), i * stride)
      for (const { at, first, end, scale } of points) {
        let h = 0,
          x = 0,
          y = 0,
          z = 0
        for (let i = first; i < end; i += 5) {
          const v = values[weights[i]]
          h += v * weights[i + 1]
          x += v * weights[i + 2]
          y += v * weights[i + 3]
          z += v * weights[i + 4]
        }
        const nx = base[at + 3],
          ny = base[at + 4],
          nz = base[at + 5]
        const d = scale * h,
          q = 1 + nx * x + ny * y + nz * z
        out[at] += nx * d
        out[at + 1] += ny * d
        out[at + 2] += nz * d
        const u = q * nx - x,
          v = q * ny - y,
          w = q * nz - z,
          length = Math.hypot(u, v, w) || 1
        out[at + 3] = u / length
        out[at + 4] = v / length
        out[at + 5] = w / length
      }
    },
  }
}

// The tops of the tendons and fine folds are narrower than a triangle.
// Follow the same frame and amplitudes as the coarser moving surface.
export function handDetailWGSL({ at, k }) {
  const xy = (joint) =>
    'array<vec2f,4>(' +
    [0, 1, 2, 3]
      .map(
        (i) =>
          'vec2f(' +
          parts[3 * i + joint].p
            .slice(0, 2)
            .map((v) => v.toFixed(3))
            .join(',') +
          ')',
      )
      .join(',') +
    ')'
  return `
fn handDetail(rest:vec3f,px:f32)->vec2f{
 let q=(vec3f(rest.xy,abs(rest.z))-vec3f(${at.map((v) => (v * 1000).toFixed(4)).join(',')}))/${k.toFixed(6)};
 if(q.y>0. || q.y< -175. || abs(q.x)>55. || abs(q.z)>28. || px>3.){ return vec2f(0.); }
 let mcp=${xy(0)}; let pip=${xy(1)}; let dip=${xy(2)};
 let side=select(0u,3u,rest.z<0.);
 let fine=1.-smoothstep(.5,3.,px);
 var height=0.; var shade=0.;
 for(var i=0u;i<4u;i++){
  let a=mcp[i]; let line=q.x-a.x*(.36+.64*q.y/a.y);
  let back=smoothstep(0.,6.,q.z);
  let ridge=exp(-.22*line*line)*smoothstep(a.y-4.,a.y+14.,q.y)*(1.-smoothstep(-36.,0.,q.y));
  height+=back*ridge*P.hand[side+2u][i]*.38;
  // Subtle hollows between the knuckles respond to flexion. A curved
  // joint rolls out under its skin as the finger closes.
  let r0=q.xy-a;
  let bend=P.hand[side][i];
  let wide=exp(-.008*dot(r0,r0));
  let crest=exp(-.018*dot(r0,r0));
  height+=back*(crest-.6*wide)*bend*.55;
  shade+=back*(wide-crest)*bend*.17;
  for(var j=0u;j<2u;j++){
   let r=q.xy-select(pip[i],dip[i],j==1u);
   let u=r.y+.032*r.x*r.x;
   let folded=exp(-.024*r.x*r.x)*(exp(-.95*u*u)+.55*exp(-1.7*(u+2.3)*(u+2.3)));
   let depth=select(1.,.58,j==1u)*mix(1.,.68,back);
   let relief=folded*depth*(.6+.4*P.hand[side+1u][i]);
   height-=.21*relief; shade+=.14*relief;
  }
 }
 // Keep a faulty relief channel out of the skin shader as well as the volume.
 let detail=vec2f(height,shade)*fine;
 let valid=(bitcast<vec2u>(detail)&vec2u(0x7f800000u))!=vec2u(0x7f800000u);
 return select(vec2f(0.),detail,valid); }
`
}
