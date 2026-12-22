// The muscles as red bands under the skin. Picture only: the physics is in face.js. Thin and dark at rest; thick and bright with activation.
import * as T from '../../../../trees/vendor/three.module.min.js'
export class Fibres {
  constructor(head) {
    const f = this.face = head.face, A = head.face.person.hard; this.group = new T.Group(); this.list = []; const place = (p, s) => [0, 1, 2].map(k => A[k][0] * (s ? -p[0] : p[0]) + A[k][1] * p[1] + A[k][2] * p[2] + A[k][3]), mir = f.common.a.mirror
    for (const m of f.common.muscles) for (const s of [0, 1]) { const at = (m.at ?? []).map(i => s ? mir[i] : i), strands = []
      if (m.lips || m.ring || m.lid) strands.push({ at, wide: m.lips === 'outer' ? .0042 : m.ring ? .0042 : .0022 })
      else if (m.id === 'masseter' || m.id === 'temporalis' || m.id === 'openers' || m.id === 'pterygoid') for (const [a, b, wide] of { masseter: [[[6.0, -.3, 5.8], [5.2, -5.0, 4.2], .0085], [[6.3, -.2, 4.8], [5.3, -4.6, 3.2], .0075]], temporalis: [[[6.4, 6.2, 5.2], [5.6, -.4, 5.4], .008], [[6.7, 6.4, 2.6], [5.6, -.4, 5.2], .009], [[6.9, 5.2, .2], [5.6, -.5, 5.0], .008]], openers: [[[2.4, -8.3, 5.2], [.8, -6.9, 9.4], .004]], pterygoid: [[[2.6, -.4, 5.6], [5.2, .4, 3.2], .005]] }[m.id]) strands.push({ a: place(a, s), b: place(b, s), wide, jawB: 1 })
      else if (m.bone) for (const i of at) strands.push({ a: place(m.bone, s), jawA: m.jaw ? 1 : 0, i, wide: .0036 * Math.min(1.6, 2.2 / Math.sqrt(at.length + 1)) + (m.id === 'platysma' ? .003 : 0) })
      const N = 13, R = 8, g = new T.BufferGeometry(), idx = [], count = strands.length; for (let q = 0; q < count; q++) for (let j = 0; j < N - 1; j++) for (let r = 0; r < R; r++) { const o = q * N * R, a = o + j * R + r, b = o + j * R + (r + 1) % R; idx.push(a, b, a + R, b, b + R, a + R) }
      if (!count) continue; g.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * count * N * R), 3)); g.setIndex(idx); const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ roughness: .55 })); mesh.frustumCulled = false; mesh.userData.id = m.id; mesh.userData.side = s; this.group.add(mesh); this.list.push({ m, s, strands, mesh, N, R }) }
    this.group.visible = false; head.group.add(this.group)
  }
  update(chosen) {
    const f = this.face, J = f.jaw, turn = p => [0, 1, 2].map(k => J.R[3 * k] * p[0] + J.R[3 * k + 1] * p[1] + J.R[3 * k + 2] * p[2] + J.t[k]), skin = (i, deep) => [0, 1, 2].map(k => f.pos[3 * i + k] - f.nor[3 * i + k] * deep), mid = [f.eyes[0].at[0] - .075, f.eyes[0].at[1] - .03, (f.eyes[0].at[2] + f.eyes[1].at[2]) / 2]
    const q = new T.Vector3(), t = new T.Vector3(), n = new T.Vector3(), b = new T.Vector3()
    for (const { m, s, strands, mesh, N, R } of this.list) { const act = f.act[2 * f.at[m.id] + s], P = mesh.geometry.attributes.position; let o = 0
      for (const st of strands) { let pts
        if (st.at) { const c = st.at.map(i => skin(i, .003)); pts = [...Array(N).keys()].map(j => { const x = j / (N - 1) * (c.length - 1), k = Math.min(c.length - 2, Math.floor(x)), h = x - k; return c[k].map((v, d) => v + (c[k + 1][d] - v) * h) }); for (let z = 0; z < 2; z++) pts = pts.map((p, j) => j && j < N - 1 ? p.map((v, d) => (pts[j - 1][d] + 2 * v + pts[j + 1][d]) / 4) : p) }
        else { const A = st.jawA ? turn(st.a) : st.a, B = st.i !== undefined ? skin(st.i, .0035) : st.jawB ? turn(st.b) : st.b, L = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), c = A.map((v, d) => (v + B[d]) / 2 - mid[d]), l = Math.hypot(...c); pts = [...Array(N).keys()].map(j => { const h = j / (N - 1), k = Math.sin(h * Math.PI) * L * .07; return A.map((v, d) => v + (B[d] - v) * h + c[d] / l * k) }) }
        for (let j = 0; j < N; j++) { const a = pts[Math.max(0, j - 1)], c = pts[Math.min(N - 1, j + 1)]; t.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(); n.set(pts[j][0] - mid[0], pts[j][1] - mid[1], pts[j][2] - mid[2]); b.crossVectors(t, n).normalize(); n.crossVectors(b, t).normalize(); const h = j / (N - 1), belly = st.at ? .75 + .25 * Math.sin(h * Math.PI) : .35 + .65 * Math.sin(Math.min(1, h * 1.05) * Math.PI) ** .7, w = st.wide * belly * (.8 + .25 * act), d = st.wide * belly * (.28 + .3 * act)
          for (let r = 0; r < R; r++) { const x = r / R * 2 * Math.PI; q.set(...pts[j]).addScaledVector(b, w * Math.cos(x)).addScaledVector(n, d * Math.sin(x)); P.array[o++] = q.x; P.array[o++] = q.y; P.array[o++] = q.z } } }
      P.needsUpdate = true; mesh.geometry.computeVertexNormals(); mesh.material.color.setRGB(.20 + .75 * act, .035 + .10 * act, .03 + .04 * act); mesh.material.emissive.setRGB(.35 * act, .05 * act, .02 * act); if (chosen === m.id) mesh.material.emissive.setRGB(.15, .5, .42) }
  }
}
