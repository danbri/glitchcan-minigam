//! Where a bar starts, from the heard sound. DESIGNED, not learned. For each place in a bar of four beats it keeps how strong the low sound, the snare band and the
//! change of the sound are at that beat, and it takes the place that looks most like a first beat: strong low sound, no snare, a new sound. It forgets all after a loss
//! of the beat and after a new tempo, because her count can slip then. Used for the phrases of the style only; the network does not get it. Record: docs/people-body/dance.md
use super::{ears::Heard, pulse::Pulse};
#[derive(Clone)] pub struct Bar { /// weights: see W
    pub w: [f64; 8], hit: [f64; 6], was: [[f64; 6]; 4], seen: usize, n: i64, score: [f64; 4], /// beats counted since the last loss
    pub heard: usize, slow: f64, /// place of the first beat in her count, 0 to 3
    pub one: usize, start: bool }
impl Default for Bar { fn default() -> Bar { Bar { w: W, hit: [0.0; 6], was: [[0.0; 6]; 4], seen: 0, n: 0, score: [0.0; 4], heard: 0, slow: 0.0, one: 0, start: false } } }
impl Bar {
    /// One hop. True once for each beat, when the sound of that beat is heard. `n` is the number of that beat in her count.
    pub fn hear(&mut self, h: &Heard, p: &Pulse) -> Option<i64> {
        if p.sure < 0.35 { let q = Bar { w: self.w, start: true, slow: p.speed, n: libm::floor(p.beat) as i64, ..Bar::default() }; *self = q; return None; }
        self.slow += (p.speed - self.slow) * 0.004; if (p.speed / self.slow - 1.0).abs() > 0.07 { self.score = [0.0; 4]; self.heard = 0; self.slow = p.speed; }
        let at = p.beat - p.ahead * p.speed; let near = libm::round(at); if (at - near).abs() < 0.2 { for k in 0..6 { self.hit[k] = self.hit[k].max(h[k] as f64); } }
        let n = libm::floor(at - 0.2) as i64; if n <= self.n { return None; } self.n = n; let c = n.rem_euclid(4) as usize; let x = self.hit; self.hit = [0.0; 6]; let w = self.w;
        // New sound: the beat is not like the one four beats ago (a fill ended, a new part came).
        let new = if self.seen >= 8 { (3..6).map(|k| (x[k] - self.was[c][k]).max(0.0)).sum::<f64>() } else { 0.0 }; self.was[c] = x; self.seen += 1;
        for s in &mut self.score { *s *= 0.94; } self.score[c] += w[0] * x[3] - w[1] * x[4] - w[2] * x[5] + w[3] * new + w[6] * x[0] + w[7] * x[1]; if self.start { self.start = false; self.score[c] += w[4]; } self.heard += 1;
        let best = (0..4).max_by(|a, b| self.score[*a].total_cmp(&self.score[*b])).unwrap(); if self.score[best] > self.score[self.one] + w[5] || self.heard <= 4 { self.one = best; } Some(n) }
}
/// Weights: low sound, snare band, high band, new sound, the first beat after silence, how much better another place must be, level of the low and of the middle band.
pub const W: [f64; 8] = [5.87, -0.27, 3.55, -3.60, 0.0, 3.52, 2.05, 0.26];
