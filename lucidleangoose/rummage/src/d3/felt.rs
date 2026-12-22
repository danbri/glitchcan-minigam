//! Tiredness of one muscle. The full inner body sense is on the branch wip/rummage-balance, in the file with the same name; these functions are taken from there without change.
use super::body::*;
/// Fatigue and recovery rate (1/s) and how much faster it recovers at rest, for pair j. Frey-Law, Looft, Heitsman 2012, table 1 (F, R); Looft 2018 (rest: 15, hand 30).
/// Hip, neck and the forearm turn have no value there: hip and neck take the general one, the forearm turn takes the hand.
pub fn rates(j: usize) -> [f64; 3] { let hand = [0.00980, 0.00064, 30.0]; let shoulder = [0.01820, 0.00168, 15.0]; let elbow = [0.00912, 0.00094, 15.0]; let leg = |k: usize| match k { 3 => [0.01500, 0.00149, 15.0], 4 | 5 => [0.00589, 0.00058, 15.0], _ => [0.00970, 0.00091, 15.0] };
    if j < SPINE + 3 { [0.00755, 0.00075, 15.0] } else if (ARM..ARM + 3).contains(&j) || (LARM..LARM + 3).contains(&j) { shoulder } else if j == ARM + 3 || j == LARM + 3 { elbow } else if (ARM + 4..LARM).contains(&j) { hand } else if (RLEG..RLEG + 6).contains(&j) { leg(j - RLEG) } else if (LLEG..LLEG + 6).contains(&j) { leg(j - LLEG) } else { [0.00970, 0.00091, 15.0] } }
/// One muscle: tired share after dt seconds at activation `act`, with `r` = [F, R, rest] as `rates` gives. dMF/dt = F MA - R MF. After it, activation must stay under 1 - tired.
pub fn fatigue(tired: f64, act: f64, r: [f64; 3], dt: f64) -> f64 { let k = if act < 0.05 { r[1] * r[2] } else { r[1] }; (tired + dt * (r[0] * act - k * tired)).clamp(0.0, 0.95) }
/// One muscle: force that is left, as a share of the fresh force at usual strength.
pub fn capacity(tired: f64, strength: f64) -> f64 { strength * (1.0 - tired) }
