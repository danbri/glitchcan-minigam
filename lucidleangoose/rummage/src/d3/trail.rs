//! Walk, build speed, then recover on the same terrain and muscle state.
use super::{body::*, dance::upright, step::Phase, terrain::Terrain, walk::*, world::*};
pub const ACCEL: usize = 720;
pub const FAST: usize = 960;
pub const BRAKE: usize = 2160;
pub const END: usize = 2640;
pub const DIM: usize = 14;
pub type Gains = [f64; DIM];
// Step length, interval, fore bias, lift, width, capture gain, weight transfer,
// swing bias, stance extension, arm opposition, lateral steering, turn feedback,
// urgency of load transfer and ankle push-off.
pub const START_GAINS: Gains = [
    0.137, 0.45, 0.057, 0.062, 0.141, 2.3, 0.012, -0.018, 14., 0.45, -0.5, 0.25, 0., 0.,
];
pub const BURST: usize = 700;
pub const COAST: usize = BURST + 300;
pub const FINISH: usize = COAST + 600;
pub struct Sprint {
    pub run: [f64; 24],
    pub brake: [f64; 24],
}
impl Sprint {
    // Learned changes shared between the acceleration and braking portions.
    fn command(&self, s: &Sim, p: Gains, extra: usize) -> Stride {
        let elapsed = s.steps - BURST;
        let mut gains = self.run;
        let mix = ((elapsed as f64 - p[0] - extra as f64) / 60.).clamp(0., 1.);
        for (x, b) in gains.iter_mut().zip(self.brake) {
            *x += mix * (b - *x);
        }
        for (j, k) in [0, 1, 2, 4, 5, 8, 13, 14, 15, 16, 17, 22]
            .into_iter()
            .enumerate()
        {
            gains[k] += p[j + 2];
        }
        Stride {
            time: elapsed as f64 * DT,
            gains,
            offset: p[1],
        }
    }
}
#[derive(Clone, Copy)]
pub struct Stride {
    pub time: f64,
    pub gains: [f64; 24],
    pub offset: f64,
}
impl Stride {
    pub fn apply(self, s: &Sim, t: &mut [f64; NJ]) {
        super::drill::Drill::stride(s, self.time, self.gains, self.offset, t);
    }
}
pub struct Trail {
    pub sprint: Option<Sprint>,
    pub gains: Gains,
    walker: Walker,
    walk: Policy,
    pub flights: usize,
    pub steps: [usize; 2],
    last: Option<usize>,
    air: usize,
    pending: usize,
    pub speed: f64,
}
impl Trail {
    pub fn new(s: &mut Sim, walk: Policy, seed: u32) -> Self {
        s.terrain = Some(Box::new(Terrain::new(seed)));
        Self {
            sprint: None,
            gains: START_GAINS,
            walker: Walker::new(walk, 0),
            walk,
            flights: 0,
            steps: [0; 2],
            last: None,
            air: 0,
            pending: 0,
            speed: 0.,
        }
    }
    pub fn tick(&mut self, s: &mut Sim) {
        self.interval(s, 0);
    }
    // Extend the cyclic portion before braking. The ordinary studio interval
    // stays at 300 ticks. The training curriculum adds up to another second.
    pub fn interval(&mut self, s: &mut Sim, extra: usize) {
        let (mut t, command) = self.request(s, extra);
        if let Some(c) = command {
            c.apply(s, &mut t);
        }
        s.step(&[0.; NM], &t);
        self.observe(s, extra);
    }
    pub fn request(&mut self, s: &mut Sim, extra: usize) -> ([f64; NJ], Option<Stride>) {
        let i = s.steps;
        let sprint = self.sprint.is_some();
        let mut t = upright(s, HANG);
        if let Some(burst) = self
            .sprint
            .as_ref()
            .filter(|_| (BURST..COAST + extra + 100).contains(&i))
        {
            return (t, Some(burst.command(s, self.gains, extra)));
        } else if sprint {
            self.walker.request(s, i < BURST);
        } else {
            let ramp = (i.saturating_sub(ACCEL) as f64 / (FAST - ACCEL) as f64).min(1.);
            let u =
                ramp * ramp * (3. - 2. * ramp) * ((BRAKE.saturating_sub(i) as f64 / 120.).min(1.));
            let p = self.gains;
            for (k, j) in [0, 2, 10, 3, 1, 4, 14, 15, 13, 12].into_iter().enumerate() {
                let goal = p[if k >= 8 { k + 2 } else { k }];
                self.walker.policy[j] = self.walk[j] + u * (goal - self.walk[j]);
            }
            if let Some(st) = &mut s.stepper {
                st.pace = u * p[12];
            }
            self.walker.request(s, i < BRAKE);

            if let Some(st) = s.stepper {
                if st.phase == Phase::Swing && st.led {
                    let a = (st.t / st.time).clamp(0., 1.);
                    let drive = u * p[8] * (std::f64::consts::PI * a).sin().powi(2);
                    let leg = [LLEG, RLEG][st.leg];
                    t[leg + 3] -= drive;
                    t[leg + 4] -= u * p[13] * (std::f64::consts::PI * a.powi(2)).sin().powi(2);
                }
            }
            for (b, arm, other) in [(RFOOT, ARM, LFOOT), (LFOOT, LARM, RFOOT)] {
                let opposition = (s.kin.p[other][0] - s.kin.p[b][0]).clamp(-0.4, 0.4);
                t[arm] += u * p[9] * 60. * opposition;
                t[arm + 3] += u * 7.;
            }
        }
        (t, None)
    }
    pub fn observe(&mut self, s: &Sim, extra: usize) {
        let i = s.steps - 1;
        let sprint = self.sprint.is_some();
        let (accel, fast, brake) = if sprint {
            (BURST, BURST, COAST + extra)
        } else {
            (ACCEL, FAST, BRAKE)
        };
        self.speed += 0.02 * (s.kin.vcom[0] - self.speed);
        let f = [s.push(RFOOT, GROUND), s.push(LFOOT, GROUND)];
        if f[0] + f[1] < 1.
            && (0..8).all(|k| {
                let (_, p) = s.sole(k);
                p[1] > s.surface(p[0]).0 + 0.001
            })
        {
            self.air += 1;
        } else {
            if self.air > 0 {
                self.pending = self.air;
            }
            self.air = 0;
            if f[0].max(f[1]) <= 80. {
                return;
            }
            let foot = (f[1] > f[0]) as usize;
            if f[1 - foot] < 10. && self.last != Some(foot) {
                if i < brake {
                    self.steps[(i >= accel) as usize] += 1;
                }
                if (fast..brake).contains(&i)
                    && self.last.is_some()
                    && self.pending >= 5
                    && self.speed > 0.35
                {
                    self.flights += 1;
                }
                self.last = Some(foot);
            }
            self.pending = 0;
        }
    }
}
