//! Breath, larynx and velum as reduced parts: one or two numbers each, not 3D. Air flows from the lungs through the glottis and out of the mouth
//! and the nose, by the real openings. If mouth and nose are shut, the pressure in the mouth rises and is let go as a burst.
//! A model for characters, not a medical model. Units: cm3, dyn/cm2 (1 cmH2O = 981), s.
use crate::{lanes::*, sim::{DT, H, NM}};
pub const W: f32 = 981.0; // one cm of water
const FRC: f32 = 2400.0; // air at rest after breathing out
const COMPLY: f32 = 100.0 / W; // cm3 for each dyn/cm2: lungs and chest wall together, about 0.1 L/cmH2O
const PULL_IN: f32 = 100.0 * W; const PUSH_OUT: f32 = 150.0 * W; // greatest muscle pressures of a strong adult, rounded
const RAW: f32 = 1.5 * W / 1000.0; // airway resistance below the glottis, 1.5 cmH2O s/L
const AIR: f32 = 1.14e-3; // g/cm3
const CHEEK: f32 = 1.0e-3; // cm3 for each dyn/cm2: air and soft walls of the closed mouth; chosen
pub const SPEAK: f32 = 8.0 * W; // pressure for speech
#[derive(Clone)]
pub struct Air<const L: usize> {
    /// lung air; pressure under the glottis and in the mouth; flows (cm3/s) at glottis, mouth and nose
    pub vol: F<L>, pub ps: F<L>, pub po: F<L>, pub ug: F<L>, pub um: F<L>, pub un: F<L>,
    /// gap between the vocal folds (cm2, 0 or less = they touch), fold tension (0 = middle), velum port (cm2), each with its speed
    pub gap: F<L>, gap_v: F<L>, pub tense: F<L>, tense_v: F<L>, pub velum: F<L>, velum_v: F<L>,
    /// need for air (0 = none, 1 = strong), phase of quiet breathing, 1 while a word is due, area of the mouth passage (set by the body each control step)
    pub need: F<L>, pub phase: F<L>, pub speak: F<L>, pub mouth: F<L>,
}
/// Pressure across the folds that starts the voice, cmH2O: `moist` 1 = usual.
pub fn threshold(moist: f32) -> f32 { 2.5 * (1.0 + 0.8 * (1.0 - moist)) }
impl<const L: usize> Air<L> {
    pub fn new() -> Self { Air { vol: F::of(FRC + 300.0), ps: F::O, po: F::O, ug: F::O, um: F::O, un: F::O, gap: F::of(0.3), gap_v: F::O, tense: F::O, tense_v: F::O, velum: F::of(0.4), velum_v: F::O, need: F::O, phase: F::O, speak: F::O, mouth: F::of(1.0) } }
    pub fn put(&mut self, k: usize, o: &Air<1>) { macro_rules! c { ($($f:ident)*) => { $( self.$f.0[k] = o.$f.0[0]; )* } } c!(vol ps po ug um un gap gap_v tense tense_v velum velum_v need phase speak mouth); }
    fn recoil(&self) -> F<L> { (self.vol - FRC) * (1.0 / COMPLY) }
    /// The always-running base layer. Quiet: a slow rhythm, faster with need; folds apart, velum down. Speech: no breath in, the pressure held near 8 cmH2O
    /// by the sense of chest stretch, folds together, velum up.
    pub fn reflex(&self) -> [F<L>; 8] {
        let (s, q) = (self.speak, -self.speak + 1.0); let mut rise = F::O; for i in 0..L { rise.0[i] = libm::sinf(std::f32::consts::TAU * self.phase.0[i]); } let rise = rise.max(0.0);
        let want = -self.recoil() + self.ug * RAW + SPEAK; let calm = (self.vol - (FRC + 900.0)) * (1.0 / 600.0);
        [q * rise * 0.10 * (self.need + 1.0) + s * (-want).max(0.0) * (1.0 / PULL_IN), s * want.max(0.0) * (1.0 / PUSH_OUT) + q * calm.max(0.0) * 0.02, q * (rise * 0.2 + 0.1), s * 0.35, F::of(0.05), F::of(0.05), s * 0.45, q * 0.05]
    }
    /// One substep.
    pub fn step(&mut self, act: &[F<L>; NM], strength: F<L>) {
        let a = |m: usize| act[m] * strength;
        // small parts: spring, damper and a muscle pair each
        let mut part = |x: &mut F<L>, v: &mut F<L>, goal: F<L>, w: f32| { *v = (*v + (goal - *x) * (w * w * H)) * (1.0 / (1.0 + 2.0 * w * H)); *x += *v * H; };
        part(&mut self.gap, &mut self.gap_v, (a(16) - a(17)) * 1.6 + 0.25, 70.0); part(&mut self.tense, &mut self.tense_v, a(18) - a(19), 40.0); part(&mut self.velum, &mut self.velum_v, (a(21) - a(20)) * 1.6 + 0.45, 40.0);
        self.gap = self.gap.max(-0.15).min(1.2); self.velum = self.velum.max(-0.1).min(1.2);
        // air: each opening is an orifice; the flow is solved with the pressures at the end of the substep
        let lung = self.recoil() + a(15) * PUSH_OUT - a(14) * PULL_IN; let orifice = |area: F<L>, p: F<L>| area * ((p * p + 2.5e3).sqrt() * (AIR * 0.5)).sqrt().inv();
        let gg = orifice(self.gap.max(0.0) + 0.04, self.ps - self.po); let gg = gg / (gg * RAW + 1.0); let gm = orifice(self.mouth, self.po); let gn = orifice(self.velum.max(0.0), self.po); let k = H / CHEEK;
        // the lungs also empty during the substep
        self.po = (self.po + gg * lung * k) / ((gg + gm + gn) * k + 1.0); self.ug = gg * (lung - self.po); self.um = gm * self.po; self.un = gn * self.po; self.ps = lung - self.ug * RAW; self.vol = (self.vol - self.ug * H).max(1200.0).min(6000.0);
        // need rises when no fresh air comes; about 25 s without breath to 1. Breath in at 100 cm3/s cancels the rise.
        self.need = (self.need + ((-self.ug).max(0.0) * (-1.0 / 90.0) + 1.0) * (H / 25.0)).max(0.0).min(2.0); self.phase += (self.need + 1.0) * (-self.speak + 1.0) * (0.25 * H); for i in 0..L { if self.phase.0[i] >= 1.0 { self.phase.0[i] -= 1.0; } }
    }
    pub fn muscles(&self, len: &mut [F<L>; NM], speed: &mut [F<L>; NM]) { let v = (self.vol - FRC) * (1.0 / 6000.0); let l = [-v + 1.0, v + 1.0, -self.gap * 0.3 + 1.075, self.gap * 0.3 + 0.925, -self.tense * 0.3 + 1.0, self.tense * 0.3 + 1.0, self.velum * 0.4 + 0.82, -self.velum * 0.4 + 1.18]; for i in 0..8 { speed[14 + i] = (l[i] - len[14 + i]) * (1.0 / H); len[14 + i] = l[i]; } }
    /// Folds together, enough pressure across them.
    pub fn voiced(&self, k: usize, moist: f32) -> bool { self.gap.0[k] < 0.05 && self.ps.0[k] - self.po.0[k] > threshold(moist) * W }
    pub fn pitch(&self, k: usize) -> f32 { 118.0 * libm::expf(1.1 * self.tense.0[k]) * (1.0 + 0.02 * (self.ps.0[k] / W - 8.0)).clamp(0.6, 1.6) }
}
#[allow(dead_code)] const _: f32 = DT;
