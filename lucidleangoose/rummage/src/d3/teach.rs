//! A teacher for lessons only: it shows that steps and a bounce go together with this body and this reflex. It is never on the page. It has NO memory: what it does follows only from what the dancer feels too
//! (her inner beat on circles of one, two and four beats), so one state has one answer. Arms and trunk come from a dancer that has the groove; the teacher gives the bounce, the sway and the wish to step.
//! `teach3` finds the numbers by search. Record: docs/people-body/dance.md
use super::dance::*;
pub const NP: usize = 14;
/// 0 1 2 share of the motion of arms, trunk, legs from the groove; 3 4 sway: size, lead (rad); 5 6 7 knees: mean, size, lead; 8 lead of the wish to step (rad of two beats); 9 10 landing forward, outward; 11 share of her own sway and knees; 12 13 push of the legs on the beat: size, lead
pub const START: [f64; NP] = [0.7, 0.5, 0.2, 0.7, 1.2, 0.9, 0.7, 0.6, 1.6, 0.35, 0.15, 0.0, 1.0, 1.0];
pub const SPREAD: [f64; NP] = [0.3, 0.3, 0.2, 0.4, 0.8, 0.4, 0.4, 0.8, 1.2, 0.1, 0.08, 0.1, 0.7, 1.5];
/// `y`: outputs of the groove; `feel`: the first six numbers of the inner beat (Pulse::feel). They are small when she is not sure of a beat, so without music there is no step.
pub fn show(p: &[f64; NP], y: &[f32], feel: &[f32]) -> [f32; NDO] { let mut a = [0f32; NDO]; a[..33].copy_from_slice(&y[..33]); let s = libm::hypot(feel[0] as f64, feel[1] as f64); let on = ((s - 0.25) / 0.15).clamp(0.0, 1.0) / s.max(0.1); /* sure enough: full size */ let at = |i: usize, lead: f64| on * (feel[i] as f64 * libm::cos(lead) - feel[i + 1] as f64 * libm::sin(lead));
    for (i, &j) in PAIRS.iter().enumerate() { a[i] *= p[if j < 3 || j > 28 { 1 } else if j < 17 { 0 } else { 2 }] as f32; } let own = p[11]; for (i, &j) in PAIRS.iter().enumerate() { for l in [super::body::RLEG, super::body::LLEG] { let k = match j.wrapping_sub(l) { 0 => 0.6, 3 => 1.5, 4 => 0.6, _ => 0.0 }; a[i] += (k * p[12] * at(0, p[13])) as f32; } }
    a[31] = (own * y[31] as f64 + p[3] * at(4, p[4])) as f32; let sure = on * s; a[32] = (own * y[32] as f64 + p[5] * sure + p[6] * at(0, p[7])) as f32;
    // The V-step on a count of eight: right forward and out, left forward and out, right back, left back. The reflex takes the foot with less load; the sway brings the weight over the other one.
    let turn = std::f64::consts::TAU; let c = (libm::atan2(feel[16] as f64, feel[15] as f64) + 0.25 * p[8]) / turn; let c = 4.0 * (c - libm::floor(c)); let k = c as usize % 4;
    a[33] = if on * s > 0.5 && c - libm::floor(c) < 0.18 { 1.0 } else { -0.6 }; a[34] = [p[9], 0.0, -p[9], 0.0][k] as f32; a[35] = [p[10], 2.0 * p[10], p[10], 0.0][k] as f32; a }
