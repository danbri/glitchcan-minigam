//! CMA-ES (Hansen 2016, "The CMA Evolution Strategy: A Tutorial") for the reach check and for tuning the scripted opponent.
use crate::lanes::Rng;
pub struct Cma { pub n: usize, pub m: Vec<f64>, pub s: f64, c: Vec<f64>, b: Vec<f64>, d: Vec<f64>, pc: Vec<f64>, ps: Vec<f64>, w: Vec<f64>, mu: f64, g: usize, pub pop: usize, y: Vec<Vec<f64>> }
fn eigen(a: &[f64], n: usize) -> (Vec<f64>, Vec<f64>) { // Jacobi; columns of v
    let mut a = a.to_vec(); let mut v = vec![0.0; n * n]; for i in 0..n { v[i * n + i] = 1.0; }
    for _ in 0..30 { let mut off = 0.0; for p in 0..n { for q in p + 1..n { let x = a[p * n + q]; off += x * x; if x.abs() < 1e-30 { continue; } let t = (a[q * n + q] - a[p * n + p]) / (2.0 * x); let t = t.signum() / (t.abs() + libm::sqrt(t * t + 1.0)); let t = if t == 0.0 { 1.0 } else { t }; let c = 1.0 / libm::sqrt(t * t + 1.0); let s = t * c;
        for k in 0..n { let (x, y) = (a[k * n + p], a[k * n + q]); a[k * n + p] = c * x - s * y; a[k * n + q] = s * x + c * y; } for k in 0..n { let (x, y) = (a[p * n + k], a[q * n + k]); a[p * n + k] = c * x - s * y; a[q * n + k] = s * x + c * y; }
        for k in 0..n { let (x, y) = (v[k * n + p], v[k * n + q]); v[k * n + p] = c * x - s * y; v[k * n + q] = s * x + c * y; } } } if off < 1e-24 { break; } }
    ((0..n).map(|i| a[i * n + i]).collect(), v)
}
impl Cma {
    pub fn new(m: &[f64], s: f64, pop: usize) -> Cma { let n = m.len(); let mut c = vec![0.0; n * n]; for i in 0..n { c[i * n + i] = 1.0; } let k = pop / 2; let mut w: Vec<f64> = (0..k).map(|i| libm::log(k as f64 + 0.5) - libm::log(i as f64 + 1.0)).collect(); let t: f64 = w.iter().sum(); for x in w.iter_mut() { *x /= t; } let mu = 1.0 / w.iter().map(|x| x * x).sum::<f64>();
        Cma { n, m: m.to_vec(), s, b: c.clone(), c, d: vec![1.0; n], pc: vec![0.0; n], ps: vec![0.0; n], w, mu, g: 0, pop, y: vec![] } }
    pub fn ask(&mut self, r: &mut Rng) -> Vec<Vec<f64>> { let n = self.n; self.y = (0..self.pop).map(|_| { let z: Vec<f64> = (0..n).map(|i| self.d[i] * r.normal() as f64).collect(); (0..n).map(|i| (0..n).map(|k| self.b[i * n + k] * z[k]).sum()).collect() }).collect(); self.y.iter().map(|y| (0..n).map(|i| self.m[i] + self.s * y[i]).collect()).collect() }
    pub fn tell(&mut self, cost: &[f64]) { let n = self.n; let nf = n as f64; let mut o: Vec<usize> = (0..self.pop).collect(); o.sort_by(|a, b| cost[*a].total_cmp(&cost[*b])); let mu = self.mu; self.g += 1;
        let cc = (4.0 + mu / nf) / (nf + 4.0 + 2.0 * mu / nf); let cs = (mu + 2.0) / (nf + mu + 5.0); let c1 = 2.0 / ((nf + 1.3).powi(2) + mu); let cm = (1.0 - c1).min(2.0 * (mu - 2.0 + 1.0 / mu) / ((nf + 2.0).powi(2) + mu)); let ds = 1.0 + 2.0 * (libm::sqrt((mu - 1.0) / (nf + 1.0)) - 1.0).max(0.0) + cs; let chi = libm::sqrt(nf) * (1.0 - 1.0 / (4.0 * nf) + 1.0 / (21.0 * nf * nf));
        let yw: Vec<f64> = (0..n).map(|i| self.w.iter().enumerate().map(|(k, w)| w * self.y[o[k]][i]).sum()).collect(); for i in 0..n { self.m[i] += self.s * yw[i]; }
        let z: Vec<f64> = (0..n).map(|k| (0..n).map(|i| self.b[i * n + k] * yw[i]).sum::<f64>() / self.d[k]).collect(); let q = libm::sqrt(cs * (2.0 - cs) * mu); for i in 0..n { let v: f64 = (0..n).map(|k| self.b[i * n + k] * z[k]).sum(); self.ps[i] = (1.0 - cs) * self.ps[i] + q * v; }
        let l = libm::sqrt(self.ps.iter().map(|x| x * x).sum::<f64>()); let h = if l / libm::sqrt(1.0 - (1.0 - cs).powi(2 * self.g as i32)) / chi < 1.4 + 2.0 / (nf + 1.0) { 1.0 } else { 0.0 }; let q = libm::sqrt(cc * (2.0 - cc) * mu); for i in 0..n { self.pc[i] = (1.0 - cc) * self.pc[i] + h * q * yw[i]; }
        for i in 0..n { for j in 0..n { let r: f64 = self.w.iter().enumerate().map(|(k, w)| w * self.y[o[k]][i] * self.y[o[k]][j]).sum(); self.c[i * n + j] = (1.0 - c1 - cm) * self.c[i * n + j] + c1 * (self.pc[i] * self.pc[j] + (1.0 - h) * cc * (2.0 - cc) * self.c[i * n + j]) + cm * r; } }
        self.s *= libm::exp((cs / ds) * (l / chi - 1.0)).min(2.0); let (e, v) = eigen(&self.c, n); self.d = e.iter().map(|x| libm::sqrt(x.max(1e-20))).collect(); self.b = v; }
}
