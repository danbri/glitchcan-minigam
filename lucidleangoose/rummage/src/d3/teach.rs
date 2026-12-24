//! A teacher for lessons only: it shows that steps and a bounce go together with this body and this reflex. It is never on the page. It has NO memory: what it does follows only from what the dancer feels too
//! (her inner beat on circles of one, two and four beats), so one state has one answer. Arms and trunk come from a dancer that has the groove; the teacher gives the bounce, the sway and the wish to step.
//! `teach3` finds the numbers by search. Record: docs/people-body/dance.md
use super::dance::*;
pub const NP: usize = 14;
/// 0 1 2 share of the motion of arms, trunk, legs from the groove; 3 4 shift of the weight before a step: size, the part of two beats at which it begins; 5 6 7 knees: mean, size, lead; 8 lead of the wish to step (rad of two beats); 9 10 length of the steps forward, outward; 11 share of her own sway and knees; 12 push of the legs on the beat; 13 more lead at a faster beat (rad for each beat a second), because the body needs the same time at each tempo
pub const START: [f64; NP] = [0.8, 0.6, 0.0, 0.3, 0.35, 0.9, 1.1, 5.3, 0.0, 1.0, 1.0, 0.2, 0.0, 0.0];
pub const SPREAD: [f64; NP] = [0.3, 0.3, 0.1, 0.2, 0.15, 0.3, 0.3, 0.3, 1.0, 0.2, 0.2, 0.1, 0.15, 1.5];
/// Figures of four steps, one on each second beat: foot (0 right, 1 left), forward, outward (m against the other foot), turn (rad, positive to her left).
pub const FIGURES: [(&str, [[f64; 4]; 4]); 5] = [
    ("rock step", [[0.0, 0.12, 0.0, 0.0], [1.0, -0.12, 0.0, 0.0], [0.0, 0.0, 0.0, 0.0], [1.0, 0.0, 0.0, 0.0]]),
    ("step touch", [[0.0, 0.0, 0.10, 0.0], [1.0, 0.0, -0.05, 0.0], [1.0, 0.0, 0.10, 0.0], [0.0, 0.0, -0.05, 0.0]]),
    ("V-step", [[0.0, 0.10, 0.03, 0.0], [1.0, 0.0, 0.06, 0.0], [0.0, -0.10, 0.0, 0.0], [1.0, 0.0, 0.0, 0.0]]),
    ("turn and back", [[0.0, 0.0, 0.02, -0.35], [1.0, 0.0, 0.02, -0.35], [0.0, 0.0, 0.02, 0.35], [1.0, 0.0, 0.02, 0.35]]),
    ("march", [[0.0, 0.0, 0.0, 0.0], [1.0, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.0], [1.0, 0.0, 0.0, 0.0]])];
/// The figure follows from what she feels: the style (its kind), and a march when the music is quiet. FIGURE=<n> holds one, for tests.
pub fn figure(d: &Dancer, feel: &[f32]) -> usize { static F: std::sync::OnceLock<Option<usize>> = std::sync::OnceLock::new(); if let Some(n) = F.get_or_init(|| std::env::var("FIGURE").ok().map(|x| x.parse().unwrap())) { return *n; } if feel[10] < -0.5 { 4 } else { kind(&d.style) } }
fn slope() -> f64 { static P: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *P.get_or_init(|| std::env::var("SLOPE").map_or(1.4, |x| x.parse().unwrap())) }
/// Pull of the arms: shoulder and elbow, turn of the upper arm, forearm and wrist, damping (s); and how sure of the beat she must be to begin. ARMG=<five numbers> for tests.
fn gains() -> [f64; 5] { static G: std::sync::OnceLock<[f64; 5]> = std::sync::OnceLock::new(); *G.get_or_init(|| std::env::var("ARMG").map_or([1.5, 0.6, 0.2, 0.05, 0.35], /* a damping of 0.12 s made the arms tremble: the muscles answer one step late */ |x| x.split(',').map(|x| x.parse().unwrap()).collect::<Vec<f64>>().try_into().unwrap())) }
/// Turn of the chest against the hips (rad) and the pull toward it. TWIST=<two numbers> for tests.
fn twist() -> [f64; 2] { static T: std::sync::OnceLock<[f64; 2]> = std::sync::OnceLock::new(); *T.get_or_init(|| std::env::var("TWIST").map_or([0.0, 0.0], |x| { let (a, b) = x.split_once(',').unwrap(); [a.parse().unwrap(), b.parse().unwrap()] })) }
/// LOOSE=<m>: the pull of the steps toward the middle begins this far from it. At 0 it took most of the closing step of the step touch away.
fn loose() -> f64 { static W: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *W.get_or_init(|| std::env::var("LOOSE").map_or(0.0, |x| x.parse().unwrap())) }
/// ROCK=<m>: in the low groove the right foot goes back this far behind the left one, and not only beside it. Before, only every second step of this figure travelled, and its wish was at the limit of 14 cm.
fn rock() -> f64 { static W: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *W.get_or_init(|| std::env::var("ROCK").map_or(0.0, |x| x.parse().unwrap())) }
/// CHESTWAY=<share>: shorter steps for chest and shoulders, where most of the backward leans of the teacher are.
fn chestway() -> f64 { static W: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *W.get_or_init(|| std::env::var("CHESTWAY").map_or(1.0, |x| x.parse().unwrap())) }
/// Below this speed of the beat (beats a second, less 2) music is slow: 93 beats a minute.
const SLOW: f64 = -0.45;
/// `y`: outputs of the groove; `feel`: what the dancer feels of the music. Without a sure beat there is no step.
pub fn show(p: &[f64; NP], y: &[f32], feel: &[f32], d: &Dancer) -> [f32; NDO] { step_of(p, y, feel, d, false) }
/// `early`: a step that comes a little before its time already gets the way of the next step of the figure.
fn step_of(p: &[f64; NP], y: &[f32], feel: &[f32], d: &Dancer, early: bool) -> [f32; NDO] { let mut a = [0f32; NDO]; a[..33].copy_from_slice(&y[..33]); let s = libm::hypot(feel[0] as f64, feel[1] as f64); let g5 = gains(); let on = ((s - g5[4]) / 0.15).clamp(0.0, 1.0) / s.max(0.1); /* sure enough: full size */ let at = |i: usize, lead: f64| on * (feel[i] as f64 * libm::cos(lead) - feel[i + 1] as f64 * libm::sin(lead));
    for (i, &j) in PAIRS.iter().enumerate() { a[i] *= p[if j < 3 || j > 28 { 1 } else if j < 17 { 0 } else { 2 }] as f32; } let own = p[11]; for (i, &j) in PAIRS.iter().enumerate() { for l in [super::body::RLEG, super::body::LLEG] { let k = match j.wrapping_sub(l) { 0 => 0.6, 3 => 1.5, 4 => 0.6, _ => 0.0 }; a[i] += (k * p[12] * at(0, p[7])) as f32; } }
    let fig = figure(d, feel); let out = |j: usize| PAIRS.iter().position(|x| *x == j).unwrap(); let q = &d.sim.q;
    // Three paths of the arms, chosen by the style: 0 and 1 swing at the side, 2 bent elbows with the hands above the waist, 3 hanging, with a small slow swing. Muscles pull toward them; a part of the groove stays.
    let slow = 0.9 * (feel[8] as f64 + 0.2); let two = at(2, 0.9 + 0.5 * slow); let four = at(4, 0.6 + 0.25 * slow); let live = (on * s).min(1.0); let hang = [-0.05, 0.12, 0.2, 0.35];
    // The chest turns with the arm that goes forward, so it turns against the hips.
    { let w = twist(); let j = super::body::SPINE + 2; let g = live * w[0] * if kind(&d.style) % 2 == 0 { two } else { four }; a[out(j)] += (w[1] * (g - q[j] - g5[3] * d.sim.qd[j + 6])) as f32; }
    for (n, r) in [super::body::ARM, super::body::LARM].into_iter().enumerate() { let side = 1.0 - 2.0 * n as f64; let goal = match kind(&d.style) { 0 => [0.35 * side * two, 0.15, 0.2, 0.6 + 0.25 * side * two], 1 => [0.2 + 0.2 * side * four, 0.3 + 0.25 * side * four, 0.1, 0.8 + 0.35 * side * four] /* both arms go to one side, then to the other; before, both rose together like wings */, 2 => [0.35 + 0.35 * side * two, 0.35, 0.3, 1.75 + 0.35 * side * two], _ => [0.03 + 0.14 * side * four, 0.14 + 0.04 * side * four, 0.1, 0.32 + 0.1 * side * four] /* tall and easy: the arms hang and swing a little; up to stage 14 they were wide with the hands up */ };
        for i in 0..4 { let g = hang[i] + live * (goal[i] - hang[i]); let hold = if i == 1 { 0.6 * libm::sin(g) } else if i == 0 { 0.5 * libm::sin(g) } else if i == 3 { 0.25 * libm::sin(g) } else { 0.0 }; a[out(r + i)] = 0.3 * a[out(r + i)] + ({ let k = if i == 2 { g5[1] } else { g5[0] }; k * (g - q[r + i]) - g5[3] * k * d.sim.qd[r + i + 6] } + hold) as f32; } } for j in 7..10 { a[out(j)] = 0.3 * a[out(j)] - (g5[2] * (q[j] + g5[3] * d.sim.qd[j + 6])) as f32; }
    let pace = if (feel[8] as f64) < SLOW { 1.0 } else { 2.0 }; /* beats for one step: slow music, a step on each beat */ let c = d.eight / pace + (p[8] + if pace < 1.5 { 0.15 } else { 0.0 } + slope() * (feel[8] as f64 + 0.2)) * (2.0 / pace) / 6.2832; let c = c - 4.0 * libm::floor(c / 4.0); let k = c as usize % 4; let part = c - libm::floor(c); let f = &FIGURES[fig].1; let next = f[if part > p[4] { (k + 1) % 4 } else { k }];
    a[31] = (own * y[31] as f64 + on * s * p[3] * (2.0 * next[0] - 1.0)) as f32; a[32] = (own * y[32] as f64 + p[5] * on * s + p[6] * at(0, p[7] + p[13] * (feel[8] as f64 + 0.2))) as f32; // the weight goes over the other foot before a step
    let (k, part) = if early && part > 0.7 { ((k + 1) % 4, 0.0) } else { (k, part) }; let far = if kind(&d.style) == 2 { chestway() } else { 1.0 }; a[33] = if on * s > 0.5 && part < 0.36 / pace { 1.0 } else { -0.6 }; let m = d.sim.mid_feet(); let back = |i: usize| { let x = m[i] - d.origin[i]; (x - x.clamp(-loose(), loose())).clamp(-0.05, 0.05) }; /* each step goes a little toward the middle */ let ahead = if fig == 0 && k == 2 { -rock() } else { f[k][1] }; a[34] = ((far * p[9] * ahead - back(0)) / 0.3) as f32; a[35] = ((far * p[10] * f[k][2] - (1.0 - 2.0 * f[k][0]) * back(2)) / 0.4) as f32; a[36] = (f[k][3] / 1.5) as f32; a }
/// Only the way of the steps: the pupil keeps her own muscles, her bounce and the moment of each step; the figure gives the length, the turn and the foot. If her weight goes to the wrong side for the next foot, the side is corrected. For lessons and tests, as `show`.
pub fn ways(p: &[f64; NP], y: &[f32], feel: &[f32], d: &Dancer) -> [f32; NDO] { let t = step_of(p, y, feel, d, true); let mut a = [0f32; NDO]; a.copy_from_slice(&y[..NDO]); a[34..].copy_from_slice(&t[34..]); let own = p[11] as f32 * y[31]; let want = t[31] - own; if want.abs() > 0.05 && a[31] * want.signum() < 0.16 { a[31] = want; } a }
/// TEACHWAY=1: `ways` and not `show`, in tests, in lessons and in the pull during practice.
pub fn only_ways() -> bool { static W: std::sync::OnceLock<bool> = std::sync::OnceLock::new(); *W.get_or_init(|| std::env::var("TEACHWAY").is_ok()) }
pub fn lead(p: &[f64; NP], y: &[f32], feel: &[f32], d: &Dancer) -> [f32; NDO] { if only_ways() { ways(p, y, feel, d) } else { show(p, y, feel, d) } }
