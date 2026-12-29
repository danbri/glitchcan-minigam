//! Get up through the ordinary antagonist allocator, from a real fall.
//! Angle errors and angular rates request effort. Only the solver moves links.
use super::{body::*, step::*, world::*};
pub const WIDTH: usize = 9;
pub const STAGES: usize = 5;
pub const N: usize = STAGES * WIDTH;
pub type Policy = [f64; N];
// Duration, spine, hip, knee, ankle, shoulder, elbow, arm spread, split stance.
// Fold, rock, load feet, push, extend. Forward falls start with a kneeling push.
// Release some spinal flexion during the rock. Holding the initial tuck
// until foot loading pitched the new shoulder girdle past the hand support.
// The GPU reads these same muscle targets from the body parameter block.
pub const BACK: Policy = [
    0.58, 1.24, 0.05, 0.01, 0.1, 2.10, 0.3, 0.25, 0., 0.65, 0.90, 1.02, 0.10, 0.22, 0.30, 0.45,
    0.38, 0., 0.57, 1.19, 2.10, 2.38, 0.42, -0.16, 0.35, 0.20, 0., 0.58, 0.83, 1.70, 2.13, 0.41,
    0.00, 0.32, 0.23, 0., 0.68, 0.08, 0.20, 0.43, 0.12, 0.28, 0.43, 0.15, 0.,
];
pub const FRONT: Policy = [
    0.50, 0.12, 0.55, 1.15, -0.45, 1.0, 1.25, 0.55, 0., 0.58, 0.14, 1.5, 2.10, -0.62, 1.25, 0.26,
    0.35, 0.20, 0.50, 0.55, 1.86, 2.20, 0.38, 1.1, 0.15, 0.33, 0.34, 0.45, 0.40, 0.96, 1.4, 0.32,
    1.15, 0.32, 0.23, 0.10, 0.68, 0.08, 0.20, 0.43, 0.12, 0.28, 0.43, 0.15, 0.,
];
pub fn goals(p: &Policy, time: f64) -> (usize, [f64; WIDTH]) {
    let mut at = time;
    for (stage, row) in p.chunks_exact(WIDTH).enumerate() {
        if at < row[0] || stage == STAGES - 1 {
            let f = (at / (row[0] * 0.65)).clamp(0., 1.);
            let k = f * f * (3. - 2. * f);
            return (
                stage,
                std::array::from_fn(|j| {
                    if stage == 0 {
                        row[j]
                    } else {
                        let prev = p[(stage - 1) * WIDTH + j];
                        prev + k * (row[j] - prev)
                    }
                }),
            );
        }
        at -= row[0];
    }
    unreachable!()
}
pub fn effort(s: &Sim, p: &Policy, time: f64, side: f64) -> [f64; NJ] {
    let (_, g) = goals(p, time);
    let mut t = [0.; NJ];
    let mut steer = |j: usize, target: f64, k: f64, d: f64| {
        let [lo, hi] = s.model.pairs[j].lim;
        t[j] = k * (target.clamp(lo, hi) - s.q[j]) - d * s.qd[6 + j];
    };
    steer(SPINE, g[1], 340., 28.);
    steer(SPINE + 1, 0., 180., 18.);
    steer(SPINE + 2, 0., 90., 9.);
    steer(NECK, 0.33, 28., 2.5);
    steer(NECK + 1, 0., 12., 1.);
    for (a, l, sign) in [(ARM, RLEG, side), (LARM, LLEG, -side)] {
        steer(a, g[5], 80., 6.);
        steer(a + 1, g[7], 75., 6.);
        steer(a + 2, 0., 20., 1.8);
        steer(a + 3, g[6], 45., 3.);
        steer(l, g[2] + sign * g[8], 490., 29.);
        steer(l + 1, 0.11, 210., 16.);
        steer(l + 2, 0., 90., 6.);
        steer(l + 3, g[3] - sign * g[8] * 0.6, 420., 23.);
        steer(l + 4, g[4], 190., 8.);
        steer(l + 5, 0., 100., 4.);
    }
    t
}

pub const SETTLE: f64 = 1.5;
pub const HOLD: usize = 240;
pub const LIMIT: usize = 1080;
// One learned residual is shared across landing orientations. Pick a
// reference using the chest's gravity vector after impact, never the trial ID.
#[derive(Clone)]
pub struct Recovery {
    pub weights: Policy,
    pub(super) policy: Policy,
    pub(super) side: f64,
    pub ticks: usize,
    pub extension: bool,
    pub held: usize,
    pub standing: bool,
    pub resting_seated: bool,
    pub finished: bool,
    pub front: bool,
}
impl Recovery {
    pub fn new(weights: Policy) -> Self {
        Self {
            weights,
            policy: BACK,
            side: 1.,
            ticks: 0,
            extension: false,
            held: 0,
            standing: false,
            resting_seated: false,
            finished: false,
            front: false,
        }
    }
    pub fn active(&self) -> bool {
        self.ticks > 0 && !self.standing && (!self.finished || self.resting_seated)
    }
    pub fn effort(&self, s: &Sim) -> [f64; NJ] {
        let time = (self.ticks - 1) as f64 * DT;
        // Keep the knees flexed until the feet are close enough to support
        // extension. Straightening from a long sit throws the head backwards.
        let extend_at: f64 = self
            .policy
            .chunks_exact(WIDTH)
            .take(STAGES - 1)
            .map(|row| row[0])
            .sum();
        let mut t = effort(
            s,
            &self.policy,
            if self.extension {
                time
            } else {
                time.min(extend_at)
            },
            self.side,
        );
        // Keep the light protective tone at joints outside the get-up synergies.
        let guard = s.protect(s.tumble.as_ref().unwrap());
        let weight = (time / 0.08).min(1.);
        for j in 0..NJ {
            if (ARM + 4..LARM).contains(&j) || (LARM + 4..RLEG).contains(&j) || j >= BJ {
                t[j] = guard[j]
            } else {
                t[j] = guard[j] + weight * (t[j] - guard[j]);
            }
        }
        t
    }
}
pub struct Support {
    pub hip: f64,
    pub height: f64,
    pub up: f64,
    pub feet: [f64; 2],
    pub speed: f64,
    pub other: f64,
    pub offset: f64,
}
impl Support {
    pub fn read(s: &Sim) -> Self {
        let c = s.kin.com;
        let h = s.surface(c[0]).0;
        let feet = [s.push(RFOOT, GROUND), s.push(LFOOT, GROUND)];
        let other = s
            .contacts
            .iter()
            .filter(|c| c.b == GROUND && c.a != RFOOT && c.a != LFOOT)
            .map(|c| c.lam[0] / DT)
            .sum();
        let mid = s.mid_feet();
        Self {
            hip: s.x[1] - h,
            height: c[1] - h,
            up: s.kin.r[CHEST][1][1],
            feet,
            speed: super::math::len(s.kin.vcom),
            other,
            offset: (c[0] - mid[0]).hypot(c[2] - mid[2]),
        }
    }
    pub fn stable(&self) -> bool {
        self.hip > 0.80
            && self.height > 0.86
            && self.up > 0.93
            && self.speed < 0.27
            && self.offset < 0.18
            && self.other < 10.
            && self.feet.iter().all(|f| *f > 40.)
    }
    fn ready(&self) -> bool {
        self.hip > 0.60
            && self.height > 0.66
            && self.up > 0.62
            && self.offset < 0.22
            && self.speed < 1.65
            && self.feet[0] + self.feet[1] > 220.
            && self.other < 35.
    }
}
impl Sim {
    /// Own a tick only after the protective reflex has had time to absorb the fall.
    /// Returning to balance changes motor state only. No velocity or pose writes.
    pub fn recover_tick(&mut self) -> bool {
        if !self.begin_recovery() {
            return false;
        }
        let tone = super::dance::upright(self, super::walk::HANG);
        self.step(&[0.; NM], &tone);
        self.finish_recovery();
        true
    }
    pub fn begin_recovery(&mut self) -> bool {
        let Some(r) = self.motor.recovery.as_deref() else {
            return false;
        };
        // A later, independent fall gets a fresh attempt. Never clear a
        // failed one on the same floor contact and loop indefinitely.
        if r.finished && r.standing && r.held >= HOLD && self.tumble.is_some() {
            let weights = r.weights;
            self.motor.recovery = Some(Box::new(Recovery::new(weights)));
            return false;
        }
        if r.finished
            || (!r.standing && !r.active() && !self.tumble.is_some_and(|f| f.down >= SETTLE))
        {
            return false;
        }
        let before = Support::read(self);
        let r = self.motor.recovery.as_deref_mut().unwrap();
        if r.ticks == 0 {
            r.front = self.kin.r[CHEST][1][0] < 0.;
            r.side = if self.kin.r[CHEST][1][2] < 0. {
                -1.
            } else {
                1.
            };
            let base = if r.front { FRONT } else { BACK };
            r.policy = std::array::from_fn(|i| {
                // Prepare the hands just behind the hips, then support the
                // seated trunk. The fixed-socket residual drove the shoulder
                // past its extension stop (see riseTarget in WGSL).
                let arm = matches!((i / WIDTH, i % WIDTH), (2, 5..=7) | (3, 5 | 7));
                if !r.front && arm {
                    base[i]
                } else if i % WIDTH == 0 {
                    (base[i] + r.weights[i]).clamp(0.20, 0.93)
                } else {
                    base[i] + r.weights[i]
                }
            });
        }
        if before.hip > 0.19
            && before.offset < 0.32
            && before.feet[0] + before.feet[1] > 180.
            && before.up > 0.35
        {
            r.extension = true;
        }
        r.ticks += 1;
        if !r.standing && before.ready() {
            self.tumble = None;
            self.stepper = Some(Stepper::new(STEP));
            r.standing = true;
        }
        true
    }
    pub fn finish_recovery(&mut self) {
        let after = Support::read(self);
        let fell = self.tumble.is_none() && self.fallen();
        if fell {
            self.drop();
        }
        let r = self.motor.recovery.as_deref_mut().unwrap();
        if r.standing && after.stable() && !fell {
            r.held += 1
        } else {
            r.held = 0
        }
        if r.held >= HOLD || fell || r.ticks >= LIMIT {
            r.finished = true;
            r.resting_seated = !r.standing
                && after.up > 0.7
                && after.height > 0.24
                && after.speed < 0.4
                && after.feet[0] + after.feet[1] > 40.;
            if !r.standing && !fell && after.ready() {
                self.tumble = None;
                self.stepper = Some(Stepper::new(STEP));
            }
        }
    }
}
