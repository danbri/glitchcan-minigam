// Training judge only. Read the physical joints, never the three virtual
// closing drives that the original policy uses as a control interface.
use rummage::d3::{
    hand::HANDS,
    human::range,
    math::{len, sub},
    task::Env,
};
use std::sync::OnceLock;

pub fn weight() -> f64 {
    static VALUE: OnceLock<f64> = OnceLock::new();
    *VALUE.get_or_init(|| {
        let v = std::env::var("HAND_COST").map_or(0., |s| s.parse::<f64>().unwrap());
        assert!(v.is_finite() && v >= 0.);
        v
    })
}

fn excess(x: f64, slack: f64, width: f64) -> f64 {
    ((x - slack) / width).clamp(0., 1.).powi(2)
}

// Soft priors for this model, not additional anatomical limits. Allow
// a bent knuckle with straight fingers and a normal fully closed fist.
fn hook(mcp: f64, pip: f64, dip: f64, free: f64) -> f64 {
    let curl = (pip + dip) * 0.5;
    free * (excess(curl - mcp, 35., 35.) + excess(mcp - pip, 38., 37.))
        + excess(dip - pip, 15., 30.)
}

pub fn cost(env: &Env, previous: &[f64; 2*rummage::d3::hand::TENDONS_PER_HAND]) -> f64 {
    let s = &env.sim;
    if env.fell || !s.finite() {
        return 0.;
    }
    // Allow pre-shaping before touch. The idle hand is not reaching for the core.
    let reach = len(sub(s.grip(), s.objs[0].x)) * s.model.dim.len;
    let free = if env.gripped() {
        0.
    } else {
        ((reach - 0.06) / 0.10).clamp(0., 1.)
    };
    let deg = |j: usize| s.q[j].to_degrees();
    let mut price = 0.;
    for (side, h) in HANDS.iter().enumerate() {
        let idle = if side == 0 { free } else { 1. };
        // Coupled wrist stops depend on the other axes at this instant.
        for j in [h.bend, h.side] {
            let (lo, hi) = range(&s.model, &s.q, j);
            let limit = if s.q[j] < 0. { -lo } else { hi };
            price += 0.008 * excess(s.q[j].abs() / limit.max(0.01), 0.72, 0.28);
        }
        for i in 0..4 {
            let (m, p, d) = (deg(h.mcp[i]), deg(h.pip[i]), deg(h.dip[i]));
            price += 0.004 * hook(m, p, d, idle);
            price += 0.003 * idle * excess((m + p + d) / 3., 43., 32.);
        }
        price += 0.005 * excess(-deg(h.tip), 8., 14.);
        // Avoid large simultaneous changes in tendon drive. No reward for
        // moving slowly. A fast coordinated reach can score full credit.
        let width = rummage::d3::hand::TENDONS_PER_HAND;
        let a = width * side;
        let delta = (a..a + width)
            .map(|i| (s.tendon.act[i] - previous[i]).powi(2))
            .sum::<f64>();
        price += 0.004 * excess((delta / width as f64).sqrt(), 0.065, 0.16);
    }
    // Cap the toll below the per-step payment for keeping a lifted core.
    price.min(0.025)
}

// A second experimental condition. The policy sees ordinary tactile input.
// Only the judge knows where the core is. Leave legitimate opposition alone.
pub fn empty_pressure(env: &Env) -> f64 {
    let s = &env.sim;
    if env.fell || !s.finite() || env.gripped() {
        return 0.;
    }
    let distance = len(sub(s.kin.p[HANDS[0].palm], s.objs[0].x)) * s.model.dim.len;
    pressure_price(distance, s.right_self_force())
}

fn pressure_price(distance: f64, force: f64) -> f64 {
    0.04 * excess(distance, 0.18, 0.06) * excess(force, 8., 20.)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn pressure_is_free_in_reach_or_at_low_load() {
        assert_eq!(pressure_price(0.14, 40.), 0.);
        assert_eq!(pressure_price(0.70, 5.), 0.);
        assert!(pressure_price(0.30, 20.) > 0.);
        assert_eq!(pressure_price(0.65, 40.), 0.04);
    }
    #[test]
    fn judge_allows_a_fist_and_releases_the_hook_cost_at_contact() {
        assert_eq!(hook(78., 98., 56., 1.), 0.);
        assert_eq!(hook(26., 32., 14., 1.), 0.);
        assert!(hook(-10., 80., 45., 1.) > 0.);
        assert_eq!(hook(-10., 80., 45., 0.), 0.);
        assert!(hook(60., 20., 55., 0.) > 0.);
    }
}
