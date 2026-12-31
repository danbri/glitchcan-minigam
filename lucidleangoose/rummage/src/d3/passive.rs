//! Aggregate elastic resistance from discs, capsules and lengthening soft
//! tissue. These are estimates in reference N m/rad, not measured anatomy.
//! The end stops and multi-axis constraints are separate. Keep the ranges
//! fixed in this potential so changing an adjacent angle cannot do work.
use super::body::*;

pub const BAND: usize = 8412;
const _: () = assert!(7920 + 6 * NJ <= BAND && BAND + NJ <= 8500);

// Neutral slope, additional recruitment of passive fibres, rest angle
// in degrees. Shared bilateral rows are indexed in anatomical coordinates.
pub fn profile(j: usize) -> [f64; 3] {
    match j {
        SPINE => [6., 22., 0.],
        1 => [7., 20., 0.],
        2 => [5., 14., 0.],
        ARM..=6 | LARM..=16 => [
            [0.28, 1.6, 0.],
            [0.32, 1.9, 8.],
            [0.30, 1.4, 0.],
            [0.22, 1.1, 20.],
        ][(j - ARM) % 10],
        // Leave the hip slightly flexed at passive rest. Too much tension
        // halfway through flexion opposed the loaded single-leg swing.
        RLEG..=28 => [
            [1.2, 5., 8.],
            [2., 7., 3.],
            [1.2, 4., 0.],
            [0.55, 2.8, 6.],
            [2., 10., 0.],
            [1., 4., 0.],
        ][(j - RLEG) % 6],
        NECK => [0.65, 2.1, 0.],
        30 => [0.35, 1.2, 0.],
        NECK_SIDE => [0.55, 1.8, 0.],
        _ => [0.; 3], // no duplicate spring on wrist, digits or scapula
    }
}

// Restoring moment and upper bound on the slope of -moment. The slope
// multiplier u(u+3)/(1+u)^2 peaks at u=3. Using the bound in the implicit
// solve keeps the spring passive across neutral and in fast impacts.
pub fn spring(j: usize, q: f64, limits: [f64; 2]) -> (f64, f64) {
    let [k, c, rest] = profile(j);
    let r = rest.to_radians();
    let x = q - r;
    let b = (0.5 * (limits[usize::from(x > 0.)] - r).abs()).max(0.05);
    (-x * (k + c * x * x / (b * b + x * x)), k + 1.125 * c)
}

pub fn energy(j: usize, q: f64, limits: [f64; 2]) -> f64 {
    let [k, c, rest] = profile(j);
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
        for j in 0..=NECK_SIDE {
            let [k, _, rest] = profile(j);
            if k == 0. {
                continue;
            }
            let bounds = [-0.4, 1.2];
            let r = rest.to_radians();
            assert_eq!(spring(j, r, bounds).0, 0.);
            for i in -24..=24 {
                let q = r + 0.05 * i as f64;
                let (torque, slope) = spring(j, q, bounds);
                let e = |z| energy(j, z, bounds);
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
        for k in 0..4 {
            assert_eq!(profile(ARM + k), profile(LARM + k));
        }
        for k in 0..6 {
            assert_eq!(profile(RLEG + k), profile(LLEG + k));
        }
    }
}
