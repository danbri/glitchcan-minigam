// The colours of the head from distance functions lie on the head at rest. These marks are points of the muscle face: each one tells where a place of the moved skin was at rest,
// so that lips, brows and spots go with the skin. Without them the corner of a smile went out of the colour of the lips.
export const MARKS = 56
/** Which points: far from each other, close together at the mouth. rest: points of the skin at rest (m), use: (i) => is it outer skin, eyes: middles of the eyes (m), origin: middle between them (m). */
export function chooseMarks(rest, n, use, eyes, origin) {
  const P = [], size = []
  for (let i = 0; i < n; i++) {
    const p = [0, 1, 2].map((k) => 1000 * (rest[3 * i + k] - origin[k])); if (p[0] < -45 || p[1] < -122 || p[1] > 52 || !use(i)) continue
    if (eyes.some((e) => Math.hypot(...e.map((v, k) => 1000 * (rest[3 * i + k] - v))) < 19)) continue
    P.push([i, p]); size.push(0.4 + Math.min(1.6, Math.hypot((p[0] - 18) / 1.6, p[1] + 73, Math.max(0, Math.abs(p[2]) - 18)) / 32)) // the wish for the distance between two marks, as a share
  }
  const away = new Float64Array(P.length).fill(1e9), out = []; let next = P.reduce((b, [, p], k) => (Math.hypot(p[0] - 20, p[1] + 73, p[2] - 25) < Math.hypot(P[b][1][0] - 20, P[b][1][1] + 73, P[b][1][2] - 25) ? k : b), 0)
  while (out.length < Math.min(MARKS, P.length)) { out.push(P[next][0]); let far = -1; const q = P[next][1]; for (let k = 0; k < P.length; k++) { away[k] = Math.min(away[k], Math.hypot(...P[k][1].map((v, j) => v - q[j])) / size[k]); if (away[k] > far) { far = away[k]; next = k } } }
  return out
}
/** marks -> 8 numbers for each: the place now (mm), 0, the way it went (mm), 0. The first fourth number is 1 when the skin moved more than 0.05 mm anywhere. */
export function moveMarks(out, marks, rest, pos, origin) {
  let most = 0
  marks.forEach((i, m) => { for (let k = 0; k < 3; k++) { const d = 1000 * (pos[3 * i + k] - rest[3 * i + k]); out[8 * m + k] = 1000 * (pos[3 * i + k] - origin[k]); out[8 * m + 4 + k] = d; most = Math.max(most, Math.abs(d)) } })
  out[3] = most > 0.05 ? 1 : 0; return out
}
/** The same mean as in the shader, for a test: a moved place (mm) -> its place at rest. */
export function atRest(out, p) {
  let all = 0; const s = [0, 0, 0]
  for (let m = 0; m < MARKS; m++) { const d = [0, 1, 2].map((k) => p[k] - out[8 * m + k]), w = 1 / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 + 6) ** 2; all += w; for (let k = 0; k < 3; k++) s[k] += w * out[8 * m + 4 + k] }
  return p.map((v, k) => v - s[k] / all)
}
export const MARKS_WGSL = `fn atRest(p:vec3f)->vec3f{ if(look.marks[0].w<.5||p.x<-60.||p.y<-150.){ return p; } var all=0.; var way=vec3f(0.); for(var i=0u;i<${MARKS}u;i++){ let d=p-look.marks[2u*i].xyz; let k=dot(d,d)+6.; let w=1./(k*k); all+=w; way+=w*look.marks[2u*i+1u].xyz; }
 let eye=length(vec3f(p.xy,abs(p.z)-EYES.w*1000.)); return p-way/all*smoothstep(15.,20.,eye)*smoothstep(-60.,-40.,p.x)*smoothstep(-150.,-125.,p.y); } // the lids have their own numbers`
