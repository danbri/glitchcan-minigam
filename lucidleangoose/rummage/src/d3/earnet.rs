//! The learned part of the hearing: a small recurrent network (one layer, then a GRU) that says for each 10 ms how likely it is that a beat, a half beat, or a strong beat (the first or third of a bar) starts in what she hears now.
//! Learned from music that is made in code, with the truth of the generator (src/bin/beat3.rs makes the lessons, learn-beat.py learns). Input: only the six late and noisy numbers of ears.rs. It never sees the future.
//! The clocks of pulse.rs take these three numbers in place of the plain onsets. Record: docs/people-body/dance.md
use super::ears::{Heard, NHEAR};
use std::sync::{Arc, OnceLock, RwLock};
pub const NOUT: usize = 3;
#[derive(Debug)] pub struct EarNet { mid: usize, n: usize, w: Vec<f32>, /** the numbers of the clocks (pulse.rs) that belong to this network, if the file has them */ pub gains: Option<Vec<f64>> }
#[derive(Clone, Debug)] pub struct EarMind { pub net: Arc<EarNet>, h: Vec<f32>, /** log odds of a beat, a half beat, a strong beat */ pub now: [f32; NOUT] }
fn sig(x: f32) -> f32 { 1.0 / (1.0 + libm::expf(-x)) }
impl EarNet {
    fn size(mid: usize, n: usize) -> usize { mid * (NHEAR + 1) + 3 * n * mid + 3 * n * n + 6 * n + NOUT * (n + 1) }
    /// Bytes: "EAR1", the two sizes, then all numbers (f32, little end first) in the order of learn-beat.py; then, if there are any, the numbers of the clocks: GAINS and NETGAINS of pulse.rs.
    pub fn load(b: &[u8]) -> Option<EarNet> { if b.len() < 12 || &b[..4] != b"EAR1" { return None; } let u = |i: usize| u32::from_le_bytes(b[i..i + 4].try_into().unwrap()) as usize; let (mid, n) = (u(4), u(8)); let (all, more) = (12 + 4 * EarNet::size(mid, n), 4 * (super::pulse::NG + super::pulse::NNET)); if b.len() != all && b.len() != all + more { return None; } /* the files of the first round (one number less) are refused: their results are in docs/people-body/dance/ears/round1 */
        let v: Vec<f32> = b[12..].chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect(); let k = EarNet::size(mid, n); Some(EarNet { mid, n, gains: (v.len() > k).then(|| v[k..].iter().map(|x| *x as f64).collect()), w: v[..k].to_vec() }) }
    pub fn numbers(&self) -> usize { self.w.len() }
}
impl EarMind {
    pub fn new(net: Arc<EarNet>) -> EarMind { EarMind { h: vec![0.0; net.n], net, now: [-4.0; NOUT] } }
    pub fn hear(&mut self, x: &Heard) { let (m, n) = (self.net.mid, self.net.n); let mut at = 0; let w = &self.net.w; let mut take = |k: usize| { let s = &w[at..at + k]; at += k; s };
        let line = |w: &[f32], b: &[f32], x: &[f32], y: &mut [f32]| { for (i, y) in y.iter_mut().enumerate() { let r = &w[i * x.len()..(i + 1) * x.len()]; *y = b[i] + r.iter().zip(x).map(|(a, b)| a * b).sum::<f32>(); } };
        let mut a = vec![0f32; m]; { let (w, b) = (take(m * NHEAR), take(m)); line(w, b, x, &mut a); for v in &mut a { *v = libm::tanhf(*v); } }
        let (wi, wh, bi, bh) = (take(3 * n * m), take(3 * n * n), take(3 * n), take(3 * n)); let (mut u, mut v) = (vec![0f32; 3 * n], vec![0f32; 3 * n]); line(wi, bi, &a, &mut u); line(wh, bh, &self.h, &mut v);
        for i in 0..n { let r = sig(u[i] + v[i]); let z = sig(u[n + i] + v[n + i]); let c = libm::tanhf(u[2 * n + i] + r * v[2 * n + i]); self.h[i] = (1.0 - z) * c + z * self.h[i]; }
        let (w, b) = (take(NOUT * n), take(NOUT)); let mut y = [0f32; NOUT]; line(w, b, &self.h, &mut y); self.now = y; }
}
static PUT: RwLock<Option<Arc<EarNet>>> = RwLock::new(None);
/// All new ears use this network (the page gives it).
pub fn put(e: Option<EarNet>) { *PUT.write().unwrap() = e.map(Arc::new); }
/// EARNET=<file>: tests and practice with this network. Without it the plain onsets are used, as in the released dancers.
pub fn given() -> Option<Arc<EarNet>> { if let Some(e) = PUT.read().unwrap().as_ref() { return Some(e.clone()); } static E: OnceLock<Option<Arc<EarNet>>> = OnceLock::new(); E.get_or_init(|| std::env::var("EARNET").ok().map(|f| Arc::new(EarNet::load(&std::fs::read(f).unwrap()).expect("ear network")))).clone() }
