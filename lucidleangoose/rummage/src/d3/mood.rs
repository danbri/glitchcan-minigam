//! A body state between rest and danger. One number, `level`: 0 = rest (home, safe), 0.3 = usual work, 1 = danger. It rises in about 0.3 s and falls in about 10 s.
//! Its input comes from her own senses, never from a label of the simulator. A scene or a story can add a bias with `place` (-1 home, 1 dangerous).
//! What is designed: everything in this file. What is learned: only the weights of the NFEEL inputs in the networks; they start at zero.
//! No Mood (None in Env) = the code is skipped. Record, sources and the interface for faces: docs/people-body/state.md
use super::world::{Reflex, REFLEX}; use libm::exp;
pub const NCAUSE: usize = 6;
/// What raises the level, and how much of the way to 1 each of them can bring it.
pub const CAUSES: [&str; NCAUSE] = ["something red", "something moves fast", "a push", "losing balance", "pain", "tired muscles"]; pub const WEIGHT: [f64; NCAUSE] = [0.4, 0.8, 0.7, 0.6, 0.5, 0.15];
/// The level at which nothing changes.
pub const USUAL: f64 = 0.3; pub const RISE: f64 = 0.3; pub const FALL: f64 = 10.0;
/// Inputs for the networks: the level, the bias of the place, the strongest cause, how known and steady it is here.
pub const NSTATE: usize = 4;
#[derive(Clone, Debug)] pub struct Mood { pub level: f64, pub place: f64, pub cause: [f64; NCAUSE], /// She knows this place: grows while nothing happens (30 s), falls when something moves fast.
    pub known: f64, /// Both feet carry her and she does not sway (1 s).
    pub firm: f64, pub reflex: Reflex, rush: f64, glow: f64 }
impl Mood {
    /// She has been in this place for some time: the level starts where the place alone brings it.
    pub fn new(place: f64, reflex: Reflex) -> Mood { let mut m = Mood { level: USUAL, place: place.clamp(-1.0, 1.0), cause: [0.0; NCAUSE], known: 0.5, firm: 1.0, reflex, rush: 0.0, glow: 0.0 }; m.level = m.base(); m }
    fn safe(&self) -> f64 { self.known * self.firm }
    /// The level with no cause.
    pub fn base(&self) -> f64 { (USUAL + 0.3 * self.place - 0.3 * (self.safe() - 0.5)).clamp(0.0, 1.0) }
    /// All causes together, 0 to 1: each one closes a part of the way that is left.
    pub fn threat(&self) -> f64 { 1.0 - self.cause.iter().zip(WEIGHT).map(|(c, w)| 1.0 - w * c).product::<f64>() }
    /// A cause (0 to 1) as her senses give it now. It fades over 1 s.
    pub fn feel(&mut self, k: usize, x: f64) { self.cause[k] = self.cause[k].max(x.clamp(0.0, 1.0)); }
    /// A new image: the red pop at the thing that holds her eyes. Only what two images in a row show counts, because one can be noise.
    pub fn red(&mut self, glow: f64) { self.feel(0, glow.min(self.glow) / 0.5); self.glow = glow; }
    /// A new image: the share of the field that moved. It counts only when two images in a row have movement, so one flicker is no alarm.
    pub fn image(&mut self, rush: f64) { if rush > 0.0 && self.rush > 0.0 { self.feel(1, (rush + self.rush) / 0.12); } self.rush = rush; }
    pub fn step(&mut self, dt: f64, firm: bool) { let t = self.threat(); let to = self.base(); let to = to + (1.0 - to) * t; let tau = if to > self.level { RISE } else { FALL }; self.level += (to - self.level) * (1.0 - exp(-dt / tau));
        self.known += if t < 0.1 { dt / 30.0 * (1.0 - self.known) } else { -dt * t * self.known }; self.firm += dt * (firm as u8 as f64 - self.firm); for c in self.cause.iter_mut() { *c = (*c - dt).max(0.0); } }
    /// How far from the usual level: toward danger, toward rest (0 to 1).
    pub fn danger(&self) -> f64 { ((self.level - USUAL) / (1.0 - USUAL)).max(0.0) } pub fn rest(&self) -> f64 { ((USUAL - self.level) / USUAL).max(0.0) }
    /// The strongest cause now, if any.
    pub fn why(&self) -> Option<usize> { (0..NCAUSE).max_by(|a, b| (WEIGHT[*a] * self.cause[*a]).total_cmp(&(WEIGHT[*b] * self.cause[*b]))).filter(|k| WEIGHT[*k] * self.cause[*k] > 0.03) }
    pub fn state(&self) -> [f64; NSTATE] { [2.0 * (self.level - USUAL), self.place, self.threat(), 2.0 * (self.safe() - 0.5)] }
    // --- what the state changes in the body ---
    /// Eyes: speed, pull that a red pop needs, seconds on a pop, seconds before the same place pulls again, weight of movement, and how much the side counts less.
    pub fn eyes(&self) -> Look { let (d, q) = (self.danger(), self.rest()); Look { fast: 1.0 + 0.3 * d - 0.4 * q, need: 1.0 - 0.25 * d + 2.0 * q, stay: 1.0 - 0.4 * d, back: 1.0 + 2.5 * d - 0.5 * q, moves: 0.4 * (1.0 + 2.0 * d) * (1.0 - 0.9 * q), side: 2.0 * q, free: 1.0 - d, turn: d > 0.0, head: (0.3 + 0.7 * d) * (1.0 - q) } }
    /// Muscles: the common part of each pair (tone) and the drive of the network. `a`, `b`: the two muscles of a pair.
    pub fn tone(&self, a: f64, b: f64) -> (f64, f64) { let (d, q) = (self.danger(), self.rest()); let (co, g) = (0.5 * (a + b) * (1.0 - 0.6 * q) + 0.04 * d, 0.5 * (a - b)); (co + g, co - g) }
    /// Gains of the balance reflex: up to 15 % stiffer in danger. Softer at rest was tried: she fell more and needed more effort. Lead time, foot rule and aim stay (they were tuned as a set).
    pub fn gains(&self) -> Reflex { let mut r = self.reflex; let k = 1.0 + 0.15 * self.danger(); for i in 3..16 { r.p[i] *= k; } r }
    /// For a face or a voice: breaths, blinks and heart beats each minute.
    pub fn signs(&self) -> [f64; 3] { let l = self.level; [11.0 + 21.0 * l * l + 4.0 * l, (18.0 - 20.0 * l).max(4.0), 62.0 + 80.0 * l] }
}
#[derive(Clone, Copy, Debug)] pub struct Look { pub fast: f64, pub need: f64, pub stay: f64, pub back: f64, pub moves: f64, pub side: f64, pub free: f64, /// Movement can take the eyes from a pop that holds them.
    pub turn: bool, /// How much the head turns with the eyes to a thing that pulls them.
    pub head: f64 }
/// No state: the eyes as they are without a Mood.
pub const PLAIN: Look = Look { fast: 1.0, need: 1.0, stay: 1.0, back: 1.0, moves: 0.0, side: 0.0, free: 1.0, turn: false, head: 0.0 };
impl Default for Mood { fn default() -> Mood { Mood::new(0.0, REFLEX) } }
