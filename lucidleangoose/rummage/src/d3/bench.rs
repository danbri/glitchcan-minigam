//! A bench for the real hands: her body is held, only the forearm turn, the wrist and the digits move. For the tests (hand3) and for the page docs/studies/hands.
use super::{body::*, hand::*, math::*, world::*}; use std::sync::Arc;
/// Joint targets (deg) in the order of `Hand::all`. NAN: no wish for this joint.
pub type Aim = [f64; 23];
pub struct Bench { pub sim: Sim, pub aim: [Option<Aim>; 2], /// Effort for the aim, 0 to 1.
    pub effort: [f64; 2], /// Extra activation of each tendon, from the controls.
    pub drive: Vec<f64>, pub base: Case }
/// Stiffness (N m/rad) and damping of a wish for a joint.
fn gain(n: usize) -> (f64, f64) { match n { 0 | 1 => (6.0, 0.25), 2 => (8.0, 0.25), 19 | 20 => (3.0, 0.03), 21 => (1.5, 0.015), 22 => (0.8, 0.008), _ => [(1.6, 0.02), (1.0, 0.012), (0.9, 0.010), (0.35, 0.004)][(n - 3) % 4] } }
impl Bench {
    pub fn new(model: Arc<Model>) -> Bench { let base = Case { rim: 0.4, near: 6.0, side: 6.0, width: 0.4, span: 0.4, depth: 0.3, core: [0.5; 2], turn: 0.0, strength: 1.0, mu: 0.6, junk: 0, push: [0.0; 2], when: usize::MAX, light: 1.0, seed: 1, steps: false, dull: 0.0, weary: 0.0 };
        let mut sim = Sim::new(model, base); sim.objs.clear(); let mut h = vec![true; ND]; for j in 0..NJ { if is_hand(j) { h[j + 6] = false; } } sim.held = Some(h); sim.tendon.loose = [true; 2]; let n = sim.tendon.act.len(); let mut b = Bench { sim, aim: [None; 2], effort: [1.0; 2], drive: vec![0.0; n], base }; b.arms([[45.0, 10.0, 0.0, 95.0]; 2]); b }
    /// Hold the arms: shoulder flexion, abduction, turn in, and elbow flexion (deg), right and left.
    pub fn arms(&mut self, a: [[f64; 4]; 2]) { for (s, l) in [ARM, LARM].into_iter().enumerate() { for n in 0..4 { self.sim.q[l + n] = a[s][n].to_radians(); } } self.sim.kin(); self.sim.lengths(); }
    pub fn set(&mut self, hand: usize, a: &Aim) { for (n, j) in HANDS[hand].all().into_iter().enumerate() { if !a[n].is_nan() { self.sim.q[j] = a[n].to_radians(); self.sim.qd[j + 6] = 0.0; } } self.sim.kin(); self.sim.lengths(); }
    pub fn angles(&self, hand: usize) -> Aim { let mut o = [0.0; 23]; for (n, j) in HANDS[hand].all().into_iter().enumerate() { o[n] = self.sim.q[j].to_degrees(); } o }
    /// A loose object in reach of a hand, at rest.
    pub fn put(&mut self, x: V3, q: Quat, m: f64, i: V3, caps: Vec<(V3, V3, f64)>, colour: V3) { self.sim.objs.push(Obj::new(x, q, m, i, caps, colour)); self.sim.asleep = false; }
    pub fn step(&mut self) { let md = self.sim.model.clone(); let load = md.soft; self.sim.tendon.want.iter_mut().for_each(|w| *w = 0.0);
        for (s, h) in HANDS.iter().enumerate() { if let Some(a) = &self.aim[s] { for (n, j) in h.all().into_iter().enumerate() { if a[n].is_nan() { continue; } let (k, d) = gain(n); self.sim.tendon.want[j] = load * self.effort[s] * (k * (a[n].to_radians() - self.sim.q[j]) - d * self.sim.qd[j + 6]); } } }
        self.sim.tendon.drive.copy_from_slice(&self.drive); self.sim.asleep = self.sim.objs.is_empty(); self.sim.step(&[0.0; NM], &[0.0; NJ]); }
    pub fn run(&mut self, seconds: f64) { for _ in 0..(seconds / DT) as usize { self.step(); } }
    /// Kinetic and potential energy of the body (J, body units), for the test of energy.
    pub fn energy(&self) -> f64 { let k = &self.sim.kin; let md = &self.sim.model; let mut e = 0.0; for b in 0..NB { let l = &md.links[b]; let c = add(k.p[b], mv(&k.r[b], l.c)); let v = k.vel[b].at(sub(c, self.sim.x)); let w = tmv(&k.r[b], k.vel[b].w); e += 0.5 * l.m * dot(v, v) + l.m * G * c[1] + 0.5 * (l.i[0] * w[0] * w[0] + l.i[1] * w[1] * w[1] + l.i[2] * w[2] * w[2]); } e }
}
