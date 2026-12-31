//! Aggregate elastic resistance from discs, capsules and lengthening soft
//! tissue. These are estimates in reference N m/rad, not measured anatomy.
//! The end stops and multi-axis constraints are separate. Keep the ranges
//! fixed in this potential so changing an adjacent angle cannot do work.
use super::body::*;

pub const BAND: usize = 8412;
const _: () = assert!(7920 + 6 * NJ <= BAND && BAND + NJ <= 8500);

// Neutral slope, additional recruitment of passive fibres, rest angle
// in degrees. Shared bilateral rows are indexed in anatomical coordinates.
// All axes share one energy law. The anatomical parameters are estimates.
// Softness scales the existing hand material, never voluntary strength.
pub fn profile(j: usize, softness: f64) -> [f64; 3] {
    use super::hand::{soft, CUP_K, HANDS, HOME};
    match j {
        SPINE => [12., 95., 0.],
        1 => [7., 40., 0.],
        2 => [5., 26., 0.],
        ARM..=6 | LARM..=16 => [
            [0.35, 3.2, 0.],
            [0.40, 3.8, 8.],
            [0.35, 2.8, 0.],
            [0.25, 2.2, 20.],
        ][(j - ARM) % 10],
        RLEG..=28 => [
            [1.5, 10., 8.],
            [2., 12., 3.],
            [1.5, 8., 0.],
            [0.65, 4., 6.],
            [2.5, 15., 0.],
            [1., 6., 0.],
        ][(j - RLEG) % 6],
        NECK => [1., 4.2, 0.],
        30 => [0.5, 2.4, 0.],
        NECK_SIDE => [0.8, 3.6, 0.],
        _ if j == ELEVATE || j == ELEVATE + 1 => [3., 12., 0.],
        _ if j == UPWARD || j == UPWARD + 1 => [1.5, 6., 0.],
        _ => {
            // Preserve the resting cascade, including wrist extension,
            // both thumb saddles and carpal cupping. Keep webbing, volar
            // plates and spanning tendons separate from this potential.
            for h in &HANDS {
                for (n, id) in h.all().into_iter().enumerate().chain([(1, h.midcarpal)]) {
                    if id == j {
                        let k = softness * soft(n);
                        return [k, k, HOME[n]];
                    }
                }
                for (id, stiffness) in h.cup.into_iter().zip(CUP_K) {
                    if id == j {
                        let k = softness * stiffness;
                        return [k, k, 0.];
                    }
                }
            }
            panic!("missing passive joint profile {j}")
        }
    }
}

// Restoring moment and upper bound on the slope of -moment. The slope
// multiplier u(u+3)/(1+u)^2 peaks at u=3. Using the bound in the implicit
// solve keeps the spring passive across neutral and in fast impacts.
pub fn spring(j: usize, q: f64, limits: [f64; 2], softness: f64) -> (f64, f64) {
    let [k, c, rest] = profile(j, softness);
    let r = rest.to_radians();
    let x = q - r;
    let b = (0.5 * (limits[usize::from(x > 0.)] - r).abs()).max(0.05);
    (-x * (k + c * x * x / (b * b + x * x)), k + 1.125 * c)
}

pub fn energy(j: usize, q: f64, limits: [f64; 2], softness: f64) -> f64 {
    let [k, c, rest] = profile(j, softness);
    let r = rest.to_radians();
    let x = q - r;
    let b = (0.5 * (limits[usize::from(x > 0.)] - r).abs()).max(0.05);
    0.5 * (k * x * x + c * (x * x - b * b * (x * x / (b * b)).ln_1p()))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn passive_midrange_returns_only_stored_work() {
        for j in 0..NJ {
            let softness = 1.;
            let [k, _, rest] = profile(j, softness);
            assert!(k > 0.);
            let r = rest.to_radians();
            let bounds = [r - 0.4, r + 1.2];
            assert_eq!(spring(j, r, bounds, softness).0, 0.);
            for i in -24..=24 {
                let q = r + 0.05 * i as f64;
                let (torque, slope) = spring(j, q, bounds, softness);
                let e = |z| energy(j, z, bounds, softness);
                assert!(e(q) >= 0. && torque * (q - r) <= 0.);
                let h = 1e-6;
                assert!(((e(q + h) - e(q - h)) / (2. * h) + torque).abs() < 1e-7);
                for dx in [-0.4, -0.08, 0.01, 0.12, 0.4] {
                    let work = (torque - slope * dx) * dx;
                    assert!(work + e(q + dx) - e(q) <= 1e-10);
                }
            }
        }
    }
    #[test]
    fn paired_limbs_share_the_same_elasticity() {
        use super::super::hand::HANDS;
        let axes = |h: super::super::hand::Hand| h.all().into_iter().chain([h.midcarpal]).chain(h.cup);
        for (a, b) in axes(HANDS[0]).zip(axes(HANDS[1])) {
            assert_eq!(profile(a, 1.), profile(b, 1.));
        }
        for j in [ELEVATE, UPWARD] {
            assert_eq!(profile(j, 1.), profile(j + 1, 1.));
        }
        for k in 0..4 {
            assert_eq!(profile(ARM + k, 1.), profile(LARM + k, 1.));
        }
        for k in 0..6 {
            assert_eq!(profile(RLEG + k, 1.), profile(LLEG + k, 1.));
        }
    }
}
