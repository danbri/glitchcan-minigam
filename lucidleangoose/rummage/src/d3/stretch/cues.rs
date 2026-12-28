//! A virtual coach gives two short taps and/or flashes. Timing is inferred
//! from sensory onsets. No future impulse, target duration or mass in the actor.
use super::*;
use crate::d3::ears::{Ears, Nerve, FS};

pub const LEAD: usize = 168;
pub const DARK: u32 = 1;
pub const DEAF: u32 = 2;
pub const STILL_AIR: u32 = 4;
pub const NO_COPY: u32 = 8;
pub const NO_EFFORT: u32 = 16;
pub type Gains = [f64; 5];
pub const SCALE_CUE: Gains = [3., 3., 6., 6., 1.5];

// Forearm sleeves with mass distributed like the underlying link. Add the
// same proportion to all principal moments, leaving the local COM unchanged.
pub fn load(m: &mut Model, kg: f64) {
    assert!((0.0..=1.0).contains(&kg));
    for hand in HANDS {
        let link = &mut m.links[hand.fore];
        let extra = kg / m.dim.mass;
        link.i = mul(link.i, 1. + extra / link.m);
        link.m += extra;
    }
}

#[derive(Default)]
struct Interval {
    first: Option<usize>,
    gap: Option<usize>,
}
impl Interval {
    fn sense(&mut self, tick: usize) {
        let first = *self.first.get_or_insert(tick);
        if tick - first >= 56 && self.gap.is_none() {
            self.gap = Some(tick - first);
        }
    }
}

pub struct Coach {
    pub gains: Gains,
    /// Optional shoulder velocity feed-forward gain. Enabling this also
    /// releases the lift on detection instead of waiting for the lead timer.
    pub response: Option<f64>,
    pub cut: u32,
    rng: Rng,
    ear: Ears,
    nerve: Nerve,
    onset: usize,
    gap: usize,
    channels: u32,
    heard: Interval,
    seen: Interval,
    pub rise: usize,
    pub effort: [f64; 4],
    pub copy: [f64; 4],
    pub wind: V3,
}
impl Coach {
    pub fn new(seed: u32, cut: u32) -> Self {
        let mut c = Self {
            gains: [0.; 5],
            response: None,
            cut,
            rng: Rng(0xAD37AE57 ^ seed as u64),
            ear: Ears::new(FS),
            nerve: Nerve::new(7, 0.02),
            onset: 0,
            gap: 0,
            channels: 0,
            heard: Interval::default(),
            seen: Interval::default(),
            rise: RISE,
            effort: [0.; 4],
            copy: [0.; 4],
            wind: [0.; 3],
        };
        c.next();
        c
    }
    pub fn next(&mut self) {
        self.onset = self.rng.range(5., 16.) as usize;
        self.gap = self.rng.range(75., 126.) as usize;
        self.channels = 1 + (self.rng.next() % 3) as u32;
        self.ear = Ears::new(FS);
        self.nerve = Nerve::new(7, 0.02);
        self.heard = Interval::default();
        self.seen = Interval::default();
        self.rise = RISE;
    }
    pub fn error(&self) -> usize {
        self.rise.abs_diff(3 * self.gap)
    }
    pub fn detected(&self) -> u32 {
        self.seen.gap.is_some() as u32 + 2 * self.heard.gap.is_some() as u32
    }
    /// Grader clock only. The motor path must use detected(), never this time.
    pub fn second_pulse(&self) -> usize {
        self.onset + self.gap
    }
    pub fn ready(&self) -> bool {
        self.response.is_some() && self.detected() != 0
    }
    fn pulse(&self, tick: usize) -> bool {
        tick == self.onset || tick == self.onset + self.gap
    }
    pub fn listen(&mut self, s: &Sim, t: usize) {
        // One light in front, sensed through a single head-relative receptive
        // field with an 83 ms latency. A turned head can miss the light.
        let local = tmv(&s.kin.r[HEAD], sub([2., 1.55, 0.], s.kin.p[HEAD]));
        let brightness = local[0].max(0.) / len(local).max(0.1).powi(3);
        if self.channels & DARK != 0
            && self.cut & DARK == 0
            && brightness > 0.12
            && t >= 20
            && self.pulse(t - 20)
        {
            self.seen.sense(t);
        }
        // A single acoustic impulse per tap. Process the exact number of
        // samples due this tick using the same causal ear as Dance.
        let tap = self.channels & DEAF != 0 && self.cut & DEAF == 0 && self.pulse(t);
        let n = (t + 1) * 16000 / 240 - t * 16000 / 240;
        for i in 0..n {
            if self.ear.take(if tap && i == 0 { 0.7 } else { 0. }) {
                let h = self.nerve.carry(self.ear.now, &mut self.rng);
                if h[3..].iter().any(|&x| x > 0.6) {
                    self.heard.sense(t);
                }
            }
        }
        if let Some(gap) = self.seen.gap.or(self.heard.gap) {
            self.rise = (3 * gap).clamp(210, 390);
        }
    }

    // Approximate the wind velocity from drag at the chest. The sensor
    // samples the air relative to the moving head. A shove moves no air.
    pub fn feel(&mut self, s: &Sim, impulse: V3, gust: bool) {
        let force = mul(impulse, 1. / DT);
        let air = if gust && len(force) > 0. {
            mul(force, 1. / (0.36 * len(force)).sqrt())
        } else {
            [0.; 3]
        };
        let relative = sub(air, s.speed_at(HEAD, s.place(HEAD, [0.08, 0., 0.])));
        let v = tmv(&s.kin.r[HEAD], relative);
        let pressure = mul(v, len(v).min(15.) / 150.);
        self.wind = add(mul(self.wind, 0.90), mul(pressure, 0.10));
        if self.cut & STILL_AIR != 0 {
            self.wind = [0.; 3];
        }
    }
    pub fn remember(&mut self, s: &Sim) {
        for (i, j) in [ARM, ARM + 1, LARM, LARM + 1].into_iter().enumerate() {
            if self.cut & NO_COPY == 0 {
                self.copy[i] = s.motor.copy[j];
            }
            if self.cut & NO_EFFORT == 0 {
                self.effort[i] = s.motor.effort[j];
            }
        }
    }
    pub fn adjust(&self, t: &mut [f64; NJ], s: &Sim) {
        let [x, z, memory, effort, brake] = self.gains;
        for (arm, leg, sign) in [(ARM, RLEG, 1.), (LARM, LLEG, -1.)] {
            t[leg] += x * self.wind[0];
            t[leg + 1] += sign * z * self.wind[2];
            for j in 0..2 {
                let i = if arm == ARM { j } else { j + 2 };
                let speed = s.qd[6 + arm + j];
                t[arm + j] += (memory * self.copy[i] + effort * self.effort[i]
                    - brake * speed * (RISE as f64 / self.rise as f64 - 1.))
                    .clamp(-4., 4.);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::d3::{
        people::{person, CAST},
        step::standing,
    };
    use std::sync::Arc;
    #[test]
    fn tap_and_light_are_causal_and_independently_removable() {
        let s = standing(Arc::new(person(&CAST[0]).with(2)), 1.);
        for seed in 0..24 {
            for mask in 0..4 {
                let mut c = Coach::new(seed, mask);
                let expected = c.channels & !mask;
                for t in 0..LEAD {
                    c.listen(&s, t);
                    if t < c.onset + c.gap {
                        assert_eq!(c.detected(), 0);
                    }
                }
                assert_eq!(c.detected(), expected);
                if expected == 0 {
                    assert_eq!(c.rise, RISE);
                } else {
                    assert!(c.error() <= 9);
                }
            }
        }
    }
    #[test]
    fn loading_keeps_symmetry_and_a_shove_has_no_wind_signal() {
        let mut m = person(&CAST[0]).with(2);
        let old = m.clone();
        load(&mut m, 0.65);
        for h in HANDS {
            let (a, b) = (&m.links[h.fore], &old.links[h.fore]);
            assert!((a.m - b.m - 0.65).abs() < 1e-10);
            assert!(a.i[0] > b.i[0]);
        }
        let s = standing(Arc::new(m), 1.);
        let mut c = Coach::new(38, 0);
        let mut quiet = Coach::new(38, 0);
        c.feel(&s, [0.5, 0., 0.], false);
        quiet.feel(&s, [0.; 3], false);
        assert_eq!(c.wind, quiet.wind);
        c.feel(&s, [0.5, 0., 0.], true);
        assert_ne!(c.wind, quiet.wind);
    }
    #[test]
    fn excitation_memory_and_effort_are_distinct_and_decay() {
        let mut s = standing(Arc::new(person(&CAST[0]).with(2)), 1.);
        let mut c = Coach::new(94, 0);
        let u = s.step_recorded(&[0.; NM], &[0.; NJ]);
        c.remember(&s);
        assert_eq!(c.copy[0], (u[2 * ARM] - u[2 * ARM + 1]) / 29.);
        let was = c.effort[0];
        assert!(was > 0.);
        s.act.fill(0.);
        s.motor.record(&[0.; NM], &s.act);
        c.remember(&s);
        assert!(c.effort[0] < was);
        let mut blind = Coach::new(94, NO_COPY | NO_EFFORT);
        blind.remember(&s);
        assert_eq!(blind.copy, [0.; 4]);
        assert_eq!(blind.effort, [0.; 4]);
    }
}
