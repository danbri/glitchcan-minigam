//! Twelve adults in one parameter set. `person(&CAST[n])` takes `ana()` and changes segment lengths, widths, masses, inertia, capsules, muscle
//! strength and joint range. Ana herself is `ana()` with no change. Sources and choices: docs/people-body/twelve-people.md
//!
//! Units. The solver, the reflexes and the senses run in the units of the body: length unit = `Dim::len` (1 for Ana), mass unit = `Dim::mass`,
//! gravity stays 9.81, so the time unit is sqrt(len) (Hof 1996). A person who differs from Ana only in size then moves exactly as she does, and
//! every gain, threshold and sense scale keeps its meaning. Cases (bin, objects, pushes) are in metres, kilograms and seconds; `Dim::case` converts them.
use super::{body::*, world::Case}; use libm::{pow, sqrt};
#[derive(Clone, Copy, Debug, PartialEq)] pub enum Form { F, M }
/// `shape`: the first eight numbers of `cast` in scripts/heath-presets.mjs: trunk length change (mm), reach, shoulder, hip, waist, rib, leg and arm girth ratios.
/// `len`: size of the whole body, also of the picture. `mass` in kg: volume of the picture x 0.946 kg/L, the ratio of Ana. `tall`: height of the picture with shoes and hair (m).
#[derive(Clone, Copy, Debug)] pub struct Person { pub name: &'static str, pub form: Form, pub age: f64, pub mass: f64, pub len: f64, pub tall: f64, pub shape: [f64; 8] }
/// What the solver needs to know of the size: len (1 = Ana), mass (1 = 74 kg), rise and fall time of the muscles (1 = Ana), size of the hand in
/// body units (1 = Ana), and for each joint the strength in body units (1 = Ana).
#[derive(Clone, Copy, Debug)] pub struct Dim { pub len: f64, pub mass: f64, pub slow: f64, pub hand: f64, pub power: [f64; NJ],
    /// Strength against the load of the own body, for the drives of the network and its sense of muscle load. The same as `power`.
    pub ease: [f64; NJ],
    /// Dullness of the body sense from age: 1 at 22 years, 1.76 at 65 (Rahlf et al. 2019: mean error at the knee 2.5 against 4.4 degrees), a straight line; there are no data for older people, so it stays at 1.76 after 65.
    pub dull: f64 }
pub const SAME: Dim = Dim { len: 1.0, mass: 1.0, slow: 1.0, hand: 1.0, power: [1.0; NJ], ease: [1.0; NJ], dull: 1.159 };
/// See Dim::dull.
pub fn dull(age: f64) -> f64 { (1.0 + 0.76 * (age - 22.0) / 43.0).clamp(1.0, 1.76) }
impl Dim {
    /// Seconds in one unit of body time.
    pub fn time(&self) -> f64 { sqrt(self.len) }
    /// A case from metres and N s to the units of the body.
    pub fn case(&self, c: Case) -> Case { if self.len == 1.0 && self.mass == 1.0 { return c; } let l = self.len; let j = self.mass * sqrt(l);
        Case { rim: c.rim / l, near: c.near / l, side: c.side / l, width: c.width / l, span: c.span / l, depth: c.depth / l, push: [c.push[0] / j, c.push[1] / j], ..c } }
}
use Form::{F, M};
const fn p(name: &'static str, form: Form, age: f64, len: f64, tall: f64, mass: f64, shape: [f64; 8]) -> Person { Person { name, form, age, mass, len, tall, shape } }
/// Ana takes the place of Mira, the nearest entry of `cast`. Ages and sizes are choices.
pub const CAST: [Person; 12] = [
    p("Ana", F, 31.0, 1.0, 1.793, 74.0, [-49.0, 0.957, 1.045, 0.948, 0.94, 1.035, 0.95, 1.055]),
    p("Anya", F, 24.0, 0.92, 1.611, 50.9, [-91.0, 0.91, 0.92, 0.94, 0.93, 0.93, 0.90, 0.89]),
    p("Nell", F, 35.0, 0.96, 1.813, 80.7, [47.0, 1.08, 1.12, 0.98, 1.02, 1.06, 1.12, 1.18]),
    p("Jules", F, 46.0, 0.91, 1.624, 68.0, [-57.0, 0.95, 0.99, 1.16, 1.15, 1.01, 1.13, 1.03]),
    p("Ruth", F, 58.0, 0.93, 1.685, 88.8, [-30.0, 0.98, 1.09, 1.21, 1.42, 1.15, 1.16, 1.17]),
    p("Alma", F, 76.0, 0.875, 1.616, 56.6, [5.0, 1.03, 0.95, 1.05, 1.09, 1.03, 1.0, 1.01]),
    p("Eli", M, 22.0, 0.97, 1.717, 63.5, [-55.0, 0.97, 0.90, 0.93, 0.90, 0.93, 0.90, 0.85]),
    p("Leon", M, 28.0, 1.0, 1.825, 86.8, [0.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]),
    p("Omar", M, 41.0, 1.0, 1.805, 99.0, [-20.0, 0.98, 1.16, 1.0, 1.04, 1.15, 1.16, 1.20]),
    p("Robin", M, 52.0, 0.98, 1.816, 117.7, [28.0, 1.03, 1.11, 1.13, 1.34, 1.12, 1.12, 1.14]),
    p("Ian", M, 67.0, 1.01, 1.917, 92.0, [73.0, 1.09, 0.97, 1.02, 0.98, 0.96, 0.97, 0.92]),
    p("Finn", M, 78.0, 0.94, 1.642, 86.2, [-78.0, 0.93, 1.04, 1.11, 1.29, 1.06, 1.06, 1.02]),
];
/// Median grip strength (kg) at 20, 25 .. 90 years: Dodds et al. 2014, table 2. https://doi.org/10.1371/journal.pone.0113637
const GRIP_F: [f64; 15] = [28.0, 30.0, 31.0, 31.0, 31.0, 30.0, 29.0, 28.0, 27.0, 25.0, 24.0, 21.0, 19.0, 17.0, 14.0];
const GRIP_M: [f64; 15] = [40.0, 48.0, 51.0, 51.0, 50.0, 49.0, 48.0, 47.0, 45.0, 43.0, 39.0, 35.0, 32.0, 29.0, 25.0];
/// Strength at an age as a share of the best age.
pub fn kept(f: Form, age: f64) -> f64 { let t = if f == F { &GRIP_F } else { &GRIP_M }; let x = ((age - 20.0) / 5.0).clamp(0.0, 13.999); let i = x as usize; (t[i] + (x - i as f64) * (t[i + 1] - t[i])) / t[2] }
fn step(a: f64, b: f64, x: f64) -> f64 { let t = ((x - a) / (b - a)).clamp(0.0, 1.0); t * t * (3.0 - 2.0 * t) }
/// Man over woman for each link: mass share, mass centre distance, radius of gyration about the forward, long and sideways axis. de Leva 1996, table 4:
/// lower trunk, upper and middle trunk (centre and radii from the whole trunk), upper arm, forearm, hand, thigh, shank, foot, head. https://doi.org/10.1016/0021-9290(95)00178-6
const SEX: [[f64; 5]; 9] = [[0.1117 / 0.1247, 1.0, 1.013, 1.082, 0.992], [0.3229 / 0.3010, 0.845, 1.013, 1.082, 0.992], [0.0271 / 0.0255, 0.5772 / 0.5754, 0.285 / 0.278, 0.158 / 0.148, 0.269 / 0.260],
    [0.0162 / 0.0138, 0.4574 / 0.4559, 0.276 / 0.261, 0.121 / 0.094, 0.265 / 0.257], [0.0061 / 0.0056, 1.0, 1.0, 1.0, 1.0], [0.1416 / 0.1478, 0.4095 / 0.3612, 0.329 / 0.369, 0.149 / 0.162, 0.329 / 0.364],
    [0.0433 / 0.0481, 0.4395 / 0.4352, 0.251 / 0.267, 0.102 / 0.092, 0.246 / 0.263], [0.0137 / 0.0129, 1.0, 1.0, 1.0, 1.0], [0.0694 / 0.0668, 1.0, 0.303 / 0.271, 1.0, 0.315 / 0.295]];
fn part(b: usize) -> usize { match b { PELVIS => 0, CHEST => 1, UPPER | LUPPER => 2, FORE | 9 => 3, PALM | FINGER | FINGER2 | THUMB => 4, 10 | 13 => 5, 11 | 14 => 6, RFOOT | LFOOT => 7, _ => 8 } }
/// Shoulder joint to the middle plane in the picture (scripts/build-heath-human.py and `proportions` in heath-human.mjs).
fn broad(f: Form, s: &[f64; 8]) -> f64 { let (a, b) = if f == F { (0.173, 0.215) } else { (0.196, 0.237) }; a + (s[2] - 1.0) * b + (s[4] - s[2]).max(0.0) * 0.089 }

/// Muscle force of the hand against a man of about 30 years: grip of women over men and age (Dodds 2014), and the cross-section of the muscles with the square of the length
/// of the hand against 0.190 m (man) or 0.172 m (woman) (choice).
pub fn hand_force(p: &Person) -> f64 { let l = HAND_LENGTH * p.len * p.shape[1] / CAST[0].shape[1]; let (typical, sex) = if p.form == M { (0.190, 1.0) } else { (0.172, GRIP_F[2] / GRIP_M[2]) }; kept(p.form, p.age) * sex * (l / typical).powi(2) }
pub fn person(p: &Person) -> Model {
    let mut md = plain(); let a = &CAST[0]; if p.name == a.name { return ana(); }
    let s = &p.shape; let r = |i: usize| s[i] / a.shape[i]; let man = p.form == M; let sex = |b: usize| if man { SEX[part(b)] } else { [1.0; 5] };
    let up = 0.001 * (s[0] - a.shape[0]); let reach = r(1); let wide = broad(p.form, s) - broad(F, &a.shape); let hip = r(3); let was: Vec<_> = md.links.iter().map(|l| l.rest).collect();
    // Joint places at rest.
    let shoulder = was[UPPER][1];
    for (b, l) in md.links.iter_mut().enumerate() { let q = &mut l.rest; let side = q[2].signum(); match b {
        CHEST => q[1] += up * step(0.9, 1.345, q[1] - FLOOR), HEAD => q[1] += up, UPPER..=9 => { q[1] = shoulder + up + (q[1] - shoulder) * reach; q[2] += side * wide; } 10 | 13 => q[2] *= hip, _ => {} } }
    for b in [FINGER, FINGER2, THUMB] { for i in [0, 2] { md.links[b].rest[i] = md.links[PALM].rest[i] + reach * (was[b][i] - was[PALM][i]); } }
    let now: Vec<_> = md.links.iter().map(|l| l.rest).collect(); for l in md.links.iter_mut().skip(1) { for i in 0..3 { l.at[i] = l.rest[i] - now[l.parent][i]; } }
    // Size of each link against Ana's: depth, length, width.
    let trunk = 1.0 + up / (was[HEAD][1] - was[CHEST][1]);
    let size = |b: usize| -> [f64; 3] { match b { PELVIS => { let g = 0.5 * (r(3) + r(4)); [g, 1.0, g] } CHEST => [0.5 * (r(5) + r(4)), trunk, 0.5 * (r(2) + r(4))], UPPER | FORE | LUPPER | 9 => [r(7), reach, r(7)], PALM..=THUMB => [reach; 3], 10 | 13 => { let g = 0.5 * (r(3) + r(6)); [g, 1.0, g] } 11 | 14 => [r(6), 1.0, r(6)], _ => [1.0; 3] } };
    // A wider pelvis turns the thigh inward: how far its lower end moves from its upper end.
    let lean = |b: usize| (now[b + 1][2] - now[b][2]) - (was[b + 1][2] - was[b][2]);
    // Mass goes with the volume of the picture's segments, times the difference between the sexes; then the sum is made right.
    let total: f64 = md.links.iter().map(|l| l.m).sum(); let mut share: Vec<f64> = md.links.iter().enumerate().map(|(b, l)| { let z = size(b); l.m * z[0] * z[1] * z[2] * sex(b)[0] }).collect();
    // hand::attach splits the old left forearm into a mirrored forearm and hand.
    // Fit that exact mass budget before normalisation, including different girths.
    if REAL { share[LUPPER+1] = share[FORE..=THUMB].iter().sum(); }
    let fix = total / share.iter().sum::<f64>();
    for (b, l) in md.links.iter_mut().enumerate() { let z = size(b); let x = sex(b); let m = share[b] * fix; let g = m / l.m; l.m = m; l.c = [l.c[0] * z[0], l.c[1] * z[1] * x[1], l.c[2] * z[2] + if b == 10 || b == 13 { 0.45 * lean(b) } else { 0.0 }];
        l.i = [l.i[0] * g * (z[1] * x[2]).powi(2), l.i[1] * g * z[0] * z[2] * x[3] * x[3], l.i[2] * g * (z[1] * x[4]).powi(2)]; }
    // Capsules follow the picture, for contact with the world and with her own parts. Thickness of the man's mesh against the woman's, both with neutral shape: measured (docs, table 4).
    for c in md.caps.iter_mut().chain(md.parts.iter_mut()) { let b = c.body; let z = size(b); let (thick, broad) = if man { match b { PELVIS => (0.985, 1.044), CHEST => (1.015, 1.167), UPPER | LUPPER => (1.129, 1.0), FORE | 9 => (0.844, 1.0), 10 | 13 => (0.972, 1.0), 11 | 14 => (0.854, 1.0), _ => (1.0, 1.0) } } else { (1.0, 1.0) };
        if b == PELVIS || b == CHEST { let old = c.r; c.r *= z[0] * thick; for e in [&mut c.a, &mut c.b] { let half = (e[2].abs() + old) * z[2] * broad - c.r; e[1] *= z[1]; e[2] = e[2].signum() * half.max(0.02); } }
        else { c.r *= if (PALM..=THUMB).contains(&b) { reach } else { z[0] * thick }; for e in [&mut c.a, &mut c.b] { for i in 0..3 { if i == 1 || (PALM..=THUMB).contains(&b) { e[i] *= z[1]; } } } if b == 10 || b == 13 { c.b[2] += lean(b); } } }
    // Muscles. Ana's peaks, (mass)^0.7 as in avbd-run.js, sex (Janssen 2000), age (Dodds 2014). Then in body units: moment / (mass x length).
    let m = p.mass / a.mass; let old = kept(p.form, p.age) / kept(F, a.age); let mut dim = Dim { len: p.len, mass: m, slow: 1.0 + 0.1 * (1.0 - kept(p.form, p.age)).max(0.0) / 0.265 * (p.age > 40.0) as u8 as f64, hand: reach, power: [1.0; NJ], ease: [1.0; NJ], dull: dull(p.age) };
    for j in 0..md.hinges.len() { let arm = (ARM..RLEG).contains(&j); let x = if !man { 1.0 } else if arm { 1.424 } else { 1.276 }; dim.power[j] = pow(m, 0.7) * x * old / (m * p.len); for k in &mut md.pairs[j].peak { *k *= dim.power[j]; } }
    // Joint range. Hip flexion and shoulder: Stathokostas 2013, from 55 years. Lower back: Dreischarf 2014, 12 % of bending and 31 % of leaning back, reached at 60 (choice).
    let over = (p.age - 55.0).max(0.0) / 10.0; let back = ((p.age - 30.0) / 30.0).clamp(0.0, 1.0); let deg = std::f64::consts::PI / 180.0;
    md.pairs[SPINE].lim[1] *= 1.0 - 0.12 * back; md.pairs[SPINE].lim[0] *= 1.0 - 0.31 * back; md.shoulder.lower(deg * over * if man { 5.0 } else { 6.0 }); for l in [RLEG, LLEG] { md.pairs[l].lim[1] -= deg * over * if man { 6.0 } else { 7.0 }; }
    md.own = super::human::pairs(&md.parts, &md.links);
    for j in md.hinges.len()..NJ { dim.power[j] = dim.power[ARM + 4]; }
    dim.ease = dim.power; md.dim = dim; finish(&mut md, hand_force(p)); md
}
/// Ana with small random changes, so that a skill does not depend on her exact numbers: whole size 3 %, mass for that size 7 %, trunk length 15 mm, each limb length and girth 3 % (one standard
/// deviation, at most two). Strength changes with the case. Sizes: choices. Number 0 is Ana herself.
pub fn near(n: u64) -> Model { if n == 0 { return ana(); } let mut r = crate::sim::Rng(0xA2A ^ n.wrapping_mul(0x9E3779B97F4A7C15)); let mut g = || r.normal().clamp(-2.0, 2.0); let mut p = CAST[0]; p.name = "near Ana"; p.len = 1.0 + 0.03 * g(); p.mass *= p.len.powi(3) * (1.0 + 0.07 * g()); p.tall *= p.len; p.shape[0] += 15.0 * g(); for x in &mut p.shape[1..] { *x *= 1.0 + 0.03 * g(); } person(&p) }
/// The bodies of a program, from the environment PEOPLE: nothing = Ana, all = the twelve, near = Ana and 15 bodies near her, else a name.
pub fn bodies() -> Vec<std::sync::Arc<Model>> { use std::sync::Arc; match std::env::var("PEOPLE").as_deref() { Err(_) => vec![Arc::new(ana())], Ok("all") => CAST.iter().map(|p| Arc::new(person(p))).collect(), Ok("near") => (0..16).map(|n| Arc::new(near(n))).collect(), Ok(n) => vec![Arc::new(person(who(n)))] } }
/// The same people on the body of a network: `bodies_on(pi.body())`.
pub fn bodies_on(end: u32) -> Vec<std::sync::Arc<Model>> { bodies().into_iter().map(|m| std::sync::Arc::new((*m).clone().with(end))).collect() }
/// Only for practice and lessons: BODY=soft or BODY=hard is the body that she practises on now. Without it the body of the start network stays. Tests and pages take the body from the network file.
pub fn practice_body(start: u32) -> u32 { match std::env::var("BODY").as_deref() { Err(_) => start, Ok("soft") => SOFT_END, Ok("hard") => HARD_END, Ok("firm") => SOFT_END + FIRM_FEET, Ok(x) => panic!("BODY={x}: soft, hard or firm") } }
/// The person of a word in a command line: a name or a number.
pub fn who(s: &str) -> &'static Person { CAST.iter().find(|p| p.name.eq_ignore_ascii_case(s)).unwrap_or_else(|| &CAST[s.parse::<usize>().expect("name or number of a person")]) }
