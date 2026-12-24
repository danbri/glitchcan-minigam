//! What she does when she falls. This is a DESIGNED reflex, not a learned skill: she bends hips and knees, tucks the chin (or lifts it when she
//! falls on her front), and puts her arms out to the side of the fall. When she lies still, the tone goes down to a low value and the
//! wanted pose to a relaxed one. All of it is torque requests to the muscle pairs, and her own joint limits and contacts apply.
use super::{body::*, human::*, math::*, world::*};
#[derive(Clone, Copy, Debug)] pub struct Tumble { /// time since the start, and since she came down (s)
    pub t: f64, pub down: f64, /// direction of the fall on the ground
    pub dir: V3, /// weight of the relaxed state, 0 to 1
    pub rest: f64, /// getting up (rise.rs): the pose that her tone holds. It follows the pose that she has, so it is a reflex of length and speed and pulls her to no pose of its own.
    pub hold: Option<[f64; NJ]> }
impl Tumble { pub fn new(s: &Sim) -> Tumble { let m = s.mid_feet(); let k = &s.kin; Tumble { t: 0.0, down: 0.0, dir: unit([(k.com[0] - m[0]) / 0.3 + k.vcom[0], 0.0, (k.com[2] - m[2]) / 0.3 + k.vcom[2]]), rest: 0.0, hold: None } } }
const LOW: f64 = 0.40; // m, height of the mass centre
/// Stiffness and damping: spine, neck, shoulder, elbow, forearm and wrist, fingers, hip and knee, hip side and turn, ankle.
const TONE: [(f64, f64); 9] = [(140.0, 14.0), (22.0, 2.2), (45.0, 4.0), (30.0, 2.5), (4.0, 0.35), (0.6, 0.03), (130.0, 13.0), (90.0, 9.0), (30.0, 2.5)];
const RELAXED: f64 = 0.16; // share of the stiffness when she lies still
/// The holding tone: stiffness and damping in the order of TONE, and the time in which the held pose follows (s). Choices.
const HOLD: [(f64, f64); 9] = [(200.0, 14.0), (22.0, 2.2), (45.0, 4.0), (30.0, 2.5), (6.0, 0.4), (0.6, 0.03), (200.0, 14.0), (90.0, 9.0), (80.0, 5.0)]; const FOLLOW: f64 = 2.5;
/// Stiffness and damping of the holding tone at joint j.
pub fn holding(j: usize) -> (f64, f64) { HOLD[match j { j if j < 3 => 0, j if j >= NECK => 1, _ => { let (l, at) = if j >= LLEG { (true, j - LLEG) } else if j >= RLEG { (true, j - RLEG) } else if j >= LARM { (false, j - LARM) } else { (false, j - ARM) }; if l { [6, 7, 7, 6, 8, 8][at] } else { [2, 2, 2, 3, 4, 4, 4, 5, 5, 5, 5][at.min(10)] } } }] }
const LOOSE: f64 = 0.02; // the same for the arms: their weight brings them to the ground
impl Sim {
    pub(super) fn fall_on(&mut self) { let low = self.kin.com[1] < LOW; let q = self.felt.as_ref().map_or(self.q, |f| f.q); if let Some(f) = &mut self.tumble { f.t += DT; if low { f.down += DT; } if let Some(h) = &mut f.hold { for j in 0..NJ { h[j] += (q[j] - h[j]) * DT / FOLLOW; } } f.rest = { let x = ((f.down - 0.5) / 1.5).clamp(0.0, 1.0); x * x * (3.0 - 2.0 * x) }; } }
    pub(super) fn protect(&self, f: &Tumble) -> [f64; NJ] {
        if let Some(h) = &f.hold { return std::array::from_fn(|j| { let (k, d) = holding(j); k * (h[j] - self.q[j]) - d * self.qd[j + 6] }); }
        let r = &self.kin.r[CHEST]; let fw = unit([r[0][0], 0.0, r[2][0]]); let on = dot(f.dir, fw); let back = (0.5 - 0.9 * on).clamp(0.0, 1.0); let mix = |a: f64, b: f64, k: f64| a + (b - a) * k; let mut want = [0.0; NJ]; let mut kind = [5usize; NJ];
        want[SPINE] = mix(mix(0.10, 0.55, back), 0.20, f.rest); want[NECK] = mix(mix(-0.35, 0.75, back), 0.15, f.rest); for j in 0..3 { kind[SPINE + j] = 0; } for j in 0..2 { kind[NECK + j] = 1; }
        for (a, s) in [(ARM, 1.0), (LARM, -1.0)] { // the arm goes out toward the ground on the side of the fall, inside its cone
            let out = [r[0][2] * s, r[1][2] * s, r[2][2] * s]; let w = unit(add(add(f.dir, [0.0, -0.75, 0.0]), mul(out, 0.45))); let mut d = tmv(r, w); d[2] *= s; let rest = arm_dir(0.45, 0.45); let mid = arm_dir(0.87, 0.52);
            for _ in 0..8 { let (x, y) = abduct(d); if self.model.shoulder.past([x, y, 0.0])[0] < -0.15 { break; } d = unit(add(mul(d, 0.8), mul(mid, 0.2))); } let (x, y) = abduct(unit(add(mul(d, 1.0 - f.rest), mul(rest, f.rest))));
            for (j, q, k) in [(0, x, 2), (1, y, 2), (2, mix(0.0, 0.2, f.rest), 2), (3, mix(0.40, 0.45, f.rest), 3)] { want[a + j] = q; kind[a + j] = k; } }
        for (j, q, k) in [(4, mix(0.5, 0.2, f.rest), 4), (5, mix(-0.6, -0.15, f.rest), 4), (6, 0.0, 4), (7, mix(-0.1, 0.45, f.rest), 5), (8, mix(-0.1, 0.5, f.rest), 5), (9, mix(-0.1, 0.25, f.rest), 5)] { want[ARM + j] = q; kind[ARM + j] = k; }
        for l in [RLEG, LLEG] { for (j, q, k) in [(0, mix(mix(0.35, 1.0, back), 0.55, f.rest), 6), (1, 0.08, 7), (2, 0.0, 7), (3, mix(mix(0.6, 1.3, back), 0.75, f.rest), 6), (4, mix(0.0, -0.3, f.rest), 8), (5, 0.0, 8)] { want[l + j] = q; kind[l + j] = k; } }
        let mut t = [0.0; NJ]; let s = mix(1.0, RELAXED, f.rest); for j in 0..NJ { let (k, d) = TONE[kind[j]]; let s = if (ARM..RLEG).contains(&j) { mix(1.0, LOOSE, f.rest) } else { s }; t[j] = s * k * (want[j] - self.q[j]) - mix(1.0, 0.5, f.rest) * d * self.qd[j + 6]; } t
    }
}
