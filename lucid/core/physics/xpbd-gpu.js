/**
 * WebGPU XPBD: the compute solver for the soft-body model of a Lucid scene (physics.soft, compiled by
 * soft-model.js compileSoft) and, on top of it, the particle/constraint API of Lucid's physics bridge.
 *
 * One set of dispatches steps every instance of a model (many characters): per frame the kinematic points take
 * their host pose (pin); per substep the muscles activate (host excitation or a pulse generator), the
 * hydrostats measure their cavity and jet and steer on their leash, the points integrate (gravity with
 * buoyancy, viscous damping, quadratic water drag, the jet), then the constraints are solved one colour per
 * dispatch (graph colouring: Gauss-Seidel between colours, parallel inside a colour and across instances; no
 * float atomics, and XPBD compliance keeps its meaning), then ground and water surface. A skin pass writes the
 * solved points straight into a field renderer's primitive records (lucidleangoose field-gpu.js, 24 floats per
 * primitive), so the render loop reads no data back. The CPU back end with the same tables and order is
 * lucidleangoose/src/engine/characters/xpbd.js SoftXpbd. Design and costs:
 * lucidleangoose/docs/gpu-soft-physics-20261215.md.
 */
import { compileSoft, SOFT } from './soft-model.js'

const COMMON = /* wgsl */ `
struct Con { u0: vec4u, u1: vec4u, f0: vec4f, f1: vec4f, f2: vec4f, f3: vec4f }
struct Params {
  h: f32, time: f32, start: u32, count: u32,
  inst: u32, n: u32, nm: u32, nc: u32,
  nb: u32, na: u32, oQ: u32, oG: u32,
  oM: u32, oC: u32, oB: u32, tM: u32,
  tK: u32, tB: u32, iB: u32, slot: u32,
  g: vec3f, fluid: f32,
  surface: f32, ground: f32, hasSurface: u32, hasGround: u32,
  rise: f32, fall: f32, k: u32, nskin: u32,
}
const NONE = 0xffffffffu;
`

const SOLVER = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<storage, read_write> S: array<vec4f>;
@group(0) @binding(1) var<storage, read> Tm: array<vec4f>;
@group(0) @binding(2) var<storage, read> Cs: array<Con>;
@group(0) @binding(3) var<storage, read> Ix: array<vec4u>;
@group(0) @binding(4) var<storage, read> Hs: array<vec4f>;
@group(0) @binding(5) var<uniform> U: Params;

fn fl(l: f32) -> f32 { let x = (l - 1.0) / 0.45; return exp(-x * x); }
fn fv(v: f32) -> f32 {
  if (v <= 0.0) { return max(0.0, (1.0 + v) / (1.0 - v / 0.25)); }
  return 1.8 - 0.8 / (1.0 + v / 0.18);
}
fn fp(l: f32) -> f32 { if (l > 1.0) { return 3.0 * (l - 1.0) * (l - 1.0); } return 0.0; }

@compute @workgroup_size(64) fn pin(@builtin(global_invocation_id) g: vec3u) {
  let id = g.x;
  if (id >= U.inst * U.na) { return; }
  let a = Hs[id];
  let j = (id / U.na) * U.n + bitcast<u32>(a.w);
  S[U.oQ + j] = vec4f(S[j].xyz, 0.0);
  S[j] = vec4f(a.xyz, 0.0);
}

@compute @workgroup_size(64) fn activate(@builtin(global_invocation_id) g: vec3u) {
  let id = g.x;
  if (id >= U.inst * U.nm) { return; }
  let k = id / U.nm;
  let m = id % U.nm;
  let t0 = Tm[U.tM + 2u * m];
  let t1 = Tm[U.tM + 2u * m + 1u];
  var u = Hs[U.inst * U.na + id].x;
  if (t0.x > 0.5) {
    let x = fract(U.time * t0.y + t0.w);
    u = select(0.0, pow(sin(3.14159265 * x / t0.z), 2.0), x < t0.z);
  }
  let body = i32(t1.w);
  if (body >= 0 && t1.z != 0.0) {
    let b = U.oB + (k * U.nb + u32(body)) * 3u;
    let pa = S[k * U.n + bitcast<u32>(t1.x)].xyz;
    let pb = S[k * U.n + bitcast<u32>(t1.y)].xyz;
    var d = vec2f(0.5 * (pa.x + pb.x) - S[b + 1u].x, 0.5 * (pa.z + pb.z) - S[b + 1u].z);
    let l = length(d);
    if (l > 0.0) { d = d / l; } else { d = vec2f(0.0); }
    let st = S[b + 2u];
    u = clamp(u * (1.0 + t1.z * st.z * dot(d, st.xy)), 0.0, 1.0);
  }
  let o = U.oM + id;
  let s = S[o];
  let tau = select(U.fall, U.rise, u > s.x);
  S[o] = vec4f(s.x + (u - s.x) * U.h / tau, s.yzw);
}

fn det6(a: vec3f, b: vec3f, c: vec3f) -> f32 { return dot(a, cross(b, c)) / 6.0; }

@compute @workgroup_size(64) fn hydro(@builtin(global_invocation_id) g: vec3u) {
  let id = g.x;
  if (id >= U.inst * U.nb) { return; }
  let k = id / U.nb;
  let bi = id % U.nb;
  let r0 = Ix[U.iB + 2u * bi];
  let r1 = Ix[U.iB + 2u * bi + 1u];
  let f0 = Tm[U.tB + 2u * bi];
  let f1 = Tm[U.tB + 2u * bi + 1u];
  let base = k * U.n;
  var c = vec3f(0.0);
  for (var i = r0.x; i < r0.x + r0.y; i++) { c += S[base + i].xyz; }
  c /= f32(r0.y);
  var m = vec3f(0.0);
  for (var s = 0u; s < r1.y; s++) { m += S[base + Ix[r1.x + s].x].xyz; }
  m /= f32(r1.y);
  var V = 0.0;
  for (var t = r0.z; t < r0.z + r0.w; t++) {
    let q = Ix[t];
    V += det6(S[base + q.x].xyz, S[base + q.y].xyz, S[base + q.z].xyz);
  }
  for (var s = 0u; s < r1.y; s++) {
    let a = S[base + Ix[r1.x + s].x].xyz;
    let b = S[base + Ix[r1.x + (s + 1u) % r1.y].x].xyz;
    V += det6(m, a, b);
  }
  let o = U.oB + id * 3u;
  let sv = S[o + 2u];
  let ax = normalize(normalize(S[base + r1.z].xyz - m) + f0.w * sv.z * vec3f(sv.x, 0.0, sv.y));
  let q = (V - S[o + 1u].w) / U.h;
  let T = select(-f1.w * U.fluid * q * q / f0.y, U.fluid * q * q / f0.y, q < 0.0);
  S[o] = vec4f(ax, select(0.0, T / f0.x, U.fluid > 0.0));
  S[o + 1u] = vec4f(c, V);
  if (f0.z > 0.0) {
    let r = vec2f(c.x - f1.x, c.z - f1.z);
    let d = length(r);
    // Near home it keeps its heading (+x at first); past half the leash it turns round home and back in.
    if (d > 0.5 * f0.z) {
      let u = r / d;
      let pull = min(2.0, d / f0.z);
      let w = vec2f(-u.y * 0.7 - u.x * pull, u.x * 0.7 - u.y * pull);
      S[o + 2u] = vec4f(normalize(w), 1.0, 0.0);
    } else if (S[o + 2u].z == 0.0) {
      S[o + 2u] = vec4f(1.0, 0.0, 1.0, 0.0);
    }
  }
}

@compute @workgroup_size(64) fn integrate(@builtin(global_invocation_id) g: vec3u) {
  let id = g.x;
  if (id >= U.inst * U.n) { return; }
  let p = S[id];
  if (p.w == 0.0) { return; }
  let i = id % U.n;
  let e = Tm[2u * i];
  var v = (p.xyz - S[U.oQ + id].xyz) * exp(-e.x * U.h);
  v = v / (1.0 + e.y * length(v));
  var acc = U.g * e.z;
  if (e.w >= 0.0) {
    let b = S[U.oB + ((id / U.n) * U.nb + u32(e.w)) * 3u];
    acc += b.xyz * b.w;
  }
  S[U.oQ + id] = vec4f(p.xyz, 0.0);
  S[id] = vec4f(p.xyz + v + acc * U.h * U.h, p.w);
}

@compute @workgroup_size(64) fn collide(@builtin(global_invocation_id) g: vec3u) {
  let id = g.x;
  if (id >= U.inst * U.n) { return; }
  var p = S[id];
  if (p.w == 0.0) { return; }
  let r = Tm[2u * (id % U.n) + 1u].x;
  if (U.hasGround != 0u && p.y < U.ground + r) { p.y = U.ground + r; }
  if (U.hasSurface != 0u && p.y > U.surface - r) { p.y = U.surface - r; }
  S[id] = p;
}

fn pairMove(ia: u32, ib: u32, d: vec3f, s: f32) {
  let a = S[ia];
  let b = S[ib];
  S[ia] = vec4f(a.xyz - d * s * a.w, a.w);
  S[ib] = vec4f(b.xyz + d * s * b.w, b.w);
}

fn frameOf(a: vec3f, b: vec3f, d: vec3f) -> mat3x3f {
  let y = normalize(b - a);
  let x0 = d - a;
  let x = normalize(x0 - y * dot(x0, y));
  return mat3x3f(x, y, cross(x, y));
}

fn socketTarget(kind: u32, s: vec3f, c: Con, ok: ptr<function, bool>) -> vec3f {
  let y = clamp(s.y, -1.0, 1.0);
  *ok = false;
  if (kind == 0u) {
    let cone = c.f1.z;
    if (acos(y) <= cone) { return s; }
    let pl = length(vec2f(s.x, s.z));
    if (pl < 1e-9) { return s; }
    *ok = true;
    return vec3f(sin(cone) * s.x / pl, cos(cone), sin(cone) * s.z / pl);
  }
  let flex = atan2(s.z, s.y);
  let outA = atan2(s.x, length(vec2f(s.y, s.z)));
  let fc = clamp(flex, c.f1.z, c.f1.w);
  var oc = 0.0;
  if (kind == 2u) { oc = clamp(outA, c.f2.x, c.f2.y); }
  if (fc == flex && oc == outA) { return s; }
  *ok = true;
  return vec3f(sin(oc), cos(oc) * cos(fc), cos(oc) * sin(fc));
}

fn solveSocket(c: Con, base: u32) {
  let ia = base + c.u0.y;
  let ib = base + c.u0.z;
  let ic = base + c.u0.w;
  let id = base + c.u1.x;
  let a = S[ia].xyz;
  let b = S[ib].xyz;
  let d = S[id].xyz;
  let F = frameOf(a, b, d);
  let Jx = F * c.f0.xyz;
  let Jy = F * vec3f(c.f0.w, c.f1.x, c.f1.y);
  let Jz = cross(Jx, Jy);
  let cv = S[ic].xyz - b;
  let len = length(cv);
  if (len < 1e-9) { return; }
  let un = cv / len;
  var ok = false;
  let t = socketTarget(c.u1.z, vec3f(dot(un, Jx), dot(un, Jy), dot(un, Jz)), c, &ok);
  let alpha = c.f2.z / (U.h * U.h);
  if (ok) {
    let T = t.x * Jx + t.y * Jy + t.z * Jz;
    let gv = S[ic].xyz - (b + T * len);
    let C = length(gv);
    let wc = S[ic].w;
    let wa = S[ia].w;
    if (C > 1e-9 && wc + wa > 0.0) {
      let sc = -C / (wc + wa + alpha) / C;
      S[ic] = vec4f(S[ic].xyz + gv * sc * wc, wc);
      S[ia] = vec4f(S[ia].xyz - gv * sc * wa, wa);
    }
  }
  if (c.u1.y == NONE) { return; }
  let ie = base + c.u1.y;
  let e = S[ie].xyz;
  let ax = normalize(S[ic].xyz - b);
  let ref0 = normalize(F[0] - ax * dot(F[0], ax));
  let se = e - b;
  let along = dot(se, ax);
  let perp = se - ax * along;
  let pl = length(perp);
  if (pl < 1e-9) { return; }
  let side = perp / pl;
  var tau = atan2(dot(cross(ref0, side), ax), dot(ref0, side)) - c.f3.y;
  tau = atan2(sin(tau), cos(tau));
  let tc = clamp(tau, c.f2.w, c.f3.x);
  if (tc == tau) { return; }
  let ang = tc + c.f3.y;
  let want = ref0 * cos(ang) + cross(ax, ref0) * sin(ang);
  let gv = e - (b + ax * along + want * pl);
  let C = length(gv);
  let we = S[ie].w;
  let wd = S[id].w;
  if (C < 1e-9 || we + wd == 0.0) { return; }
  let sc = -C / (we + wd + alpha) / C;
  S[ie] = vec4f(S[ie].xyz + gv * sc * we, we);
  S[id] = vec4f(S[id].xyz - gv * sc * wd, wd);
}

fn qmat(q: vec4f) -> mat3x3f {
  let x = q.x; let y = q.y; let z = q.z; let w = q.w;
  return mat3x3f(
    vec3f(1.0 - 2.0 * (y * y + z * z), 2.0 * (x * y + w * z), 2.0 * (x * z - w * y)),
    vec3f(2.0 * (x * y - w * z), 1.0 - 2.0 * (x * x + z * z), 2.0 * (y * z + w * x)),
    vec3f(2.0 * (x * z + w * y), 2.0 * (y * z - w * x), 1.0 - 2.0 * (x * x + y * y)));
}

fn solveCluster(c: Con, k: u32, base: u32) {
  let off = U.tK + c.u1.z;
  let cnt = c.u1.w;
  var mt = 0.0;
  var cm = vec3f(0.0);
  for (var j = 0u; j < cnt; j++) {
    let p = S[base + bitcast<u32>(Tm[off + j].w)];
    let m = select(1e9, 1.0 / p.w, p.w > 0.0);
    mt += m;
    cm += m * p.xyz;
  }
  cm /= mt;
  var A = mat3x3f(vec3f(0.0), vec3f(0.0), vec3f(0.0));
  for (var j = 0u; j < cnt; j++) {
    let r = Tm[off + j];
    let p = S[base + bitcast<u32>(r.w)];
    let m = select(1e9, 1.0 / p.w, p.w > 0.0);
    let d = m * (p.xyz - cm);
    A[0] += d * r.x; A[1] += d * r.y; A[2] += d * r.z;
  }
  let qo = U.oC + k * U.nc + c.u0.y;
  var q = S[qo];
  for (var it = 0; it < 6; it++) {
    let R = qmat(q);
    let den = abs(dot(R[0], A[0]) + dot(R[1], A[1]) + dot(R[2], A[2])) + 1e-9;
    let om = (cross(R[0], A[0]) + cross(R[1], A[1]) + cross(R[2], A[2])) / den;
    let wl = length(om);
    if (wl < 1e-9) { break; }
    let r = vec4f(om * (sin(wl * 0.5) / wl), cos(wl * 0.5));
    q = normalize(vec4f(r.w * q.xyz + q.w * r.xyz + cross(r.xyz, q.xyz), r.w * q.w - dot(r.xyz, q.xyz)));
  }
  S[qo] = q;
  let R = qmat(q);
  let alpha = c.f0.x / (U.h * U.h);
  for (var j = 0u; j < cnt; j++) {
    let r = Tm[off + j];
    let i = base + bitcast<u32>(r.w);
    let p = S[i];
    if (p.w == 0.0) { continue; }
    let goal = cm + R * r.xyz;
    S[i] = vec4f(p.xyz + (goal - p.xyz) * (p.w / (p.w + alpha)), p.w);
  }
}

fn solveVolume(c: Con, k: u32, base: u32) {
  let lo = c.u0.y;
  let cnt = c.u0.z;
  let gb = U.oG + base;
  for (var i = lo; i < lo + cnt; i++) { S[gb + i] = vec4f(0.0); }
  var V = 0.0;
  for (var t = c.u1.z; t < c.u1.z + c.u1.w; t++) {
    let q = Ix[t];
    let a = S[base + q.x].xyz;
    let b = S[base + q.y].xyz;
    let d = S[base + q.z].xyz;
    V += dot(a, cross(b, d)) / 6.0;
    S[gb + q.x] += vec4f(cross(b, d) / 6.0, 0.0);
    S[gb + q.y] += vec4f(cross(d, a) / 6.0, 0.0);
    S[gb + q.z] += vec4f(cross(a, b) / 6.0, 0.0);
  }
  var den = 0.0;
  for (var i = lo; i < lo + cnt; i++) { let gv = S[gb + i].xyz; den += S[base + i].w * dot(gv, gv); }
  let dl = -(V - c.f0.x) / (den + c.f0.y / (U.h * U.h));
  for (var i = lo; i < lo + cnt; i++) {
    let p = S[base + i];
    S[base + i] = vec4f(p.xyz + p.w * S[gb + i].xyz * dl, p.w);
  }
}

@compute @workgroup_size(64) fn solve(@builtin(global_invocation_id) g: vec3u) {
  let id = g.x;
  if (id >= U.inst * U.count) { return; }
  let k = id / U.count;
  let c = Cs[U.start + id % U.count];
  let base = k * U.n;
  let ty = c.u0.x;
  if (ty == ${SOFT.DISTANCE}u) {
    let ia = base + c.u0.y;
    let ib = base + c.u0.z;
    let w = S[ia].w + S[ib].w;
    if (w == 0.0) { return; }
    var rest = c.f0.x;
    if (c.u0.w != NONE) { rest = c.f0.z * distance(S[base + c.u1.x].xyz, S[base + c.u0.w].xyz); }
    let dv = S[ib].xyz - S[ia].xyz;
    let d = length(dv);
    if (d < 1e-9) { return; }
    pairMove(ia, ib, dv, (rest - d) / (w + c.f0.y / (U.h * U.h)) / d);
  } else if (ty == ${SOFT.MUSCLE}u) {
    let ia = base + c.u0.y;
    let ib = base + c.u0.z;
    let o = U.oM + k * U.nm + c.u1.z;
    let st = S[o];
    let dv = S[ib].xyz - S[ia].xyz;
    let L = length(dv);
    let ln = (L - c.f0.z) / c.f0.y;
    let v = st.w + ((L - st.y) / (U.h * c.f0.w * c.f0.y) - st.w) * min(1.0, U.h / 0.02);
    let force = c.f0.x * (st.x * fl(ln) * fv(v) + fp(ln));
    S[o] = vec4f(st.x, L, force, v);
    let w = S[ia].w + S[ib].w;
    if (!(force > 0.0) || L < 1e-9 || w == 0.0) { return; }
    pairMove(ia, ib, dv, (-L / (w + L / force / (U.h * U.h))) / L);
  } else if (ty == ${SOFT.SOCKET}u) {
    solveSocket(c, base);
  } else if (ty == ${SOFT.CLUSTER}u) {
    solveCluster(c, k, base);
  } else if (ty == ${SOFT.VOLUME}u) {
    solveVolume(c, k, base);
  }
}
`

// The skin: solved points to field primitive records (lucidleangoose field-gpu.js; field-portable.js
// packPrimitive for the taper words). Only geometry words are written; kind, finish, colour and emission
// stay as the CPU packed them. U.k: the instance; U.slot: its first record; U.nskin: entries.
const SKINNER = /* wgsl */ `${COMMON}
@group(0) @binding(0) var<storage, read> S: array<vec4f>;
@group(0) @binding(1) var<storage, read> E: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> O: array<f32>;
@group(0) @binding(3) var<uniform> U: Params;

fn put3(i: u32, v: vec3f) { O[i] = v.x; O[i + 1u] = v.y; O[i + 2u] = v.z; }
// A rotation matrix with columns x, y, z to a quaternion (x, y, z, w), and the bone frame of a unit axis.
fn matQuat(x: vec3f, y: vec3f, z: vec3f) -> vec4f {
  let t = x.x + y.y + z.z;
  if (t > 0.0) { let s = 0.5 / sqrt(t + 1.0); return vec4f((y.z - z.y) * s, (z.x - x.z) * s, (x.y - y.x) * s, 0.25 / s); }
  if (x.x > y.y && x.x > z.z) { let s = 2.0 * sqrt(1.0 + x.x - y.y - z.z); return vec4f(0.25 * s, (y.x + x.y) / s, (z.x + x.z) / s, (y.z - z.y) / s); }
  if (y.y > z.z) { let s = 2.0 * sqrt(1.0 + y.y - x.x - z.z); return vec4f((y.x + x.y) / s, 0.25 * s, (z.y + y.z) / s, (z.x - x.z) / s); }
  let s = 2.0 * sqrt(1.0 + z.z - x.x - y.y);
  return vec4f((z.x + x.z) / s, (z.y + y.z) / s, 0.25 * s, (x.y - y.x) / s);
}
fn boneQuat(d: vec3f) -> vec4f {
  var s = sqrt(max(0.0, 1.0 - d.x * d.x));
  var x = vec3f(1.0 - d.x * d.x, -d.x * d.y, -d.x * d.z) / max(s, 1e-12);
  if (s <= 1e-4) { s = sqrt(max(1e-12, 1.0 - d.z * d.z)); x = vec3f(-d.z * d.x, -d.z * d.y, 1.0 - d.z * d.z) / s; }
  return matQuat(x, d, cross(x, d));
}

@compute @workgroup_size(64) fn skin(@builtin(global_invocation_id) g: vec3u) {
  let id = g.x;
  if (id >= U.nskin) { return; }
  let e = E[2u * id];
  let f = E[2u * id + 1u];
  let kind = bitcast<u32>(e.x);
  let base = U.k * U.n;
  let i = (U.slot + bitcast<u32>(e.w)) * 24u;
  let a = S[base + bitcast<u32>(e.y)].xyz;
  if (kind == 0u) { put3(i, a); return; }
  let b = S[base + bitcast<u32>(e.z)].xyz;
  if (kind == 4u) {
    // a quadratic sweep: start, control, end, the ends pulled toward the control by f.x and f.y (0.5 each:
    // a quadratic B-spline piece, so consecutive sweeps join with one tangent); radii stay as the CPU packed them
    put3(i, mix(a, b, f.x));
    put3(i + 4u, b);
    put3(i + 8u, mix(S[base + bitcast<u32>(f.z)].xyz, b, f.y));
    return;
  }
  if (kind == 3u) {
    // a bell (field-shader.js bellDistance): the apex a and three margin points b, c, d a quarter turn apart.
    // Origin the apex, +y the axis from the margin's centre to the apex, dim.x the margin radius, dim.y the
    // apex's height over the margin; the profile, bulge and finish stay as the CPU packed them.
    let c = S[base + bitcast<u32>(f.z)].xyz;
    let d = S[base + bitcast<u32>(f.w)].xyz;
    let mid = 0.5 * (b + d);
    var axis = a - mid;
    let hm = length(axis);
    axis = select(vec3f(0.0, 1.0, 0.0), axis / hm, hm > 1e-8);
    let off = c - mid;
    let rm = 0.5 * (0.5 * length(b - d) + length(off - axis * dot(off, axis)));
    put3(i, a);
    let r = axis.y + 1.0;
    var q = vec4f(0.0, 0.0, 1.0, 0.0);
    if (r >= 1e-6) { q = normalize(vec4f(axis.z, 0.0, -axis.x, r)); }
    O[i + 4u] = q.x; O[i + 5u] = q.y; O[i + 6u] = q.z; O[i + 7u] = q.w;
    O[i + 8u] = rm;
    O[i + 9u] = hm;
    return;
  }
  if (kind == 2u) {
    // a membrane (field-portable.js packPrimitive): a, the triangle's frame x y z, thickness, |b-a|, c in it
    let c = S[base + bitcast<u32>(f.z)].xyz;
    let dc = c - a;
    var x = b - a;
    let lx = length(x);
    if (lx == 0.0) { x = dc; }
    if (dot(x, x) == 0.0) { x = vec3f(1.0, 0.0, 0.0); }
    x = normalize(x);
    var z = cross(x, dc);
    if (dot(z, z) < 1e-24) { z = cross(x, select(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), abs(x.y) < 0.9)); }
    z = normalize(z);
    let y = cross(z, x);
    put3(i, a);
    put3(i + 16u, x);
    put3(i + 4u, y);
    put3(i + 20u, z);
    O[i + 7u] = f.x;
    O[i + 8u] = lx;
    O[i + 9u] = dot(x, dc);
    O[i + 10u] = dot(y, dc);
    return;
  }
  let dv = b - a;
  let len = length(dv);
  let h = 0.5 * len;
  var d = vec3f(0.0, 1.0, 0.0);
  if (len > 1e-8) { d = dv / len; }
  put3(i, 0.5 * (a + b));
  // the bone frame (lucidleangoose field-rest.js boneQuat): y along the axis, x as near +x as the axis allows, so
  // the hair's pattern turns with the bone and not with the swing
  var q = vec4f(0.0, 0.0, 0.0, 1.0);
  if (len > 1e-8) { q = boneQuat(d); }
  O[i + 4u] = q.x; O[i + 5u] = q.y; O[i + 6u] = q.z; O[i + 7u] = q.w;
  put3(i + 8u, vec3f(f.x, h, f.y));
  put3(i + 16u, d);
  if (2.0 * h <= abs(f.x - f.y)) {
    O[i + 19u] = 0.0; O[i + 20u] = 0.0;
    let z = select(h, -h, f.x >= f.y);
    O[i + 21u] = z; O[i + 22u] = z;
    O[i + 23u] = max(f.x, f.y);
  } else {
    let slope = (f.x - f.y) / (2.0 * h);
    O[i + 19u] = slope;
    O[i + 20u] = slope / sqrt(1.0 - slope * slope);
    O[i + 21u] = -h; O[i + 22u] = h;
    O[i + 23u] = 0.5 * (f.x + f.y);
  }
}
`

const STAGES = ['pin', 'activate', 'hydro', 'integrate', 'solve', 'collide']
const PARAM_STRIDE = 256

/**
 * Steps `instances` copies of a compiled soft model (compileSoft) on the GPU. Host data per frame: the
 * kinematic points' poses (setPose / host arrays) and host muscle excitations. Use: step(encoder, dt) once per
 * frame, skin(encoder, target, slots) for each field batch that draws the model.
 */
export class SoftSolverGPU {
  constructor(device, model, { instances = 1, initial = null } = {}) {
    this.device = device
    this.model = model
    this.instances = instances
    const I = instances,
      { n } = model
    const nm = model.muscles.length,
      nc = model.clusters.length,
      nb = model.bodies.length,
      na = model.anchors.length
    this.layout = { n, nm, nc, nb, na, oQ: I * n, oG: 2 * I * n, oM: 3 * I * n, oC: 3 * I * n + I * nm, oB: 3 * I * n + I * nm + I * nc }
    const stateVec4 = this.layout.oB + I * nb * 3
    this.time = 0
    // template: per point 2 vec4, per muscle 2, cluster members, per body 2
    const tM = 2 * n,
      tK = tM + 2 * nm,
      tB = tK + model.members.length
    const tm = new Float32Array(Math.max(4, (tB + 2 * nb) * 4))
    const tmU = new Uint32Array(tm.buffer)
    tm.set(model.ptmpl.subarray(0, n * 8), 0)
    const muscleEnds = []
    for (let c = 0; c < model.count; c++) if (model.conU[c * 24] === SOFT.MUSCLE) muscleEnds[model.conU[c * 24 + 6]] = [model.conU[c * 24 + 1], model.conU[c * 24 + 2]]
    model.muscles.forEach((m, j) => {
      const o = (tM + 2 * j) * 4
      tm.set([m.mode, m.hz, m.duty, m.phase], o)
      tmU[o + 4] = muscleEnds[j][0]
      tmU[o + 5] = muscleEnds[j][1]
      tm[o + 6] = m.steer
      tm[o + 7] = m.body
    })
    model.members.forEach((r, j) => {
      const o = (tK + j) * 4
      tm.set([r[0], r[1], r[2]], o)
      tmU[o + 3] = r[3]
    })
    model.bodies.forEach((b, j) => {
      const o = (tB + 2 * j) * 4
      tm.set([b.mass, b.aperture, b.leash, b.deflect, b.home[0], b.home[1], b.home[2], b.refill], o)
    })
    const iB = model.tris.length
    const ix = new Uint32Array(Math.max(4, (iB + 2 * nb) * 4))
    model.tris.forEach((t, j) => ix.set([t[0], t[1] ?? 0, t[2] ?? 0, 0], j * 4))
    model.bodies.forEach((b, j) => ix.set([b.p0, b.count, b.triOff, b.triCount, b.ringOff, b.ringCount, b.apex, 0], (iB + 2 * j) * 4))
    Object.assign(this.layout, { tM, tK, tB, iB })
    const usage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC
    const make = (data, label, bytes = data.byteLength) => {
      const buf = device.createBuffer({ size: Math.max(16, Math.ceil(bytes / 16) * 16), usage, label })
      if (data) device.queue.writeBuffer(buf, 0, data)
      return buf
    }
    this.state = make(null, 'Soft state', stateVec4 * 16)
    this.tmpl = make(tm, 'Soft template')
    this.cons = make(new Uint8Array(model.con), 'Soft constraints')
    this.ix = make(ix, 'Soft indices')
    this.hostData = new Float32Array(Math.max(4, (I * na + I * nm) * 4))
    this.hostU = new Uint32Array(this.hostData.buffer)
    for (let k = 0; k < I; k++) model.anchors.forEach(({ i }, j) => (this.hostU[(k * na + j) * 4 + 3] = i))
    this.host = make(this.hostData, 'Soft host poses')
    this.upload(initial)
    // dispatch list for one frame
    const S = model.substeps
    // [stage, substep, threads, first constraint, constraints]
    this.plan = [['pin', 0, I * na]]
    for (let s = 0; s < S; s++) {
      this.plan.push(['activate', s, I * nm], ['hydro', s, I * nb], ['integrate', s, I * n])
      for (const [start, count] of model.colours) this.plan.push(['solve', s, I * count, start, count])
      this.plan.push(['collide', s, I * n])
    }
    this.plan = this.plan.filter((p) => p[2] > 0)
    this.params = device.createBuffer({ size: this.plan.length * PARAM_STRIDE, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST, label: 'Soft params' })
    this.paramData = new ArrayBuffer(this.plan.length * PARAM_STRIDE)
    const module = device.createShaderModule({ code: SOLVER, label: 'Soft XPBD' })
    const layout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        ...[1, 2, 3, 4].map((binding) => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } })),
        { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: 128 } },
      ],
    })
    const pl = device.createPipelineLayout({ bindGroupLayouts: [layout] })
    this.pipes = Object.fromEntries(STAGES.map((e) => [e, device.createComputePipeline({ layout: pl, compute: { module, entryPoint: e } })]))
    this.group = device.createBindGroup({
      layout,
      entries: [this.state, this.tmpl, this.cons, this.ix, this.host].map((buffer, binding) => ({ binding, resource: { buffer } })).concat([{ binding: 5, resource: { buffer: this.params, size: 128 } }]),
    })
    const skinModule = device.createShaderModule({ code: SKINNER, label: 'Soft skin' })
    this.skinLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform', minBindingSize: 128 } },
      ],
    })
    this.skinPipe = device.createComputePipeline({ layout: device.createPipelineLayout({ bindGroupLayouts: [this.skinLayout] }), compute: { module: skinModule, entryPoint: 'skin' } })
    this.targets = new Map()
  }
  /** Upload a whole state (the CPU solver's: P, Q, M, C, B per instance), or the model's rest state. */
  upload(cpu = null) {
    const { model, instances: I } = this
    const L = this.layout
    const st = new Float32Array((L.oB + I * L.nb * 3) * 4)
    for (let k = 0; k < I; k++) {
      st.set(cpu?.P.subarray(k * L.n * 4, (k + 1) * L.n * 4) ?? model.pos, k * L.n * 4)
      st.set(cpu?.Q.subarray(k * L.n * 4, (k + 1) * L.n * 4) ?? model.pos, (L.oQ + k * L.n) * 4)
      model.muscles.forEach((m, j) => st.set(cpu ? cpu.M.subarray((k * L.nm + j) * 4, (k * L.nm + j + 1) * 4) : [0, m.rest, 0, 0], (L.oM + k * L.nm + j) * 4))
      for (let c = 0; c < L.nc; c++) st.set(cpu ? cpu.C.subarray((k * L.nc + c) * 4, (k * L.nc + c + 1) * 4) : [0, 0, 0, 1], (L.oC + k * L.nc + c) * 4)
      model.bodies.forEach((b, j) => {
        const o = (L.oB + (k * L.nb + j) * 3) * 4
        if (cpu) st.set(cpu.B.subarray((k * L.nb + j) * 12, (k * L.nb + j + 1) * 12), o)
        else st.set([0, 1, 0, 0, b.home[0], b.home[1], b.home[2], b.rest, 0, 0, 0, 0], o)
      })
    }
    this.device.queue.writeBuffer(this.state, 0, st)
    if (cpu) this.time = cpu.time
  }
  /** Host poses (Float32Array I*n*4, as SoftXpbd.A) and excitations (I*nm, as SoftXpbd.U). */
  setHost(A, Uex = null) {
    const { model, instances: I } = this
    const { n, na, nm } = this.layout
    const h = this.hostData
    for (let k = 0; k < I; k++)
      model.anchors.forEach(({ i }, j) => {
        const o = (k * na + j) * 4,
          s = (k * n + i) * 4
        h[o] = A[s]
        h[o + 1] = A[s + 1]
        h[o + 2] = A[s + 2]
      })
    if (Uex) for (let j = 0; j < I * nm; j++) h[(I * na + j) * 4] = Uex[j]
    this.device.queue.writeBuffer(this.host, 0, h)
  }
  _params(e, h, time, start = 0, count = 0, extra = {}) {
    const { model, instances } = this
    const L = this.layout
    const f = new Float32Array(this.paramData, e * PARAM_STRIDE, 32)
    const u = new Uint32Array(this.paramData, e * PARAM_STRIDE, 32)
    f[0] = h
    f[1] = time
    u.set([start, count, instances, L.n, L.nm, L.nc, L.nb, L.na, L.oQ, L.oG, L.oM, L.oC, L.oB, L.tM, L.tK, L.tB, L.iB, extra.slot ?? 0], 2)
    f.set(model.medium.gravity, 20)
    f[23] = model.medium.fluid
    f[24] = model.medium.surface ?? 0
    f[25] = model.medium.ground ?? 0
    u[26] = model.medium.surface != null ? 1 : 0
    u[27] = model.medium.ground != null ? 1 : 0
    f[28] = model.activation[0]
    f[29] = model.activation[1]
    u[30] = extra.k ?? 0
    u[31] = extra.nskin ?? 0
  }
  /** Encode one frame of dt seconds (one compute pass, one uniform upload). timestampWrites: GPU timing. */
  step(encoder, dt, { timestampWrites } = {}) {
    if (!(dt > 0)) return
    dt = Math.min(dt, 0.1)
    const S = this.model.substeps,
      h = dt / S
    this.plan.forEach((p, e) => this._params(e, h, this.time + (p[1] + 1) * h, p[3] ?? 0, p[4] ?? 0))
    this.time += dt
    this.device.queue.writeBuffer(this.params, 0, this.paramData)
    const pass = encoder.beginComputePass(timestampWrites ? { label: 'Soft XPBD', timestampWrites } : { label: 'Soft XPBD' })
    this.plan.forEach((p, e) => {
      pass.setPipeline(this.pipes[p[0]])
      pass.setBindGroup(0, this.group, [e * PARAM_STRIDE])
      pass.dispatchWorkgroups(Math.ceil(p[2] / 64))
    })
    pass.end()
  }
  /**
   * Write the skin of instance k into a field batch's primitive buffer. entries: [{ kind, a, b, slot, r }] (slot:
   * the primitive's record index in that buffer). Cached per target buffer.
   */
  skin(encoder, target, entries, k = 0) {
    let t = this.targets.get(target)
    if (!t || t.entries !== entries) {
      const data = new Float32Array(Math.max(8, entries.length * 8))
      const du = new Uint32Array(data.buffer)
      entries.forEach((e, j) => {
        du.set([e.kind, e.a, e.b ?? e.a, e.slot], j * 8)
        data[j * 8 + 4] = e.r?.[0] ?? 0
        data[j * 8 + 5] = e.r?.[1] ?? 0
        du[j * 8 + 6] = e.c ?? e.a
        du[j * 8 + 7] = e.d ?? e.a
      })
      const E = this.device.createBuffer({ size: data.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST, label: 'Soft skin entries' })
      this.device.queue.writeBuffer(E, 0, data)
      const P = this.device.createBuffer({ size: PARAM_STRIDE, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST, label: 'Soft skin params' })
      const group = this.device.createBindGroup({
        layout: this.skinLayout,
        entries: [this.state, E, target, P].map((buffer, binding) => ({ binding, resource: { buffer } })),
      })
      t = { entries, E, P, group, k: -1 }
      this.targets.set(target, t)
    }
    if (t.k !== k) {
      const keep = this.paramData
      this.paramData = new ArrayBuffer(PARAM_STRIDE)
      this._params(0, 0, 0, 0, 0, { k, nskin: entries.length })
      this.device.queue.writeBuffer(t.P, 0, this.paramData)
      this.paramData = keep
      t.k = k
    }
    const pass = encoder.beginComputePass({ label: 'Soft skin' })
    pass.setPipeline(this.skinPipe)
    pass.setBindGroup(0, t.group)
    pass.dispatchWorkgroups(Math.ceil(entries.length / 64))
    pass.end()
  }
  /** Read the points back (tests and benches only; the render loop never calls this). */
  async read() {
    const L = this.layout
    const bytes = (L.oB + this.instances * L.nb * 3) * 16
    const buf = this.device.createBuffer({ size: bytes, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    const enc = this.device.createCommandEncoder()
    enc.copyBufferToBuffer(this.state, 0, buf, 0, bytes)
    this.device.queue.submit([enc.finish()])
    await buf.mapAsync(GPUMapMode.READ)
    const all = new Float32Array(buf.getMappedRange().slice(0))
    buf.unmap()
    buf.destroy()
    const I = this.instances
    return {
      P: all.subarray(0, I * L.n * 4),
      Q: all.subarray(L.oQ * 4, (L.oQ + I * L.n) * 4),
      M: all.subarray(L.oM * 4, (L.oM + I * L.nm) * 4),
      B: all.subarray(L.oB * 4),
    }
  }
  destroy() {
    for (const b of [this.state, this.tmpl, this.cons, this.ix, this.host, this.params]) b.destroy()
    for (const t of this.targets.values()) {
      t.E.destroy()
      t.P.destroy()
    }
  }
}

// ============================================================================
// Lucid's physics bridge (physics-bridge.js): named particles, distance and position constraints. The GPU
// path builds a soft model from them and runs SoftSolverGPU (reading positions back, as the bridge's uniforms
// need them on the CPU); the CPU path is stepCPU below.
// ============================================================================

export class XPBDPhysicsGPU {
  constructor() {
    this.device = null
    this.particles = []
    this.distConstraints = []
    this.posConstraints = []
    this.isGPU = false
    this.initialized = false
    this.solver = null
    this.params = { dt: 1 / 60, gravity: [0, -9.8, 0], damping: 0.99, groundY: -2, iterations: 4 }
    this.paramBindings = new Map()
  }

  async initGPU() {
    if (!globalThis.navigator?.gpu) return false
    try {
      const adapter = await navigator.gpu.requestAdapter()
      if (!adapter) return false
      this.device = await adapter.requestDevice()
      this.isGPU = true
      return true
    } catch (err) {
      console.warn('WebGPU init failed:', err)
      return false
    }
  }

  addParticle(config) {
    const particle = {
      pos: config.pos || [0, 0, 0],
      prevPos: config.pos ? [...config.pos] : [0, 0, 0],
      velocity: config.velocity || [0, 0, 0],
      invMass: config.mass > 0 ? 1.0 / config.mass : 0,
      radius: config.radius || 0.1,
      name: config.name || null,
    }
    const idx = this.particles.length
    this.particles.push(particle)
    if (particle.name) this.paramBindings.set(particle.name, idx)
    return idx
  }

  addDistanceConstraint(particleA, particleB, restLength = null, compliance = 0) {
    if (restLength === null) {
      const a = this.particles[particleA].pos,
        b = this.particles[particleB].pos
      restLength = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    }
    this.distConstraints.push({ particleA, particleB, restLength, compliance })
  }

  addPositionConstraint(particle, target, compliance = 0.001) {
    this.posConstraints.push({ particle, target: [...target], compliance })
  }

  updatePositionTarget(constraintIdx, target) {
    if (constraintIdx < this.posConstraints.length) this.posConstraints[constraintIdx].target = [...target]
  }

  /** The bridge's bodies as a soft model: a target is a kinematic point with a zero-length compliant link. */
  softModel() {
    const { params } = this
    const points = this.particles.map((p, i) => ({ id: 'p' + i, at: p.pos, mass: p.invMass ? 1 / p.invMass : 0, pose: !p.invMass, radius: p.radius, damping: -Math.log(params.damping) / params.dt }))
    this.posConstraints.forEach((c, i) => points.push({ id: 't' + i, at: c.target, pose: true }))
    return {
      medium: { gravity: params.gravity, ground: params.groundY },
      substeps: params.iterations,
      points,
      constraints: [
        ...this.distConstraints.map((c) => ({ type: 'distance', a: 'p' + c.particleA, b: 'p' + c.particleB, rest: c.restLength, compliance: c.compliance })),
        ...this.posConstraints.map((c, i) => ({ type: 'distance', a: 'p' + c.particle, b: 't' + i, rest: 0, compliance: c.compliance })),
      ],
    }
  }

  buildBuffers() {
    if (!this.isGPU) return
    this.model = compileSoft(this.softModel())
    this.solver = new SoftSolverGPU(this.device, this.model)
    this.anchorPoses = new Float32Array(this.model.n * 4)
    this.anchorPoses.set(this.model.pos)
    this.initialized = true
  }

  async stepGPU() {
    if (!this.initialized) return
    const base = this.particles.length
    this.posConstraints.forEach((c, i) => this.anchorPoses.set(c.target, (base + i) * 4))
    this.solver.setHost(this.anchorPoses)
    const enc = this.device.createCommandEncoder()
    this.solver.step(enc, this.params.dt)
    this.device.queue.submit([enc.finish()])
    const { P, Q } = await this.solver.read()
    const dt = this.params.dt / this.params.iterations
    this.particles.forEach((p, i) => {
      p.pos = [P[i * 4], P[i * 4 + 1], P[i * 4 + 2]]
      p.velocity = [0, 1, 2].map((c) => (P[i * 4 + c] - Q[i * 4 + c]) / dt)
    })
  }

  /**
   * Run one physics step (CPU fallback)
   */
  stepCPU() {
    const dt = this.params.dt;
    const gravity = this.params.gravity;
    const damping = this.params.damping;

    // Integrate
    for (const p of this.particles) {
      if (p.invMass === 0) continue;

      const velocity = [
        p.pos[0] - p.prevPos[0],
        p.pos[1] - p.prevPos[1],
        p.pos[2] - p.prevPos[2]
      ];

      p.prevPos = [...p.pos];
      p.pos[0] += velocity[0] * damping + gravity[0] * dt * dt;
      p.pos[1] += velocity[1] * damping + gravity[1] * dt * dt;
      p.pos[2] += velocity[2] * damping + gravity[2] * dt * dt;
    }

    // Constraint iterations
    for (let iter = 0; iter < this.params.iterations; iter++) {
      // Distance constraints
      for (const c of this.distConstraints) {
        const pA = this.particles[c.particleA];
        const pB = this.particles[c.particleB];

        const wSum = pA.invMass + pB.invMass;
        if (wSum === 0) continue;

        const diff = [
          pB.pos[0] - pA.pos[0],
          pB.pos[1] - pA.pos[1],
          pB.pos[2] - pA.pos[2]
        ];
        const dist = Math.sqrt(diff[0]**2 + diff[1]**2 + diff[2]**2);
        if (dist < 0.0001) continue;

        const C = dist - c.restLength;
        const alpha = c.compliance / (dt * dt);
        const lambda = C / (wSum + alpha);

        const n = [diff[0]/dist, diff[1]/dist, diff[2]/dist];

        if (pA.invMass > 0) {
          pA.pos[0] += n[0] * lambda * pA.invMass;
          pA.pos[1] += n[1] * lambda * pA.invMass;
          pA.pos[2] += n[2] * lambda * pA.invMass;
        }
        if (pB.invMass > 0) {
          pB.pos[0] -= n[0] * lambda * pB.invMass;
          pB.pos[1] -= n[1] * lambda * pB.invMass;
          pB.pos[2] -= n[2] * lambda * pB.invMass;
        }
      }

      // Position constraints
      for (const c of this.posConstraints) {
        const p = this.particles[c.particle];
        if (p.invMass === 0) continue;

        const diff = [
          c.target[0] - p.pos[0],
          c.target[1] - p.pos[1],
          c.target[2] - p.pos[2]
        ];
        const dist = Math.sqrt(diff[0]**2 + diff[1]**2 + diff[2]**2);
        if (dist < 0.0001) continue;

        const alpha = c.compliance / (dt * dt);
        const lambda = dist / (p.invMass + alpha);

        const n = [diff[0]/dist, diff[1]/dist, diff[2]/dist];
        p.pos[0] += n[0] * lambda * p.invMass;
        p.pos[1] += n[1] * lambda * p.invMass;
        p.pos[2] += n[2] * lambda * p.invMass;
      }

      // Ground collision
      for (const p of this.particles) {
        if (p.invMass === 0) continue;

        const groundContact = this.params.groundY + p.radius;
        if (p.pos[1] < groundContact) {
          p.pos[1] = groundContact;
        }
      }

      // Bounds/wall collision (X and Z bounds)
      const bounds = this.params.bounds;
      if (bounds) {
        for (const p of this.particles) {
          if (p.invMass === 0) continue;
          const r = p.radius;

          // X bounds
          if (bounds.minX !== undefined && p.pos[0] - r < bounds.minX) {
            p.pos[0] = bounds.minX + r;
          }
          if (bounds.maxX !== undefined && p.pos[0] + r > bounds.maxX) {
            p.pos[0] = bounds.maxX - r;
          }

          // Z bounds
          if (bounds.minZ !== undefined && p.pos[2] - r < bounds.minZ) {
            p.pos[2] = bounds.minZ + r;
          }
          if (bounds.maxZ !== undefined && p.pos[2] + r > bounds.maxZ) {
            p.pos[2] = bounds.maxZ - r;
          }
        }
      }
    }

    // Particle-particle collision (simple separation, no interpenetration)
    for (let i = 0; i < this.particles.length; i++) {
      const pA = this.particles[i];
      if (pA.invMass === 0) continue;

      for (let j = i + 1; j < this.particles.length; j++) {
        const pB = this.particles[j];
        if (pB.invMass === 0) continue;

        const dx = pB.pos[0] - pA.pos[0];
        const dy = pB.pos[1] - pA.pos[1];
        const dz = pB.pos[2] - pA.pos[2];
        const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
        const minDist = pA.radius + pB.radius;

        if (dist < minDist && dist > 0.0001) {
          // Separate particles
          const overlap = minDist - dist;
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;

          // Distribute separation based on inverse mass
          const wSum = pA.invMass + pB.invMass;
          const ratioA = pA.invMass / wSum;
          const ratioB = pB.invMass / wSum;

          pA.pos[0] -= nx * overlap * ratioA;
          pA.pos[1] -= ny * overlap * ratioA;
          pA.pos[2] -= nz * overlap * ratioA;

          pB.pos[0] += nx * overlap * ratioB;
          pB.pos[1] += ny * overlap * ratioB;
          pB.pos[2] += nz * overlap * ratioB;
        }
      }
    }

    // Update velocities
    for (const p of this.particles) {
      if (p.invMass === 0) continue;
      p.velocity = [
        (p.pos[0] - p.prevPos[0]) / dt,
        (p.pos[1] - p.prevPos[1]) / dt,
        (p.pos[2] - p.prevPos[2]) / dt
      ];
    }
  }

  /**
   * Run one physics step (auto-selects GPU or CPU)
   */
  async step() {
    if (this.isGPU && this.initialized) {
      await this.stepGPU();
    } else {
      this.stepCPU();
    }
  }

  /**
   * Get particle positions as param values for SDF uniforms
   * @returns {Object} Map of paramName -> [x, y, z]
   */
  getParamValues() {
    const values = {};

    for (const [name, idx] of this.paramBindings) {
      const p = this.particles[idx];
      values[name] = [...p.pos];
      values[`${name}_vel`] = [...p.velocity];
    }

    return values;
  }

  /**
   * Apply impulse to a named particle
   * @param {string} name - Particle name
   * @param {number[]} impulse - Impulse vector
   */
  applyImpulse(name, impulse) {
    const idx = this.paramBindings.get(name);
    if (idx === undefined) return;

    const p = this.particles[idx];
    if (p.invMass === 0) return;

    // Impulse changes velocity: Δv = impulse / mass
    p.velocity[0] += impulse[0] * p.invMass;
    p.velocity[1] += impulse[1] * p.invMass;
    p.velocity[2] += impulse[2] * p.invMass;

    // Update prevPos to reflect new velocity (for Verlet)
    const dt = this.params.dt;
    p.prevPos[0] = p.pos[0] - p.velocity[0] * dt;
    p.prevPos[1] = p.pos[1] - p.velocity[1] * dt;
    p.prevPos[2] = p.pos[2] - p.velocity[2] * dt;
    if (this.solver) {
      // the GPU keeps velocity as the previous position of each substep
      const h = dt / this.params.iterations;
      const q = new Float32Array([0, 1, 2].map((c) => p.pos[c] - p.velocity[c] * h).concat(0));
      this.device.queue.writeBuffer(this.solver.state, (this.solver.layout.oQ + idx) * 16, q);
    }
  }
}

