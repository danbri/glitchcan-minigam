//! One muscle command path. Skills request efforts or additional excitation.
//! A fast bilateral policy can interrupt an ongoing skill without restarting it.
use super::{body::*, eye, math::*, world::*};
pub type Weights = [f64; 21];
pub const START: Weights = [
    1.75, 1.4, 0.15, 0., 0., 0.35, 1.3, 0.16, 0., 0., 0.07, 0.13, 0., 0., 0., 0., 0., 0., 0., 0.5,
    0.,
];

#[derive(Clone)]
pub struct Motor {
    #[cfg(feature="hands")] pub recovery: Option<Box<super::rise::Recovery>>,
    pub tick: usize,
    pub highlight: bool,
    pub copy: [f64; NJ],
    pub effort: [f64; NJ],
    pub reaction: Option<Box<Reaction>>,
}
impl Default for Motor {
    fn default() -> Self {
        Self {
            #[cfg(feature="hands")] recovery: None,
            tick: 0,
            highlight: false,
            copy: [0.; NJ],
            effort: [0.; NJ],
            reaction: None,
        }
    }
}
impl Motor {
    pub fn record(&mut self, u: &[f64; NM], act: &[f64; NM]) {
        self.tick += 1;
        for i in 0..NJ {
            let j = 2 * i;
            self.copy[i] += (u[j] - u[j + 1] - self.copy[i]) / 29.;
            self.effort[i] += (act[j] * act[j] + act[j + 1] * act[j + 1] - self.effort[i]) / 108.;
        }
    }
}

// World-space lights. Only the renderer sees the active index.
#[derive(Clone)]
pub struct Lights {
    pub at: [V3; 2],
    pub active: Option<usize>,
}
impl Lights {
    pub fn new(origin: V3) -> Self {
        Self {
            at: [
                add(origin, [0.88, 1.48, 0.34]),
                add(origin, [0.88, 1.48, -0.34]),
            ],
            active: None,
        }
    }
    pub fn colour(&self, i: usize) -> V3 {
        if self.active == Some(i) {
            [10., 0.015, 0.02]
        } else {
            [0.01, 0.28, 1.7]
        }
    }
    fn picture(&self, s: &Sim, pixels: &mut eye::Picture) {
        eye::quick(
            s,
            &[(self.at[0], self.colour(0)), (self.at[1], self.colour(1))],
            pixels,
        );
    }
}
#[derive(Clone)]
pub struct Reaction {
    pub weights: Weights,
    pub sequence: Option<(usize, u64)>,
    pub lights: Lights,
    pub blind: bool,
    pub pixels: eye::Picture,
    pub seen: [f64; 2],
    pub gate: [f64; 2],
    // Two causal traces of the delayed visual drive, per side.
    trace: [f64; 2],
    recent: [f64; 2],
    pressure: [f64; 2],
    queue: [[f64; 2]; 3],
    frames: usize,
}
impl Reaction {
    pub fn new(origin: V3, weights: Weights) -> Self {
        Self {
            weights,
            sequence: None,
            lights: Lights::new(origin),
            blind: false,
            pixels: [[0.; 3]; eye::NPIX],
            seen: [0.; 2],
            gate: [0.; 2],
            trace: [0.; 2],
            recent: [0.; 2],
            pressure: [0.; 2],
            queue: [[0.; 2]; 3],
            frames: 0,
        }
    }
    // No object IDs, world coordinates, clock of the drill or future cues.
    pub fn detect(rgb: &eye::Picture) -> [f64; 2] {
        let mut red = [0.; 2];
        for (i, [r, g, b]) in rgb.iter().copied().enumerate() {
            let (x, width) = if i < eye::WIDE {
                (i, eye::FIELDS[0].0)
            } else {
                (i - eye::WIDE, eye::FIELDS[1].0)
            };
            let side = usize::from(x % width < width / 2);
            red[side] += (r - 3. * g.max(b) - 0.9).clamp(0., 1.);
        }
        red.map(|x| x.min(1.))
    }
    // The projected area varies with subpixel motion. Saturating contrast
    // reduces the drive fluctuation from that variation. Zero remains zero,
    // and the original scale is recovered exactly at zero compression.
    fn contrast(red: f64, compression: f64, pivot: f64) -> f64 {
        (red * (1. + compression * pivot) / (1. + compression * red)).min(1.)
    }
    // Local touch from the previous physics step. Require pressure on both
    // thumb and fingers. Self-contact is sensed too. No grasp labels.
    fn load_signal(touch: &[[f64; 3]; 16]) -> f64 {
        let pressure = |parts: &[[f64; 3]]| parts.iter().flatten().sum::<f64>();
        let force = pressure(&touch[..12]).min(pressure(&touch[12..15]));
        force / (force + 1.)
    }
    fn command(&mut self, s: &Sim, t: &mut [f64; NJ]) {
        // A cue stays in world space until the next trial. The scene selects
        // the lamp. The controller can only measure its delayed pixel signal.
        if let Some((start, seed)) = self.sequence {
            let elapsed = s.motor.tick - start;
            let round = elapsed / 520;
            let mut rng = crate::sim::Rng(seed.wrapping_add(round as u64));
            let onset = rng.range(60., 130.) as usize;
            let side = (rng.next() % 2) as usize;
            if elapsed % 520 == 0 {
                self.lights = Lights::new(s.mid_feet());
            }
            self.lights.active = (onset..onset + 136)
                .contains(&(elapsed % 520))
                .then_some(side);
        }
        if s.motor.tick % 4 == 0 {
            if self.blind {
                self.pixels.fill([0.; 3]);
            } else {
                self.lights.picture(s, &mut self.pixels);
            }
            let slot = self.frames % self.queue.len();
            self.seen = std::mem::replace(&mut self.queue[slot], Self::detect(&self.pixels));
            self.frames += 1;
        }
        let p = self.weights;
        for (i, j) in [ARM, LARM].into_iter().enumerate() {
            if REAL && p[20] > 0. {
                let load = Self::load_signal(&s.touch_map(i));
                let tau = if load > self.pressure[i] { 0.055 } else { 0.20 };
                self.pressure[i] += (load - self.pressure[i]) * DT / (tau + DT);
            }
            let gain = 1. - p[20].clamp(0., 1.) * self.pressure[i];
            let signal = Self::contrast(self.seen[i], p[18], p[19]);
            let tau = if signal > self.gate[i] { p[10] } else { p[11] };
            self.gate[i] += (signal - self.gate[i]) * DT / (tau + DT);
            let g = self.gate[i];
            self.trace[i] += (g - self.trace[i]) * DT / 0.32;
            self.recent[i] += (self.trace[i] - self.recent[i]) * DT / 1.25;
            let release = (self.trace[i] - g).max(0.);
            if (g < 1e-5 && release < 1e-5) || s.tumble.is_some() {
                continue;
            }
            // Tied left/right neurons, each bounded in effort before allocation.
            for (k, offset, cap) in [(j, 0, 26.), (j + 3, 5, 9.)] {
                let y = p[offset] - p[offset + 1] * s.q[k] - p[offset + 2] * s.qd[k + 6]
                    + p[offset + 3] * s.motor.copy[k]
                    + p[offset + 4] * s.motor.effort[k];
                if g >= 1e-5 {
                    t[k] += gain * g * (cap * y.tanh() - t[k]);
                }
                // Learn sustained effort, antagonist recruitment during recovery,
                // and the response to renewed input while the last is fading.
                let n = usize::from(k != j);
                let feedback = p[12 + n] * self.trace[i].min(g)
                    + p[14 + n] * release
                    + p[16 + n] * self.recent[i] * (g - self.trace[i]).max(0.);
                if feedback != 0. {
                    t[k] += gain * cap * feedback.clamp(-0.5, 0.5);
                }
            }
        }
    }
}
impl Sim {
    /// Excitations that give the torques of the reflex plus `extra` for the strength that she feels, with a little co-contraction.
    pub fn excite(&self, extra: &[f64; NJ]) -> [f64; NM] {
        let t = self.balance();
        let mut u = [0.0; NM];
        for j in 0..NJ {
            let t = t[j] + extra[j];
            for s in 0..2 {
                let m = 2 * j + s;
                let t = if s == 0 { t } else { -t };
                u[m] = (0.02
                    + t.max(0.0)
                        / (self.arm[m]
                            * self.fl[m]
                            * self.model.pairs[j].peak[s]
                            * self.know.max(0.3)))
                .min(1.0);
            }
        }
        u
    }

    pub(super) fn request(&mut self, extra: &[f64; NJ]) -> [f64; NJ] {
        let mut t = *extra;
        if let Some(mut r) = self.motor.reaction.take() {
            r.command(self, &mut t);
            self.motor.reaction = Some(r);
        }
        t
    }
}

#[cfg(all(test, feature = "hands"))]
mod tests {
    use super::*;
    use crate::d3::{people::*, step::standing};

    #[test]
    fn touch_requires_thumb_and_fingers_and_saturates() {
        let mut pads = [[0.; 3]; 16];
        pads[15][0] = 10.;
        pads[2][0] = 3.;
        assert_eq!(Reaction::load_signal(&pads), 0.);
        pads[14][0] = 1.;
        assert_eq!(Reaction::load_signal(&pads), 0.5);
        pads[14][0] = 9.;
        assert_eq!(Reaction::load_signal(&pads), 0.75);
        pads[2][0] = 0.;
        assert_eq!(Reaction::load_signal(&pads), 0.);
    }

    #[test]
    fn contrast_keeps_darkness_and_brightness_order() {
        let gain = |x| Reaction::contrast(x, 6., 0.5);
        assert_eq!(gain(0.), 0.);
        assert_eq!(gain(0.5), 0.5);
        assert!(gain(0.25) < gain(1.) && gain(1.) - gain(0.25) < 0.2);
        for i in 0..=100 {
            let x = i as f64 / 100.;
            assert_eq!(Reaction::contrast(x, 0., 0.5), x);
        }
    }

    #[test]
    fn red_is_visible_only_on_the_projected_side_and_behind_nothing() {
        let mut s = standing(std::sync::Arc::new(person(&CAST[0]).with(2)), 1.);
        let mut r = Reaction::new(s.mid_feet(), START);
        r.lights.active = Some(0);
        let see = |s: &Sim, lamps: &Lights| {
            let mut pic = [[0.; 3]; eye::NPIX];
            lamps.picture(s, &mut pic);
            Reaction::detect(&pic)
        };
        assert_eq!(see(&s, &r.lights), [1., 0.]);
        let ambient = s.case.light;
        s.case.light = 0.;
        assert_eq!(see(&s, &r.lights), [1., 0.]);
        s.case.light = ambient;
        r.lights.at.swap(0, 1);
        assert_eq!(see(&s, &r.lights), [0., 1.]);
        let pos = r.lights.at[0];
        s.objs = vec![Obj::new(
            pos,
            [1., 0., 0., 0.],
            1.,
            [1.; 3],
            vec![([0.; 3], [0.; 3], 0.23)],
            [0.5; 3],
        )];
        assert_eq!(see(&s, &r.lights), [0.; 2]);
        let gaze = eye::gaze(&s, pos);
        let mut raw = [[0.; 3]; eye::NPIX];
        eye::look(&s, &gaze, &eye::rays(), &mut raw);
        s.motor.highlight = true;
        let mut bright = raw;
        eye::look(&s, &gaze, &eye::rays(), &mut bright);
        assert!(raw
            .iter()
            .zip(bright)
            .any(|(a, b)| b[0] > a[0] && b[1] < a[1]));
        // A boosted fruit must never be mistaken for the separate light task.
        assert_eq!(see(&s, &r.lights), [0.; 2]);
    }
}
