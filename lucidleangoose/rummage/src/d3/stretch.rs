//! Stretch lessons. Targets grade the simulation and drive muscle requests only.
use super::{
    body::*,
    hand::{EASY, HANDS},
    math::*,
    walk::HANG,
    world::*,
};
use crate::sim::Rng;
use std::f64::consts::TAU;

pub mod circuit;
pub mod cues;
use circuit::{Circuit, DANCE, LEFT, RIGHT, WALK};
pub type Policy = [f64; 13];
// Shoulder drive (forward, lateral), gain, damping, elbow tone, turn,
// chair depth and hip effort, trunk lean, balance feedback, hand tone and resting shoulder flexion offset.
pub const START: Policy = [
    1.55, 1.55, 42., 4., 0.14, 0., 0.48, 6., 0., 14., 10., 1., 0.,
];
pub const SCALE: Policy = [
    0.21, 0.22, 10., 1.1, 0.1, 0.15, 0.15, 5., 6., 14., 10., 0.24, 0.085,
];
const RISE: usize = 300;
const HOLD: usize = 216;
const STEADY: usize = 96;
const REST: usize = 168;

struct Gust {
    start: usize,
    width: usize,
    impulse: V3,
}
impl Gust {
    fn draw(r: &mut Rng, level: u32) -> Self {
        let angle = r.range(0., TAU);
        let n = r.range(0.6, 1.) * level.min(4) as f64 * 3.;
        Self {
            start: r.range(80., 450.) as usize,
            width: if r.u() < 0.5 { 24 } else { 144 },
            impulse: [angle.cos() * n, 0., angle.sin() * n],
        }
    }
    fn at(&self, t: usize) -> V3 {
        if !(self.start..self.start + self.width).contains(&t) {
            return [0.; 3];
        }
        let w = self.width as f64;
        mul(
            self.impulse,
            (1. - (TAU * ((t - self.start) as f64 + 0.5) / w).cos()) / w,
        )
    }
}
fn ease(i: usize, rise: usize) -> f64 {
    let x = i as f64 / rise as f64;
    x * x * (3. - 2. * x)
}

#[derive(Default, Debug, Clone, Copy)]
pub struct Grade {
    pub cost: f64,
    pub extent: f64,
    pub depth: f64,
    pub wrist: f64,
    pub drift: f64,
    pub accel2: f64,
    pub held: usize,
    pub settled: usize,
    pub ticks: usize,
    pub passed: bool,
    pub pace_error: usize,
    pub recovery: Option<usize>,
    pub support: [f64; 2],
    pub cycles: [usize; 2],
    pub progress: f64,
    /// Ticks from second physical pulse, including sensor delay.
    pub response_ticks: Option<usize>,
    pub reach_ticks: Option<usize>,
}
pub struct Lesson {
    pub circuit: Option<Circuit>,
    pub p: Policy,
    pub coach: Option<cues::Coach>,
    pub kind: usize,
    pub phase: usize,
    pub reps: usize,
    pub successes: usize,
    pub grade: Grade,
    pub last: Grade,
    flow: bool,
    sensed: bool,
    pub level: u32,
    adaptive: bool,
    block_ok: bool,
    rng: Rng,
    gust: Gust,
    elapsed: usize,
    streak: usize,
    previous: [V3; 2],
    home: [V3; 2],
    height: f64,
    cue_origin: [f64; 2],
    since_cue: usize,
}
impl Lesson {
    pub fn new(s: &Sim, kind: usize, level: u32, seed: u32, sensed: bool) -> Self {
        let mut rng = Rng(seed as u64 + 1);
        let adaptive = level == 5;
        let level = if adaptive { 0 } else { level.min(4) };
        let gust = Gust::draw(&mut rng, level);
        Self {
            circuit: None,
            p: START,
            coach: None,
            kind: kind % 3,
            phase: 0,
            reps: 0,
            successes: 0,
            grade: Grade::default(),
            last: Grade::default(),
            flow: kind == 3,
            sensed,
            level,
            adaptive,
            block_ok: true,
            rng,
            gust,
            elapsed: 0,
            streak: 0,
            previous: [[0.; 3]; 2],
            home: [s.kin.p[RFOOT], s.kin.p[LFOOT]],
            height: s.kin.p[PELVIS][1],
            cue_origin: [0.; 2],
            since_cue: 0,
        }
    }

    pub fn circuit(
        &mut self,
        s: &Sim,
        walk: super::walk::Policy,
        first: usize,
    ) -> &mut circuit::Extra {
        self.kind = first;
        self.flow = true;
        self.circuit = Some(Circuit::new(s, walk));
        self.challenge();
        &mut self.circuit.as_mut().unwrap().extra
    }
    fn challenge(&mut self) {
        // Short shoves with unknown timing and direction during either weight
        // transfer. Ordinary lessons retain their mixture of gusts and pushes.
        if matches!(self.kind, RIGHT | LEFT) {
            self.gust.width = 24;
            self.gust.start = self.rng.range(100., 420.) as usize;
        }
    }
    pub fn paced(&mut self, seed: u32, cut: u32) -> &mut cues::Coach {
        self.phase = 4;
        self.coach.insert(cues::Coach::new(seed, cut))
    }
    fn rise(&self) -> usize {
        self.coach.as_ref().map_or(RISE, |c| c.rise)
    }
    pub fn step(&mut self, s: &mut Sim) {
        if self.phase == 4 {
            let c = self.coach.as_mut().unwrap();
            // Grading only. No pulse timestamp is available to the muscle drive.
            if self.elapsed == c.second_pulse() {
                for (i, upper) in [UPPER, LUPPER].into_iter().enumerate() {
                    let axis = if circuit::lateral(self.kind, i) { 2 } else { 0 };
                    let sign = if i == 1 && axis == 2 { -1. } else { 1. };
                    self.cue_origin[i] =
                        sign * (s.kin.p[HANDS[i].palm][axis] - s.kin.p[upper][axis]);
                }
                self.since_cue = 0;
            }
            c.listen(s, self.elapsed);
        }
        let rise = self.rise();
        let u = match self.phase {
            0 => ease(self.elapsed, rise),
            1 => 1.,
            2 => 1. - ease(self.elapsed, rise),
            _ => 0.,
        };
        // Feed the requested angular speed into the same shoulder muscle
        // allocator. Leave the hold, return and missed-cue fallback alone.
        let lead = if self.phase == 0 && self.kind < DANCE {
            let x = self.elapsed as f64 / rise as f64;
            let rate = 6. * x * (1. - x) / (rise as f64 * DT);
            self.coach
                .as_ref()
                .filter(|c| c.ready())
                .and_then(|c| c.response)
                .map(|gain| {
                    gain * rate + self.circuit.as_ref().map_or(0., |c| c.onset(self.elapsed))
                })
                .unwrap_or_default()
        } else {
            0.
        };
        let p = self.p;
        let goal = self
            .circuit
            .as_mut()
            .map(|c| c.goal(s, self.kind, self.grade.ticks, rise, u));
        let chair = if self.kind == 2 {
            u
        } else {
            goal.as_ref().map_or(0., |g| g.bend)
        };
        let mut t = super::dance::upright(s, HANG);
        // Replace the arm part of the default hanging reflex with bilateral feedback.
        let hang = (0.6 * libm::atan2(s.kin.r[CHEST][0][1], s.kin.r[CHEST][1][1])).clamp(0., 0.9);
        for (arm, leg, sign) in [(ARM, RLEG, 1.), (LARM, LLEG, -1.)] {
            let raised = if circuit::lateral(self.kind, (arm == LARM) as usize) {
                [0., p[1], p[5], p[4]]
            } else {
                [p[0], 0.1, p[5], p[4]]
            };
            for i in 0..4 {
                let j = arm + i;
                let target = HANG[i]
                    + u * (raised[i] - HANG[i])
                    + if i == 0 { p[12] * (1. - u) } else { 0. };
                let target = if self.kind >= DANCE {
                    goal.as_ref().unwrap().arms[(arm == LARM) as usize][i]
                } else {
                    target
                };
                let compensate = if arm == LARM {
                    8. * (s.q[j] - [hang, 0.05, 0., 0.25][i])
                } else {
                    0.
                };
                t[j] = compensate + [p[2], p[2], 9., 15.][i] * (target - s.q[j])
                    - [p[3], p[3], 0.7, 1.][i] * s.qd[j + 6];
                if i < 2 {
                    t[j] += lead * (raised[i] - HANG[i]);
                }
            }
            if self.kind == circuit::BOX {
                t[arm + 3] += goal.as_ref().unwrap().fist
                    * 18.
                    * (goal.as_ref().unwrap().arms[(arm == LARM) as usize][3] - s.q[arm + 3]);
            }
            if self.kind == WALK {
                continue;
            }
            t[leg] += chair * p[7] - p[9] * s.kin.vcom[0];
            t[leg + 1] -= sign * p[10] * s.kin.vcom[2];
        }
        t[SPINE] += p[8] * chair;
        let wish = s.wish;
        if let Some(g) = &goal {
            s.wish[0] = g.shift;
        }
        s.wish[1] = p[6] * chair;
        s.tendon.loose = [true; 2];
        let mut hand_goal = EASY;
        if self.kind == circuit::BOX {
            let fist = super::play::fist(false);
            for n in 3..hand_goal.len() {
                hand_goal[n] += goal.as_ref().unwrap().fist * (fist[n] - EASY[n]);
            }
        }
        for hand in HANDS {
            for (n, j) in hand.all().into_iter().enumerate() {
                let (k, d) = super::bench::gain(n);
                s.tendon.want[j] = p[11]
                    * s.model.soft
                    * (k * (hand_goal[n].to_radians() - s.q[j]) - d * s.qd[j + 6]);
            }
        }
        let impulse = if self.phase == 4 {
            [0.; 3]
        } else {
            self.gust.at(self.grade.ticks)
        };
        s.ext = add(s.ext, impulse);
        if let Some(c) = &mut self.coach {
            c.adjust(&mut t, s);
            s.step(&[0.; NM], &t);
            c.remember(s);
            c.feel(s, impulse, self.gust.width == 144);
        } else {
            s.step(&[0.; NM], &t);
        }
        s.tendon.want.fill(0.);
        s.tendon.loose = [false; 2];
        s.wish = wish;
        self.since_cue += 1;
        if self.phase == 4 {
            self.elapsed += 1;
            if self.elapsed == cues::LEAD || self.coach.as_ref().unwrap().ready() {
                self.elapsed = 0;
                self.phase = 0;
                self.grade.pace_error = self.coach.as_ref().unwrap().error();
            }
        } else {
            self.measure(s, u, chair);
        }
    }

    fn measure(&mut self, s: &Sim, u: f64, chair: f64) {
        let rise = self.rise();
        let g = &mut self.grade;
        g.ticks += 1;
        let k = &s.kin;
        let depth = self.height - k.p[PELVIS][1];
        let tilt = len(sub(
            [k.r[CHEST][0][1], k.r[CHEST][1][1], k.r[CHEST][2][1]],
            [0., 1., 0.],
        ));
        let mut cost =
            5. * tilt.powi(2) + 80. * (depth - 0.052 * chair).powi(2) + 2. * (1. - k.r[HEAD][1][1]);
        let mut good = tilt < 0.25
            && k.r[HEAD][1][1] > 0.96
            && len(k.vcom) < 0.14
            && (depth - 0.052 * chair).abs() < 0.031;
        let mut extent = 1.0_f64;
        let mut travel = 1.0_f64;
        for (i, (upper, arm, leg, foot, sign)) in [
            (UPPER, ARM, RLEG, RFOOT, 1.),
            (LUPPER, LARM, LLEG, LFOOT, -1.),
        ]
        .into_iter()
        .enumerate()
        {
            let hand = HANDS[i];
            let [x, y, z] = sub(k.p[hand.palm], k.p[upper]);
            let (reach, cross) = if circuit::lateral(self.kind, i) {
                (z * sign, x)
            } else {
                (x, z * sign)
            };
            let angle = 0.14 + 1.38 * u;
            let err = (reach - 0.515 * angle.sin()).powi(2)
                + (y + 0.515 * angle.cos()).powi(2)
                + (cross - 0.065).powi(2);
            let drift = len(sub(k.p[foot], self.home[i]));
            let wrist = s.q[hand.bend].hypot(s.q[hand.side]);
            let knee = s.q[leg + 3] - STAND[1] - 0.52 * chair;
            let elbow = s.q[arm + 3] - (0.3 - 0.15 * u);
            let velocity = s.speed_at(hand.palm, k.p[hand.palm]);
            let speed = len(velocity);
            // Measure changes in wrist velocity at 30 Hz, including the turnarounds.
            if g.ticks % 8 == 0 {
                let a2 = len(sub(velocity, self.previous[i])).powi(2) * 900.;
                g.accel2 += 0.5 * a2;
                cost += 0.008 * a2.min(400.);
                self.previous[i] = velocity;
            }
            let mut curl = 0.;
            for (n, j) in hand.all().into_iter().enumerate().skip(3) {
                curl += (s.q[j] - EASY[n].to_radians()).powi(2);
            }
            if self.kind >= DANCE {
                cost += 2. * (wrist - 0.24).max(0.).powi(2) + 0.02 * speed * speed;
                g.wrist = g.wrist.max(wrist);
                g.drift = g.drift.max(drift);
                continue;
            }
            cost += 14. * err
                + 60. * drift * drift
                + 1.4 * knee * knee
                + elbow * elbow
                + 2. * (wrist - 0.24).max(0.).powi(2)
                + 0.035 * curl
                + 0.09 * speed * speed;
            good &= err < 0.018
                && drift < 0.045
                && wrist < 0.48
                && knee.abs() < 0.22
                && elbow.abs() < 0.25
                && speed < 0.25
                && s.push(foot, GROUND) > 20.;
            extent = extent.min(reach);
            travel = travel.min(reach - self.cue_origin[i]);
            g.wrist = g.wrist.max(wrist);
            g.drift = g.drift.max(drift);
        }
        if let Some(c) = &mut self.circuit {
            let valid = c.grade(
                s,
                self.kind,
                self.phase,
                g,
                self.gust.start + self.gust.width,
                self.level > 0,
            );
            if self.kind >= DANCE {
                good = valid;
            } else {
                good &= valid;
            }
        }
        if self.coach.is_some() && self.phase <= 1 && self.kind < DANCE {
            if travel >= 0.05 {
                g.response_ticks.get_or_insert(self.since_cue);
            }
            if extent >= 0.35 {
                g.reach_ticks.get_or_insert(self.since_cue);
            }
        }
        g.depth = g.depth.max(depth);
        if self.kind < DANCE {
            g.extent = g.extent.max(extent);
        }
        g.cost += cost + 0.015 * s.act.iter().map(|v| v * v).sum::<f64>();
        if self.kind == WALK && self.phase == 3 {
            good &= s
                .stepper
                .is_none_or(|st| st.phase == super::step::Phase::Quiet)
                && len(k.vcom) < 0.055
                && depth.abs() < 0.02;
        }
        self.streak = if good { self.streak + 1 } else { 0 };
        self.elapsed += 1;
        let next = match self.phase {
            0 | 2 => self.elapsed >= rise,
            1 => {
                g.held = g.held.max(self.streak);
                if self.sensed && self.kind < DANCE {
                    self.streak >= STEADY || self.elapsed >= 2 * HOLD
                } else {
                    self.elapsed >= HOLD
                }
            }
            _ => {
                g.settled = self.streak;
                // Walking may still have a landing or a corrective step in
                // flight. Let the step reflex finish before the next cue.
                self.elapsed >= REST
                    && (self.kind != WALK || g.settled >= 60 || self.elapsed >= 5 * REST)
            }
        };
        if next {
            self.phase += 1;
            self.elapsed = 0;
            self.streak = 0;
            if self.phase == 4 {
                g.passed = g.pace_error <= 12
                    && g.held >= STEADY
                    && g.settled >= 60
                    && g.drift < 0.05
                    && g.wrist < 0.57;
                if matches!(self.kind, RIGHT | LEFT) && self.level > 0 {
                    g.passed &= g.recovery.is_some_and(|n| n <= 288);
                }
                if self.kind >= DANCE {
                    let movement = match self.kind {
                        WALK => g.progress >= 0.10 && g.cycles.iter().all(|&n| n > 0),
                        DANCE => {
                            g.cycles.iter().all(|&n| n >= 2) && g.support.iter().all(|&v| v >= 0.57)
                        }
                        _ => g.cycles.iter().all(|&n| n >= 2),
                    };
                    g.passed = movement
                        && g.wrist < 0.57
                        && g.settled >= 60
                        && g.pace_error <= 12
                        && (self.kind == WALK || g.drift < 0.05);
                }
                self.successes += g.passed as usize;
                self.reps += 1;
                self.last = std::mem::take(g);
                self.phase = 0;
                if let Some(c) = &mut self.coach {
                    c.next();
                    self.phase = 4;
                }
                if self.flow {
                    let finished = self.kind;
                    self.kind = (self.kind + 1) % if self.circuit.is_some() { 8 } else { 3 };
                    if let Some(c) = &mut self.circuit {
                        if let Some(next) = c.next.take().filter(|&id| id <= WALK) {
                            self.kind = next;
                        }
                        if finished == WALK {
                            self.home = [s.kin.p[RFOOT], s.kin.p[LFOOT]];
                        }
                        c.begin(s);
                    }
                }
                // Increase the challenge only after a complete block.
                self.block_ok &= self.last.passed;
                if self.adaptive && self.reps % if self.circuit.is_some() { 8 } else { 3 } == 0 {
                    self.level = if self.block_ok {
                        (self.level + 1).min(4)
                    } else {
                        self.level.saturating_sub(1)
                    };
                    self.block_ok = true;
                }
                self.gust = Gust::draw(&mut self.rng, self.level);
                self.challenge();
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn gust_impulse_is_independent_of_duration() {
        let mut rng = Rng(429);
        let mut widths = [false; 2];
        for _ in 0..32 {
            let g = Gust::draw(&mut rng, 4);
            widths[(g.width == 144) as usize] = true;
            let total = (0..RISE + 2 * HOLD).fold([0.; 3], |v, t| add(v, g.at(t)));
            assert!(len(sub(total, g.impulse)) < 1e-9);
            assert!((7.2..=12.).contains(&len(total)));
            assert_eq!(total[1], 0.);
        }
        assert_eq!(widths, [true, true]);
        assert_eq!(len(Gust::draw(&mut rng, 0).impulse), 0.);
    }

    #[test]
    fn motionless_body_times_out_without_credit() {
        use super::super::{
            people::{person, CAST},
            step::standing,
        };
        let s = standing(std::sync::Arc::new(person(&CAST[0]).with(2)), 1.);
        let mut l = Lesson::new(&s, 3, 5, 1, true);
        for _ in 0..3 * (2 * RISE + 2 * HOLD + REST) {
            l.measure(&s, 1., 0.);
        }
        assert_eq!((l.reps, l.successes, l.level), (3, 0, 0));
    }
}
