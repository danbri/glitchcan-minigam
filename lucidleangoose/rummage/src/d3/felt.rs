//! The inner body sense and tiredness. Sources and choices: docs/people-body/rummage-ana.md, "Inner body sense".
//! What she feels of her own body is late and not exact: joint angles and speeds, and from them muscle length and speed, load, and the capacity that is left.
use super::{body::*, math::*, world::*}; use crate::sim::Rng; use libm::{exp, sqrt};
/// Error of a joint angle (rad, one standard deviation, slow), of a joint speed (rad/s), of load and of capacity (share), and the delay (s), for a fit person of
/// 22 years (dull = 1). Choices, except the growth with age (Dim::dull).
pub const ANGLE: f64 = 0.014; pub const TURN: f64 = 0.03; pub const LOAD: f64 = 0.08; pub const CAPACITY: f64 = 0.10; pub const LATE: f64 = 0.02;
/// Gains of the posture reflex when it works with the felt body (reflex3 with FELT=1: 80 minutes on one thread; a longer search on CI, run 51116285513, was not better). The exact reflex keeps REFLEX.
pub const SOFT: Reflex = Reflex { p: [0.7342, 1.5777, 0.8250, 3.9414, 69.9593, 103.5264, 31.9153, 8.7859, 115.0647, 8.5035, 8.8050, 15.9981, 42.6775, 2.6309, 18.2667, 17.4180, 0.0647] };
/// The reflexes use the felt body too: environment SOFT=1, or `set_soft` (a page has no environment). SOFT=mix: in half of the trials, for practice.
pub fn soft(seed: u64) -> bool { match *ON.get_or_init(|| match std::env::var("SOFT").as_deref() { Ok("1") => 1, Ok("mix") => 2, _ => 0 }) { 2 => Rng(seed ^ 0x50F7).u() < 0.5, k => k == 1 } }
static ON: std::sync::OnceLock<u8> = std::sync::OnceLock::new();
pub fn set_soft(on: bool) { let _ = ON.set(on as u8); }
/// How long an error lasts, and how slowly she notices a change of capacity (s). Choices.
pub const DRIFT: f64 = 1.0; pub const NOTICE: f64 = 2.0;
const PAST: usize = 40;
#[derive(Clone, Copy)] struct Snap { x: V3, quat: Quat, q: [f64; NJ], qd: [f64; ND], force: [f64; NM] }
#[derive(Clone)] pub struct Felt { pub dull: f64, /// The posture and step reflexes use the felt state too. Off: with it she falls (inner3), and the reflexes keep the exact state until they are tuned again.
    pub reflex: bool, /// Shares of the noise and of the delay, for tests.
    pub noise: f64, pub lag: f64, rng: Rng, past: Vec<Snap>, n: usize, bias: [f64; NJ], hum: [f64; NJ], pull: [f64; NM], doubt: [f64; NM], notice: [f64; NM],
    /// The felt state, in the place of the true one.
    pub x: V3, pub quat: Quat, pub q: [f64; NJ], pub qd: [f64; ND], pub kin: Kin, pub len: [f64; NM], pub speed: [f64; NM], pub force: [f64; NM], pub cap: [f64; NM], arm: [f64; NM], fl: [f64; NM] }
/// Fatigue and recovery rate (1/s) and how much faster it recovers at rest, for pair j. Frey-Law, Looft, Heitsman 2012, table 1 (F, R); Looft 2018 (rest: 15, hand 30).
/// Hip, neck and the forearm turn have no value there: hip and neck take the general one, the forearm turn takes the hand.
pub fn rates(j: usize) -> [f64; 3] { let hand = [0.00980, 0.00064, 30.0]; let shoulder = [0.01820, 0.00168, 15.0]; let elbow = [0.00912, 0.00094, 15.0]; let leg = |k: usize| match k { 3 => [0.01500, 0.00149, 15.0], 4 | 5 => [0.00589, 0.00058, 15.0], _ => [0.00970, 0.00091, 15.0] };
    if j < SPINE + 3 { [0.00755, 0.00075, 15.0] } else if (ARM..ARM + 3).contains(&j) || (LARM..LARM + 3).contains(&j) { shoulder } else if j == ARM + 3 || j == LARM + 3 { elbow } else if (ARM + 4..LARM).contains(&j) { hand } else if (RLEG..RLEG + 6).contains(&j) { leg(j - RLEG) } else if (LLEG..LLEG + 6).contains(&j) { leg(j - LLEG) } else { [0.00970, 0.00091, 15.0] } }
/// One muscle: tired share after dt seconds at activation `act`, with `r` = [F, R, rest] as `rates` gives. dMF/dt = F MA - R MF. After it, activation must stay under 1 - tired.
pub fn fatigue(tired: f64, act: f64, r: [f64; 3], dt: f64) -> f64 { let k = if act < 0.05 { r[1] * r[2] } else { r[1] }; (tired + dt * (r[0] * act - k * tired)).clamp(0.0, 0.95) }
/// One muscle: force that is left, as a share of the fresh force at usual strength.
pub fn capacity(tired: f64, strength: f64) -> f64 { strength * (1.0 - tired) }
/// Shares of noise and delay for all trials of a test program: environment NOISE and LAG.
fn parts() -> [f64; 2] { static S: std::sync::OnceLock<[f64; 2]> = std::sync::OnceLock::new(); *S.get_or_init(|| ["NOISE", "LAG"].map(|n| std::env::var(n).ok().and_then(|x| x.parse().ok()).unwrap_or(1.0))) }
impl Sim {
    /// The force that a muscle still has, as a share of its fresh value at the usual strength.
    pub fn left(&self, m: usize) -> f64 { capacity(self.tired[m], self.case.strength) }
    /// The muscles get tired with use and recover at rest. The tired share cannot act.
    pub(super) fn tire(&mut self) { let dt = DT * self.model.dim.time(); for m in 0..NM { self.tired[m] = fatigue(self.tired[m], self.act[m], rates(m / 2), dt); } }
    /// Start with tired muscles: each of right arm, left arm, trunk and legs gets its own share up to `most`.
    pub fn weary(&mut self, most: f64) { if most <= 0.0 { return; } let mut r = Rng(self.case.seed ^ 0x71ED); let g = [r.u(), r.u(), r.u(), r.u()]; for m in 0..NM { let j = m / 2; let k = if (ARM..LARM).contains(&j) { 0 } else if (LARM..LARM + 4).contains(&j) { 1 } else if (RLEG..RLEG + 6).contains(&j) || (LLEG..LLEG + 6).contains(&j) { 3 } else { 2 }; self.tired[m] = most * g[k] * r.range(0.7, 1.0); } }
    fn snap(&self) -> Snap { Snap { x: self.x, quat: self.quat, q: self.q, qd: self.qd, force: self.force } }
    /// Begin to feel with this dullness (0: exact and at once, as before).
    pub fn feel(&mut self, dull: f64) { if dull <= 0.0 { self.felt = None; return; } let s = self.snap(); let mut rng = Rng(self.case.seed ^ 0xFE17); let mut f = Felt { dull, reflex: soft(self.case.seed), noise: parts()[0], lag: parts()[1], past: vec![s; PAST], n: 0, bias: [0.0; NJ], hum: [0.0; NJ], pull: [0.0; NM], doubt: [0.0; NM], notice: [0.0; NM], x: s.x, quat: s.quat, q: s.q, qd: s.qd, kin: self.kin.clone(), len: self.len, speed: self.speed, force: self.force, cap: [1.0; NM], arm: self.arm, fl: self.fl, rng: Rng(1) };
        for v in f.bias.iter_mut().chain(&mut f.pull).chain(&mut f.doubt) { *v = rng.normal(); } for m in 0..NM { f.notice[m] = self.left(m); } f.rng = rng; if f.reflex { self.reflex = SOFT; } self.felt = Some(Box::new(f)); self.sense_body(); }
    /// Put the felt body in the place of the true one, or back.
    pub(super) fn swap(&mut self, f: &mut Felt) { use std::mem::swap; swap(&mut self.x, &mut f.x); swap(&mut self.quat, &mut f.quat); swap(&mut self.q, &mut f.q); swap(&mut self.qd, &mut f.qd); swap(&mut self.kin, &mut f.kin); swap(&mut self.len, &mut f.len); swap(&mut self.speed, &mut f.speed); swap(&mut self.arm, &mut f.arm); swap(&mut self.fl, &mut f.fl); }
    /// Called after each solver step.
    pub(super) fn sense_body(&mut self) { let Some(mut f) = self.felt.take() else { return }; let time = self.model.dim.time(); let dt = DT * time;
        f.n += 1; let n = f.n; f.past[n % PAST] = self.snap(); let late = ((f.lag * LATE * f.dull.min(0.5 + 0.5 * f.dull) / dt) as usize).min(PAST - 1); let s = f.past[(n + PAST - late) % PAST];
        if n % 8 == 1 { let h = 8.0 * dt; let (a, b) = (exp(-h / DRIFT), sqrt(1.0 - exp(-2.0 * h / DRIFT))); for v in f.bias.iter_mut().chain(&mut f.pull).chain(&mut f.doubt) { *v = a * *v + b * f.rng.normal(); } for v in f.hum.iter_mut() { *v = 0.6 * *v + 0.8 * f.rng.normal(); }
            for m in 0..NM { f.notice[m] += (self.left(m) - f.notice[m]) * (1.0 - exp(-h / NOTICE)); f.cap[m] = (f.notice[m] * (1.0 + CAPACITY * f.dull * f.doubt[m])).max(0.0); } }
        if f.reflex || n % 8 == 1 { // once in each control step is enough for the network
        f.x = s.x; f.quat = s.quat; f.q = s.q; f.qd = s.qd; for j in 0..NJ { f.q[j] += ANGLE * f.noise * f.dull * f.bias[j]; f.qd[j + 6] += TURN * f.noise * f.dull * f.hum[j] * time; } for m in 0..NM { f.force[m] = s.force[m] * (1.0 + LOAD * f.dull * f.pull[m]); }
        self.swap(&mut f); self.kin(); self.lengths(); self.swap(&mut f); } self.felt = Some(f); }
}
