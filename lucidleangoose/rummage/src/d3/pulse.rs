//! The sense of the beat. DESIGNED, not learned: a crowd of about 4,400 small clocks. Each clock has a period (0.36 to 1.0 s) and a place in it, and
//! says when the next sound will start. Clocks that predict the onsets well get more belief; at each beat a clock may change its period
//! a little. This is the bar pointer filter of Whiteley et al. 2006 with the beat states of Krebs et al. 2015, forward only: it never sees the future.
//! An inner pulse, one smooth oscillator, follows the winner. It runs ahead by the delay of the ears, and it goes on for a short time when the music stops.
//! Input: only the late and noisy numbers from `ears.rs`. Record: docs/people-body/dance.md
use super::ears::{Heard, LATE, RATE};
const LO: usize = 36; const HI: usize = 101; const NP: usize = HI - LO; const TAU: f64 = std::f64::consts::PI * 2.0; const REACH: usize = 5;
/// 0-2 weight of the three onsets, 3 gain at a beat, 4 its threshold, 5 gain at the half beat, 6 its threshold, 7 penalty of an onset elsewhere, 8 stiffness of the period, 9 share of
/// belief that starts again at each hop, 10 tempo that a person likes (periods / s), 11 width of that liking (octaves), 12 pull on the phase of the inner pulse, 13 pull on its speed, 14 time from the start of a sound to its onset peak (s)
pub const NG: usize = 15;
pub const GAINS: [f64; NG] = [1.0, 0.7, 0.5, 3.0, 0.25, 1.0, 0.3, 1.0, 70.0, 0.002, 2.0, 1.0, 3.0, 1.0, 0.015];
#[derive(Clone)] pub struct Pulse { g: [f64; NG], b: Vec<f32>, at: [usize; NP], first: [usize; NP], kern: Vec<[f32; 2 * REACH + 1]>, prior: [f32; NP], /// beats so far (a real number that only grows) and beats for each second
    pub beat: f64, pub speed: f64, /// 0 no beat is heard, 1 sure
    pub sure: f64, pub loud: f64, /// how far to look ahead (s): the delay of the ears, and on the page the delay of the microphone
    pub ahead: f64 }
impl Default for Pulse { fn default() -> Self { Pulse::new(GAINS) } }
impl Pulse {
    pub fn new(g: [f64; NG]) -> Pulse { let mut first = [0; NP]; let mut n = 0; for k in 0..NP { first[k] = n; n += LO + k; }
        let mut prior = [0f32; NP]; let mut s = 0.0; for k in 0..NP { let f = RATE / (LO + k) as f64; let z = libm::log2(f / g[10]) / g[11]; let p = libm::exp(-0.5 * z * z) / (LO + k) as f64; prior[k] = p as f32; s += p; } for (k, p) in prior.iter_mut().enumerate() { *p /= s as f32 * (LO + k) as f32; }
        let kern = (0..NP).map(|k| { let mut w = [0f32; 2 * REACH + 1]; let mut s = 0.0; for (i, w) in w.iter_mut().enumerate() { let to = k as i64 + i as i64 - REACH as i64; if to >= 0 && to < NP as i64 { *w = libm::exp(-g[8] * ((LO as f64 + to as f64) / (LO + k) as f64 - 1.0).abs()) as f32; s += *w; } } for w in w.iter_mut() { *w /= s; } w }).collect();
        let mut b = vec![0f32; n]; for k in 0..NP { for x in &mut b[first[k]..first[k] + LO + k] { *x = prior[k]; } }
        Pulse { g, b, at: [0; NP], first, kern, prior, beat: 0.0, speed: g[10], sure: 0.0, loud: 0.0, ahead: LATE } }
    /// One hop of hearing (10 ms).
    pub fn hear(&mut self, h: &Heard) {
        let g = self.g; let o = g[0] * h[3] as f64 + g[1] * h[4] as f64 + g[2] * h[5] as f64; let o = o.min(1.5); let dt = 1.0 / RATE; let level = h[0].max(h[1]).max(h[2]) as f64; self.loud += (level - self.loud) * dt / 0.25;
        // The clocks of one period are a ring: `at` is the clock that stands at the beat. All go on by one hop when it goes back by one.
        let mut lost = [0f32; NP]; for k in 0..NP { let n = LO + k; self.at[k] = if self.at[k] == 0 { n - 1 } else { self.at[k] - 1 }; let i = self.first[k] + self.at[k]; lost[k] = self.b[i]; self.b[i] = 0.0; }
        for k in 0..NP { if lost[k] < 1e-12 { continue; } for i in 0..2 * REACH + 1 { let to = k + i; if to >= REACH && to - REACH < NP { let to = to - REACH; self.b[self.first[to] + self.at[to]] += lost[k] * self.kern[k][i]; } } }
        // Belief: more for a clock at its beat when a sound starts now, less when nothing starts.
        let on = libm::exp(g[3] * (o - g[4])) as f32; let half = libm::exp(g[5] * (o - g[6]).min(0.5)) as f32; let off = libm::exp(-g[7] * o) as f32; let mut sum = 0f32; let mut mass = [0f32; NP];
        for k in 0..NP { let n = LO + k; let s = &mut self.b[self.first[k]..self.first[k] + n]; let w = 1 + n / 40; let at = self.at[k]; let mut m = 0f32; let near = |s: &mut [f32], c: usize, w: usize, f: f32| { for d in 0..w { let i = (c + d) % n; s[i] *= f; } };
            for x in s.iter_mut() { *x *= off; } near(s, at, w + 1, on / off); near(s, at + n / 2, w, half / off); for x in s.iter() { m += *x; } mass[k] = m; sum += m; }
        let fresh = g[9] as f32; let f = (1.0 - fresh) / sum.max(1e-30); for k in 0..NP { let p = self.prior[k] * fresh; for x in &mut self.b[self.first[k]..self.first[k] + LO + k] { *x = *x * f + p; } mass[k] *= f; }
        // The winner: the period with the most belief around it, and the mean place of its clocks.
        let mut best = (0, 0f32); for k in 0..NP { let a = k.saturating_sub(2); let z = (k + 3).min(NP); let m: f32 = mass[a..z].iter().sum(); if m > best.1 { best = (k, m); } }
        let (mut c, mut s, mut per, mut w) = (0f64, 0f64, 0f64, 1e-9f64); for k in best.0.saturating_sub(2)..(best.0 + 3).min(NP) { let n = LO + k; let (cs, sn) = (libm::cos(TAU / n as f64), libm::sin(TAU / n as f64)); let (mut x, mut y) = (1f64, 0f64); let (mut a, mut b) = (0f64, 0f64); let ring = &self.b[self.first[k]..self.first[k] + n]; let at = self.at[k];
            for v in ring[at..].iter().chain(&ring[..at]) { let v = *v as f64; a += v * x; b += v * y; let t = x * cs - y * sn; y = x * sn + y * cs; x = t; } c += a; s += b; per += mass[k] as f64 * n as f64; w += mass[k] as f64; }
        let r = libm::sqrt(c * c + s * s); let sure = r * ((self.loud - 0.12) * 5.0).clamp(0.0, 1.0); self.sure += (sure - self.sure) * dt / if sure > self.sure { 0.4 } else { 0.8 };
        // The inner pulse.
        let want = RATE * w / per; let phase = libm::atan2(s, c) / TAU + (self.ahead + g[14]) * want; let mut e = phase - self.beat; e -= libm::round(e); let pull = (r * 1.5).min(1.0) * ((self.loud - 0.12) * 5.0).clamp(0.0, 1.0);
        self.speed += (want - self.speed) * (g[13] * pull * dt).min(1.0) * 3.0; self.beat += self.speed * dt + (g[12] * pull * e * dt).clamp(-0.6 * self.speed * dt, 1.2 * self.speed * dt);
    }
    /// What the dancer feels: the inner pulse as places on circles (one beat, two beats, four beats, half a beat), its speed, and how sure she is.
    pub fn feel(&self) -> [f64; 10] { let c = |k: f64| { let a = TAU * (self.beat * k - libm::floor(self.beat * k)); (libm::cos(a), libm::sin(a)) }; let (a, b, d, e) = (c(1.0), c(0.5), c(0.25), c(2.0)); let s = self.sure; [a.0 * s, a.1 * s, b.0 * s, b.1 * s, d.0 * s, d.1 * s, e.0 * s, e.1 * s, self.speed - 2.0, 2.0 * s - 1.0] }
}
