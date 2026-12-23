//! Dancing on the spot to sound. The policy drives muscle pairs; the posture, balance and step reflexes of `world.rs` and `step.rs` hold the body up.
//! Nothing here gives a movement or a curve. The policy hears only what `ears.rs` and `pulse.rs` give. The judge knows the true beat and pays
//! for motion that keeps a relation with it; it does not say which relation, which phase sign, or how the joints move. Record: docs/people-body/dance.md
use super::{band::*, body::*, ears::*, math::*, pulse::Pulse, step::*, world::*};
use crate::sim::Rng;
use libm::{cos, exp, log2, sin, sqrt};
use std::sync::Arc;
/// The style: ten numbers from 0 to 1 that say how much she likes each kind of motion (0 bounce, 1 sway, 2 hips, 3 twist of the chest, 4 bend of the chest, 5 arms, 6 head,
/// 7 feet: one foot carries all and the other leaves the ground), 8 slow or fast motion, 9 low or high arms.
pub const NSTYLE: usize = 10; pub type Style = [f64; NSTYLE];
pub const STYLES: [&str; NSTYLE] = ["bounce", "sway", "hips", "chest twist", "chest bend", "arms", "head", "feet", "fast", "arms up"];
/// Muscle pairs that the policy drives (all but the fingers), then co-contraction of trunk, arms and legs.
pub const PAIRS: [usize; 28] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]; pub const NDO: usize = 33;
/// The last two outputs move the set point of her own balance reflex: where the weight stands between the feet, and how much the knees bend. The muscles still do it.
pub const LEAN: f64 = 0.16; pub const BEND: f64 = 0.4; pub const WIDE: f64 = 0.07; /** Bend of the knees at rest, more than in quiet stance (rad): the knees are at 8 to 10 degrees. */ const REST: f64 = 0.02;
pub const NFEEL: usize = 15; pub const NSEE: usize = 4 * NJ + 8 + 6 + 7 + 6 + 6 + 3 + 10; pub const NIN: usize = NSEE + NHEAR + NFEEL + NSTYLE;
/// Motions that the judge watches: 7 single ones (bounce, sway, hips, twist, bend, head, knees), then the two hands in three directions each.
pub const NC: usize = 13; pub const NR4: usize = 4; pub const RATIO: [f64; NR4] = [0.25, 0.5, 1.0, 2.0]; pub const NTELL: usize = NC * NR4 * 2 + 12; pub const NWATCH: usize = NTELL + NF + NKIND + 3;
/// Four kinds of dance. Each is only a set of weights of the PAY over the regions of the body (order as in STYLES), with a liking for slow or fast and low or high arms. No pose, no curve: the network finds the motion.
pub const NKIND: usize = 4; pub const KINDS: [&str; NKIND] = ["low groove", "step touch", "chest and shoulders", "tall and easy"];
pub const LIKE: [Style; NKIND] = [[1.0, 0.45, 1.0, 0.15, 0.15, 0.3, 0.15, 0.05, 0.35, 0.1], [0.35, 1.0, 0.4, 0.2, 0.15, 0.45, 0.2, 1.0, 0.3, 0.3], [0.35, 0.2, 0.2, 1.0, 1.0, 0.85, 0.25, 0.05, 0.6, 0.9], [0.2, 0.6, 0.25, 0.35, 0.25, 1.0, 1.0, 0.1, 0.3, 0.5]];
/// The kind that a style belongs to: the nearest one.
pub fn kind(z: &Style) -> usize { let far = |k: usize| (0..8).map(|i| (z[i] - LIKE[k][i]).powi(2)).sum::<f64>(); (0..NKIND).min_by(|a, b| far(*a).total_cmp(&far(*b))).unwrap() }
/// The wanted size of each region against SIZE, for a liking of 1.
const WANT: [f64; 8] = [1.2, 1.3, 1.0, 1.0, 1.2, 1.5, 1.2, 1.0];
/// What the second network sees: the motion alone, never the music or the style. The size of 13 motions (0.8 s) and the mean posture (1 s) with the distance of the feet, in steps that a viewer can just see: a third in size, 5 degrees, 4 cm. 
pub const NF: usize = NC + 9; pub const NCRIT: usize = NIN + NWATCH;
pub fn gain(j: usize) -> f64 { match j { 0..=2 => 0.15, 3..=6 => 0.20, 7..=9 => 0.10, 13..=16 => 0.20, 17 | 18 | 23 | 24 => 0.20, 19 | 25 => 0.10, 20 | 26 => 0.30, 21 | 22 | 27 | 28 => 0.15, 29.. => 0.20, _ => 0.0 } }
pub fn drive(a: &[f32], m: &Model) -> [f64; NM] { let mut u = [0.0; NM]; for (i, &j) in PAIRS.iter().enumerate() { let e = m.dim.ease[j]; let g = gain(j) * (a[i] as f64).clamp(-3.0, 3.0) / e; let grp = if j < 3 || j > 28 { 0 } else if j < 17 { 1 } else { 2 }; let co = 0.03 * (a[28 + grp] as f64).clamp(0.0, 3.0) / e; u[2 * j] = g + co; u[2 * j + 1] = -g + co; } u }
/// Costs of discomfort and effort (comfort.rs) against the points for the dance (2 for a full dance). About 0.2 of a full dance at the pose and the effort of a lively dance, so that standing still never pays.
pub const COMFORT: f64 = 0.15; pub const EFFORT: f64 = 15.0;
/// One moment of a track: what the dancer hears and feels, and the truth for the judge.
#[derive(Clone, Copy, Debug, Default)] pub struct Frame { pub ear: Heard, pub feel: [f32; NFEEL], pub beat: f64, pub bps: f64, /** Strength of the low, middle and high band (0.04 to 1.6), around `drive`: which part of the music is strong. */ pub bands: [f64; 3],
    /// Strength of the music that can be heard, 0.1 to 1; 0 = no beat to dance to.
    pub drive: f64 }
/// How strong the sound is over about one second: levels and onsets of the three bands.
pub fn power(h: &Heard) -> f64 { (h[0] + h[1] + h[2]) as f64 / 3.0 + 0.5 * (h[3] + h[4] + h[5]) as f64 / 3.0 }
pub const SLOW: f64 = 1.0 / RATE;
/// Strength of each band now, and its share against the mean of the three bands, divided by the usual share of that band in the practice music (0.4 to 1.8; 1 is usual).
pub fn each(h: &Heard) -> [f64; 3] { [0, 1, 2].map(|k| h[k] as f64 + 0.5 * h[k + 3] as f64) }
pub fn share(s: &[f64; 3]) -> [f64; 3] { let m = (s[0] + s[1] + s[2]) / 3.0 + 0.02; [0, 1, 2].map(|k| ((s[k] + 0.02) / m / [1.66, 0.74, 0.55][k]).clamp(0.4, 1.8)) }
/// The band that each kind of motion follows (the judge pays for it): bounce, sway, hips and knees the low one, chest and arms the middle one, the head the high one.
pub const BAND: [usize; 8] = [0, 0, 0, 1, 1, 1, 2, 0];
/// The end of a phrase, from her own hearing and her own count of beats: the mix of the bands changed (after 8 beats at the earliest), or 16 beats went by.
/// Then she gets a new style. Practice changes the style after 8 or 16 beats of the true music. DESIGNED; the style says only how much of each motion she likes.
#[derive(Clone, Default)] pub struct Phrase { bar: super::bar::Bar, from: i64, due: bool, old: [f64; 3], new: [f64; 3], power: [f64; 2] }
impl Phrase { pub fn hear(&mut self, h: &Heard, pulse: &Pulse) -> bool { let x = each(h); for k in 0..3 { self.new[k] += (x[k] - self.new[k]) * SLOW / 1.5; self.old[k] += (x[k] - self.old[k]) * SLOW / 8.0; } let p = power(h); self.power[0] += (p - self.power[0]) * SLOW / 1.5; self.power[1] += (p - self.power[1]) * SLOW / 8.0;
        let sure = pulse.sure >= 0.35; let Some(n) = self.bar.hear(h, pulse) else { if !sure { self.from = i64::MIN; } return false; }; if self.from == i64::MIN { self.from = n; }
        let (a, b) = (share(&self.new), share(&self.old)); let mix = (0..3).map(|k| (a[k] - b[k]).abs()).fold(0.0, f64::max); let turn = mix > 0.35 || (self.power[0] - self.power[1]).abs() > 0.12; self.due |= turn;
        // The new style begins at the next first beat of a bar: this is decided one beat before it.
        let first = (n + 1).rem_euclid(4) as usize == self.bar.one && self.bar.heard >= 4; let long = n + 1 - self.from; if first && (long >= 14 || (long >= 7 && self.due)) { self.from = n + 1; self.due = false; self.old = self.new; self.power[1] = self.power[0]; true } else { false } } }
/// Everything between the air and the dancer. `cut`: she has no sense of the beat (for a comparison).
#[derive(Clone)] pub struct Listener { pub nerve: Nerve, pub pulse: Pulse, rng: Rng, pub cut: bool, last: [Heard; 4], feel: [f32; NFEEL], slow: [f64; 2], bands: [f64; 3] }
impl Listener { pub fn new(late: usize, noise: f64, seed: u64, cut: bool) -> Listener { Listener { nerve: Nerve::new(late, noise), pulse: Pulse::default(), rng: Rng(seed ^ 0x11EA), cut, last: [[0.0; NHEAR]; 4], feel: [0.0; NFEEL], slow: [0.0; 2], bands: [0.0; 3] } }
    /// What the policy gets now: the last levels, the strongest onsets of the last 40 ms, and the sense of the beat.
    pub fn now(&self) -> (Heard, [f32; NFEEL]) { let mut e = self.last[0]; for h in &self.last { for k in 3..6 { e[k] = e[k].max(h[k]); } } (e, self.feel) }
    pub fn hear(&mut self, h: Heard) -> (Heard, [f32; NFEEL]) { let h = self.nerve.carry(h, &mut self.rng); self.pulse.hear(&h); let mut f = [0f32; NFEEL]; if !self.cut { for (a, b) in f.iter_mut().zip(self.pulse.feel()) { *a = b as f32; } } self.slow[0] += (power(&h) - self.slow[0]) * SLOW; self.slow[1] += (((h[3] + h[4] + h[5]) as f64) - self.slow[1]) * SLOW; f[10] = ((self.slow[0] - 0.15) / 0.225 - 1.0) as f32; f[11] = (4.0 * self.slow[1] - 1.0) as f32; let x = each(&h); for k in 0..3 { self.bands[k] += (x[k] - self.bands[k]) * SLOW; } for (k, s) in share(&self.bands).into_iter().enumerate() { f[12 + k] = (1.5 * (s - 1.0)) as f32; } self.last.rotate_right(1); self.last[0] = h; self.feel = f; self.now() } }
#[derive(Clone)] pub struct Track { pub f: Vec<Frame>, pub family: u8 }
impl Track { pub fn new(family: u8, seed: u64, secs: f64, wild: f64, cut: bool) -> Track { Track::with(family, seed, secs, wild, cut, f64::INFINITY) }
    /// The same with a stop of the music at a given time (s): practice has more stops than the test, so that she learns to be still.
    pub fn with(family: u8, seed: u64, secs: f64, wild: f64, cut: bool, mut stop: f64) -> Track { let mut b = Band::new(FS, family, seed); b.wild = wild; let mut e = Ears::new(FS); let mut r = Rng(seed ^ 77); let mut l = Listener::new(5 + (r.next() % 6) as usize, 0.03, seed, cut); let mut f = Vec::with_capacity((secs * RATE) as usize + 1); let mut slow = 0.0; let mut parts = [0.0; 3];
        // She has heard some of it before she starts to dance.
        for _ in 0..((secs + 3.0) * FS) as usize { if b.time > stop + 3.0 { stop = f64::INFINITY; b.event(Event::Stop); } let x = b.next(); if e.take(x) { let (ear, feel) = l.hear(e.now); slow += (power(&e.now) - slow) * SLOW; let x = each(&e.now); for k in 0..3 { parts[k] += (x[k] - parts[k]) * SLOW; } let drive = if b.on && b.drive > 0.0 { ((slow - 0.15) / 0.45).clamp(0.1, 1.0) } else { 0.0 }; f.push(Frame { ear, feel, beat: b.beat, bps: b.bpm / 60.0, drive, bands: share(&parts).map(|s| s * drive) }); } } f.drain(..300); Track { f, family } }
    pub fn draw(r: &mut Rng, fams: &[u8], secs: f64, wild: f64, cut: bool) -> Track { let f = if fams.len() > 1 && r.u() < 0.11 { NOISE } else { fams[(r.u() * fams.len() as f64) as usize % fams.len()] }; let stop = if r.u() < 0.35 { r.range(2.0, secs - 3.0) } else { f64::INFINITY }; Track::with(f, r.next(), secs, wild, cut, stop) }
    pub fn at(&self, t: f64) -> &Frame { &self.f[((t * RATE) as usize).min(self.f.len() - 1)] } }
pub fn style(r: &mut Rng) -> Style { let k = (r.u() * NKIND as f64) as usize % NKIND; like(r, k) }
/// One of the four kinds, a little different each time.
pub fn like(r: &mut Rng, k: usize) -> Style { let mut s = LIKE[k]; for x in &mut s { *x = (*x * r.range(0.85, 1.1) + r.range(-0.04, 0.04)).clamp(0.0, 1.0); } s }
/// For the next phrase: another kind.
pub fn next_style(r: &mut Rng, z: &Style) -> Style { let k = (kind(z) + 1 + (r.u() * (NKIND - 1) as f64) as usize % (NKIND - 1)) % NKIND; like(r, k) }
/// Usual size of each motion (m or rad) at one cycle in 0.6 s, and where in the style its weight is, and its liking for faster motion (octaves).
pub const SIZE: [f64; NC] = [0.025, 0.05, 0.16, 0.20, 0.12, 0.12, 0.05, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12]; const LIKES: [usize; NC] = [0, 1, 2, 3, 4, 6, 7, 5, 5, 5, 5, 5, 5]; const QUICK: [f64; NC] = [0.7, -0.5, -0.4, -0.2, -0.4, 0.5, -0.5, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
/// How the wanted size grows with the strength that can be heard (drive: 0.16, 0.46 and 0.85 at 5, 50 and 95 % of the practice music): 0.4, 0.9 and 1.5 of SIZE. With 0.85 before, the usual size was half of SIZE: a shuffle.
const BIG: f64 = 1.6;
/// The judge: for each motion and each relation with the beat, the size of the part that keeps that relation (in place: turning points on the beats)
/// and the size of the part that is a quarter cycle off, over the last cycles.
#[derive(Clone)] pub struct Judge { pub s: [[f64; NR4]; NC], pub q: [[f64; NR4]; NC], pub p: [f64; NC], pub calm: f64, /** size of the motion in time of the right and the left arm over about 8 beats */ pub arms: [f64; 2] }
impl Default for Judge { fn default() -> Self { Judge { s: [[0.0; NR4]; NC], q: [[0.0; NR4]; NC], p: [0.0; NC], calm: 0.0, arms: [0.0; 2] } } }
/// Points of one moment: share of the wanted motion that is in time (0 to 1), motion that keeps no relation, too much motion.
#[derive(Clone, Copy, Debug, Default)] pub struct Mark { pub time: f64, pub loose: f64, pub over: f64, pub still: f64, /// for tests: power in time, all power, timing error (s, weighted by power), its weight, number of kinds of motion in use
    pub locked: f64, pub power: f64, pub off: f64, pub used: f64, pub groups: [f64; 8] }
impl Judge {
    pub fn look(&mut self, v: &[f64; NC], f: &Frame, z: &Style, dt: f64) -> Mark {
        let mut m = Mark::default(); let w = std::f64::consts::TAU * f.bps.max(0.5); let mut group = [0f64; 8]; let mut want = [0f64; 8]; let mut fast = 0.0; let mut arm = [0f64; 2]; let feel = -0.7 + 1.3 * z[8];
        for c in 0..NC { let ref_v = SIZE[c] * 6.0; fast += (v[c] / ref_v).powi(2); self.p[c] += (v[c] * v[c] - self.p[c]) * dt / 0.8; let mut lock = 0.0; let mut lp = 0.0; let mut sp = 0.0; let mut pref = [0.0; NR4]; let mut top = 1e-9f64; for (r, p) in RATIO.iter().zip(&mut pref) { let x = (log2(r * f.bps.max(0.5)) - feel - QUICK[c]) / 0.7; *p = exp(-0.5 * x * x) * if *r > 1.0 { 0.4 } else { 1.0 }; top = top.max(*p); }
            for (k, r) in RATIO.iter().enumerate() { let a = std::f64::consts::TAU * (f.beat * r - libm::floor(f.beat * r)); let tau = [3.0, 2.0, 1.5, 1.5][k] / f.bps.max(0.5); let g = dt / (tau + dt); let u = 2.0 * v[c] / (r * w); self.s[c][k] += (-u * sin(a) - self.s[c][k]) * g; self.q[c][k] += (u * cos(a) - self.q[c][k]) * g;
                let (mut s, mut q) = (self.s[c][k], self.q[c][k]); if k == 0 && q.abs() > s.abs() { (s, q) = (-q, s); } // at four beats for a cycle, turning points on beats 1 and 3 or on 2 and 4
                let size = SIZE[c] * [1.3, 1.15, 1.0, 0.6][k] * libm::pow((1.67 / (r * f.bps.max(0.5))).min(1.0), 1.5); let strict = { let x = (r * w * 0.055).min(1.2); (cos(x) / sin(x)).min(3.5) }; /* no points for turning points 55 ms or more from the beat */ let good = (s.abs() - strict * q.abs()).max(0.0); let whole = sqrt(s * s + q * q); let late = libm::atan2(q.abs(), s.abs()) / (r * w); let soft = whole * (1.0 - (late - 0.025) / 0.075).clamp(0.1, 1.0); lock += (pref[k] / top) * soft / size; sp += 0.5 * (r * w * soft).powi(2); /* points: all of the size within 25 ms, a tenth from 92 ms on, so that a small gain in size or in time always pays; the share in time of the test keeps the strict 55 ms */ let pw = 0.5 * (r * w * good).powi(2); lp += pw; m.off += pw * libm::atan(q * s.signum() / s.abs().max(1e-9)) / (r * w); m.used += pw; }
            let g = LIKES[c]; let part = if c < 7 { 1.0 } else { 0.4 }; group[g] += if c < 7 { lock } else { 0.0 }; if c >= 7 { arm[(c - 7) / 3] += (part * lock).powi(2); } want[g] = 1.0; let pn = self.p[c] / (ref_v * ref_v); m.power += pn * part; m.locked += (lp / (ref_v * ref_v)).min(pn) * part; m.loose += (pn - sp / (ref_v * ref_v)).max(0.0).min(3.0) * part; }
         for k in 0..2 { self.arms[k] += (sqrt(arm[k]) - self.arms[k]) * dt * f.bps.max(0.5) / 8.0; } let (a, b) = (sqrt(arm[0]), sqrt(arm[1])); let (x, y) = (self.arms[0], self.arms[1]);
        group[5] = 0.65 * (a + b) * (2.0 * x.min(y) + 0.1) / (x + y + 0.1); /* both arms over 8 beats: with one arm alone almost nothing */ self.calm += (fast - self.calm) * dt / 0.3; m.still = 1.0 / (1.0 + 2.5 * sqrt(self.calm) + 3.0 * self.calm); m.groups = group; let mut sum = 0.0;
        for g in 0..8 { let w = z[g]; let t = w * WANT[g] * (0.15 + BIG * f.bands[BAND[g]]); let pay = w * w; /* t grows with w, so with a pay of w each centimetre below the wanted size paid the same for a liked and for another motion, and the styles looked alike */ m.time += pay * (group[g] / t).min(1.0); m.over += (group[g] - 1.25 * t.max(0.35 * (0.15 + BIG * f.bands[BAND[g]]))).max(0.0).min(1.5); sum += pay; } m.time /= sum; m }
    pub fn tell(&self, f: &Frame, o: &mut [f32]) { let mut n = 0; for c in 0..NC { for k in 0..NR4 { for x in [self.s[c][k], self.q[c][k]] { o[n] = (x / SIZE[c]).clamp(-4.0, 4.0) as f32; n += 1; } } } for r in RATIO { let a = std::f64::consts::TAU * (f.beat * r - libm::floor(f.beat * r)); let on = (f.drive > 0.0) as u8 as f64; o[n] = (on * cos(a)) as f32; o[n + 1] = (on * sin(a)) as f32; n += 2; } o[n] = f.drive as f32; o[n + 1] = (f.bps - 2.0) as f32; o[n + 2] = (f.drive > 0.0) as u8 as f32; o[n + 3] = self.calm.min(4.0) as f32; } }
/// The dancer without the track: body, reflexes with a dance setting, senses. The page uses this too.
#[derive(Clone)] pub struct Dancer { pub sim: Sim, pub style: Style, pub wish: Style, pub feet: [f64; 8], /** ache of each limb (comfort.rs) */ pub ache: [f64; 5], /** posture over about two seconds, see `posture` */ pub mean: [f64; 8], pub nod: f64, pub hold: [f64; 2], was: Option<[f64; NC]>, pub v: [f64; NC], pub origin: V3, pub last: [f32; NDO], pub work: f64, pub jerk: f64, qd: [f64; NJ] }
/// Ana alone (owner, 22 December 2026: the other characters are suspended), with the mass of her body as it is and 3 and 6 % less and more. The strength changes in each trial. ALL=1 or WHO=all: the twelve people.
pub fn anas() -> Vec<Arc<Model>> { [1.0, 0.94, 0.97, 1.03, 1.06].map(|k| { let mut p = super::people::CAST[0]; p.mass *= k; Arc::new(super::people::person(&p)) }).to_vec() }
pub fn stage(strength: f64, seed: u64) -> Case { Case { rim: 0.6, near: 40.0, side: 0.0, width: 0.3, span: 0.3, depth: 0.2, core: [0.5; 2], turn: 0.0, strength, mu: 0.8, junk: 0, push: [0.0; 2], when: 0, light: 1.0, seed, steps: true, dull: 0.0, weary: 0.0 } }
/// Torque request for a level head, arms that hang at `h` (flexion, abduction, turn, elbow) and an open relaxed hand. Also for `ana-page`.
pub fn upright(s: &Sim, h: [f64; 4]) -> [f64; NJ] { let mut t = [0.0; NJ]; if s.tumble.is_some() { return t; } let look = s.neck_aim(); let r = &s.kin.r[CHEST]; let pitch = libm::atan2(r[0][1], r[1][1]); t[NECK] = s.reflex.p[14] * ((0.06 - pitch).clamp(-0.7, 0.9) - look[0]);
        let c = r; let hang = (0.6 * libm::atan2(c[0][1], c[1][1])).clamp(0.0, 0.9); for i in 0..4 { t[ARM + i] = 8.0 * (h[i] - s.q[ARM + i]); t[LARM + i] = 8.0 * (h[i] - [hang, 0.05, 0.0, 0.25][i]); }
        for (j, k, q) in [(7, 1.5, 0.1), (8, 0.9, 0.0), (9, 0.9, 0.0), (10, 0.15, 0.42), (11, 0.15, 0.55), (12, 0.15, 0.2)] { t[j] = k * (q - s.q[j]) - 0.06 * k * s.qd[j + 6]; } t }
impl Dancer {
    pub fn new(m: &Arc<Model>, strength: f64, seed: u64, style: Style) -> Dancer { let mut s = Sim::new(m.clone(), stage(strength, seed)); s.stepper = Some(Stepper::new(STEP)); s.reflex.p[13] = 0.5; s.reflex.p[15] = 50.0; let home = Self::home(&style); for i in 0..4 { s.q[ARM + i] = home[i]; s.q[LARM + i] = home[i]; } s.q[NECK] = 0.08; for l in [RLEG, LLEG] { s.q[l + 1] = WIDE; s.q[l + 5] = WIDE; s.q[l] += 0.5 * REST - 0.06; s.q[l + 3] += REST - 0.05; s.q[l + 4] += 0.5 * REST; } s.wish = [0.0, REST, WIDE]; s.ground(); let origin = s.mid_feet(); Dancer { sim: s, style, wish: style, feet: [0.0; 8], ache: [0.0; 5], mean: [0.0, 0.0, 0.1, 0.1, -0.3, -0.3, 0.0, 0.1], nod: 0.0, hold: [0.0; 2], was: None, v: [0.0; NC], origin, last: [0.0; NDO], work: 0.0, jerk: 0.0, qd: [0.0; NJ] } }
    /// Relaxed place of an arm (flexion, abduction, turn, elbow). DESIGNED: a weak posture tone (8 N m/rad) pulls to it; the style says how high.
    fn home(z: &Style) -> [f64; 4] { let h = 0.6 * z[9]; [0.05 + 0.2 * h * h, 0.08 + 0.1 * h, 0.1, 0.30 + 0.35 * h] }
    /// Posture tone that is not in the shared reflex: level head, arms, open relaxed hand.
    pub fn tone(&self) -> [f64; NJ] { upright(&self.sim, Self::home(&self.style)) }
    /// Seconds in one control step for this body.
    pub fn dt(&self) -> f64 { SUB as f64 * DT * self.sim.model.dim.time() }
    fn places(&self) -> [f64; NC] { let s = &self.sim; let k = &s.kin; let m = s.mid_feet(); let p = &k.r[PELVIS]; let c = &k.r[CHEST]; let yaw = |r: &M3| libm::atan2(-r[2][0], r[0][0]); let rel = |b: usize| { let q = if b == PALM { s.place(PALM, [0.0, -0.08, 0.0]) } else { s.place(b, [0.0, -0.32, 0.0]) }; tmv(c, sub(q, s.place(CHEST, [0.0, 0.25, 0.0]))) }; let (a, b) = (rel(PALM), rel(LUPPER + 1)); let h = &k.r[HEAD];
        [k.com[1], k.com[2] - m[2], yaw(p), s.q[SPINE + 2], libm::atan2(c[2][1], c[1][1]), libm::atan2(h[0][1], h[1][1]), { let (r, l) = (self.feet[..4].iter().sum::<f64>() + 4.0, self.feet[4..].iter().sum::<f64>() + 4.0); 0.03 * (l - r) / (l + r).max(0.5) + (s.kin.p[RFOOT][1] - s.kin.p[LFOOT][1]).clamp(-0.12, 0.12) }, a[0], a[1], a[2], b[0], b[1], b[2]] }
    /// One control step (about 1/30 s) with an action of the policy.
    pub fn step(&mut self, a: &[f32], more: Option<&[f64; NJ]>) {
        let dt = self.dt(); for (x, w) in self.style.iter_mut().zip(&self.wish) { *x += (w - *x) * (dt / 0.35).min(1.0); } let u = drive(a, &self.sim.model); self.sim.wish = [LEAN * (a[31] as f64).clamp(-2.5, 2.5), (REST + BEND * a[32] as f64).clamp(-0.6, 1.0), WIDE]; let mut ft = [0.0; 8]; let w = 1.0 / (SUB as f64 * DT);
        let far = super::comfort::away(&self.sim.model, &self.sim.q); let mut u = u; let mut back = [0.0; NJ]; // the wrist and the forearm stay natural: the drive outwards fades from 70 % of the range, a soft pull goes back from 60 %
        for j in 7..=9 { let a = far[j]; let k = ((1.0 - a.abs()) / 0.3).clamp(0.0, 1.0); let out = if a > 0.0 { 2 * j } else { 2 * j + 1 }; if u[out] > u[2 * j + 1 - (out - 2 * j)] { u[out] *= k; } back[j] = -a.signum() * 6.0 * (a.abs() - 0.6).max(0.0); }
        for _ in 0..SUB { let mut t = self.tone(); for j in 7..=9 { t[j] += back[j]; } if let Some(m) = more { for j in 0..NJ { t[j] += m[j]; } } self.sim.step(if self.sim.tumble.is_some() { &[0.0; NM] } else { &u }, &t); for c in &self.sim.contacts { if (30..38).contains(&c.zone) { ft[c.zone - 30] += c.lam[0].max(0.0) * w; } } }
        for z in 0..8 { self.feet[z] = ft[z] / 90.0 - 1.0; } let far = super::comfort::away(&self.sim.model, &self.sim.q); super::comfort::ache(&mut self.ache, &far, dt); let p = self.places(); self.nod += (self.gaze() - self.nod) * dt / 1.0; let now = self.stand(); for i in 0..8 { self.mean[i] += (now[i] - self.mean[i]) * dt / 1.0; } for (i, l) in [RLEG, LLEG].into_iter().enumerate() { self.mean[2 + i] = (self.mean[2 + i] + 0.35 * dt).min(self.sim.q[l + 3]); } let reach = self.reach(); for (h, x) in self.hold.iter_mut().zip(reach) { *h += (x - *h) * dt / 3.0; } if let Some(o) = self.was { for c in 0..NC { let mut d = p[c] - o[c]; if d > 3.0 { d -= std::f64::consts::TAU; } if d < -3.0 { d += std::f64::consts::TAU; } self.v[c] = d / dt; } } self.was = Some(p);
        self.work = 0.0; let mut j2 = 0.0; for (i, x) in a.iter().enumerate().take(NDO) { self.work += (*x as f64).clamp(-3.0, 3.0).powi(2); j2 += (*x as f64 - self.last[i] as f64).clamp(-3.0, 3.0).powi(2); self.last[i] = *x; } self.jerk = 0.0; for j in 0..NJ { if (HAND..LARM).contains(&j) { continue; } let d = (self.sim.qd[j + 6] - self.qd[j]) / (SUB as f64 * DT); self.jerk += d * d; self.qd[j] = self.sim.qd[j + 6]; } self.jerk = self.jerk / 28.0 / 2500.0 + 0.02 * j2; }
    /// Her own senses (exact and with no delay, for now), then hearing, the sense of the beat, and the style.
    pub fn sense(&self, ear: &Heard, feel: &[f32; NFEEL], o: &mut [f32]) { let s = &self.sim; let mut n = 0; let mut put = |x: f64| { o[n] = x.clamp(-4.0, 4.0) as f32; n += 1; };
        for j in 0..NJ { put(3.0 * (s.len[2 * j] - 1.0)); } for j in 0..NJ { put(if (HAND..LARM).contains(&j) { 0.2 } else { 0.7 } * s.speed[2 * j]); } for m in 0..NM { put(2.0 * s.force[m] * s.model.dim.ease[m / 2]); } for x in self.feet { put(x); }
        let k = &s.kin; let r = &k.r[CHEST]; put(3.0 * r[1][0]); put(3.0 * r[1][2]); let w = tmv(r, k.vel[CHEST].w); for x in w { put(0.5 * x); } put(2.0 * libm::atan2(-r[2][0], r[0][0]));
        let r = &k.r[PELVIS]; put(3.0 * r[1][0]); put(3.0 * r[1][2]); let w = tmv(r, k.vel[PELVIS].w); for x in w { put(0.5 * x); } put(2.0 * libm::atan2(-r[2][0], r[0][0])); put(s.stepper.map_or(0.0, |s| if s.phase == Phase::Quiet { 0.0 } else { 1.0 }));
        let m = s.mid_feet(); put(10.0 * (k.com[0] - m[0])); put(10.0 * (k.com[1] - 0.93)); put(10.0 * (k.com[2] - m[2])); for a in 0..3 { put(3.0 * k.vcom[a]); }
        let p = self.places(); for c in 7..NC { put(3.0 * p[c] + if (c - 7) % 3 == 1 { 1.0 } else { 0.0 }); } put(5.0 * (m[0] - self.origin[0])); put(5.0 * (m[2] - self.origin[2])); put(4.0 * (s.kin.p[RFOOT][1] - s.kin.p[LFOOT][1]));
        for a in self.ache { put(2.0 * a); } for t in self.weariness() { put(3.0 * t); }
        for x in ear { put(2.0 * *x as f64 - 0.5); } for x in feel { put(*x as f64); } for z in self.style { put(2.0 * z - 1.0); } debug_assert_eq!(n, NIN); }
    /// Pelvis and chest forward (rad), knees (rad), height of each hand against the middle of the chest (m), pelvis before the feet (m), side bend and turn of the arms at the shoulder: the larger angle of the upper arms from the trunk (rad).
    pub fn stand(&self) -> [f64; 8] { let s = &self.sim; let k = &s.kin; let p = |b: usize| libm::atan2(k.r[b][0][1], k.r[b][1][1]); let y = |b: usize, d: f64| s.place(b, [0.0, d, 0.0])[1] - k.p[CHEST][1]; let up = |b: usize| libm::acos((k.r[CHEST][0][1] * k.r[b][0][1] + k.r[CHEST][1][1] * k.r[b][1][1] + k.r[CHEST][2][1] * k.r[b][2][1]).clamp(-1.0, 1.0)); let f = s.mid_feet();
        [p(PELVIS), p(CHEST), s.q[RLEG + 3], s.q[LLEG + 3], y(PALM, -0.08), y(LUPPER + 1, -0.32), s.x[0] - f[0], up(UPPER).max(up(LUPPER))] }
    /// Cost of the MEAN posture (about two seconds), not of the moment, so that a dip, a bend and a swing on the beat are free: a hunch, knees that
    /// never open (their lowest angle in the last cycles), hands that stay in front of the chest, the pelvis behind or before the feet, arms held away.
    pub fn posture(&self) -> f64 { let m = &self.mean; let over = |x: f64, lim: f64, scale: f64| ((x - lim).max(0.0) / scale).min(1.5); let d = 0.01745; let low = (16.0 + 18.0 * self.style[0] * self.style[0]) * d; let high = -0.12 + 0.2 * self.style[5]; // a kind that lives in the knees may stay low, one that lives in the arms may hold the hands higher
        over(m[0].abs(), 4.0 * d, 8.0 * d) + over((m[1] + 2.0 * d).abs(), 5.0 * d, 10.0 * d) + 0.5 * (over(m[2], low, 10.0 * d) + over(m[3], low, 10.0 * d)) + 0.5 * (over(m[4], high, 0.12) + over(m[5], high, 0.12)) + over(m[6].abs(), 0.03, 0.04) + 0.5 * over(m[7], (25.0 + 20.0 * self.style[5]) * d, 20.0 * d) }
    /// How far the weight of each arm is from under the shoulder (m in body units): 0 hanging, 0.15 with the forearm level, 0.27 with the arms stiff at 40 degrees to the side. Held for seconds it tires the shoulder.
    pub fn reach(&self) -> [f64; 2] { let k = &self.sim.kin; let off = |a: V3, b: V3| sqrt((a[0] - b[0]).powi(2) + (a[2] - b[2]).powi(2)); [(UPPER, FORE, PALM), (LUPPER, LUPPER + 1, 99)].map(|(s, e, h)| { let hand = if h == PALM { self.sim.place(PALM, [0.0, -0.08, 0.0]) } else { self.sim.place(e, [0.0, -0.32, 0.0]) }; 0.5 * (off(k.p[e], k.p[s]) + off(hand, k.p[s])) }) }
    /// Distance between the feet (m, body units); 0.27 at the start.
    pub fn stance(&self) -> f64 { let k = &self.sim.kin; len(sub(k.p[RFOOT], k.p[LFOOT])) }
    /// Pitch of the head against the horizon (rad, up is positive).
    pub fn gaze(&self) -> f64 { let h = &self.sim.kin.r[HEAD]; libm::asin(h[1][0].clamp(-1.0, 1.0)) }
    /// Cost of a chin that stays up or down, and of an arm that is held up for some seconds.
    pub fn tired(&self) -> f64 { 4.0 * ((self.nod + 0.03).abs() - 0.10).max(0.0) + 2.0 * ((self.gaze() + 0.03).abs() - 0.30).max(0.0) + self.hold.iter().map(|h| 6.0 * (h - 0.17 - 0.07 * self.style[5]).max(0.0)).sum::<f64>() }
    /// Tired share of right arm, left arm, trunk and neck, right leg, left leg (mean over the muscles, felt.rs).
    pub fn weariness(&self) -> [f64; 5] { let mut o = [0.0; 5]; let mut n = [0.0; 5]; for j in 0..NJ { if (HAND..HAND + 3).contains(&j) { continue; } let k = super::comfort::limb(j); o[k] += self.sim.tired[2 * j] + self.sim.tired[2 * j + 1]; n[k] += 2.0; } for k in 0..5 { o[k] /= n[k]; } o }
    /// Discomfort of the pose, the same as in the bin (comfort.rs): distance of each joint from rest.
    pub fn strain(&self) -> f64 { use super::comfort; let far = comfort::away(&self.sim.model, &self.sim.q); (0..NJ).map(|j| comfort::weight(j) * comfort::strain(far[j])).sum::<f64>() }
    /// Effort against the capacity that is left, the same as in the bin (comfort.rs).
    pub fn effort(&self) -> f64 { super::comfort::effort(&self.sim.act, &self.sim.tired) }
    /// A trunk that leans far or a pelvis that turns far: only for the dance, a safety limit.
    pub fn askew(&self) -> f64 { let s = &self.sim; let r = &s.kin.r[CHEST]; let y = libm::atan2(-s.kin.r[PELVIS][2][0], s.kin.r[PELVIS][0][0]); 4.0 * (sqrt(r[0][1] * r[0][1] + r[2][1] * r[2][1]) - 0.25).max(0.0) + 2.0 * (y.abs() - 0.45).max(0.0) }
}
thread_local! { /** Share of the trials that begin with tired muscles: practice 0.4, tests 0. */ pub static TIRED: std::cell::Cell<f64> = const { std::cell::Cell::new(0.0) }; }
/// Run a network. One from before 22 December, 18:40, has no senses of ache and tiredness: it does not get them.
/// One from before 23 December, 01:30, has no sense of the slow strength of each band.
pub fn think(pi: &crate::net::Net, o: &[f32; NIN], t: &mut crate::net::Tape) { let at = NSEE + NHEAR + 12; if pi.n[0] + 13 == NIN { let mut x = o[..NSEE - 10].to_vec(); x.extend(&o[NSEE..at]); x.extend(&o[at + 3..]); pi.run(&x, t); } else if pi.n[0] + 3 == NIN { let mut x = o[..at].to_vec(); x.extend(&o[at + 3..]); pi.run(&x, t); } else { pi.run(o, t); } }
/// A network that the dance can run.
pub fn fits(pi: &crate::net::Net) -> bool { [0, 3, 13].contains(&(NIN - pi.n[0].min(NIN))) && *pi.n.last().unwrap() == NDO }
/// Give a network of 22 December the three new inputs, with zero weight: its output stays the same until practice changes it. Policy or critic.
pub fn grow(p: crate::net::Net) -> crate::net::Net { if p.n[0] + 3 != NIN && p.n[0] + 3 != NCRIT { return p; } let at = (NSEE + NHEAR + 12) * p.n[1]; let mut q = p; let k = 3 * q.n[1]; q.w.splice(at..at, std::iter::repeat(0.0).take(k)); q.n[0] += 3; q }
/// Practice: a dancer, a track and the judge.
#[derive(Clone)] pub struct Env { pub d: Dancer, pub track: Arc<Track>, pub t: f64, pub end: f64, pub judge: Judge, pub done: bool, pub fell: bool, pub mark: Mark, pub trod: usize, pub steps: usize, /** beat of the track at which the style changes */ change: f64, /** seconds since the last change of the style */ pub aged: f64, rng: Rng, pub fix: bool }
impl Env {
    pub fn new(m: &Arc<Model>, track: Arc<Track>, secs: f64, z: Style, seed: u64) -> Env { let mut r = Rng(seed ^ 0xDA2CE); let s = r.range(0.9, 1.12); let mut d = Dancer::new(m, s, seed, z); if r.u() < TIRED.with(|x| x.get()) { d.sim.weary(r.range(0.1, 0.5)); } let change = f64::NAN; let _ = r.u(); Env { d, track, t: 0.0, end: secs, judge: Judge::default(), done: false, fell: false, mark: Mark::default(), trod: 0, steps: 0, change, aged: 0.0, rng: r, fix: false } }
    /// The next track begins; body, tiredness and style stay.
    pub fn go_on(&mut self, track: Arc<Track>) { self.track = track; self.t = 0.0; self.done = false; self.steps = 0; self.change = f64::NAN; }
    pub fn sense(&self, o: &mut [f32]) { let f = self.track.at(self.t); self.d.sense(&f.ear, &f.feel, o); }
    pub fn critic(&self, o: &mut [f32]) { self.sense(&mut o[..NIN]); self.judge.tell(self.track.at(self.t), &mut o[NIN..NIN + NTELL]); let x = &mut o[NIN + NTELL..]; x[..NF].copy_from_slice(&self.feats()); for k in 0..NKIND { x[NF + k] = (kind(&self.d.wish) == k) as u8 as f32; } x[NF + NKIND] = self.aged.min(3.0) as f32; x[NF + NKIND + 1] = self.judge.arms[0] as f32; x[NF + NKIND + 2] = self.judge.arms[1] as f32; }
    /// The motion as the second network sees it (see NF). One unit is 4 steps that a viewer can just see.
    pub fn feats(&self) -> [f32; NF] { let mut o = [0f32; NF]; for c in 0..NC { o[c] = ((libm::log(0.2 + sqrt(self.judge.p[c]) / (SIZE[c] * 6.0)) + 0.8) / 0.3 / 4.0) as f32; } let m = &self.d.mean; for i in 0..8 { let (mid, unit) = [(0.0, 0.09), (0.0, 0.09), (0.2, 0.09), (0.2, 0.09), (-0.2, 0.04), (-0.2, 0.04), (0.0, 0.04), (0.3, 0.09)][i]; o[NC + i] = ((m[i] - mid) / unit / 4.0) as f32; } o[NC + 8] = ((self.d.stance() - 0.27) / 0.04 / 4.0) as f32; o }
    pub fn step(&mut self, a: &[f32], more: Option<&[f64; NJ]>) -> f64 {
        { let f = self.track.at(self.t); let bar = 4.0 * libm::floor(f.beat / 4.0); if self.change.is_nan() { self.change = bar + 4.0 * (1.0 + libm::floor(self.rng.u() * 4.0)); } if f.drive > 0.0 && f.beat >= self.change && !self.fix { self.d.wish = next_style(&mut self.rng, &self.d.wish); self.aged = 0.0; self.change = bar + if self.rng.u() < 0.5 { 8.0 } else { 16.0 }; } self.aged += self.d.dt(); } // phrases of 8 or 16 beats
        self.d.step(a, more); let dt = self.d.dt(); self.t += dt; let f = *self.track.at(self.t); let mut v = self.d.v; let q = &self.d.sim.qd; v[0] = 0.75 * v[0] - 0.025 * 0.5 * (q[RLEG + 3 + 6] + q[LLEG + 3 + 6]); /* near straight legs a bend of the knees hardly moves the height, so the bend itself counts for one quarter: 0.1 m for each radian */ let m = self.judge.look(&v, &f, &self.d.style, dt); self.mark = m; let mut r = if f.drive > 0.0 { 2.0 * m.time - 0.15 * m.loose - 0.5 * m.over } else { 4.0 * m.still - 0.03 * self.d.work.min(30.0) }; // in silence the drives themselves cost: the rest posture of the reflex is the wanted stance
        r += 0.2 - 0.006 * self.d.work - 0.05 * self.d.jerk.min(10.0) - COMFORT * self.d.strain().min(8.0) - EFFORT * self.d.effort() - 0.15 * self.d.askew().min(5.0) - 0.5 * self.d.tired().min(3.0) - 0.8 * self.d.posture(); r -= 3.0 * ((self.d.stance() - 0.27).abs() - 0.05 - 0.12 * self.d.style[7]).max(0.0); let o = sub(self.d.sim.mid_feet(), self.d.origin); r -= 2.0 * (sqrt(o[0] * o[0] + o[2] * o[2]) - 0.05 - 0.10 * self.d.style[7]).max(0.0);
        if let Some(s) = &self.d.sim.stepper { if s.steps > self.trod { r -= 2.0; self.steps += 1; } self.trod = s.steps; if s.phase != Phase::Quiet { r -= 0.5; } } if self.d.sim.fallen() || !self.d.sim.finite() { self.done = true; self.fell = true; r -= 20.0; } if self.t >= self.end { self.done = true; } 0.2 * r }
}
