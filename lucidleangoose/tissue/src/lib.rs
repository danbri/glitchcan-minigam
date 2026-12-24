//! The tissue volume of a person: tetrahedra from the bones to the skin that follow a moving skeleton one way. Units: m, kg, s, Pa.
//! Vertex block descent (Chen and others 2024): one node after the other goes to the place of least energy. A node may never go so far that a
//! tetrahedron round it turns over, so no tetrahedron does. Record and values: docs/people-body/body-sdf.md, "The tissue volume".
mod four;
mod swing;
use four::*;
type V = [f32; 3];
type N4 = [f32; 4];
/// Four tetrahedra round one node: the other three corners with their gradients, the gradient of the node, stiffness (N/m2 times m3), fibres.
struct Four { i: [[u32; 4]; 3], g: [[N4; 3]; 3], own: [N4; 3], soft: N4, press: N4, goal: N4, tau: N4, fibre: N4, along: N4, dir: [N4; 3], muscle: [u32; 4], pulls: bool }
type Near = Vec<(Q, V3)>;
/// One tetrahedron: gradients of the four corners, volume, shear, bulk, viscous time, stiffness of the fibres, their direction, muscle (255: none).
#[derive(Clone, Copy)] #[repr(C)] pub struct Stuff { shear: f32, bulk: f32, tau: f32, fibre: f32, density: f32, muscle: f32, dir: V }
#[derive(Clone, Copy)] struct Cell { i: [u32; 4], g: [V; 4], vol: f32, s: Stuff }
/// The nearest place to p on a triangle.
fn closest(p: V, c: [V; 3]) -> V {
    let (u, v, w) = (sb(c[1], c[0]), sb(c[2], c[0]), sb(p, c[0])); let (a, b, d, e, f) = (dt(u, u), dt(u, v), dt(v, v), dt(w, u), dt(w, v)); let o = a * d - b * b;
    if o > 1e-14 { let (s, t) = ((d * e - b * f) / o, (a * f - b * e) / o); if s >= 0.0 && t >= 0.0 && s + t <= 1.0 { return std::array::from_fn(|r| c[0][r] + s * u[r] + t * v[r]); } }
    let mut best = (f32::MAX, c[0]); for (a, b) in [(c[0], c[1]), (c[1], c[2]), (c[2], c[0])] { let g = sb(b, a); let s = (dt(sb(p, a), g) / dt(g, g).max(1e-12)).clamp(0.0, 1.0); let q: V = std::array::from_fn(|r| a[r] + s * g[r]); let h = sb(p, q); let l = dt(h, h); if l < best.0 { best = (l, q); } } best.1
}
struct Body { limb: Vec<u8>, fan: Vec<Vec<u32>>, stood: Vec<V>, x: Vec<V>, y: Vec<N4>, last: Vec<N4>, fours: Vec<Four>, v: Vec<V>, base: Vec<V>, from: Vec<V>, rest: Vec<V>, bone: Vec<[u8; 4]>, share: Vec<[f32; 4]>, hold: Vec<f32>, way: Vec<N4>, turned: Vec<N4>, mass: Vec<f32>, used: Vec<bool>, down: Vec<V>, cells: Vec<Cell>, packs: Vec<Pack>, wide: Vec<N4>, round: Vec<Vec<u32>>, sizes: Vec<f32>, start: Vec<u32>, m: Vec<f32>, was: Vec<f32>, act: Vec<f32>, slack: f32, swing: Option<swing::Swing>, show: Vec<V>, skin: Vec<[u32; 3]>, plane: Vec<N4>, press: f32, met: [f32; 2], reset: bool, out: [f32; 8] }
/// Four tetrahedra: their nodes (first corner, then the three others) and 1 / (6 volumes at rest).
struct Pack { i: [[u32; 4]; 4], o: N4 }
/// The smallest volume of a tetrahedron against rest that a move may leave.
const LEAST: f32 = 0.08;
fn sb(a: V, b: V) -> V { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn cr(a: V, b: V) -> V { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn dt(a: V, b: V) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
impl Body {
    /// Columns of the change of shape of a cell, places taken from node c.
    #[inline(always)] fn shape(&self, c: &Cell, k: usize) -> [V; 3] { let o = self.x[c.i[k] as usize]; let mut f = [[0f32; 3]; 3]; for q in 0..4 { if q != k { let d = sb(self.x[c.i[q] as usize], o); for a in 0..3 { let g = c.g[q][a]; for r in 0..3 { f[a][r] += d[r] * g; } } } } f }
    fn ratio(&self, c: &Cell) -> f32 { let f = self.shape(c, 0); dt(f[0], cr(f[1], f[2])) }
    /// Volume against rest of all cells for the places x, four cells at a time.
    fn ratios(&mut self, out: &mut Vec<f32>) {
        for (w, p) in self.wide.iter_mut().zip(&self.x) { *w = [p[0], p[1], p[2], 0.0]; } out.resize(4 * self.packs.len(), 0.0);
        let at = |i: &[u32; 4]| -> V3 { let q = Q::turn(i.map(|k| Q::get(&self.wide[k as usize]))); [q[0], q[1], q[2]] };
        for (c, to) in self.packs.iter().zip(out.chunks_exact_mut(4)) { let o = at(&c.i[0]); let e: [V3; 3] = [sub(&at(&c.i[1]), &o), sub(&at(&c.i[2]), &o), sub(&at(&c.i[3]), &o)]; let mut v = [0f32; 4]; (dot(&e[0], &cross(&e[1], &e[2])) * Q::get(&c.o)).put(&mut v); to.copy_from_slice(&v); }
        out.truncate(self.cells.len());
    }
    /// Move node i by d, but only so far that no tetrahedron round it gets smaller than LEAST.
    #[inline(always)] fn go(&mut self, i: usize, d: V, near: &Near) { let q = d.map(Q::of); let (zero, one, most) = (Q::of(0.0), Q::of(1.0), Q::of(0.95)); let mut need = [0f32; 4]; let mut worst = zero; // largest (way) / (way that is free)
        for (j, a) in near { let e = zero - dot(a, &q); let free = most * (*j - Q::of(LEAST)).max(0.0); let w = e.pick(e / (free + Q::of(1e-12)), zero); worst = (w - worst).pick(w, worst); } worst.put(&mut need); let w = need.iter().cloned().fold(1.0, f32::max); let t = 1.0 / w; let _ = one; for r in 0..3 { self.y[i][r] += t * d[r]; } }
    fn follow(&mut self) {
        for i in 0..self.rest.len() { self.from[i] = self.base[i]; let p = self.rest[i]; let (mut q, mut up) = ([0f32; 3], [0f32; 3]);
            for k in 0..4 { let s = self.share[i][k]; if s > 0.0 { let m = &self.m[12 * self.bone[i][k] as usize..]; for c in 0..3 { q[c] += s * (m[4 * c] * p[0] + m[4 * c + 1] * p[1] + m[4 * c + 2] * p[2] + m[4 * c + 3]); up[c] += s * m[4 + c]; } } }
            // The rest shape is that of a standing person: her weight is in it. Only the change of direction acts.
            self.down[i] = [9.81 * up[0], 9.81 * up[1] - 9.81, 9.81 * up[2]]; self.base[i] = q;
            if self.way[i][3] != 0.0 { let (w, m) = (self.way[i], &self.m[12 * self.bone[i][0] as usize..]); for c in 0..3 { self.turned[i][c] = m[4 * c] * w[0] + m[4 * c + 1] * w[1] + m[4 * c + 2] * w[2]; } } }
    }
    /// First guess: every node goes with its bones, all at the same time. Where a tetrahedron would get too small its four nodes go together.
    fn guess(&mut self, u0: f32, u1: f32) {
        let k = self.m.len() / 12; let at = |b: usize, u: f32| -> [f32; 12] { std::array::from_fn(|c| self.was[12 * b + c] + (self.m[12 * b + c] - self.was[12 * b + c]) * u) }; let go: Vec<[f32; 12]> = (0..k).map(|b| if self.used[b] { change(&at(b, u0), &at(b, u1)) } else { [0.0; 12] }).collect();
        let mut d: Vec<V> = (0..self.x.len()).map(|i| { let p = self.x[i]; let mut q = [0f32; 3]; for k in 0..4 { let s = self.share[i][k]; if s > 0.0 { let m = &go[self.bone[i][k] as usize]; for c in 0..3 { q[c] += s * (m[4 * c] * p[0] + m[4 * c + 1] * p[1] + m[4 * c + 2] * p[2] + m[4 * c + 3]); } } } sb(q, p) }).collect();
        let old = self.x.clone(); let mut before = std::mem::take(&mut self.sizes); if before.len() != self.cells.len() { self.ratios(&mut before); } let mut part = 1f32; let mut now: Vec<f32> = vec![]; let mut list: Vec<u32> = vec![]; let mut fresh = vec![false; self.cells.len()]; let mut moved = vec![true; old.len()];
        // After the first pass only the cells round a node with another way can have another size.
        for pass in 0..60 { if pass > 40 { part *= 0.7; moved.fill(true); } let all = pass == 0 || pass > 40; for i in 0..old.len() { if moved[i] { for r in 0..3 { self.x[i][r] = old[i][r] + part * d[i][r]; } } }
            if all { self.ratios(&mut now); list.clear(); list.extend(0..self.cells.len() as u32); } else { list.clear(); for i in 0..old.len() { if moved[i] { for &t in &self.round[i] { if !fresh[t as usize] { fresh[t as usize] = true; list.push(t); } } } } list.sort_unstable(); for &t in &list { fresh[t as usize] = false; now[t as usize] = self.ratio(&self.cells[t as usize]); } }
            moved.fill(false); let mut bad = 0; for &t in &list { let t = t as usize; let j = now[t]; if j < 0.3 * LEAST || (j < LEAST && j < 0.7 * before[t]) || j < 0.3 * before[t] { bad += 1; let c = &self.cells[t]; let m: V = std::array::from_fn(|r| c.i.iter().map(|&i| d[i as usize][r]).sum::<f32>() / 4.0); for &i in &c.i { moved[i as usize] = true; for r in 0..3 { d[i as usize][r] += 0.7 * (m[r] - d[i as usize][r]); } } } }
            if bad == 0 { self.sizes = before; return; } }
        self.x = old; self.out[7] += 1.0;
    }
    fn step(&mut self, time: f32, sub: usize, rounds: usize) {
        self.follow(); let n = self.rest.len(); if self.reset { self.x.copy_from_slice(&self.rest); self.reset = false; }
        let h = time / sub as f32; let mut near: Near = Vec::with_capacity(32);
        for s in 0..sub { let u = (s + 1) as f32 / sub as f32; for i in 0..n { let p = self.x[i]; self.last[i] = [p[0], p[1], p[2], 0.0]; } let mut goal = self.base.clone();
            for i in 0..n { for r in 0..3 { goal[i][r] = self.from[i][r] + (self.base[i][r] - self.from[i][r]) * u; } }
            self.guess(s as f32 / sub as f32, u); for i in 0..n { let p = self.x[i]; self.y[i] = [p[0], p[1], p[2], 0.0]; }
            self.touch();
            for pass in 0..rounds { for q in 0..n { let i = if pass & 1 == 0 { q } else { n - 1 - q }; self.node(i, h, &goal, &mut near); } }
            for i in 0..n { for r in 0..3 { self.x[i][r] = self.y[i][r]; self.v[i][r] = (self.x[i][r] - self.last[i][r]) / h; } } }
        self.was.copy_from_slice(&self.m); self.wobble(time);
    }
    /// The few rounds of a step find the shape at rest, but not the swing after a stop, and not the weight of the tissue in another posture: swing.rs gives both. Where it would press a cell too much, less of it counts.
    fn wobble(&mut self, time: f32) {
        self.show.copy_from_slice(&self.x); let Some(mut swing) = self.swing.take() else { self.sizes.clear(); return; }; swing.step(time, &self.from, &self.base, &self.down);
        let mut part = vec![1f32; self.x.len()]; let mut was = std::mem::take(&mut self.sizes); self.ratios(&mut was); let mut now = vec![]; let place = std::mem::take(&mut self.x); self.x = place.clone();
        for pass in 0..13 { if pass == 12 { part.fill(0.0); } for i in 0..place.len() { for r in 0..3 { self.x[i][r] = place[i][r] + part[i] * swing.show[i][r]; } } if pass == 12 { break; } // each pass is checked; the last one is without swing
            self.ratios(&mut now); let mut bad = false; for (t, c) in self.cells.iter().enumerate() { if now[t] < 0.6 * was[t] { bad = true; for &i in &c.i { part[i as usize] *= if pass > 2 { 0.0 } else { 0.4 }; } } } if !bad { break; } }
        std::mem::swap(&mut self.show, &mut self.x); self.x = place; self.sizes = was; self.swing = Some(swing);
    }
    /// Skin against skin: a node of the surface that is in or near a part of the surface that was far from it at rest and looks the other way gets a plane half way; the node stays on its side.
    fn touch(&mut self) {
        self.met = [0.0; 2]; if self.press == 0.0 || self.skin.is_empty() { return; } for p in &mut self.plane { *p = [0.0; 4]; }
        let mut out = vec![[0f32; 3]; self.x.len()]; for f in &self.skin { let p = f.map(|i| self.x[i as usize]); let c = cr(sb(p[1], p[0]), sb(p[2], p[0])); for &i in f { for r in 0..3 { out[i as usize][r] += c[r]; } } }
        let mut on: Vec<usize> = vec![]; for (i, c) in out.iter_mut().enumerate() { let l = dt(*c, *c).sqrt(); if l > 0.0 { *c = c.map(|v| v / l); on.push(i); } }
        const SIZE: f32 = 0.04; let mut lo = [f32::MAX; 3]; let mut hi = [f32::MIN; 3]; for &i in &on { for r in 0..3 { lo[r] = lo[r].min(self.x[i][r]); hi[r] = hi[r].max(self.x[i][r]); } }
        let n: [usize; 3] = std::array::from_fn(|r| (((hi[r] - lo[r]) / SIZE) as usize + 1).min(120)); let cell = |p: V| -> [usize; 3] { std::array::from_fn(|r| (((p[r] - lo[r]) / SIZE) as usize).min(n[r] - 1)) };
        let mut first = vec![u32::MAX; n[0] * n[1] * n[2]]; let mut next = vec![u32::MAX; self.x.len()]; for &i in &on { let c = cell(self.x[i]); let k = c[0] + n[0] * (c[1] + n[1] * c[2]); next[i] = first[k]; first[k] = i as u32; }
        for &i in &on { let p = self.x[i]; let c = cell(p); let (mut best, mut who) = (SIZE * SIZE, usize::MAX);
            for z in c[2].saturating_sub(1)..(c[2] + 2).min(n[2]) { for y in c[1].saturating_sub(1)..(c[1] + 2).min(n[1]) { for x in c[0].saturating_sub(1)..(c[0] + 2).min(n[0]) { let mut j = first[x + n[0] * (y + n[1] * z)]; while j != u32::MAX { let k = j as usize; let d = sb(p, self.x[k]); let l = dt(d, d); if l < best && dt(out[i], out[k]) < -0.2 { let e = sb(self.rest[i], self.rest[k]); let far = dt(e, e); let across = dt(self.stood[i], self.stood[k]); let (a, b) = (self.limb[i], self.limb[k]); let through = if a != 0 && a & 7 == b & 7 { a == b || across < 0.3 } else { across < 0.0 && dt(e, self.stood[i]) > 0.4 * far.sqrt() }; if !through && (far > 0.0036 || (far > 0.0006 && across > -0.2)) { best = l; who = k; } } j = next[k]; } } } }
            if who == usize::MAX { continue; }
            // the nearest place on the faces round that node; inside is behind the face; a place beside the face does not count
            let mut near = (f32::MAX, [0f32; 3], [0f32; 3]); for &t in &self.fan[who] { let f = self.skin[t as usize]; if f.contains(&(i as u32)) { continue; } let c = f.map(|k| self.x[k as usize]); let m = cr(sb(c[1], c[0]), sb(c[2], c[0])); if dt(m, out[i]) >= 0.0 { continue; } let q = closest(p, c); let d = sb(p, q); let l = dt(d, d); if l < near.0 { near = (l, q, m); } }
            if near.0 == f32::MAX { continue; } let (_, q, m) = near; let l = dt(m, m).sqrt(); if l == 0.0 { continue; } let m = m.map(|v| v / l); let gap = dt(sb(p, q), m); if gap > 0.003 || gap * gap < 0.5 * near.0 { continue; } if gap < -0.001 { self.met[0] += 1.0; self.met[1] = self.met[1].max(-gap); }
            if self.hold[i] == 0.0 { let half: V = std::array::from_fn(|r| 0.5 * (p[r] + q[r])); self.plane[i] = [m[0], m[1], m[2], dt(half, m) + 0.0005]; } }
    }
    #[inline(always)] fn node(&mut self, i: usize, h: f32, goal: &[V], near: &mut Near) {
        let m = self.mass[i] / (h * h); let (x, l) = (self.y[i], self.last[i]); let mut f: V = std::array::from_fn(|r| m * (l[r] + h * self.v[i][r] - x[r]) + self.hold[i] * (goal[i][r] - x[r])); let d = m + self.hold[i]; near.clear();
        let zero = Q::of(0.0); let (px, pl): (V3, V3) = (std::array::from_fn(|r| Q::of(x[r])), std::array::from_fn(|r| Q::of(l[r]))); let step = sub(&px, &pl); let ih = Q::of(1.0 / h); let mut sum = [zero; 3]; let mut a = [zero; 6];
        #[inline(always)] fn three(p: &[N4], i: &[u32; 4]) -> V3 { let q = Q::turn(i.map(|k| Q::get(&p[k as usize]))); [q[0], q[1], q[2]] }
        for c in &self.fours[self.start[i] as usize..self.start[i + 1] as usize] {
            let g: V3 = c.own.each_ref().map(Q::get); let mut w = [[zero; 3]; 3]; let mut lag = [zero; 3];
            for q in 0..3 { let p = three(&self.y, &c.i[q]); let e = sub(&p, &px); let k: V3 = c.g[q].each_ref().map(Q::get); for a in 0..3 { for r in 0..3 { w[a][r] = w[a][r] + e[r] * k[a]; } } let o = sub(&sub(&p, &three(&self.last, &c.i[q])), &step); let s = dot(&k, &g); for r in 0..3 { lag[r] = lag[r] + s * o[r]; } }
            let co = [cross(&w[1], &w[2]), cross(&w[2], &w[0]), cross(&w[0], &w[1])]; let j = dot(&w[0], &co[0]); let e: V3 = std::array::from_fn(|r| co[0][r] * g[0] + co[1][r] * g[1] + co[2][r] * g[2]); near.push((j, e));
            let (soft, bulk) = (Q::get(&c.soft), Q::get(&c.press)); let press = bulk * (j - Q::get(&c.goal)); let oil = soft * Q::get(&c.tau) * ih; let z = (soft + oil) * dot(&g, &g);
            for r in 0..3 { sum[r] = sum[r] + press * e[r] + soft * (w[0][r] * g[0] + w[1][r] * g[1] + w[2][r] * g[2]) + oil * lag[r]; }
            #[inline(always)] fn add(a: &mut [Q; 6], k: Q, e: &V3) { let u = e.map(|v| v * k); a[0] = a[0] + u[0] * e[0]; a[1] = a[1] + u[0] * e[1]; a[2] = a[2] + u[0] * e[2]; a[3] = a[3] + u[1] * e[1]; a[4] = a[4] + u[1] * e[2]; a[5] = a[5] + u[2] * e[2]; }
            add(&mut a, bulk, &e); for k in [0, 3, 5] { a[k] = a[k] + z; }
            if c.pulls { let on = c.muscle.map(|m| self.act[m as usize]); { let way: V3 = c.dir.each_ref().map(Q::get); let u: V3 = std::array::from_fn(|r| w[0][r] * way[0] + w[1][r] * way[1] + w[2][r] * way[2]); let l = dot(&u, &u).sqrt().max(1e-6); let p = u.map(|v| v / l); let y = Q::get(&c.along); let over = l - Q::of(0.7); let q = over.pick(Q::get(&c.fibre) * Q::get(&on), zero); let long = l - Q::of(1.0); let t = long.pick(Q::get(&c.fibre) * Q::of(self.slack), zero); for r in 0..3 { sum[r] = sum[r] + (q * over + t * long) * y * p[r]; } add(&mut a, (q + t) * y * y, &p); } }
        }
        let all = |q: Q| { let mut v = [0f32; 4]; q.put(&mut v); v[0] + v[1] + v[2] + v[3] }; for r in 0..3 { f[r] -= all(sum[r]); } let mut a = a.map(all); for k in [0, 3, 5] { a[k] += d; }
        let w = self.turned[i]; if w[3] != 0.0 { let e = w[3] * ((goal[i][0] - x[0]) * w[0] + (goal[i][1] - x[1]) * w[1] + (goal[i][2] - x[2]) * w[2]); for r in 0..3 { f[r] += e * w[r]; } a[0] += w[3] * w[0] * w[0]; a[1] += w[3] * w[0] * w[1]; a[2] += w[3] * w[0] * w[2]; a[3] += w[3] * w[1] * w[1]; a[4] += w[3] * w[1] * w[2]; a[5] += w[3] * w[2] * w[2]; }
        let w = self.plane[i]; if w != [0.0; 4] { let e = w[3] - x[0] * w[0] - x[1] * w[1] - x[2] * w[2]; if e > 0.0 { let k = self.press; for r in 0..3 { f[r] += k * e * w[r]; } a[0] += k * w[0] * w[0]; a[1] += k * w[0] * w[1]; a[2] += k * w[0] * w[2]; a[3] += k * w[1] * w[1]; a[4] += k * w[1] * w[2]; a[5] += k * w[2] * w[2]; } }
        let (c0, c1, c2) = (a[3] * a[5] - a[4] * a[4], a[2] * a[4] - a[1] * a[5], a[1] * a[4] - a[2] * a[3]); let det = a[0] * c0 + a[1] * c1 + a[2] * c2; if !(det > 0.0) { return; } let o = 1.0 / det;
        let d = [o * (c0 * f[0] + c1 * f[1] + c2 * f[2]), o * (c1 * f[0] + (a[0] * a[5] - a[2] * a[2]) * f[1] + (a[1] * a[2] - a[0] * a[4]) * f[2]), o * (c2 * f[0] + (a[1] * a[2] - a[0] * a[4]) * f[1] + (a[0] * a[3] - a[1] * a[1]) * f[2])];
        self.go(i, d, near);
    }
}
fn still(n: usize) -> Vec<f32> { (0..12 * n).map(|i| if i % 12 % 5 == 0 { 1.0 } else { 0.0 }).collect() }
/// b after the inverse of a, for matrices of a turn and a move with one size.
fn change(a: &[f32], b: &[f32]) -> [f32; 12] { let s = 1.0 / (a[0] * a[0] + a[4] * a[4] + a[8] * a[8]); let mut o = [0f32; 12]; for r in 0..3 { for c in 0..3 { o[4 * r + c] = s * (b[4 * r] * a[4 * c] + b[4 * r + 1] * a[4 * c + 1] + b[4 * r + 2] * a[4 * c + 2]); } o[4 * r + 3] = b[4 * r + 3] - o[4 * r] * a[3] - o[4 * r + 1] * a[7] - o[4 * r + 2] * a[11]; } o }
// ---- One body; the caller fills arrays that tissue_room gave.
static mut BODY: Option<Body> = None;
#[allow(static_mut_refs)] fn body() -> &'static mut Body { unsafe { BODY.as_mut().unwrap() } }
#[no_mangle] pub extern "C" fn tissue_room(bytes: usize) -> *mut u8 { let mut v = vec![0u32; bytes.div_ceil(4).max(1)]; let p = v.as_mut_ptr() as *mut u8; std::mem::forget(v); p }
/// # Safety
/// The pointers come from tissue_room and hold n nodes (rest 3 f32, bone 4 u8, share 4 f32, hold f32: N/m, way: a direction and what hold is more or less in it) and nt tetrahedra (4 u32, Stuff).
#[no_mangle] pub unsafe extern "C" fn tissue_new(n: usize, rest: *const V, bone: *const [u8; 4], share: *const [f32; 4], hold: *const f32, way: *const N4, nt: usize, tets: *const [u32; 4], stuff: *const Stuff, muscles: usize, matrices: usize) {
    use std::slice::from_raw_parts as s; let wide = |v: &Vec<V>| -> Vec<N4> { v.iter().map(|p| [p[0], p[1], p[2], 0.0]).chain([[0.0; 4]]).collect() }; let (rest, tets, stuff) = (s(rest, n).to_vec(), s(tets, nt), s(stuff, nt)); let mut mass = vec![0f32; n]; let mut cells = vec![]; let mut count = vec![0u32; n + 1];
    for (t, q) in tets.iter().enumerate() { let p: [V; 4] = std::array::from_fn(|k| rest[q[k] as usize]); let e = [sb(p[1], p[0]), sb(p[2], p[0]), sb(p[3], p[0])]; let d = dt(e[0], cr(e[1], e[2])); let g = [cr(e[1], e[2]), cr(e[2], e[0]), cr(e[0], e[1])].map(|r| r.map(|x| x / d));
        let g0: V = std::array::from_fn(|r| -g[0][r] - g[1][r] - g[2][r]); cells.push(Cell { i: *q, g: [g0, g[0], g[1], g[2]], vol: d / 6.0, s: stuff[t] }); for &i in q { mass[i as usize] += stuff[t].density * d / 24.0; } }
    let mut round: Vec<Vec<(usize, usize)>> = vec![vec![]; n]; for (t, q) in tets.iter().enumerate() { for (k, &i) in q.iter().enumerate() { round[i as usize].push((t, k)); } } let mut fours = vec![]; let z = [0f32; 4];
    for (i, r) in round.iter().enumerate() { count[i] = fours.len() as u32; for part in r.chunks(4) { let mut o = Four { i: [[n as u32; 4]; 3], g: [[z; 3]; 3], own: [z; 3], soft: z, press: z, goal: z, tau: z, fibre: z, along: z, dir: [z; 3], muscle: [0; 4], pulls: false };
        for (l, &(t, k)) in part.iter().enumerate() { let c = &cells[t]; let s = c.s; for q in 0..3 { let e = (k + 1 + q) % 4; o.i[q][l] = c.i[e]; for r in 0..3 { o.g[q][r][l] = c.g[e][r]; } } for r in 0..3 { o.own[r][l] = c.g[k][r]; o.dir[r][l] = s.dir[r]; } o.soft[l] = c.vol * s.shear; o.press[l] = c.vol * s.bulk; o.goal[l] = 1.0 + s.shear / s.bulk; o.tau[l] = s.tau; o.fibre[l] = c.vol * s.fibre / 0.3; o.along[l] = dt(c.g[k], s.dir); o.muscle[l] = s.muscle as u32; o.pulls |= s.fibre > 0.0; }
        fours.push(o); } } count[n] = fours.len() as u32;
    let packs = cells.chunks(4).map(|c| Pack { i: std::array::from_fn(|k| std::array::from_fn(|l| c[l.min(c.len() - 1)].i[k])), o: std::array::from_fn(|l| 1.0 / (6.0 * c[l.min(c.len() - 1)].vol)) }).collect(); let round = round.iter().map(|r| r.iter().map(|q| q.0 as u32).collect()).collect();
    BODY = Some(Body { packs, wide: vec![[0.0; 4]; n], round, sizes: vec![], limb: vec![], fan: vec![], stood: vec![], x: rest.clone(), y: wide(&rest), last: wide(&rest), fours, v: vec![[0.0; 3]; n], base: rest.clone(), from: rest.clone(), bone: s(bone, n).to_vec(), share: s(share, n).to_vec(), hold: s(hold, n).to_vec(), way: s(way, n).to_vec(), turned: s(way, n).to_vec(), mass, used: (0..matrices).map(|b| s(bone, n).iter().any(|q| q.contains(&(b as u8)))).collect(), down: vec![[0.0; 3]; n], cells, start: count, m: still(matrices), was: still(matrices), act: vec![0.0; muscles], slack: 0.0, swing: None, show: rest.clone(), skin: vec![], plane: vec![[0.0; 4]; n], press: 0.0, met: [0.0; 2], reset: false, rest, out: [0.0; 8] }); }
/// Triangles of the skin (3 u32 each) and the push of skin on skin, N/m for each node.
/// # Safety
/// p comes from tissue_room.
#[no_mangle] pub unsafe extern "C" fn tissue_skin(p: *const [u32; 3], n: usize, press: f32, limb: *const u8) { let b = body(); b.limb = std::slice::from_raw_parts(limb, b.rest.len()).to_vec(); b.skin = std::slice::from_raw_parts(p, n).to_vec(); b.press = press; b.fan = vec![vec![]; b.rest.len()]; b.stood = vec![[0.0; 3]; b.rest.len()]; for (t, f) in b.skin.iter().enumerate() { let p = f.map(|i| b.rest[i as usize]); let c = cr(sb(p[1], p[0]), sb(p[2], p[0])); for &i in f { b.fan[i as usize].push(t as u32); for r in 0..3 { b.stood[i as usize][r] += c[r]; } } } for c in &mut b.stood { let l = dt(*c, *c).sqrt().max(1e-12); *c = c.map(|v| v / l); } }
/// Of the last step, before the push: nodes of the skin that were more than 1 mm in other skin, and the deepest one (m).
#[no_mangle] pub extern "C" fn tissue_met() -> *const f32 { body().met.as_ptr() }
#[no_mangle] pub extern "C" fn tissue_matrices() -> *mut f32 { body().m.as_mut_ptr() }
#[no_mangle] pub extern "C" fn tissue_work() -> *mut f32 { body().act.as_mut_ptr() }
/// Pull of a muscle at rest that is longer than in the rest shape, as a part of its pull at full work.
#[no_mangle] pub extern "C" fn tissue_slack(part: f32) { body().slack = part }
#[no_mangle] pub extern "C" fn tissue_places() -> *mut V { body().show.as_mut_ptr() }
/// The swing (swing.rs). soft: Pa for each tetrahedron; damping: a (1/s) and b (s); most: the longest way as a part of the depth.
/// # Safety
/// soft comes from tissue_room.
#[no_mangle] pub unsafe extern "C" fn tissue_swing(soft: *const f32, a: f32, b: f32, most: f32) { let o = body(); let c = &o.cells; let mut s = swing::Swing::new(&o.rest, c.iter().map(|c| c.i).collect(), &c.iter().map(|c| c.g).collect::<Vec<_>>(), &c.iter().map(|c| c.vol).collect::<Vec<_>>(), std::slice::from_raw_parts(soft, c.len()).to_vec(), &c.iter().map(|c| c.s.density).collect::<Vec<_>>(), o.hold.iter().map(|&h| h > 0.0).collect()); s.damp = [a, b]; s.most = most; o.swing = Some(s); tissue_calm() }
/// Another body: how many times deeper its tissue is at each node.
/// # Safety
/// by comes from tissue_room.
#[no_mangle] pub unsafe extern "C" fn tissue_deeper(by: *const f32) { let o = body(); let n = o.rest.len(); if let Some(s) = &mut o.swing { s.deeper(std::slice::from_raw_parts(by, n)) } }
/// Distance of each node at rest to the nearest node in a bone, m.
#[no_mangle] pub extern "C" fn tissue_deep() -> *const f32 { body().swing.as_ref().map_or(std::ptr::null(), |s| s.deep.as_ptr()) }
/// How far each node swings from its place, m.
#[no_mangle] pub extern "C" fn tissue_way() -> *const V { body().swing.as_ref().map_or(std::ptr::null(), |s| s.show.as_ptr()) }
/// Only the bones and the swing, without the shape of the volume: enough for the skin and the clothes. After it the volume must begin again (tissue_reset). first: the bones jump to this pose.
#[no_mangle] pub extern "C" fn tissue_follow(time: f32, first: bool) { let b = body(); b.follow(); if first { b.from.copy_from_slice(&b.base); tissue_calm(); } if let Some(s) = &mut b.swing { s.step(time, &b.from, &b.base, &b.down); } b.was.copy_from_slice(&b.m); }
fn tissue_calm() { let b = body(); if let Some(s) = &mut b.swing { s.calm(); } b.show.copy_from_slice(&b.x); }
/// Where the bones alone would put each node (plain skinning).
#[no_mangle] pub extern "C" fn tissue_base() -> *const V { body().base.as_ptr() }
/// Back to the rest pose. The next steps must move the bones from there, not jump.
#[no_mangle] pub extern "C" fn tissue_reset() { let b = body(); b.reset = true; b.sizes.clear(); b.was = still(b.m.len() / 12); b.base = b.rest.clone(); for v in &mut b.v { *v = [0.0; 3]; } tissue_calm() }
/// Turn and move everything by the first matrix of the list (tissue_matrices), and stand still.
#[no_mangle] pub extern "C" fn tissue_turn() { let b = body(); let r: [f32; 12] = std::array::from_fn(|i| b.m[i]); let go = |p: &V| -> V { std::array::from_fn(|c| r[4 * c] * p[0] + r[4 * c + 1] * p[1] + r[4 * c + 2] * p[2] + r[4 * c + 3]) };
    for p in b.x.iter_mut().chain(b.base.iter_mut()) { *p = go(p); } for m in b.was.chunks_mut(12) { let o: Vec<f32> = m.to_vec(); for c in 0..3 { for k in 0..4 { m[4 * c + k] = r[4 * c] * o[k] + r[4 * c + 1] * o[4 + k] + r[4 * c + 2] * o[8 + k] + if k == 3 { r[4 * c + 3] } else { 0.0 }; } } } for v in &mut b.v { *v = [0.0; 3]; } tissue_calm() }
#[no_mangle] pub extern "C" fn tissue_step(time: f32, sub: usize, rounds: usize) { body().step(time, sub, rounds) }
/// Least volume ratio, share turned over, volume over rest; then the same three for plain skinning; greatest distance of a held node from its place, number of first guesses that were refused.
#[no_mangle] pub extern "C" fn tissue_check() -> *const f32 { let b = body(); let mut out = [9.0, 0.0, 0.0, 9.0, 0.0, 0.0, 0.0, 0.0];
    for plain in 0..2 { let keep = Some(std::mem::replace(&mut b.x, if plain == 1 { b.base.clone() } else { b.show.clone() })); let (mut a, mut c, mut bad) = (0f64, 0f64, 0); for q in &b.cells { let j = b.ratio(q); out[3 * plain] = f32::min(out[3 * plain], j); if j <= 0.0 { bad += 1; } a += (j * q.vol) as f64; c += q.vol as f64; } out[3 * plain + 1] = bad as f32 / b.cells.len() as f32; out[3 * plain + 2] = (a / c) as f32; if let Some(k) = keep { b.x = k; } }
    for i in 0..b.x.len() { if b.hold[i] > 0.0 { let d = sb(b.x[i], b.base[i]); out[6] = f32::max(out[6], dt(d, d).sqrt()); } } out[7] = b.out[7]; b.out = out; b.out.as_ptr() }
