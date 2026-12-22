//! Ears: raw sound in, a few numbers for each 10 ms out. Causal: no number depends on a later sample. The same code runs in practice and on
//! the page. It knows nothing about beats. Record: docs/people-body/dance.md
//!
//! Three bands (low, middle, high). For each: the level (0 to about 1, against the loudest sound of the last seconds) and the onset strength
//! (how fast the level rises). `Nerve` makes them late and noisy, as in a person.
use crate::sim::Rng;
/// Sample rate inside the ears, samples in one hop, hops for each second.
pub const FS: f64 = 16000.0; pub const HOP: usize = 160; pub const RATE: f64 = FS / HOP as f64; pub const NHEAR: usize = 6;
/// One moment of hearing: level of three bands, onset of three bands.
pub type Heard = [f32; NHEAR];
/// Second-order filter (RBJ cookbook), direct form 2 transposed.
#[derive(Clone, Copy, Debug, Default)] pub struct Biquad { b: [f64; 3], a: [f64; 2], z: [f64; 2] }
impl Biquad {
    pub fn low(f: f64, fs: f64) -> Biquad { Biquad::make(f, fs, true) }
    pub fn high(f: f64, fs: f64) -> Biquad { Biquad::make(f, fs, false) }
    fn make(f: f64, fs: f64, low: bool) -> Biquad { let w = 2.0 * std::f64::consts::PI * (f / fs).min(0.49); let (s, c) = (libm::sin(w), libm::cos(w)); let al = s / 1.41421356; let a0 = 1.0 + al; let (m, e) = if low { (1.0 - c, 0.5 * (1.0 - c)) } else { (-(1.0 + c), 0.5 * (1.0 + c)) }; Biquad { b: [e / a0, m / a0, e / a0], a: [-2.0 * c / a0, (1.0 - al) / a0], z: [0.0; 2] } }
    #[inline(always)] pub fn go(&mut self, x: f64) -> f64 { let y = self.b[0] * x + self.z[0]; self.z[0] = self.b[1] * x - self.a[0] * y + self.z[1]; self.z[1] = self.b[2] * x - self.a[1] * y; y }
}
#[derive(Clone, Debug)] pub struct Ears { step: f64, at: f64, last: f64, guard: [Biquad; 2], same: bool, f: [Biquad; 5], sum: [f64; 3], n: usize, top: f64, was: [[f64; 3]; 3], pub now: Heard, /// loudest band power of the last seconds
    pub hops: u64 }
/// Power below which a sound counts as silence (-60 dB of full scale), and how far the loudest level falls in one hop (a half in 4 s).
const FLOOR: f64 = 1e-6;
impl Ears {
    /// Ears for sound with `fs` samples each second. Inside, all sound has the same rate, so that a page with 44100 or 48000 hears as in practice.
    pub fn new(fs: f64) -> Ears { Ears { step: FS / fs, at: 0.0, last: 0.0, guard: [Biquad::low(7000.0, fs); 2], same: (fs - FS).abs() < 0.5, f: [Biquad::low(160.0, FS), Biquad::high(300.0, FS), Biquad::low(2500.0, FS), Biquad::high(4000.0, FS), Biquad::low(6500.0, FS)], sum: [0.0; 3], n: 0, top: 0.0, was: [[0.0; 3]; 3], now: [0.0; NHEAR], hops: 0 } }
    /// Take one sample. True when a new moment of hearing is ready in `now`.
    #[inline] pub fn take(&mut self, x: f32) -> bool {
        let x = if x.is_finite() { x as f64 } else { 0.0 }; if self.same { return self.inner(x); }
        let y = self.guard[0].go(x); let y = self.guard[1].go(y); self.at += self.step; let mut new = false; if self.at >= 1.0 { self.at -= 1.0; let u = self.at / self.step; let v = y + (self.last - y) * u.min(1.0); new = self.inner(v); } self.last = y; new }
    #[inline(always)] fn inner(&mut self, x: f64) -> bool {
        let x = x + 1e-9; let a = self.f[0].go(x); let m = self.f[1].go(x); let b = self.f[2].go(m); let h = self.f[3].go(x); let c = self.f[4].go(h);
        self.sum[0] += a * a; self.sum[1] += b * b; self.sum[2] += c * c; self.n += 1; if self.n < HOP { return false; } self.n = 0; self.hops += 1;
        let e = [self.sum[0] / HOP as f64, self.sum[1] / HOP as f64, 6.0 * self.sum[2] / HOP as f64]; self.sum = [0.0; 3];
        let big = e[0].max(e[1]).max(e[2]); self.top = (self.top * 0.99827).max(big).max(FLOOR);
        for k in 0..3 { let l = libm::log10(1.0 + 1000.0 * e[k] / self.top) / 3.0; let w = &mut self.was[k]; let low = (w[0] + w[1] + w[2]) / 3.0; self.now[k] = l as f32; self.now[3 + k] = (3.0 * (l - low).max(0.0)).min(1.5) as f32; *w = [l, w[0], w[1]]; } true
    }
}
/// From the ear to the brain: a delay (in hops, different for each person) and noise.
#[derive(Clone, Debug)] pub struct Nerve { pub late: usize, pub noise: f64, q: std::collections::VecDeque<Heard> }
/// The delay that a person is used to (s). The beat sense looks ahead by this time; the true delay of each trial is 50 to 100 ms.
pub const LATE: f64 = 0.075;
impl Nerve { pub fn new(late: usize, noise: f64) -> Nerve { Nerve { late, noise, q: std::iter::repeat([0.0; NHEAR]).take(late).collect() } }
    pub fn carry(&mut self, h: Heard, r: &mut Rng) -> Heard { self.q.push_back(h); let mut h = self.q.pop_front().unwrap(); if self.noise > 0.0 { for x in h.iter_mut() { *x = (*x as f64 + self.noise * r.normal()).max(0.0) as f32; } } h } }
