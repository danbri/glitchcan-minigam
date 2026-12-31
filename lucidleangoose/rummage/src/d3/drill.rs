//! Optional sports policies. Targets enter the same excitation allocator as walking.
use super::{body::*, dance::upright, walk::HANG, world::*};
pub struct Drill {
    pub mode: u32,
    pub tick: usize,
    pub p: [f64; 24],
    pub brace: [f64; 8],
    pub impact: [f64; 4],
}
impl Drill {
    pub fn new() -> Self {
        Self {
            mode: 0,
            tick: 0,
            p: [0.; 24],
            brace: [0.; 8],
            impact: [0.; 4],
        }
    }
    pub fn prepare(&mut self, s: &mut Sim) {
        let b = self.brace;
        if b[0] > 0. && s.tumble.is_none() && s.kin.vcom[1] < -0.35 && s.kin.com[1] < b[0] {
            s.drop();
        }
    }
    pub fn observe(&mut self, s: &Sim) {
        let head = s.push(HEAD, GROUND);
        let load = s
            .contacts
            .iter()
            .filter(|c| c.b == GROUND && c.a < NB && c.a != RFOOT && c.a != LFOOT)
            .map(|c| c.lam[0] / DT)
            .sum::<f64>();
        self.impact[0] = self.impact[0].max(head);
        self.impact[1] += head * DT;
        self.impact[2] = self.impact[2].max(load);
        self.impact[3] =
            self.impact[3].max(s.kin.vel[HEAD].w.iter().map(|x| x * x).sum::<f64>().sqrt());
    }
    pub fn step(&mut self, s: &mut Sim) {
        let mut t = upright(s, HANG);
        let p = self.p;
        let time = self.tick as f64 * DT;
        self.tick += 1;
        if let Some(f) = s.tumble {
            self.bracing(s, f, &mut t);
        } else if self.mode == 1 {
            Self::stride(s, time, p, 0., &mut t);
        } else if self.mode == 2 {
            let gain = (time / 0.42).min(1.);
            let phase = (time - 0.55).max(0.) / p[0];
            let beat = (phase.fract() * std::f64::consts::PI).sin().powi(4);
            let right = phase as usize % 2 == 0;
            for j in [ARM, LARM] {
                let hit = if (j == ARM) == right { beat } else { 0. };
                for (i, q, k) in [
                    (0, p[1] + p[2] * hit, 52.),
                    (1, p[3], 32.),
                    (2, p[4], 12.),
                    (3, p[5] - p[6] * hit, 30.),
                ] {
                    t[j + i] += gain * k * (q - s.q[j + i]);
                }
            }
            let side = if right { 1. } else { -1. };
            t[SPINE + 2] = side * p[7] * beat;
            t[SPINE + 1] = p[8] * (phase * std::f64::consts::PI).sin();
            t[SPINE] = gain * p[9];
            #[cfg(not(feature = "hands"))]
            for j in HAND..HAND + 3 {
                t[j] += gain * 0.7;
            }
        }
        #[cfg(feature = "hands")]
        if self.mode == 2 && s.tumble.is_none() {
            // Same feedback and muscle allocator as the hand bench, bilaterally.
            // Request tendon effort, never set joint positions or joint speeds.
            let mut target = super::play::fist(time < 0.35);
            target[..3].copy_from_slice(&[20., -6., 0.]);
            let effort = (time / 0.3).min(1.) * 1.6 * s.model.soft;
            s.tendon.loose = [true; 2];
            for hand in super::hand::HANDS {
                for (n, j) in hand.all().into_iter().enumerate() {
                    let (k, d) = super::bench::gain(n);
                    s.tendon.want[j] =
                        effort * (k * (target[n].to_radians() - s.q[j]) - d * s.qd[j + 6]);
                }
            }
        }
        s.step(&[0.; NM], &t);
        #[cfg(feature = "hands")]
        if self.mode == 2 {
            s.tendon.want.fill(0.);
            s.tendon.loose = [false; 2];
        }
    }
    pub fn bracing(&self, s: &Sim, f: super::fall::Tumble, t: &mut [f64; NJ]) {
        let b = self.brace;
        if b[0] > 0. {
            let k = 1. - f.rest;
            for (j, v) in [
                (SPINE, b[1]),
                (NECK, b[2]),
                (ARM + 3, b[3]),
                (LARM + 3, b[3]),
                (RLEG, b[4]),
                (LLEG, b[4]),
                (RLEG + 3, b[5]),
                (LLEG + 3, b[5]),
                (ARM, b[6]),
                (LARM, b[6]),
            ] {
                t[j] = k * (v - b[7] * s.qd[j + 6]);
            }
        }
    }
    pub fn rhythm(time: f64, frequency: f64, offset: f64) -> [f64; 3] {
        let phase = time * frequency * std::f64::consts::TAU + offset;
        [phase.sin(), phase.cos(), (2. * phase).cos()]
    }
    pub fn stride(s: &Sim, time: f64, p: [f64; 24], offset: f64, t: &mut [f64; NJ]) {
        // Cyclic leg drives and trunk feedback. The counter-swinging arms share the period.
        let a = (time / 0.36).min(1.);
        let pitch = s.kin.r[CHEST][0][1];
        let roll = s.kin.r[CHEST][2][1];
        let v = s.kin.vcom;
        let base = s.balance();
        let [forward, lift, bounce] = Self::rhythm(time, p[0], offset);
        for (l, arm, sign) in [(RLEG, ARM, 1.), (LLEG, LARM, -1.)] {
            let x = forward * sign;
            let y = lift * sign;
            let support =
                (s.push(if sign > 0. { RFOOT } else { LFOOT }, GROUND) / 500.).clamp(0., 1.);
            let lateral = sign * (roll * p[16] + v[2] * p[17]);
            let hip = p[1] + p[2] * x + p[3] * y + p[13] * (pitch - p[14]) + p[15] * v[0];
            let knee = (p[4] + p[5] * x + p[6] * y + p[7] * bounce).max(0.);
            let ankle = p[8] + p[9] * x + p[10] * y;
            for (i, target, k, d) in [
                (0, hip, p[11], p[12]),
                (1, p[18] + lateral, 300., 26.),
                (2, 0., 70., 6.),
                (3, knee, p[19], p[20]),
                (4, ankle, p[21], 6.),
                (5, lateral, 75., 5.),
            ] {
                let j = l + i;
                let request = k * (target - s.q[j]) - d * s.qd[j + 6];
                t[j] = a * (request - base[j] * (1. - p[22] * support));
            }
            t[arm] += a * 24. * (0.1 - p[23] * x - s.q[arm]);
            t[arm + 3] += a * 14. * (1.4 - s.q[arm + 3]);
        }
    }
}
