//! The swing of soft tissue behind the bones: elastic waves in the tetrahedra, held at the bones. It has no table of regions: how fast and how far a part swings follows from its depth, stiffness and mass.
//! rho u'' + a rho u' = div(mu grad (u + b u')) - rho (acceleration of the bones - change of gravity). u is in the world, one equation for x, y and z: a turned limb needs no other matrix.
//! Not in it: constant volume (a part moves as a whole, it does not bulge), and tissue that gets stiffer when it is stretched (only a limit on the way). Values and record: docs/people-body/body-sdf.md, "The swing of the soft body".
use crate::four::Q;
type N4 = [f32; 4];
pub struct Swing { tets: Vec<[u32; 4]>, hold: Vec<bool>, face: Vec<[f32; 6]>, soft: Vec<f32>, mass: Vec<f32>, pub deep: Vec<f32>, start: Vec<u32>, to: Vec<u32>, k: Vec<f32>, own: Vec<f32>, slot: Vec<[[u32; 2]; 6]>, pub u: Vec<N4>, v: Vec<N4>, went: Vec<N4>, r: Vec<N4>, z: Vec<N4>, p: Vec<N4>, q: Vec<N4>, pub show: Vec<[f32; 3]>, pub damp: [f32; 2], pub most: f32, stretch: Vec<f32>, fresh: bool, pub rounds: u32 }
const EDGE: [[usize; 2]; 6] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
impl Swing {
    /// g: gradients of the four corners of each tetrahedron; vol m3; soft Pa; dense kg/m3; hold: nodes in a bone.
    pub fn new(rest: &[[f32; 3]], tets: Vec<[u32; 4]>, g: &[[[f32; 3]; 4]], vol: &[f32], soft: Vec<f32>, dense: &[f32], hold: Vec<bool>) -> Swing {
        let n = rest.len(); let mut mass = vec![0f32; n]; let dot = |a: &[f32; 3], b: &[f32; 3]| a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        for (t, q) in tets.iter().enumerate() { for &i in q { mass[i as usize] += dense[t] * vol[t] / 4.0; } }
        let face = g.iter().zip(vol).map(|(g, v)| std::array::from_fn(|e| v * dot(&g[EDGE[e][0]], &g[EDGE[e][1]]))).collect();
        let mut near: Vec<Vec<u32>> = vec![vec![]; n]; for q in &tets { for [a, b] in EDGE { near[q[a] as usize].push(q[b]); near[q[b] as usize].push(q[a]); } } let mut start = vec![0u32]; let mut to = vec![]; for l in &mut near { l.sort_unstable(); l.dedup(); to.extend_from_slice(l); start.push(to.len() as u32); }
        let find = |a: u32, b: u32| start[a as usize] + near[a as usize].binary_search(&b).unwrap() as u32; let slot = tets.iter().map(|q| EDGE.map(|[a, b]| [find(q[a], q[b]), find(q[b], q[a])])).collect();
        let bone: Vec<_> = (0..n).filter(|&i| hold[i]).map(|i| rest[i]).collect(); let deep = rest.iter().map(|p| bone.iter().map(|q| (0..3).map(|r| (p[r] - q[r]) * (p[r] - q[r])).sum::<f32>()).fold(1.0, f32::min).sqrt()).collect();
        let z = vec![[0f32; 4]; n]; let mut s = Swing { tets, hold, face, soft, mass, deep, k: vec![0.0; to.len()], start, to, own: vec![0.0; n], slot, u: z.clone(), v: z.clone(), went: z.clone(), r: z.clone(), z: z.clone(), p: z.clone(), q: z, show: vec![[0.0; 3]; n], damp: [0.0; 2], most: 0.0, stretch: vec![1.0; n], fresh: true, rounds: 0 }; s.fill(); s
    }
    /// How many times deeper than in the file the tissue is at each node: deeper tissue has the same mass for each volume but less stiffness against a shift.
    pub fn deeper(&mut self, by: &[f32]) { self.stretch.copy_from_slice(by); self.fill(); }
    fn fill(&mut self) {
        self.k.fill(0.0); self.own.fill(0.0);
        for (t, q) in self.tets.iter().enumerate() { let s = q.iter().map(|&i| self.stretch[i as usize]).sum::<f32>() / 4.0; let m = self.soft[t] / (s * s); for e in 0..6 { let w = m * self.face[t][e]; let [a, b] = self.slot[t][e]; self.k[a as usize] += w; self.k[b as usize] += w; self.own[q[EDGE[e][0]] as usize] -= w; self.own[q[EDGE[e][1]] as usize] -= w; } }
    }
    pub fn calm(&mut self) { for l in [&mut self.u, &mut self.v, &mut self.went] { l.fill([0.0; 4]); } self.show.fill([0.0; 3]); self.fresh = true; }
    /// out = a mass p + b K p
    fn times(&self, a: f32, b: f32, p: &[N4], out: &mut [N4]) {
        for i in 0..p.len() { if self.hold[i] { out[i] = [0.0; 4]; continue; } let mut s = Q::get(&p[i]) * Q::of(self.own[i]); for j in self.start[i] as usize..self.start[i + 1] as usize { s = s + Q::get(&p[self.to[j] as usize]) * Q::of(self.k[j]); } (s * Q::of(b) + Q::get(&p[i]) * Q::of(a * self.mass[i])).put(&mut out[i]); }
    }
    fn dot(a: &[N4], b: &[N4]) -> f32 { let mut s = Q::of(0.0); for (a, b) in a.iter().zip(b) { s = s + Q::get(a) * Q::get(b); } let mut o = [0f32; 4]; s.put(&mut o); o[0] + o[1] + o[2] }
    /// from, to: the places that the bones alone give, over `time`; down: change of gravity against the rest shape, m/s2.
    pub fn step(&mut self, time: f32, from: &[[f32; 3]], to: &[[f32; 3]], down: &[[f32; 3]]) {
        let n = self.u.len(); if self.damp == [0.0; 2] || !(time > 0.0) { return; } let sub = (time * 120.0).round().max(1.0); let h = time / sub; let [a, b] = self.damp;
        // the first step has no speed before it: the bones begin at this speed
        let mut kick = std::mem::take(&mut self.p); for i in 0..n { let now: N4 = std::array::from_fn(|r| if r < 3 { (to[i][r] - from[i][r]) / time } else { 0.0 }); if self.fresh { self.went[i] = now; } kick[i] = std::array::from_fn(|r| if r < 3 { (self.went[i][r] - now[r]) / sub + h * down[i][r] } else { 0.0 }); self.went[i] = now; } self.fresh = false;
        let (big, stiff) = (1.0 + h * a, h * b + h * h / 4.0); let (mut r, mut z, mut p, mut q, mut v) = (std::mem::take(&mut self.r), std::mem::take(&mut self.z), vec![[0f32; 4]; n], std::mem::take(&mut self.q), std::mem::take(&mut self.v)); self.rounds = 0;
        for _ in 0..sub as usize {
            // (big M + stiff K) v' = M (v + kick) - h K (u + h/4 v); conjugate gradients from the speed before
            for i in 0..n { for c in 0..3 { z[i][c] = self.u[i][c] + 0.25 * h * v[i][c]; } } self.times(0.0, -h, &z, &mut r); let old = v.clone();
            for i in 0..n { if self.hold[i] { v[i] = [0.0; 4]; } else { for c in 0..3 { r[i][c] += self.mass[i] * (v[i][c] + kick[i][c]); v[i][c] += kick[i][c]; } } }
            self.times(big, stiff, &v, &mut q); let turn = |s: &Swing, r: &[N4], z: &mut [N4]| { for i in 0..n { let d = 1.0 / (big * s.mass[i] + stiff * s.own[i]); (Q::get(&r[i]) * Q::of(d)).put(&mut z[i]); } }; let whole = Self::dot(&r, &r); for i in 0..n { for c in 0..3 { r[i][c] -= q[i][c]; } } turn(self, &r, &mut z); p.copy_from_slice(&z); let mut e = Self::dot(&r, &z);
            for _ in 0..24 { if !(Self::dot(&r, &r) > 1e-6 * whole) || !(e > 0.0) { break; } self.rounds += 1; self.times(big, stiff, &p, &mut q); let s = e / Self::dot(&p, &q); let (s1, s0) = (Q::of(s), Q::of(-s)); for i in 0..n { (Q::get(&v[i]) + Q::get(&p[i]) * s1).put(&mut v[i]); (Q::get(&r[i]) + Q::get(&q[i]) * s0).put(&mut r[i]); } turn(self, &r, &mut z); let f = Self::dot(&r, &z); let g = Q::of(f / e); e = f; for i in 0..n { (Q::get(&z[i]) + Q::get(&p[i]) * g).put(&mut p[i]); } }
            for i in 0..n { for c in 0..3 { self.u[i][c] += 0.5 * h * (old[i][c] + v[i][c]); } }
        }
        self.r = r; self.z = z; self.p = kick; self.q = q; self.v = v;
        // Tissue gets stiff when it is stretched: the way comes near `most` of the depth and never goes past it.
        for i in 0..n { let u = self.u[i]; let l = (u[0] * u[0] + u[1] * u[1] + u[2] * u[2]).sqrt(); let m = self.most * self.deep[i] * self.stretch[i]; let s = if l > 1e-9 { m * (l / m.max(1e-9)).tanh() / l } else { 0.0 }; for c in 0..3 { self.show[i][c] = s * u[c]; } }
    }
}
