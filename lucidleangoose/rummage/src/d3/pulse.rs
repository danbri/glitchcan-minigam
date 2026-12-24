//! The sense of the beat. DESIGNED, not learned: a crowd of about 4,400 small clocks. Each clock has a period (0.36 to 1.0 s) and a place in it, and
//! says when the next sound will start. Clocks that predict the onsets well get more belief; at each beat a clock may change its period
//! a little. A memory of about 6 s of onsets (does the sound repeat after one, two and four periods?) says which periods are likely. This is the bar pointer filter of Whiteley et al. 2006 with the beat states of Krebs et al. 2015, forward only: it never sees the future.
//! An inner pulse, one smooth oscillator, follows the winner. It runs ahead by the delay of the ears, and it goes on for a short time when the music stops.
//! Input: only the late and noisy numbers from `ears.rs`. Record: docs/people-body/dance.md
use super::{earnet::*, ears::{Heard, LATE, RATE}};
const LO: usize = 36; const HI: usize = 101; const NP: usize = HI - LO; const TAU: f64 = std::f64::consts::PI * 2.0; const REACH: usize = 5;
/// 0-2 weight of the three onsets, 3 gain at a beat, 4 its threshold, 5 gain at the half beat, 6 its threshold, 7 penalty of an onset elsewhere, 8 stiffness of the period, 9 share of
/// belief that starts again at each hop, 10 tempo that a person likes (periods / s), 11 width of that liking (octaves), 12 pull on the phase of the inner pulse, 13 pull on its speed, 14 time from the start of a sound to its onset peak (s),
/// 15 gain at a quarter of the beat, 16 weight of the memory of repeats, 17 its length (s), 18 share of the repeat after four beats
pub const NG: usize = 19;
pub const GAINS: [f64; NG] = [0.8604, 0.7229, 0.7023, 1.3426, 0.2290, 0.7899, 0.2908, 0.4615, 58.4865, 0.0018, 2.1271, 0.9068, 3.4971, 1.0366, 0.0027, 0.5053, 3.6989, 3.6865, 0.8221];
/// With the learned ears (earnet.rs), in place of numbers 3 to 7 and 15: 0 1 gain and threshold of the log odds at the beat, 2 3 at the half beat, 4 weight of a strong beat, 5 share of a beat at the half beat of a clock (for music that is too fast for the clocks), 6 greatest log odds, 7 share of the plain onset at the beat (numbers 3 and 4)
pub const NNET: usize = 8; pub const NETGAINS: [f64; NNET] = [0.8, 2.0, 0.5, 2.0, 0.3, 0.3, 5.0, 0.1];
const NLAG: usize = 4 * HI + 4; const NHIST: usize = 1024;
#[derive(Clone)] pub struct Pulse { g: [f64; NG], b: Vec<f32>, at: [usize; NP], first: [usize; NP], kern: Vec<[f32; 2 * REACH + 1]>, prior: [f32; NP], hist: Vec<f32>, end: usize, mean: f32, echo: Vec<f32>, scale: f32, add: f32, tick: usize, likely: [f32; NP], /// beats so far (a real number that only grows) and beats for each second
    pub beat: f64, pub speed: f64, /// 0 no beat is heard, 1 sure
    pub sure: f64, pub loud: f64, tap: f64, /// how far to look ahead (s): the delay of the ears, and on the page the delay of the microphone
    pub ahead: f64, /** the learned ears, if there are any */ pub ear: Option<EarMind>, pub gn: [f64; NNET] }
impl Default for Pulse { fn default() -> Self { match given().and_then(|e| e.gains.clone()) { Some(v) => { let mut p = Pulse::new(v[..NG].try_into().unwrap()); p.gn = v[NG..].try_into().unwrap(); p } None => Pulse::new(GAINS) } } }
impl Pulse {
    pub fn new(g: [f64; NG]) -> Pulse { let mut first = [0; NP]; let mut n = 0; for k in 0..NP { first[k] = n; n += LO + k; }
        let mut prior = [0f32; NP]; let mut s = 0.0; for k in 0..NP { let f = RATE / (LO + k) as f64; let z = libm::log2(f / g[10]) / g[11]; let p = libm::exp(-0.5 * z * z) / (LO + k) as f64; prior[k] = p as f32; s += p; } for (k, p) in prior.iter_mut().enumerate() { *p /= s as f32 * (LO + k) as f32; }
        let kern = (0..NP).map(|k| { let mut w = [0f32; 2 * REACH + 1]; let mut s = 0.0; for (i, w) in w.iter_mut().enumerate() { let to = k as i64 + i as i64 - REACH as i64; if to >= 0 && to < NP as i64 { *w = libm::exp(-g[8] * ((LO as f64 + to as f64) / (LO + k) as f64 - 1.0).abs()) as f32; s += *w; } } for w in w.iter_mut() { *w /= s; } w }).collect();
        let mut b = vec![0f32; n]; for k in 0..NP { for x in &mut b[first[k]..first[k] + LO + k] { *x = prior[k]; } }
        Pulse { g, b, at: [0; NP], first, kern, prior, hist: vec![0.0; NHIST], end: NLAG, mean: 0.0, echo: vec![0.0; NLAG], scale: 1.0, add: 0.0, tick: 0, likely: [1.0; NP], beat: 0.0, speed: g[10], sure: 0.0, loud: 0.0, tap: 0.0, ahead: LATE, ear: given().map(EarMind::new), gn: NETGAINS } }
    /// One hop of hearing (10 ms).
    pub fn hear(&mut self, h: &Heard) {
        let g = self.g; let o = g[0] * h[3] as f64 + g[1] * h[4] as f64 + g[2] * h[5] as f64; let o = o.min(1.5); let dt = 1.0 / RATE; let level = h[0].max(h[1]).max(h[2]) as f64; self.loud += (level - self.loud) * dt / 0.25; self.tap = (self.tap - dt / 0.9).max(((o - 0.4) * 1.5).clamp(0.0, 1.0)); let there = ((self.loud - 0.12) * 5.0).max(3.0 * self.tap).clamp(0.0, 1.0); // sound, or separate hits not long ago
        // Does the sound repeat? `echo` holds the product of the onsets now and `lag` hops ago, as a slow mean.
        self.mean += (o as f32 - self.mean) * 0.005; let x = o as f32 - self.mean; if self.end == NHIST { self.hist.copy_within(NHIST - NLAG.., 0); self.end = NLAG; } self.hist[self.end] = x; self.end += 1; let k = (dt / g[17]) as f32; let past = &self.hist[self.end - NLAG..self.end]; for (e, y) in self.echo.iter_mut().zip(past) { *e += k * (x * *y - *e); }
        self.tick += 1; if self.tick % 5 == 0 { let e = |l: usize, w: usize| { let i = NLAG - 1 - l; self.echo[(i - w)..=(i + w).min(NLAG - 1)].iter().fold(-1f32, |a, b| a.max(*b)) }; let all = e(0, 0).max(1e-4); let mut top = -9f32; let mut z = [0f32; NP]; for (k, z) in z.iter_mut().enumerate() { let n = LO + k; *z = (e(n, 1) + e(2 * n, 1) + g[18] as f32 * e(4 * n, 2)) / all; top = top.max(*z); } for (l, z) in self.likely.iter_mut().zip(z) { *l = libm::exp(g[16] * dt * (z - top) as f64) as f32; } }
        // The clocks of one period are a ring: `at` is the clock that stands at the beat. All go on by one hop when it goes back by one. (The scale of the hop before is still to do.)
        let (sc, ad) = (self.scale, self.add); let mut lost = [0f32; NP]; for k in 0..NP { let n = LO + k; self.at[k] = if self.at[k] == 0 { n - 1 } else { self.at[k] - 1 }; let i = self.first[k] + self.at[k]; lost[k] = self.b[i] + ad * self.prior[k] / sc; self.b[i] = -ad * self.prior[k] / sc; }
        for k in 0..NP { for i in 0..2 * REACH + 1 { let to = k + i; if to >= REACH && to - REACH < NP { let to = to - REACH; self.b[self.first[to] + self.at[to]] += lost[k] * self.kern[k][i]; } } }
        // Belief: more for a clock at its beat when a sound starts now, less when nothing starts.
        let on = libm::exp(g[3] * (o - g[4])) as f32; let half = libm::exp(g[5] * (o - g[6]).min(0.5)) as f32; let off = libm::exp(-g[7] * o) as f32; let quarter = libm::exp(-(g[7] - g[15]) * o) as f32;
        let (on, half, off, quarter) = if let Some(e) = &mut self.ear { e.hear(h); let n = self.gn; let q = |x: f32| (x as f64).clamp(-n[6], n[6]); let p = 1.0 / (1.0 + libm::exp(-e.now[0] as f64)); let on = n[0] * (q(e.now[0]) + n[1]) + n[7] * g[3] * (o - g[4]); (libm::exp(on + n[4] * p * q(e.now[2])) as f32, libm::exp((n[2] * (q(e.now[1]) + n[3])).max(n[5] * on)) as f32, 1.0, 1.0) } else { (on, half, off, quarter) }; let mut sum = 0f32; let mut mass = [0f32; NP];
        for k in 0..NP { let n = LO + k; let s = &mut self.b[self.first[k]..self.first[k] + n]; let w = 1 + n / 40; let at = self.at[k]; let near = |s: &mut [f32], c: usize, w: usize, f: f32| { let mut d = 0f32; for i in 0..w { let mut j = c + i; if j >= n { j -= n; } let v = s[j]; s[j] = v * f; d += v * f - v; } d };
            let (f, p) = (off * self.likely[k] * sc, off * self.likely[k] * ad * self.prior[k]); let mut m8 = [0f32; 8]; let mut it = s.chunks_exact_mut(8); for c in &mut it { for i in 0..8 { c[i] = c[i] * f + p; m8[i] += c[i]; } } let mut m = m8.iter().sum::<f32>(); for x in it.into_remainder() { *x = *x * f + p; m += *x; }
            m += near(s, at, w + 1, on / off); m += near(s, if at + n / 2 >= n { at + n / 2 - n } else { at + n / 2 }, w, half / off); for q in [n / 4, 3 * n / 4] { let c = at + q; m += near(s, if c >= n { c - n } else { c }, w, quarter / off); } mass[k] = m; sum += m; }
        let fresh = g[9] as f32; let f = (1.0 - fresh) / sum.max(1e-30); self.scale = f; self.add = fresh; for m in &mut mass { *m *= f; }
        // The winner: the period with the most belief around it, and the mean place of its clocks.
        let mut best = (0, 0f32); for k in 0..NP { let a = k.saturating_sub(2); let z = (k + 3).min(NP); let m: f32 = mass[a..z].iter().sum(); if m > best.1 { best = (k, m); } }
        let (mut c, mut s, mut per, mut w) = (0f64, 0f64, 0f64, 1e-9f64); for k in best.0.saturating_sub(2)..(best.0 + 3).min(NP) { let n = LO + k; let (cs, sn) = (libm::cos(TAU / n as f64), libm::sin(TAU / n as f64)); let (mut x, mut y) = (1f64, 0f64); let (mut a, mut b) = (0f64, 0f64); let ring = &self.b[self.first[k]..self.first[k] + n]; let at = self.at[k];
            for v in ring[at..].iter().chain(&ring[..at]) { let v = (*v * f) as f64; a += v * x; b += v * y; let t = x * cs - y * sn; y = x * sn + y * cs; x = t; } c += a; s += b; per += mass[k] as f64 * n as f64; w += mass[k] as f64; }
        let r = libm::sqrt(c * c + s * s); let sure = r * there; self.sure += (sure - self.sure) * dt / if sure > self.sure { 0.4 } else { 0.8 };
        // The inner pulse.
        let want = RATE * w / per; let phase = libm::atan2(s, c) / TAU + (self.ahead + g[14]) * want; let mut e = phase - self.beat; e -= libm::round(e); let pull = (r * 1.5).min(1.0) * there;
        self.speed += (want - self.speed) * (g[13] * pull * dt).min(1.0) * 3.0; self.beat += self.speed * dt + (g[12] * pull * e * dt).clamp(-0.6 * self.speed * dt, 1.2 * self.speed * dt);
    }
    /// What the dancer feels: the inner pulse as places on circles (one beat, two beats, four beats, half a beat), its speed, and how sure she is.
    pub fn feel(&self) -> [f64; 10] { let c = |k: f64| { let a = TAU * (self.beat * k - libm::floor(self.beat * k)); (libm::cos(a), libm::sin(a)) }; let (a, b, d, e) = (c(1.0), c(0.5), c(0.25), c(2.0)); let s = self.sure; [a.0 * s, a.1 * s, b.0 * s, b.1 * s, d.0 * s, d.1 * s, e.0 * s, e.1 * s, self.speed - 2.0, 2.0 * s - 1.0] }
}
