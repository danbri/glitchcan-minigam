//! A small network with a hand-written gradient. The squash function is a ratio of polynomials, so native and WebAssembly agree.
use crate::sim::Rng;
pub fn squash(x: f32) -> f32 { let x = x.clamp(-3.0, 3.0); let s = x * x; x * (27.0 + s) / (27.0 + 9.0 * s) }
pub fn slope(x: f32) -> f32 { if x.abs() >= 3.0 { return 0.0; } let s = x * x; let d = 27.0 + 9.0 * s; ((27.0 + 3.0 * s) * d - (27.0 * x + x * s) * 18.0 * x) / (d * d) }
#[derive(Clone)]
/// `body`: version of the body that it learned on (d3/body.rs, HARD_END or SOFT_END). The file has it: the word BODY and the version come first. A file without them is from the body with hard ends (0).
pub struct Net { pub n: Vec<usize>, pub w: Vec<f32>, pub body: u32 }
#[derive(Default, Clone)]
pub struct Tape { pub z: Vec<Vec<f32>>, pub a: Vec<Vec<f32>> }
impl Net {
    pub fn new(n: &[usize], last: f64, rng: &mut Rng) -> Net {
        let mut w = vec![]; for l in 0..n.len() - 1 { let s = if l + 2 == n.len() { last } else { 1.3 } / (n[l] as f64).sqrt(); for _ in 0..n[l] * n[l + 1] { w.push((rng.normal() * s) as f32); } for _ in 0..n[l + 1] { w.push(0.0); } } Net { n: n.to_vec(), w, body: 0 }
    }
    pub fn run(&self, x: &[f32], t: &mut Tape) {
        let k = self.n.len(); t.z.resize(k, vec![]); t.a.resize(k, vec![]); t.a[0].clear(); t.a[0].extend_from_slice(x); let mut o = 0;
        for l in 0..k - 1 { let (ni, no) = (self.n[l], self.n[l + 1]); let (head, tail) = t.a.split_at_mut(l + 1); let a = &head[l]; let z = &mut t.z[l + 1]; z.clear(); z.extend_from_slice(&self.w[o + ni * no..o + ni * no + no]);
            for i in 0..ni { let v = a[i]; if v != 0.0 { let row = &self.w[o + i * no..o + (i + 1) * no]; for (z, w) in z.iter_mut().zip(row) { *z += v * w; } } }
            let y = &mut tail[0]; y.clear(); if l + 2 == k { y.extend_from_slice(z); } else { y.extend(z.iter().map(|x| squash(*x))); } o += ni * no + no; }
    }
    /// Add the gradient for output gradient `d` to `g`. Returns the gradient at the input.
    pub fn back(&self, t: &Tape, d: &[f32], g: &mut [f32]) -> Vec<f32> {
        let k = self.n.len(); let mut o = self.w.len(); let mut d = d.to_vec();
        for l in (0..k - 1).rev() { let (ni, no) = (self.n[l], self.n[l + 1]); o -= ni * no + no; let mut e = vec![0f32; ni];
            for i in 0..ni { let v = t.a[l][i]; let row = &self.w[o + i * no..o + (i + 1) * no]; let gr = &mut g[o + i * no..o + (i + 1) * no]; for (g, d) in gr.iter_mut().zip(&d) { *g += v * d; }
                let mut s = [0f32; 16]; let (rc, dc) = (row.chunks_exact(16), d.chunks_exact(16)); let rest: f32 = rc.remainder().iter().zip(dc.remainder()).map(|(a, b)| a * b).sum(); for (r, d) in rc.zip(dc) { for q in 0..16 { s[q] += r[q] * d[q]; } } e[i] = rest + s.iter().sum::<f32>(); }
            for j in 0..no { g[o + ni * no + j] += d[j]; } if l > 0 { for i in 0..ni { e[i] *= slope(t.z[l][i]); } } d = e; }
        d
    }
    pub fn save(&self, extra: &[f32]) -> Vec<u8> { let mut b = vec![]; if self.body != 0 { b.extend(*b"BODY"); b.extend(self.body.to_le_bytes()); } b.extend((self.n.len() as u32).to_le_bytes()); for n in &self.n { b.extend((*n as u32).to_le_bytes()); } for w in self.w.iter().chain(extra) { b.extend(w.to_le_bytes()); } b }
    pub fn load(b: &[u8]) -> (Net, Vec<f32>) { let (body, b) = if b.len() > 8 && &b[..4] == b"BODY" { (u32::from_le_bytes(b[4..8].try_into().unwrap()), &b[8..]) } else { (0, b) }; let u = |i: usize| u32::from_le_bytes(b[4 * i..4 * i + 4].try_into().unwrap()) as usize; let k = u(0); let n: Vec<usize> = (1..=k).map(u).collect(); let len: usize = n.windows(2).map(|p| p[0] * p[1] + p[1]).sum();
        let mut w: Vec<f32> = b[4 * (k + 1)..].chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect(); let extra = w.split_off(len); (Net { n, w, body }, extra) }
}
pub struct Adam { m: Vec<f32>, v: Vec<f32>, t: i32 }
impl Adam { pub fn new(n: usize) -> Adam { Adam { m: vec![0.0; n], v: vec![0.0; n], t: 0 } }
    pub fn step(&mut self, w: &mut [f32], g: &[f32], lr: f32, clip: f32) { self.t += 1; let l = g.iter().map(|x| x * x).sum::<f32>().sqrt(); let s = if l > clip { clip / l } else { 1.0 }; let (c1, c2) = (1.0 - 0.9f32.powi(self.t), 1.0 - 0.999f32.powi(self.t));
        for i in 0..w.len() { let g = g[i] * s; self.m[i] = 0.9 * self.m[i] + 0.1 * g; self.v[i] = 0.999 * self.v[i] + 0.001 * g * g; w[i] -= lr * (self.m[i] / c1) / ((self.v[i] / c2).sqrt() + 1e-5); } } }
