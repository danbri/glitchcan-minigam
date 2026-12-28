//! Scoring only. Core identity and location never enter the digit network.
use super::*;
use rummage::d3::{
    hand::finger_or_thumb,
    world::{DT, G},
};

#[derive(Default)]
pub(super) struct Lift {
    // Counts consecutive opposed frames, including frames below the rim.
    streak: usize,
    acquired: bool,
    won: bool,
    broken: bool,
    above: usize,
}

/// Resultants by pad group. Saturate near a useful opposing load, so a
/// harder squeeze by itself has no advantage. One sided contact scores zero.
fn support(n: [V3; 2], weight: f64) -> f64 {
    let a = len(n[0]);
    let b = len(n[1]);
    if a.min(b) < 1e-6 {
        return 0.;
    }
    let opposition = (-dot(n[0], n[1]) / (a * b)).clamp(0., 1.);
    let balance = 2. * a.min(b) / (a + b);
    opposition * balance * (a.min(b) / (2. * weight)).min(1.)
}

pub(super) fn local(e: &Env) -> V3 {
    let s = &e.sim;
    tmv(&s.kin.r[PALM], sub(s.objs[0].x, s.kin.p[PALM]))
}

impl Lift {
    // Exactly the app's first win followed by 90 more opposed frames.
    // A later re-grasp earns ordinary skill credit but cannot undo a drop.
    fn retention(&mut self, won: bool, above: bool) -> bool {
        if self.won {
            self.broken |= !above;
            self.above += 1;
        } else if won {
            self.won = true;
        }
        self.above == 90 && !self.broken
    }

    pub(super) fn score(
        &mut self,
        e: &Env,
        old: V3,
        was: bool,
        grip: bool,
        c: &mut Counts,
        source: usize,
    ) -> (f64, bool) {
        let s = &e.sim;
        let mut n = [[0.; 3]; 2];
        for hit in &s.contacts {
            if hit.b == CORE {
                if let Some(i) = finger_or_thumb(hit.a) {
                    n[i] = add(n[i], mul(hit.n, hit.lam[0].max(0.) / DT));
                }
            }
        }
        let mut r = 0.;
        let height = s.objs[0].x[1] - s.case.rim;
        let held = self.retention(e.won, grip && height >= 0.);
        if grip {
            self.streak += 1;
            if self.streak == 4 && !self.acquired {
                self.acquired = true;
                c.acquired[source] += 1;
                // A grip present at episode start is not an acquisition.
                if source != HELD && source != PRE_SLIP {
                    r += 0.20;
                }
            }
            let load = support(n, s.objs[0].m * G);
            let slip = if was { len(sub(local(e), old)) } else { 0. };
            // Keep pressure balanced during acceleration. Let the fruit roll
            // slightly in the palm. A 10 mm slip in one control tick is large.
            let steady = 1. / (1. + (slip / 0.010).powi(2));
            let lift = ((height + 0.12) / 0.18).clamp(0., 1.);
            r += 0.025 + 0.05 * load * steady + lift * (0.055 + 0.08 * steady);
        } else {
            if was {
                r -= if self.won { 0.55 } else { 0.055 };
            }
            self.streak = 0;
        }
        if held {
            r += 2.;
            c.strict[source] += 1;
        }
        // Do not allow proximity to excuse squeezing the empty palm.
        if !grip {
            r -= 0.018 * over(s.right_self_force(), 12.);
        }
        let bend = s.q[HANDS[0].bend].to_degrees().abs();
        r -= 0.012 * ((bend - 35.) / 20.).clamp(0., 1.).powi(2);
        (r, held)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn pressure_needs_two_opposing_groups() {
        let a = [1., 0., 0.];
        assert_eq!(support([a, [0.; 3]], 0.45), 0.);
        assert_eq!(support([a, a], 0.45), 0.);
        assert_eq!(support([a, mul(a, -1.)], 0.45), 1.);
        assert_eq!(support([mul(a, 40.), mul(a, -40.)], 0.45), 1.);
        assert!(support([a, mul(a, -4.)], 0.45) < 1.);
    }
    #[test]
    fn require_first_lift_and_continuity() {
        for missed in [None, Some(1), Some(90)] {
            let mut state = Lift::default();
            for _ in 0..120 {
                assert!(!state.retention(false, true));
            }
            assert!(!state.retention(true, true));
            for i in 1..=180 {
                assert_eq!(
                    state.retention(true, Some(i) != missed),
                    i == 90 && missed.is_none()
                );
            }
        }
    }
}
