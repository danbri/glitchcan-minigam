//! How far each joint is from its resting posture, and the ache of each limb. Sources and choices: docs/people-body/rummage-ana.md, "Comfort".
use super::{body::*, human::*};
/// Resting posture of a person who stands with the arms down (deg). R: the posture with the lowest score in RULA (McAtamney and Corlett 1993,
/// doi 10.1016/0003-6870(93)90080-S, as I know it, not opened again): wrist straight, forearm in the middle of its turn, trunk upright, upper arm near vertical.
/// *: my choice (elbow and fingers a little bent, arm a little out).
pub const REST: [f64; NJ] = [0.0, 0.0, 0.0, /* arm: R, *, * */ 0.0, 8.0, 0.0, /* elbow * */ 20.0, /* forearm turn, wrist: R */ 0.0, 0.0, 0.0, /* fingers * */ 20.0, 20.0, 20.0, 0.0, 8.0, 0.0, 20.0, 0.0, 0.0, 0.0, 3.0, 0.0, 0.0, 0.0, 0.0, 0.0, 3.0, 0.0, 0.0, 0.0, 0.0];
/// Joints of the right hand with the strictest limit: forearm turn, wrist bend, wrist to the side.
pub const WRIST: [usize; 3] = [ARM + 4, ARM + 5, ARM + 6];
/// Weight of each joint in the cost: forearm turn and wrist 3, other joints of arms, trunk and neck 1, fingers and legs 0 (a grip bends the fingers; the reflex moves the legs).
pub fn weight(j: usize) -> f64 { if WRIST.contains(&j) { 3.0 } else if (HAND..HAND + 3).contains(&j) || (RLEG..LLEG + 6).contains(&j) { 0.0 } else { 1.0 } }
/// Distance from rest: 0 at rest, -1 and 1 at the ends of the range.
pub fn away(m: &Model, q: &[f64; NJ]) -> [f64; NJ] { let mut o = [0.0; NJ]; for j in 0..NJ { let (lo, hi) = range(m, q, j); let r = (REST[j] / 57.29578).clamp(lo, hi); let d = q[j] - r; o[j] = d / (if d < 0.0 { r - lo } else { hi - r }).max(0.05); }
    for a in [ARM, LARM] { let p = m.shoulder.past([q[a], q[a + 1], q[a + 2]]); let half = (-0.5 * (p[1] + p[2])).max(0.1); let t = 1.0 + p[1].max(p[2]) / half; o[a + 2] = if p[2] > p[1] { t } else { -t }; let e = 1.0 + p[0] / 0.35; if e > o[a].abs() { o[a] = if o[a] < 0.0 { -e } else { e }; } } o }
/// Discomfort: small in the middle of the range, steep in the outer half. 0 at rest, 0.03 at 50 %, 0.42 at 80 %, 1.1 at the end. Shape: my choice. (A first shape began at 70 %; it cost
/// almost nothing at 80 %, where she kept her wrist, and changed nothing in an hour of practice.)
pub fn strain(d: f64) -> f64 { let d = d.abs().min(1.2); let e = ((d - 0.5) / 0.5).max(0.0); 0.1 * d * d + e * e }
/// Effort as the body feels it: activation against the capacity that is left, squared, mean over all muscles. The same force is more effort for a tired muscle.
pub fn effort(act: &[f64; NM], tired: &[f64; NM]) -> f64 { (0..NM).map(|m| (act[m] / (1.0 - tired[m]).max(0.05)).min(1.5).powi(2)).sum::<f64>() / NM as f64 }
/// Right arm, left arm, trunk and neck, right leg, left leg.
pub fn limb(j: usize) -> usize { if (ARM..LARM).contains(&j) { 0 } else if (LARM..RLEG).contains(&j) { 1 } else if (RLEG..LLEG).contains(&j) { 3 } else if (LLEG..NECK).contains(&j) { 4 } else { 2 } }
/// The ache of a limb rises to its worst discomfort in about 4 s and goes in about 2 s. My choice.
pub fn ache(a: &mut [f64; 5], d: &[f64; NJ], dt: f64) { let mut w = [0.0f64; 5]; for j in 0..NJ { if !(HAND..HAND + 3).contains(&j) { let k = limb(j); w[k] = w[k].max(strain(d[j])); } } for k in 0..5 { a[k] += (w[k] - a[k]) * dt / if w[k] > a[k] { 4.0 } else { 2.0 }; } }
