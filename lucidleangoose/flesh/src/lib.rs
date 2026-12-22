//! Soft tissue between bones and skin: tetrahedra of fat, fascia, muscle and other tissue that follow a moving skeleton one way.
//! Units: m, kg, s, Pa. Solver: XPBD with small substeps and one pass (Macklin, Müller and others 2016, 2019), the stable neo-Hookean
//! pair of constraints for each tetrahedron (Macklin and Müller 2021), a pull along the fibres for muscle, and lines in the skin and the
//! fascia that resist only stretch. Independent tetrahedra are solved four at a time. Values and measurements: docs/people-body/body-layers.md.
mod four;
use four::*;
const L: usize = 4;
type V = [f32; 3];
/// Place and, as the fourth number, the inverse mass.
type P = [f32; 4];

/// Values of one tetrahedron, from flesh.js.
#[derive(Clone, Copy)] #[repr(C)] pub struct Stuff { pub shear: f32, pub bulk: f32, pub tau: f32, pub fibre: f32, pub tendon: f32, pub muscle: f32, pub dir: V }
type N4 = [f32; 4];
struct Cell { i: [[u32; L]; 4], inv: [[N4; 3]; 3], cs: N4, cb: N4, off: N4, tau: N4, f: [N4; 3], active: N4, tendon: N4, muscle: [u32; L], vol: N4 }
struct Line { i: [[u32; L]; 2], l: N4, c: N4 }
#[derive(Default)] pub struct Body {
    pub rest: Vec<V>, bone: Vec<[u8; 4]>, share: Vec<[f32; 4]>, on: Vec<u16>, pub x: Vec<P>, prev: Vec<P>, v: Vec<V>, pub w: Vec<f32>, mass: Vec<f32>, down: Vec<V>,
    pub base: Vec<V>, from: Vec<V>, cells: Vec<Cell>, lines: Vec<Line>, pub act: Vec<f32>, pub m: Vec<f32>, pub shift: Vec<f32>, pub reset: bool, pub tets: Vec<[u32; 4]>, dm: Vec<[V; 3]>, pub vol0: Vec<f32>, soft: Vec<bool>,
}
fn at(p: P) -> V { [p[0], p[1], p[2]] }
fn sb(a: V, b: V) -> V { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn cr(a: V, b: V) -> V { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn dt3(a: V, b: V) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
/// Order in groups of four that share no node. Free places point to spare nodes that never move.
fn groups<const K: usize>(items: &[[u32; K]], nodes: usize) -> Vec<[usize; L]> {
    let mut left: Vec<usize> = (0..items.len()).collect(); let mut out = vec![]; let mut used = vec![u32::MAX; nodes]; let mut round = 0u32;
    while !left.is_empty() { // each round is one colour
        let mut next = vec![]; let mut now = vec![]; for &t in &left { if items[t].iter().any(|&n| used[n as usize] == round) { next.push(t); } else { for &n in &items[t] { used[n as usize] = round; } now.push(t); } }
        for c in now.chunks(L) { let mut g = [usize::MAX; L]; g[..c.len()].copy_from_slice(c); out.push(g); } left = next; round += 1; }
    out
}
impl Body {
    pub fn new(rest: Vec<V>, bone: Vec<[u8; 4]>, share: Vec<[f32; 4]>, on: Vec<u16>, tets: Vec<[u32; 4]>, stuff: &[Stuff], density: &[f32], lines: &[([u32; 2], f32)], muscles: usize, matrices: usize) -> Body {
        let n = rest.len(); let mut b = Body { x: rest.iter().map(|p| [p[0], p[1], p[2], 0.0]).collect(), prev: rest.iter().map(|p| [p[0], p[1], p[2], 0.0]).collect(), base: rest.clone(), from: rest.clone(), v: vec![[0.0; 3]; n + 8], down: vec![[0.0; 3]; n], act: vec![0.0; muscles], m: vec![0.0; 12 * matrices], shift: vec![0.0; 4 * n], reset: true, ..Default::default() };
        for a in [&mut b.x, &mut b.prev] { for k in 0..8 { a.push([k as f32 * 0.1, -9.0, (k * k) as f32 * 0.01, 0.0]); } }
        let mut mass = vec![0f32; n + 8]; let (mut dm, mut vol) = (vec![], vec![]);
        for (t, q) in tets.iter().enumerate() { let p: [V; 4] = std::array::from_fn(|k| rest[q[k] as usize]); let e = [sb(p[1], p[0]), sb(p[2], p[0]), sb(p[3], p[0])]; let d = dt3(e[0], cr(e[1], e[2])); let c = [cr(e[1], e[2]), cr(e[2], e[0]), cr(e[0], e[1])];
            dm.push(c.map(|r| r.map(|x| x / d))); vol.push(d.abs() / 6.0); for &i in q { mass[i as usize] += density[t] * d.abs() / 24.0; } }
        b.w = mass.iter().enumerate().map(|(i, &m)| if m > 0.0 && i < n && on[i] == u16::MAX { 1.0 / m } else { 0.0 }).collect(); b.mass = mass; for i in 0..n { b.x[i][3] = b.w[i]; }
        for g in groups(&tets, n) { let z = [0.0; L]; let mut c = Cell { i: std::array::from_fn(|k| std::array::from_fn(|_| (n + k) as u32)), inv: [[z; 3]; 3], cs: [1.0; L], cb: [1.0; L], off: z, tau: z, f: [z; 3], active: z, tendon: z, muscle: [0; L], vol: z };
            for (a, &t) in g.iter().enumerate() { if t == usize::MAX { continue; } let s = stuff[t];
                for k in 0..4 { c.i[k][a] = tets[t][k]; } for r in 0..3 { for k in 0..3 { c.inv[r][k][a] = dm[t][r][k]; } } let big = vol[t].max(2e-7); /* a sliver would be too weak to keep its shape */ c.cs[a] = 1.0 / (s.shear * big); c.cb[a] = 1.0 / (s.bulk * big); c.off[a] = 1.0 + s.shear / s.bulk; c.tau[a] = s.tau; c.vol[a] = vol[t];
                for k in 0..3 { c.f[k][a] = s.dir[k]; } c.active[a] = s.fibre; c.tendon[a] = s.tendon; c.muscle[a] = s.muscle as u32; }
            b.cells.push(c); }
        let ends: Vec<[u32; 2]> = lines.iter().map(|l| l.0).collect();
        for g in groups(&ends, n) { let mut c = Line { i: std::array::from_fn(|k| std::array::from_fn(|_| (n + k) as u32)), l: [9.0; L], c: [1.0; L] }; for (a, &t) in g.iter().enumerate() { if t == usize::MAX { continue; } let q = lines[t].0; for k in 0..2 { c.i[k][a] = q[k]; } let d = sb(rest[q[0] as usize], rest[q[1] as usize]); let l = dt3(d, d).sqrt(); c.l[a] = l; c.c[a] = 1.0 / lines[t].1; } b.lines.push(c); }
        b.soft = tets.iter().map(|q| q.iter().any(|&i| b.w[i as usize] > 0.0)).collect(); b.rest = rest; b.bone = bone; b.share = share; b.on = on; b.tets = tets; b.dm = dm; b.vol0 = vol; b
    }
    fn carry(&self, b: usize, p: V) -> V { let m = &self.m[12 * b..12 * b + 12]; std::array::from_fn(|r| m[4 * r] * p[0] + m[4 * r + 1] * p[1] + m[4 * r + 2] * p[2] + m[4 * r + 3]) }
    /// Take the new place of the bones: the target of the nodes on bone, the reference of the rest, the change of the weight.
    fn follow(&mut self) {
        for i in 0..self.rest.len() { self.from[i] = self.base[i]; let p = self.rest[i]; let mut q = [0f32; 3]; let mut up = [0f32; 3];
            for k in 0..4 { let s = self.share[i][k]; if s > 0.0 { let b = self.bone[i][k] as usize; let a = self.carry(b, p); for c in 0..3 { q[c] += s * a[c]; up[c] += s * self.m[12 * b + 4 + c]; } } }
            // The rest shape is the shape of a standing person: her weight is in it. Only the change of direction acts.
            self.down[i] = [9.81 * up[0], 9.81 * up[1] - 9.81, 9.81 * up[2]]; self.base[i] = q; }
    }
    pub fn step(&mut self, dt: f32, sub: usize) {
        self.follow(); let n = self.rest.len();
        let far = (0..n).any(|i| { let d = sb(at(self.x[i]), self.from[i]); let j = sb(self.base[i], self.from[i]); dt3(d, d) > 0.0625 || dt3(j, j) > 0.0625 || !d[0].is_finite() });
        if self.reset || far { for i in 0..n { self.x[i][..3].copy_from_slice(&self.base[i]); self.from[i] = self.base[i]; self.v[i] = [0.0; 3]; } self.reset = false; }
        let h = dt / sub as f32; let (ih, ih2) = (Q::of(1.0 / h), Q::of(1.0 / (h * h)));
        for s in 0..sub { let u = (s + 1) as f32 / sub as f32;
            for i in 0..n { self.prev[i] = self.x[i]; if self.w[i] > 0.0 { for k in 0..3 { self.v[i][k] += h * self.down[i][k]; self.x[i][k] += h * self.v[i][k]; } } else { for k in 0..3 { self.x[i][k] = self.from[i][k] + (self.base[i][k] - self.from[i][k]) * u; } } }
            self.solve(ih, ih2);
            for i in 0..n { let d = sb(at(self.x[i]), at(self.prev[i])); self.v[i] = d.map(|a| a / h); } }
        for i in 0..n { let d = sb(at(self.x[i]), self.base[i]); for k in 0..3 { self.shift[4 * i + k] = d[k]; } }
    }
    fn solve(&mut self, ih: Q, ih2: Q) {
        let (x, prev, act) = (&mut self.x, &self.prev, &self.act);
        #[inline(always)] fn get(a: &[P], i: &[u32; L]) -> [Q; 4] { Q::turn(i.map(|k| Q::get(&a[k as usize]))) }
        #[inline(always)] fn put(a: &mut [P], i: &[u32; L], p: &V3, w: Q) { let r = Q::turn([p[0], p[1], p[2], w]); for l in 0..L { r[l].put(&mut a[i[l] as usize]); } }
        #[inline(always)] fn three(a: &[Q; 4]) -> V3 { [a[0], a[1], a[2]] }
        let (one, zero) = (Q::of(1.0), Q::of(0.0));
        for c in &self.lines { let (p, q) = (get(x, &c.i[0]), get(x, &c.i[1])); let (a, b) = (three(&p), three(&q)); let d = sub(&a, &b); let l = dot(&d, &d).sqrt().max(1e-7); let e = (l - Q::get(&c.l) * Q::of(1.02)).max(0.0);
            if !e.some() { continue; } let s = e / ((p[3] + q[3] + Q::get(&c.c) * ih2) * l); let (u, v) = (s * p[3], s * q[3]);
            put(x, &c.i[0], &std::array::from_fn(|k| a[k] - u * d[k]), p[3]); put(x, &c.i[1], &std::array::from_fn(|k| b[k] + v * d[k]), q[3]); }
        for c in &self.cells {
            let all: [[Q; 4]; 4] = std::array::from_fn(|k| get(x, &c.i[k])); let mut p: [V3; 4] = all.map(|a| three(&a)); let m: [Q; 4] = all.map(|a| a[3]); let o: [V3; 4] = std::array::from_fn(|k| three(&get(prev, &c.i[k]))); let inv = c.inv.map(|r| r.map(|a| Q::get(&a))); let load = |a: &N4| Q::get(a);
            // F by columns of the rest frame: f[a] = sum over edges e of (x_e - x_0) * inv[e][a]
            let grad = |p: &[V3; 4]| -> [V3; 3] { let e = [sub(&p[1], &p[0]), sub(&p[2], &p[0]), sub(&p[3], &p[0])]; std::array::from_fn(|a| std::array::from_fn(|k| e[0][k] * inv[0][a] + e[1][k] * inv[1][a] + e[2][k] * inv[2][a])) };
            // One correction: value, dC/dF by columns, compliance, viscous time.
            let push = |p: &mut [V3; 4], v: Q, d: &[V3; 3], comp: Q, tau: Q| {
                let e: [V3; 3] = std::array::from_fn(|e| std::array::from_fn(|k| d[0][k] * inv[e][0] + d[1][k] * inv[e][1] + d[2][k] * inv[e][2])); let g: [V3; 4] = [std::array::from_fn(|k| zero - e[0][k] - e[1][k] - e[2][k]), e[0], e[1], e[2]];
                let mut s = zero; let mut r = zero; for k in 0..4 { s = s + m[k] * dot(&g[k], &g[k]); r = r + dot(&g[k], &sub(&p[k], &o[k])); }
                let y = tau * ih; let l = (v + y * r) / ((y + one) * s + comp * ih2 + Q::of(1e-12)); for k in 0..4 { let q = l * m[k]; for a in 0..3 { p[k][a] = p[k][a] - q * g[k][a]; } } };
            let f = grad(&p); let r = (dot(&f[0], &f[0]) + dot(&f[1], &f[1]) + dot(&f[2], &f[2])).sqrt().max(1e-6); let q = one / r; let d = f.map(|a| a.map(|b| b * q)); push(&mut p, r, &d, load(&c.cs), load(&c.tau));
            let active = load(&c.active); if active.some() { let f = grad(&p); let way = c.f.map(|a| Q::get(&a)); let u: V3 = std::array::from_fn(|k| f[0][k] * way[0] + f[1][k] * way[1] + f[2][k] * way[2]); let l = dot(&u, &u).sqrt().max(1e-6); let n: V3 = u.map(|a| a / l); let on = Q::get(&c.muscle.map(|m| act[m as usize]));
                // Muscle: a pull that falls to nothing at 70 % of the length. The two ends are tendon: they only resist stretch.
                let end = load(&c.tendon); let e = l - end.pick(one, Q::of(0.7)); let k = end.pick(active, active * on * Q::of(1.0 / 0.3)) * load(&c.vol); let k = e.pick(k, zero); let live = one / (k + Q::of(1e-9)); let d: [V3; 3] = std::array::from_fn(|a| n.map(|b| b * way[a])); push(&mut p, e.max(0.0), &d, live, zero); }
            let f = grad(&p); let a = [cross(&f[1], &f[2]), cross(&f[2], &f[0]), cross(&f[0], &f[1])]; let j = dot(&f[0], &a[0]); push(&mut p, j - load(&c.off), &a, load(&c.cb), zero);
            for k in 0..4 { put(x, &c.i[k], &p[k], m[k]); }
        }
    }
    /// Smallest volume ratio, share of turned tetrahedra, total volume over rest, greatest error of a ratio in the best 99 %.
    pub fn check(&self) -> [f32; 4] { let mut r: Vec<f32> = vec![]; let (mut a, mut b) = (0f64, 0f64); for (t, q) in self.tets.iter().enumerate() { if !self.soft[t] { continue; } let j = self.ratio(t); r.push(j); a += (j * self.vol0[t]) as f64; b += self.vol0[t] as f64; let _ = q; }
        let bad = r.iter().filter(|x| **x <= 0.0).count() as f32 / r.len() as f32; let low = r.iter().cloned().fold(9.0, f32::min); let mut e: Vec<f32> = r.iter().map(|x| (x - 1.0).abs()).collect(); e.sort_by(|a, b| a.total_cmp(b)); [low, bad, (a / b) as f32, e[e.len() * 99 / 100]] }
    pub fn ratio(&self, t: usize) -> f32 { let p = self.tets[t].map(|i| at(self.x[i as usize])); let e = [sb(p[1], p[0]), sb(p[2], p[0]), sb(p[3], p[0])]; let d = dt3(e[0], cr(e[1], e[2])); let q = self.dm[t]; d * dt3(q[0], cr(q[1], q[2])) }
}

// ---- WebAssembly. One body; the caller fills arrays that flesh_room gave.
static mut BODY: Option<Body> = None; static mut OUT: [f32; 8] = [0.0; 8];
#[allow(static_mut_refs)] fn body() -> &'static mut Body { unsafe { BODY.as_mut().unwrap() } }
#[no_mangle] pub extern "C" fn flesh_room(bytes: usize) -> *mut u8 { let mut v = vec![0u32; bytes.div_ceil(4).max(1)]; let p = v.as_mut_ptr() as *mut u8; std::mem::forget(v); p }
/// Arrays: rest (3 f32), bone (4 u8), share (4 f32), on (u16, 65535 = free), tets (4 u32), stuff (9 f32), density (f32), line ends (2 u32), line stiffness (f32).
/// # Safety
/// The pointers come from flesh_room and hold at least the stated numbers.
#[no_mangle] pub unsafe extern "C" fn flesh_new(n: usize, rest: *const V, bone: *const [u8; 4], share: *const [f32; 4], on: *const u16, nt: usize, tets: *const [u32; 4], stuff: *const Stuff, density: *const f32, nl: usize, ends: *const [u32; 2], stiff: *const f32, muscles: usize, matrices: usize) {
    use std::slice::from_raw_parts as s; let lines: Vec<([u32; 2], f32)> = s(ends, nl).iter().cloned().zip(s(stiff, nl).iter().cloned()).collect();
    BODY = Some(Body::new(s(rest, n).to_vec(), s(bone, n).to_vec(), s(share, n).to_vec(), s(on, n).to_vec(), s(tets, nt).to_vec(), s(stuff, nt), s(density, nt), &lines, muscles, matrices)); }
#[no_mangle] pub extern "C" fn flesh_matrices() -> *mut f32 { body().m.as_mut_ptr() }
#[no_mangle] pub extern "C" fn flesh_work() -> *mut f32 { body().act.as_mut_ptr() }
#[no_mangle] pub extern "C" fn flesh_shift() -> *const f32 { body().shift.as_ptr() }
#[no_mangle] pub extern "C" fn flesh_places() -> *const P { body().x.as_ptr() }
#[no_mangle] pub extern "C" fn flesh_reset() { body().reset = true }
#[no_mangle] pub extern "C" fn flesh_step(dt: f32, sub: usize) { body().step(dt, sub) }
#[no_mangle] #[allow(static_mut_refs)] pub extern "C" fn flesh_check() -> *const f32 { let c = body().check(); unsafe { OUT[..4].copy_from_slice(&c); OUT.as_ptr() } }
