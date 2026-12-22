//! The policy network. A small dense layer reads the two retina images; the main network joins it to the other senses. The output is
//! the drive of the muscle pairs and her new belief about the bin and the core. The belief returns as an input at the next step.
use crate::{net::*, sim::Rng}; use super::{eye::NIMG, task::*};
pub const NEYE: usize = 32; pub const NOUT: usize = NACT + NBEL;
#[derive(Clone)] pub struct Brain { pub eye: Net, pub main: Net }
#[derive(Default, Clone)] pub struct Trace { pub eye: Tape, pub main: Tape, x: Vec<f32> }
impl Trace { pub fn out(&self) -> &[f32] { self.main.a.last().unwrap() } }
impl Brain {
    pub fn new(h: usize, rng: &mut Rng) -> Brain { let mut main = Net::new(&[NOWN + NEYE, h, h, NOUT], 0.05, rng); main.n.shrink_to_fit(); Brain { eye: Net::new(&[NIMG, NEYE], 1.3, rng), main } }
    pub fn run(&self, o: &[f32], t: &mut Trace) { self.eye.run(&o[NOWN..NOBS], &mut t.eye); t.x.clear(); t.x.extend_from_slice(&o[..NOWN]); t.x.extend(t.eye.a[1].iter().map(|x| squash(*x))); self.main.run(&t.x, &mut t.main); }
    pub fn len(&self) -> usize { self.eye.w.len() + self.main.w.len() }
    pub fn back(&self, t: &Trace, d: &[f32], g: &mut [f32]) { let (a, b) = g.split_at_mut(self.eye.w.len()); let mut e = self.main.back(&t.main, d, b).split_off(NOWN); for (e, z) in e.iter_mut().zip(&t.eye.a[1]) { *e *= slope(*z); } self.eye.back(&t.eye, &e, a); }
    pub fn flat(&self) -> Vec<f32> { let mut w = self.eye.w.clone(); w.extend(&self.main.w); w }
    pub fn set(&mut self, w: &[f32]) { let n = self.eye.w.len(); self.eye.w.copy_from_slice(&w[..n]); let m = self.main.w.len(); self.main.w.copy_from_slice(&w[n..n + m]); }
    pub fn save(&self, extra: &[f32]) -> Vec<u8> { let a = self.eye.save(&[]); let mut b = (a.len() as u32).to_le_bytes().to_vec(); b.extend(a); b.extend(self.main.save(extra)); b }
    pub fn load(b: &[u8]) -> (Brain, Vec<f32>) { let n = u32::from_le_bytes(b[..4].try_into().unwrap()) as usize; let (main, x) = Net::load(&b[4 + n..]); (Brain { eye: Net::load(&b[4..4 + n]).0, main }, x) }
    /// One control step with no exploration noise.
    pub fn act(&self, e: &mut Env, t: &mut Trace) -> f64 { let mut o = [0f32; NOBS]; e.sense(&mut o); self.run(&o, t); let y = t.out(); for i in 0..NBEL { e.belief[i] = (y[NACT + i] as f64).clamp(-3.0, 3.0); } let u = drive(&y[..NACT]); e.keep(&y[..NACT]); e.step(&u, &[0.0; super::body::NJ]) }
}
