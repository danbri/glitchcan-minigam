//! Sound on its way to her: the room and the microphone. For the lessons of the beat and for its tests only. Echo (early ones and a tail), a microphone without low tones, and noise: air, hum of a machine, or people who talk.
use super::ears::Biquad; use crate::sim::Rng;
pub struct Room { fs: f64, thin: Option<Biquad>, wet: f64, early: Vec<(usize, f64)>, line: Vec<f64>, at: usize, tail: Vec<(Vec<f64>, usize, f64, f64)>, noise: f64, kind: usize, talk: [f64; 3], brown: f64, voice: Biquad, power: f64, rng: Rng }
impl Room {
    /// echo: share of the echo against the direct sound (0 to 1); long: time in which the echo falls by 60 dB (s); thin: low limit of the microphone (Hz, 0: none); noise: noise against the music (0.1 is -20 dB).
    pub fn new(fs: f64, echo: f64, long: f64, thin: f64, noise: f64, seed: u64) -> Room { let mut r = Rng(seed ^ 0x700); let early = (0..5).map(|_| ((r.range(0.004, 0.06) * fs) as usize, echo * r.range(0.2, 0.7) * if r.u() < 0.5 { -1.0 } else { 1.0 })).collect();
        let tail = [0.0297, 0.0371, 0.0411, 0.0437, 0.0533, 0.0617].iter().map(|t| { let t = t * r.range(0.9, 1.1); (vec![0.0; (t * fs) as usize], 0, libm::pow(10.0, -3.0 * t / long.max(0.05)), 0.0) }).collect(); let kind = (r.u() * 3.0) as usize;
        Room { fs, thin: (thin > 0.0).then(|| Biquad::high(thin, fs)), wet: echo, early, line: vec![0.0; (0.07 * fs) as usize], at: 0, tail, noise, kind, talk: [0.0; 3], brown: 0.0, voice: Biquad::low(900.0, fs), power: 1e-6, rng: r } }
    /// A room drawn by chance: a third is clean.
    pub fn draw(fs: f64, r: &mut Rng) -> Room { if r.u() < 0.33 { return Room::new(fs, 0.0, 0.1, 0.0, 0.0, r.next()); } let thin = if r.u() < 0.5 { r.range(80.0, 400.0) } else { 0.0 }; let noise = if r.u() < 0.7 { libm::pow(10.0, r.range(-1.6, -0.25)) } else { 0.0 }; Room::new(fs, r.range(0.0, 0.8), r.range(0.15, 1.0), thin, noise, r.next()) }
    pub fn go(&mut self, x: f32) -> f32 { let x = x as f64; let n = self.line.len(); self.line[self.at] = x; let mut y = x; for (d, g) in &self.early { y += g * self.line[(self.at + n - d) % n]; } self.at = (self.at + 1) % n;
        if self.wet > 0.0 { let mut z = 0.0; for (b, i, g, low) in &mut self.tail { let v = b[*i]; z += v; *low += (v - *low) * 0.6; b[*i] = x + *g * *low; *i = (*i + 1) % b.len(); } y += 0.25 * self.wet * z; }
        self.power += (y * y - self.power) * 0.3 / self.fs; // the usual level of the music
        if self.noise > 0.0 { let w = self.rng.normal(); let s = match self.kind { 0 => w, 1 => { self.brown += (w - self.brown) * 0.02; 7.0 * self.brown } _ => { self.talk[0] -= 1.0 / self.fs; if self.talk[0] <= 0.0 { self.talk[0] = self.rng.range(0.08, 0.35); self.talk[1] = if self.rng.u() < 0.35 { 0.0 } else { self.rng.range(0.4, 2.2) }; } self.talk[2] += (self.talk[1] - self.talk[2]) * 40.0 / self.fs; 2.6 * self.voice.go(w) * self.talk[2] } }; y += self.noise * s * libm::sqrt(self.power.max(1e-9)); }
        if let Some(f) = &mut self.thin { y = f.go(y); } y as f32 }
}
