//! A bench for the real hands: her body is held, only the forearm turn, the wrist and the digits move. For the tests (hand3) and for the page docs/studies/hands.
use super::{body::*, hand::*, math::*, world::*}; use std::sync::Arc;
/// Joint targets (deg) in the order of `Hand::all`. NAN: no wish for this joint.
pub type Aim = [f64; 23];
pub struct Bench { pub sim: Sim, pub aim: [Option<Aim>; 2], /// Effort for the aim, 0 to 1.
    pub effort: [f64; 2], /// Extra activation of each tendon, from the controls.
    pub drive: Vec<f64>, pub base: Case, /// Pad forces that the muscles must make: hand, two digits (0 to 3 finger, 4 thumb), force (N, body units). Each pad pushes toward the other one.
    pub squeeze: Vec<(usize, usize, usize, f64)>, /// The same against an object: hand, digit, object, force.
    pub hold: Vec<(usize, usize, usize, f64)>, /// 0: loose objects. 1: they cannot move. 2: a grip meter: it can slide but not turn, and has no weight.
    pub fixed: u8 }
/// Stiffness (N m/rad) and damping of a wish for a joint.
pub(super) fn gain(n: usize) -> (f64, f64) { match n { 0 | 1 => (6.0, 0.25), 2 => (8.0, 0.25), 19 | 20 => (3.0, 0.03), 21 => (1.2, 0.030), 22 => (0.8, 0.008), _ => [(1.6, 0.02), (0.6, 0.024), (0.9, 0.010), (0.35, 0.004)][(n - 3) % 4] } }
impl Bench {
    pub fn new(model: Arc<Model>) -> Bench { let base = Case { rim: 0.4, near: 6.0, side: 6.0, width: 0.4, span: 0.4, depth: 0.3, core: [0.5; 2], turn: 0.0, strength: 1.0, mu: 0.6, junk: 0, push: [0.0; 2], when: usize::MAX, light: 1.0, seed: 1, steps: false, dull: 0.0, weary: -1.0 };
        let mut sim = Sim::new(model, base); sim.objs.clear(); let mut h = vec![true; ND]; for j in 0..NJ { if is_hand(j) { h[j + 6] = false; } } sim.held = Some(h); sim.tendon.loose = [true; 2]; let n = sim.tendon.act.len(); let mut b = Bench { sim, aim: [None; 2], effort: [1.0; 2], drive: vec![0.0; n], base, squeeze: vec![], hold: vec![], fixed: 0 }; b.arms([[45.0, 10.0, 0.0, 95.0]; 2]); b }
    /// Hold the arms: shoulder flexion, abduction, turn in, and elbow flexion (deg), right and left.
    pub fn arms(&mut self, a: [[f64; 4]; 2]) { for (s, l) in [ARM, LARM].into_iter().enumerate() { for n in 0..4 { self.sim.q[l + n] = a[s][n].to_radians(); } } self.sim.kin(); self.sim.lengths(); }
    pub fn set(&mut self, hand: usize, a: &Aim) { for (n, j) in HANDS[hand].all().into_iter().enumerate() { if !a[n].is_nan() { self.sim.q[j] = a[n].to_radians(); self.sim.qd[j + 6] = 0.0; } } self.sim.kin(); self.sim.lengths(); }
    pub fn angles(&self, hand: usize) -> Aim { let mut o = [0.0; 23]; for (n, j) in HANDS[hand].all().into_iter().enumerate() { o[n] = self.sim.q[j].to_degrees(); } o }
    /// A loose object in reach of a hand, at rest.
    pub fn put(&mut self, x: V3, q: Quat, m: f64, i: V3, caps: Vec<(V3, V3, f64)>, colour: V3) { self.sim.objs.push(Obj::new(x, q, m, i, caps, colour)); self.sim.asleep = false; }
    pub fn step(&mut self) { let md = self.sim.model.clone(); let load = md.soft; self.sim.tendon.want.iter_mut().for_each(|w| *w = 0.0);
        for (s, h) in HANDS.iter().enumerate() { if let Some(a) = &self.aim[s] { for (n, j) in h.all().into_iter().enumerate() { if a[n].is_nan() { continue; } let (k, d) = gain(n); self.sim.tendon.want[j] = load * self.effort[s] * (k * (a[n].to_radians() - self.sim.q[j]) - d * self.sim.qd[j + 6]); } } }
        let mut push: Vec<(usize, usize, V3, V3)> = vec![]; for (h, a, b, f) in &self.squeeze { let (p, _) = self.pad_at(*h, *a); let (q, _) = self.pad_at(*h, *b); let (ca, cb) = (self.core(*h, *a), self.core(*h, *b)); let n = mul(unit(sub(cb, ca)), *f); push.push((*h, *a, p, n)); push.push((*h, *b, q, mul(n, -1.0))); }
        for (h, d, o, f) in &self.hold { if let Some(o) = self.sim.objs.get(*o) { let (p, n) = self.pad_at(*h, *d); let c = self.core(*h, *d); let m = o.caps.first().map_or(o.x, |k| { let (a, b) = (o.place(k.0), o.place(k.1)); let e = sub(b, a); let l = dot(e, e); if l < 1e-12 { a } else { add(a, mul(e, (dot(sub(c, a), e) / l).clamp(0.0, 1.0))) } }); push.push((*h, *d, p, mul(unit(add(n, unit(sub(m, c)))), *f))); } }
        for (h, d, p, f) in push { let h = &HANDS[h]; let k = if d == 4 { h.tend } else { h.end[d] }; let w = Sf { n: cross(sub(p, self.sim.x), f), f }; let mut d = md.first[k] + md.count[k] - 1; while d != NONE && d >= 6 && is_hand(d - 6) { self.sim.tendon.want[d - 6] += self.sim.kin.s[d].dot(w); d = md.parent[d]; } }
        self.sim.tendon.drive.copy_from_slice(&self.drive); self.sim.asleep = self.sim.objs.is_empty(); if self.fixed > 0 { let slide = self.fixed == 2; let was: Vec<(V3, Quat)> = self.sim.objs.iter().map(|o| (o.x, o.q)).collect(); for o in self.sim.objs.iter_mut() { o.v = if slide { mul(o.v, 0.9) } else { [0.0; 3] }; o.v[1] += G * DT; o.w = [0.0; 3]; } self.sim.step(&[0.0; NM], &[0.0; NJ]); for (o, w) in self.sim.objs.iter_mut().zip(was) { o.w = [0.0; 3]; if slide { let x = o.x; o.move_to(x, w.1); } else { o.v = [0.0; 3]; o.move_to(w.0, w.1); } } } else { self.sim.step(&[0.0; NM], &[0.0; NJ]); } }
    /// A place in the frame of a palm, given for the right hand (the left is the mirror image), in shares of the length of the hand.
    pub fn at_palm(&self, hand: usize, p: V3) -> V3 { let h = HAND_LENGTH * self.sim.model.dim.hand; self.sim.place(HANDS[hand].palm, [p[0] * h, p[1] * h, p[2] * h * if hand == 0 { 1.0 } else { -1.0 }]) }
    /// Number of a tendon.
    pub fn cord(&self, hand: usize, name: &str) -> usize { self.sim.model.tendons.iter().position(|t| t.hand == hand && t.name == name).expect(name) }
    pub fn cords(&self, hand: usize, part: &str) -> Vec<usize> { self.sim.model.tendons.iter().enumerate().filter(|(_, t)| t.hand == hand && t.name.starts_with(part)).map(|x| x.0).collect() }
    pub fn run(&mut self, seconds: f64) { for _ in 0..(seconds / DT) as usize { self.step(); } }
    /// Middle of the end segment of a digit.
    pub fn core(&self, hand: usize, digit: usize) -> V3 { let (p, n) = self.pad_at(hand, digit); let r = if digit == 4 { THICK[4][2] } else { THICK[digit][2] } * HAND_LENGTH * self.sim.model.dim.hand / 0.19; sub(p, mul(n, r)) }
    /// Middle of the pad of an end segment and the direction out of it (0 to 3 finger, 4 thumb).
    pub fn pad_at(&self, hand: usize, digit: usize) -> (V3, V3) { let h = &HANDS[hand]; let b = if digit == 4 { h.tend } else { h.end[digit] }; let l = HAND_LENGTH * self.sim.model.dim.hand; let (long, r) = if digit == 4 { (THUMB_BONES[2] * l, THICK[4][2]) } else { (BONES[digit][3] * l, THICK[digit][2]) }; let z = [0.0, 0.0, if hand == 0 { -1.0 } else { 1.0 }]; (self.sim.place(b, [0.0, -0.62 * long, z[2] * r * l / 0.19]), mv(&self.sim.kin.r[b], z)) }
    /// The shapes near a hand in the frame of its palm (mm), for a quick picture: `s x y z x y z r kind`, and contacts `c x y z nx ny nz force`.
    pub fn shapes(&self, hand: usize) -> String { let p = HANDS[hand].palm; let (r, o) = (self.sim.kin.r[p], self.sim.kin.p[p]); let l = |x: V3| { let v = mul(tmv(&r, sub(x, o)), 1000.0); format!("{:.2} {:.2} {:.2}", v[0], v[1], v[2]) }; let mut t = String::new(); for c in &self.sim.model.caps { if skin(c.zone) && (c.zone > 6) == (hand == 1) || c.body == HANDS[hand].fore { t += &format!("s {} {} {:.2} {}\n", l(self.sim.place(c.body, c.a)), l(self.sim.place(c.body, c.b)), c.r * 1000.0, c.zone % 12); } } for o in &self.sim.objs { for c in &o.caps { t += &format!("s {} {} {:.2} 20\n", l(o.place(c.0)), l(o.place(c.1)), c.2 * 1000.0); } } for c in &self.sim.contacts { let n = tmv(&r, c.n); t += &format!("c {} {:.3} {:.3} {:.3} {:.2}\n", l(c.pt), n[0], n[1], n[2], c.lam[0] * self.sim.model.dim.mass / DT); } t }
    /// Kinetic and potential energy of the body (J, body units), for the test of energy.
    pub fn energy(&self) -> f64 { let k = &self.sim.kin; let md = &self.sim.model; let mut e = 0.0; for b in 0..NB { let l = &md.links[b]; let c = add(k.p[b], mv(&k.r[b], l.c)); let v = k.vel[b].at(sub(c, self.sim.x)); let w = tmv(&k.r[b], k.vel[b].w); e += 0.5 * l.m * dot(v, v) + l.m * G * c[1] + 0.5 * (l.i[0] * w[0] * w[0] + l.i[1] * w[1] * w[1] + l.i[2] * w[2] * w[2]); } e }
}
/// Rotation matrix to quaternion (w first).
pub fn quat(m: &M3) -> Quat { let t = m[0][0] + m[1][1] + m[2][2]; let q = if t > 0.0 { [1.0 + t, m[2][1] - m[1][2], m[0][2] - m[2][0], m[1][0] - m[0][1]] } else { let i = if m[0][0] > m[1][1] && m[0][0] > m[2][2] { 0 } else if m[1][1] > m[2][2] { 1 } else { 2 }; let (j, k) = ((i + 1) % 3, (i + 2) % 3); let mut q = [0.0; 4]; q[0] = m[k][j] - m[j][k]; q[i + 1] = 1.0 + m[i][i] - m[j][j] - m[k][k]; q[j + 1] = m[i][j] + m[j][i]; q[k + 1] = m[i][k] + m[k][i]; q };
    let n = (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]).sqrt(); q.map(|x| x / n) }
