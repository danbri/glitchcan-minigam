//! One set of feedback gains, with the task specified by a movement goal.
//! All distances in metres. Positive lateral displacement loads the right foot.
use super::*;
use crate::d3::walk::{self, Walker};

pub const RIGHT: usize = 3;
pub const LEFT: usize = 4;
pub const DANCE: usize = 5;
pub const BOX: usize = 6;
pub const WALK: usize = 7;
// Extra drive at onset, duration, transfer distance, lateral damping,
// dance amplitude, guard flexion, elbow extension, stride scale.
pub const EXTRA: usize = 8;
pub type Extra = [f64; EXTRA];
pub const DEFAULT: Extra = [0., 0.38, 0.042, 0., 0.77, 0.9, 1.4, 1.];
pub struct Circuit {
    pub extra: Extra,
    pub next: Option<usize>,
    walker: Walker,
    stride: f64,
    recovery: usize,
    load: [f64; 2],
    swing: [f64; 2],
    retract: [bool; 2],
    origin: V3,
}
pub fn lateral(kind: usize, i: usize) -> bool {
    kind == 0 || kind == RIGHT && i == 0 || kind == LEFT && i == 1
}
pub fn side(kind: usize) -> f64 {
    match kind {
        RIGHT => 1.,
        LEFT => -1.,
        _ => 0.,
    }
}
pub struct Goal {
    pub shift: f64,
    pub bend: f64,
    pub arms: [[f64; 4]; 2],
    pub fist: f64,
}
impl Circuit {
    pub fn new(s: &Sim, p: walk::Policy) -> Self {
        Self {
            extra: DEFAULT,
            next: None,
            walker: Walker::new(p, 0),
            stride: p[0],
            origin: s.mid_feet(),
            recovery: 0,
            load: [0.; 2],
            swing: [0.; 2],
            retract: [false; 2],
        }
    }
    pub fn begin(&mut self, s: &Sim) {
        self.origin = s.mid_feet();
        self.recovery = 0;
        self.load = [0.; 2];
        self.swing = [0.; 2];
        self.retract = [false; 2];
        self.walker.due = s.steps + 96;
    }
    // Smoothly ramp in after detection, taper off before the slower tracking phase.
    pub fn onset(&self, t: usize) -> f64 {
        let x = (t as f64 * DT / self.extra[1]).min(1.);
        self.extra[0] * (1. - (-22. * x).exp()) * (1. - x).powi(2)
    }
    pub fn goal(&mut self, s: &mut Sim, kind: usize, t: usize, rise: usize, u: f64) -> Goal {
        let p = self.extra;
        let mut g = Goal {
            shift: side(kind) * u * p[2],
            bend: 0.,
            arms: [HANG; 2],
            fist: 0.,
        };
        if kind >= DANCE {
            // The same inferred interval as the stretches, with several beats
            // before the next cue pair. Ramp in and out of the movement.
            let end = 2 * rise + HOLD;
            let mix = ease(t.min(end.saturating_sub(t)).min(108), 108);
            let phase = TAU * t as f64 / rise as f64;
            let wave = phase.sin();
            if kind == WALK {
                self.walker.policy[0] = self.stride * p[7];
                if t == 1 {
                    self.walker.due = s.steps + 60;
                }
                let go = t > 0 && t < end.saturating_sub(200);
                self.walker.request(s, go);
                // Ask the trailing foot to close the stance while braking.
                // The step reflex may refuse if the body cannot transfer load.
                // ask_step takes a lateral offset from its 230 mm base width,
                // so -58 mm asks for the standing reflex's 172 mm stance.
                if !go && t > 0 {
                    let d = sub(s.kin.p[RFOOT], s.kin.p[LFOOT]);
                    if t < end + 180 && (d[0].abs() > 0.055 || (d[2] - 0.172).abs() > 0.048) {
                        let foot = if d[0] < 0. { 0 } else { 1 };
                        s.ask_step(foot, [0., -0.058], 0.);
                    }
                }
            }
            for i in 0..2 {
                let swing = if i == 0 { wave } else { -wave };
                let a = match kind {
                    DANCE => {
                        g.shift = 1.25 * p[2] * mix * (0.5 * phase).sin();
                        g.bend = 0.22 * mix * (0.65 - 0.35 * (2. * phase).cos());
                        [
                            0.46 + 0.33 * swing,
                            0.05 + p[4] * (0.65 + 0.65 * swing),
                            0.2,
                            0.54 - 0.32 * swing,
                        ]
                    }
                    BOX => {
                        g.fist = mix;
                        let hit = swing.max(0.).powi(2);
                        g.shift = -0.4 * p[2] * wave * mix;
                        [p[5] + 0.65 * hit, 0.2, 0.28, 1.95 - p[6] * hit]
                    }
                    _ => [0.08 + 0.15 * swing, 0.1, 0.12, 0.4],
                };
                g.arms[i] = std::array::from_fn(|j| HANG[j] + mix * (a[j] - HANG[j]));
            }
        }
        if kind >= RIGHT && kind != WALK {
            g.shift -= p[3] * s.kin.vcom[2].clamp(-0.3, 0.3);
        }
        g
    }
    pub fn grade(
        &mut self,
        s: &Sim,
        kind: usize,
        phase: usize,
        g: &mut Grade,
        after: usize,
        challenged: bool,
    ) -> bool {
        let k = &s.kin;
        let feet = [s.push(RFOOT, GROUND), s.push(LFOOT, GROUND)];
        let supported = feet[0].min(feet[1]) > 20.;
        let upright = k.r[CHEST][1][1] > 0.96 && k.r[HEAD][1][1] > 0.94;
        let settled = supported && upright && len(k.vcom) < 0.13;
        if challenged && g.ticks > after && g.recovery.is_none() {
            self.recovery = if settled { self.recovery + 1 } else { 0 };
            if self.recovery >= 60 {
                g.recovery = Some(g.ticks - after);
            }
        }
        let dz = k.com[2] - s.mid_feet()[2];
        for i in 0..2 {
            let sign = if i == 0 { 1. } else { -1. };
            let ratio = feet[i] / (feet[0] + feet[1]).max(1.);
            self.load[i] += 0.045 * (ratio - self.load[i]);
            if supported && sign * dz > 0.012 && (kind != RIGHT && kind != LEFT || phase == 1) {
                g.support[i] = g.support[i].max(self.load[i]);
            }
            let upper = [UPPER, LUPPER][i];
            let pos = sub(k.p[HANDS[i].palm], k.p[upper]);
            let d = if kind == DANCE { pos[2] * sign } else { pos[0] };
            if matches!(kind, DANCE | BOX) && g.ticks > 108 && phase <= 2 {
                g.extent = g.extent.max(d);
                let (out, back) = if kind == DANCE {
                    (0.30, 0.19)
                } else {
                    (0.38, 0.29)
                };
                if d > out && pos[1] > -0.39 {
                    self.swing[i] = self.swing[i].max(d);
                }
                if d < back && self.swing[i] > 0. {
                    g.cycles[i] += 1;
                    self.swing[i] = 0.;
                }
            }
            if kind == WALK {
                let foot = [RFOOT, LFOOT][i];
                if feet[i] < 1. && k.p[foot][1] > FLOOR + 0.012 {
                    self.retract[i] = true;
                }
                if self.retract[i] && feet[i] > 60. {
                    g.cycles[i] += 1;
                    self.retract[i] = false;
                }
            }
        }
        g.progress = s.mid_feet()[0] - self.origin[0];
        if kind == RIGHT || kind == LEFT {
            let i = kind - RIGHT;
            if phase == 1 {
                let error = (0.65 - self.load[i]).max(0.);
                g.cost += 10. * error * error;
                return self.load[i] > 0.57 && dz * side(kind) > 0.012;
            }
        }
        if kind >= DANCE {
            return if phase == 3 { settled } else { upright };
        }
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::d3::{
        people::{person, CAST},
        step::standing,
    };

    #[test]
    fn opposing_goals_load_the_reaching_side_and_grade_orthogonal_axes() {
        let mut s = standing(std::sync::Arc::new(person(&CAST[0]).with(2)), 1.);
        let mut c = Circuit::new(&s, walk::START);
        for kind in [RIGHT, LEFT] {
            let goal = c.goal(&mut s, kind, 200, 300, 1.);
            assert_eq!(goal.shift.signum(), side(kind));
            assert!(lateral(kind, kind - RIGHT));
            assert!(!lateral(kind, LEFT - kind));
        }
        assert_eq!(c.onset(0), 0.);
    }

    #[test]
    fn a_static_pose_cannot_pass_a_transfer_or_a_dynamic_stage() {
        let s = standing(std::sync::Arc::new(person(&CAST[0]).with(2)), 1.);
        for k in RIGHT..=WALK {
            let mut lesson = Lesson::new(&s, 3, 4, 79, true);
            lesson.circuit(&s, walk::START, k);
            for _ in 0..2400 {
                lesson.measure(&s, 0., 0.);
                if lesson.reps == 1 {
                    break;
                }
            }
            assert_eq!(lesson.reps, 1);
            assert!(!lesson.last.passed);
        }
    }
    #[test]
    fn shove_schedule_is_hidden_until_the_impulse() {
        let mut a = standing(std::sync::Arc::new(person(&CAST[0]).with(2)), 1.);
        let mut b = a.clone();
        let start = |s: &Sim| {
            let mut lesson = Lesson::new(s, 3, 4, 73, true);
            lesson.circuit(s, walk::START, RIGHT);
            lesson
        };
        let mut left = start(&a);
        let mut right = start(&b);
        right.gust.impulse = mul(right.gust.impulse, -1.);
        assert_eq!(left.gust.width, 24);
        for _ in 0..left.gust.start {
            left.step(&mut a);
            right.step(&mut b);
        }
        assert_eq!(a.q, b.q);
        assert_eq!(a.qd, b.qd);
        for _ in 0..24 {
            left.step(&mut a);
            right.step(&mut b);
        }
        assert_ne!(a.qd, b.qd);
    }
}
