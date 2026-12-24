//! Falling as a skill. Two small networks: the first one feels that the next step cannot save her (`Alarm`), the second one then moves her muscles so that the fall hurts little. Under it stays the designed reflex of fall.rs, as the posture reflex stays under the other skills.
//! Every input is what she feels (felt.rs: late, with noise; skin.rs: one control step late, with noise). Practice: src/bin/fall3.rs. Prices, limits and the test: docs/people-body/fall-well.md
use super::{body::*, comfort, human, math::*, step::*, world::*}; use crate::{net::*, ppo::Trial, sim::Rng}; use std::{f64::consts::PI, sync::Arc};
use super::world::SUB; // steps of the solver in one control step (1/30 s)
/// Joints that the skill moves: trunk, right arm without the fingers, left arm, legs, neck. Then three outputs that make both muscles of a pair stiff: trunk and neck, arms, legs.
pub const MOVES: [usize; 28] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
pub const NDO: usize = MOVES.len() + 3;
/// Excitation for an output of 1.
const GAIN: f64 = 0.35;
pub fn drive(a: &[f32]) -> [f64; NM] { let mut u = [0.0; NM]; for (i, &j) in MOVES.iter().enumerate() { let g = GAIN * (a[i] as f64).clamp(-3.0, 3.0); let k = if j < 3 || j > 28 { 0 } else if j < 17 { 1 } else { 2 }; let c = 0.1 * (a[28 + k] as f64).clamp(0.0, 3.0); u[2 * j] = c + g; u[2 * j + 1] = c - g; } u }
pub fn turn_back(v: V3, yaw: f64) -> V3 { let (s, c) = (libm::sin(yaw), libm::cos(yaw)); [c * v[0] - s * v[2], v[1], s * v[0] + c * v[2]] }
fn sq(x: f64, k: f64) -> f64 { 1.5 * x / (x.abs() + k) }
fn up(r: &M3, yaw: f64) -> V3 { turn_back([r[0][1], r[1][1], r[2][1]], yaw) }
/// Forces under the eight points of the soles and on the 19 places of the skin (N), for one step of the solver.
fn press(s: &Sim, feet: &mut [f64; 8], skin: &mut [f64; super::skin::TOUCHES], w: f64) { let m = w * s.model.dim.mass; for c in &s.contacts { if (30..38).contains(&c.zone) { feet[c.zone - 30] += m * c.lam[0].max(0.0) / DT; } } for (a, b) in skin.iter_mut().zip(s.skin()) { *a += m * b; } }

// ---------- the alarm
pub const NALARM: usize = 61;
/// What she feels while she stands or steps, for the alarm. The step reflex tells its phase: a copy of the command, as people have.
pub fn balance_sense(s: &Sim, feet: &[f64; 8]) -> [f32; NALARM] { let f = s.felt.as_ref().expect("she must feel"); let k = &f.kin; let mut o = [0f32; NALARM]; let mut n = 0; let mut put = |x: f64| { o[n] = x.clamp(-4.0, 4.0) as f32; n += 1; }; let r = &k.r[PELVIS]; let yaw = libm::atan2(-r[2][0], r[0][0]);
    for b in [CHEST, PELVIS] { let u = up(&k.r[b], yaw); put(3.0 * u[0]); put(3.0 * u[2]); for x in turn_back(k.vel[b].w, yaw) { put(0.5 * x); } }
    let (a, b) = (k.p[RFOOT], k.p[LFOOT]); let mid = mul(add(a, b), 0.5); let c = turn_back(sub(k.com, mid), yaw); put(5.0 * c[0]); put(5.0 * c[2]); put(5.0 * (k.com[1] - 0.93)); for x in turn_back(k.vcom, yaw) { put(1.5 * x); } for p in [a, b] { let d = turn_back(sub(p, k.com), yaw); put(3.0 * d[0]); put(3.0 * (d[1] + 0.85)); put(3.0 * d[2]); }
    for x in feet { put(sq(*x, 90.0)); } let st = s.stepper.unwrap_or(Stepper::new(STEP)); for p in [Phase::Quiet, Phase::Swing, Phase::Double, Phase::Shift] { put((st.phase == p) as u8 as f64); } put(if st.phase == Phase::Quiet { 0.0 } else { 1.0 - 2.0 * st.leg as f64 }); put((st.t / st.time.max(0.05)).min(2.0)); put(0.3 * st.steps.min(8) as f64);
    for j in RLEG..NECK { put(f.q[j]); } for j in RLEG..NECK { put(0.15 * f.qd[j + 6]); } debug_assert_eq!(n, NALARM); o }
/// Chance that she will fall, 0 to 1.
pub fn chance(net: &Net, x: &[f32], t: &mut Tape) -> f32 { net.run(x, t); 1.0 / (1.0 + (-t.a.last().unwrap()[0]).exp()) }
/// Place of a hanging arm on the page (rad): flexion, abduction, turn, elbow.
pub const HANG: [f64; 4] = [0.05, 0.08, 0.1, 0.30];
/// She stands quietly and gets a push at the chest. `hang`: her arms hang as on the page; without it only the posture reflex holds them.
#[derive(Clone)] pub struct Stand { pub sim: Sim, hang: bool, from: usize, over: usize, force: V3 }
impl Stand { /** One step of the solver. */ pub fn step(&mut self) { let s = &mut self.sim; if (self.from..self.from + self.over).contains(&s.steps) { s.ext = self.force; } if self.hang { let t = super::dance::upright(s, HANG); s.step(&[0.0; NM], &t); } else { s.step(&[0.0; NM], &[0.0; NJ]); } } }
/// A push of `least` to `most` N s from any side, in 4 to 100 ms. One of five is weak: 50 to 80 % of her strength.
pub fn pushed(m: &Arc<Model>, r: &mut Rng, least: f64, most: f64) -> Stand { let size = r.range(least, most); let to = r.range(0.0, 2.0 * PI); let over = 1 + (r.u() * 24.0) as usize; let hang = r.u() < 0.6; let strength = if r.u() < 0.2 { r.range(0.5, 0.8) } else { r.range(0.8, 1.2) };
    let c = Case { rim: 0.66, near: 40.0, side: 0.12, width: 0.34, span: 0.34, depth: 0.25, core: [0.5; 2], turn: 0.0, strength, mu: 0.8, junk: 0, push: [0.0; 2], when: usize::MAX, light: 1.0, seed: r.next(), steps: false, dull: 0.0, weary: -1.0 };
    let mut s = Sim::new(m.clone(), c); s.asleep = true; s.stepper = Some(Stepper::new(STEP)); if hang { for i in 0..4 { s.q[ARM + i] = HANG[i]; } s.q[NECK] = 0.06; s.ground(); } s.feel(1.0); let k = 1.0 / over as f64; Stand { sim: s, hang, from: 24, over, force: [k * size * to.cos(), 0.0, k * size * to.sin()] } }

// ---------- the skill
pub const NSENSE: usize = 150; pub const NJUDGE: usize = NSENSE + 16;
/// Prices. For a blow: force on a place (N) from which it costs, and where one more point is reached. Head: any real blow costs. Wrist: the calculated break of the radius at an angle is 1,448 N, so the price starts at half of it. Hip: from 4,000 N. Knees, elbows, shoulders: choices.
const BLOW: [(f64, f64); 5] = [(100.0, 700.0), (700.0, 1400.0), (4000.0, 2000.0), (2500.0, 2500.0), (2500.0, 2500.0)]; // head, hands, hips, limbs (forearm, elbow, shoulder, knee, shin), rest (back, chest, thighs)
/// FEET=<price>: a price for an ankle that stays up in the air when she lies, for the practice.
fn feet_up() -> f64 { static P: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *P.get_or_init(|| std::env::var("FEET").map_or(0.0, |x| x.parse().unwrap())) }
/// SEAT=<price>: a price for the hips that starts at 3,000 N, for the practice.
fn seat() -> f64 { static P: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *P.get_or_init(|| std::env::var("SEAT").map_or(0.0, |x| x.parse().unwrap())) }
/// PAIN=<times>: all prices for blows, for the practice.
fn pain() -> f64 { static P: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *P.get_or_init(|| std::env::var("PAIN").map_or(1.0, |x| x.parse().unwrap())) }
fn sort(place: usize) -> usize { match place { 18 => 0, 0 | 1 => 1, 14 | 15 => 2, 2..=11 => 3, _ => 4 } }
#[derive(Clone, Copy, Default, Debug)] pub struct Mark { /** fastest hit of the head, downward (m/s) */ pub head: f64, /** largest force for each group of BLOW (N) */ pub blow: [f64; 5], /** furthest past the end of a joint (rad) */ pub past: f64, pub joint: usize, /** bone deeper than allowed in the ground, in herself (m) */ pub deep: f64, pub own: f64, /** which part, and its force then (N) */ pub part: usize, pub press: f64, /** control step of the deepest moment, and of the furthest joint */ pub when: [usize; 2], /** first part on the ground, 99: none */ pub first: usize, pub fell: bool, /** control steps from the alarm to the first touch of a hand or forearm, and of the hips (0: none) */ pub hand: usize, pub hip: usize, /** the end: speed (m/s), force of an arm under her (N), furthest joint as a share of its range */ pub end: [f64; 3], /** joint of the last one */ pub bent: usize, /** at the end: the higher foot over the ground (m) */ pub foot: f64, /** force that the change of her momentum does not explain, as a share of her weight: largest in one control step; over the whole fall (sum of all steps) */ pub false_force: f64, pub drift: V3, pub steps: usize }
#[derive(Clone)] pub struct Fall { pub t: usize, u: [f64; NM], pub mark: Mark, pub feet: [f64; 8], skin: [f64; super::skin::TOUCHES], /** what she feels of her skin now: one step late, with noise */ touch: [f64; super::skin::TOUCHES], last: [f32; NDO], rng: Rng, high: f64, free: usize, was: V3, paid: f64, odd: V3, /** for tests: no touch of the skin and soles; no inner ear */ pub numb: bool, pub dizzy: bool }
impl Fall {
    /// From the moment of the alarm on.
    pub fn new(s: &mut Sim, seed: u64) -> Fall { s.drop(); let mut rng = Rng(seed ^ 0xFA11); let h = s.place(HEAD, TOP); let mut f = Fall { u: [0.0; NM], t: 0, mark: Mark { first: 99, ..Default::default() }, feet: [0.0; 8], skin: [0.0; super::skin::TOUCHES], touch: [0.0; super::skin::TOUCHES], last: [0.0; NDO], high: 0.03 * rng.normal(), rng, free: 99, was: h, paid: 0.0, odd: [0.0; 3], numb: false, dizzy: false }; press(s, &mut f.feet, &mut f.skin, 1.0); f }
    pub fn sense(&self, s: &Sim, o: &mut [f32]) { let f = s.felt.as_ref().expect("she must feel"); let k = &f.kin; let mut n = 0; let mut put = |x: f64| { o[n] = x.clamp(-4.0, 4.0) as f32; n += 1; }; let r = &k.r[PELVIS]; let yaw = libm::atan2(-r[2][0], r[0][0]);
        let ear = !self.dizzy as u8 as f64; for x in comfort::away(&s.model, &f.q) { put(x); } for j in 0..BJ { put(0.15 * f.qd[j + 6]); } for b in [CHEST, PELVIS] { for x in up(&k.r[b], yaw) { put(ear * 1.5 * x); } for x in turn_back(k.vel[b].w, yaw) { put(ear * 0.4 * x); } } for x in up(&k.r[HEAD], yaw) { put(ear * 1.5 * x); }
        for x in turn_back(k.vcom, yaw) { put(ear * x); } for b in [PELVIS, CHEST, HEAD] { put(ear * 2.0 * (k.p[b][1] + self.high - 0.5)); } let on = !self.numb as u8 as f64; for x in self.feet { put(on * sq(x, 90.0)); } for x in self.touch { put(on * sq(x, 150.0)); }
        put((self.t as f64 / 15.0).min(3.0)); let u = s.tumble.unwrap(); put(u.down.min(2.0)); put(u.rest); for x in self.last { put(x as f64); } for g in [0..3, ARM..HAND, LARM..RLEG, RLEG..NECK] { let l = (2 * g.len()) as f64; put(3.0 * g.map(|j| s.tired[2 * j] + s.tired[2 * j + 1]).sum::<f64>() / l); }
        let d = turn_back(sub(k.com, mul(add(k.p[RFOOT], k.p[LFOOT]), 0.5)), yaw); put(ear * 3.0 * d[0]); put(ear * 3.0 * d[2]); debug_assert_eq!(n, NSENSE); }
    /// What the judge of the practice sees too: the true state.
    pub fn tell(&self, s: &Sim, o: &mut [f32]) { self.sense(s, &mut o[..NSENSE]); let k = &s.kin; let m = &self.mark; let h = s.place(HEAD, TOP); let mut n = NSENSE; let mut put = |x: f64| { o[n] = x.clamp(-4.0, 4.0) as f32; n += 1; }; put(3.0 * h[1]); put(0.5 * (h[1] - self.was[1]) / DT); put(3.0 * k.p[CHEST][1]); put(3.0 * k.p[PELVIS][1]); put(3.0 * k.p[UPPER][1]); put(3.0 * k.p[LUPPER][1]); put(3.0 * k.p[PALM][1]); put(3.0 * s.place(LUPPER + 1, [0.0, -0.3, 0.0])[1]); put(m.head); for x in m.blow { put(x / 2000.0); } put(10.0 * m.past); put(s.case.strength); debug_assert_eq!(n, NJUDGE); }
    /// All blows so far, as a price. She pays the growth of it, so a long press costs no more than a short one.
    pub fn price(m: &Mark) -> f64 { let h = m.head / 1.73; let mut p = seat() * ((m.blow[2] - 3000.0) / 1000.0).clamp(0.0, 1.5) + 1.5 * (h * h).min(4.0) + 1.5 * (h - 0.6).clamp(0.0, 0.4) / 0.4; for (x, (from, more)) in m.blow.iter().zip(BLOW) { p += pain() * ((x - from).max(0.0) / more).min(3.0); } p + 0.5 * (m.past.to_degrees() - 0.5).clamp(0.0, 8.0) + 0.3 * (1e3 * m.deep - 2.0).clamp(0.0, 8.0) }
    /// The start of a control step: her decision. Then `each` for every step of the solver.
    pub fn decide(&mut self, a: &[f32]) { self.u = drive(a); self.touch = self.skin.map(|x| x * (1.0 + 0.15 * self.rng.normal())); self.feet = [0.0; 8]; self.skin = [0.0; super::skin::TOUCHES]; self.last.copy_from_slice(a); for x in &mut self.last { *x = x.clamp(-3.0, 3.0); } self.odd = [0.0; 3]; self.t += 1; }
    pub fn each(&mut self, s: &mut Sim) { let v = s.kin.vcom; s.step(&self.u, &[0.0; NJ]); if s.finite() { let mut g = [0.0, MASS * G, 0.0]; for c in s.contacts.iter().filter(|c| c.a < NB && c.b >= NB) { g = sub(g, mul(add(mul(c.n, c.lam[0]), add(mul(c.t[0], c.lam[1]), mul(c.t[1], c.lam[2]))), 1.0 / DT)); } self.odd = add(self.odd, mul(add(mul(sub(s.kin.vcom, v), MASS / DT), g), 1.0 / (MASS * G * SUB as f64))); self.mark.drift = add(self.mark.drift, mul(add(mul(sub(s.kin.vcom, v), MASS / DT), g), 1.0 / (MASS * G))); self.mark.steps += 1; if s.steps % SUB == 0 { self.mark.false_force = self.mark.false_force.max(len(self.odd)); } press(s, &mut self.feet, &mut self.skin, 1.0 / SUB as f64); self.look(s); } }
    /// One control step of the practice. Gives the pay.
    pub fn go(&mut self, s: &mut Sim, a: &[f32]) -> f64 { let last = self.last; self.decide(a); for _ in 0..SUB { self.each(s); if !s.finite() { self.t = END; return -5.0; } }
        let p = Fall::price(&self.mark); let mut r = self.paid - p; self.paid = p; let far = comfort::away(&s.model, &s.q); r -= if self.t > 45 { 0.05 } else { 0.02 } * MOVES.iter().map(|&j| (((if [ARM + 3, LARM + 3, RLEG + 3, LLEG + 3].contains(&j) { far[j] } else { far[j].abs() }) - 0.8) / 0.2).clamp(0.0, 1.5)).sum::<f64>(); r -= 0.0015 * a.iter().map(|x| (*x as f64).powi(2)).sum::<f64>() / 10.0 + 0.001 * a.iter().zip(last).map(|(x, y)| ((*x - y) as f64).powi(2)).sum::<f64>() / 10.0;
        let under: f64 = s.contacts.iter().filter(|c| c.b < NB && [c.a, c.b].iter().any(|b| (UPPER..RTHIGH).contains(b)) && [c.a, c.b].iter().any(|b| [PELVIS, CHEST, RTHIGH, 13].contains(b))).map(|c| c.lam[0] / DT).sum(); let v = len(s.kin.vcom) + 0.2 * len(s.kin.vel[PELVIS].w); { // A knee or an elbow that lies straight is at rest, so only the bent end of these joints counts.
            let straight = |j: usize| [ARM + 3, LARM + 3, RLEG + 3, LLEG + 3].contains(&j); let mut top = (0.0, 0); for &j in &MOVES { let x = if straight(j) { far[j].max(0.0) } else { far[j].abs() }; if x > top.0 { top = (x, j); } } self.mark.end = [v, under, top.0]; self.mark.bent = top.1; self.mark.foot = s.kin.p[RFOOT][1].max(s.kin.p[LFOOT][1]); }
        // The end: she lies still, and no arm is under her.
        if self.t > 45 { r -= 0.03 * (v - 0.05).clamp(0.0, 1.0); r -= 0.03 * ((under - 60.0) / 100.0).clamp(0.0, 1.0); r -= feet_up() * [RFOOT, LFOOT].map(|b| ((s.kin.p[b][1] - 0.14) / 0.3).clamp(0.0, 1.0)).iter().sum::<f64>(); } r }
    fn look(&mut self, s: &Sim) { let m = &mut self.mark; let h = s.place(HEAD, TOP); let v = (self.was[1] - h[1]) / DT; self.was = h; let mut hit = [0.0; 5]; let mut head = false;
        for c in &s.contacts { let f = c.lam[0] / DT * s.model.dim.mass; if c.b == GROUND { let d = -c.gap - if c.zone >= 30 { SOLES } else { c.bone }; if d > m.deep { m.deep = d; m.part = c.a; m.press = f; m.when[0] = self.t; } if f > 0.0 { if c.a == HEAD { head = true; } if m.first == 99 && c.a < NB && c.a != RFOOT && c.a != LFOOT { m.first = c.a; } if m.hand == 0 && ((FORE..=THUMB).contains(&c.a) || c.a == LUPPER + 1) { m.hand = self.t; } if m.hip == 0 && c.a == PELVIS { m.hip = self.t; } } } else if c.a < NB && c.b < NB { m.own = m.own.max(-c.gap - c.bone); } }
        for (k, f) in s.skin().iter().enumerate() { let g = sort(k); hit[g] = f64::max(hit[g], f * s.model.dim.mass); } for (a, b) in m.blow.iter_mut().zip(hit) { *a = a.max(b); }
        if head { if self.free > 12 { m.head = m.head.max(v); } self.free = 0; } else { self.free += 1; }
        for j in 0..NJ { let (lo, hi) = human::range(&s.model, &s.q, j); let x = (lo - s.q[j]).max(s.q[j] - hi); if x > m.past { m.past = x; m.joint = j; m.when[1] = self.t; } } m.fell |= s.fallen(); }
}
/// A point of the sole may go so deep (m) before a bone would touch: the sole of her shoe and the pad of her foot give way. A choice.
const SOLES: f64 = 0.008;
const TOP: V3 = [0.01, 0.12, 0.0];
/// Control steps in one trial of the practice.
pub const END: usize = 100;
/// Practice: states at the moment of the alarm, made anew all the time.
pub struct Lesson { pub sim: Sim, pub fall: Fall, rng: Rng, model: Arc<Model>, alarm: Arc<Net>, limit: f32, /** marks of the trials that ended */ pub done: Vec<Mark>, /** pushes that she caught, and falls */ pub count: [usize; 2] }
/// Runs a push until the alarm, or until she stands quietly again or 4 s are over (then None). `late`: she fell and there was no alarm.
pub fn until(w: &mut Stand, net: &Net, limit: f32, tape: &mut Tape, late: &mut bool) -> bool { let mut quiet = 0; for n in 0..130 { let mut feet = [0.0; 8]; let mut skin = [0.0; super::skin::TOUCHES]; for _ in 0..SUB { w.step(); press(&w.sim, &mut feet, &mut skin, 1.0 / SUB as f64); } let s = &w.sim; if s.fallen() { *late = true; return true; } if n < 3 { continue; } if chance(net, &balance_sense(s, &feet), tape) > limit { return true; }
        quiet = if s.stepper.unwrap().phase == Phase::Quiet && len(s.kin.vcom) < 0.05 { quiet + 1 } else { 0 }; if quiet > 15 { return false; } } false }
impl Lesson { pub fn new(model: Arc<Model>, alarm: Arc<Net>, limit: f32, seed: u64) -> Lesson { let mut rng = Rng(seed); let mut count = [0; 2]; let (sim, fall) = Lesson::draw(&model, &alarm, limit, &mut rng, &mut count); Lesson { sim, fall, rng, model, alarm, limit, done: vec![], count } }
    fn draw(m: &Arc<Model>, net: &Net, limit: f32, r: &mut Rng, count: &mut [usize; 2]) -> (Sim, Fall) { let mut t = Tape::default(); loop { let mut w = pushed(m, r, 40.0, 110.0); let mut late = false; if until(&mut w, net, limit, &mut t, &mut late) { let mut s = w.sim; count[1] += 1; let seed = r.next(); if r.u() < 0.2 { s.case.seed = seed; s.weary(0.5); } let f = Fall::new(&mut s, seed); return (s, f); } count[0] += 1; } } }
impl Trial for Lesson { const IN: usize = NSENSE; const JUDGE: usize = NJUDGE; const DO: usize = NDO; const T: usize = 50; const GAMMA: f32 = 0.98;
    fn sense(&mut self, o: &mut [f32]) { self.fall.sense(&self.sim, o); } fn judge(&mut self, o: &mut [f32]) { self.fall.tell(&self.sim, o); } fn act(&mut self, a: &[f32]) -> f32 { self.fall.go(&mut self.sim, a) as f32 } fn over(&self) -> Option<bool> { (self.fall.t >= END).then_some(false) }
    fn next(&mut self) { self.done.push(self.fall.mark); (self.sim, self.fall) = Lesson::draw(&self.model, &self.alarm, self.limit, &mut self.rng, &mut self.count); } }
/// Both networks in one file, for the pages and tests: the alarm, then the skill. She stands or does a task with `watch` in each control step; after an alarm `fall` moves her.
pub struct Faller { alarm: Net, pi: Option<Net>, pub limit: f32, tape: Tape, feet: [f64; 8], n: usize, pub fall: Option<Fall> }
impl Faller { pub fn new(alarm: Net, pi: Option<Net>, limit: f32) -> Faller { Faller { alarm, pi, limit, tape: Tape::default(), feet: [0.0; 8], n: 0, fall: None } }
    /// File: length of the first network in bytes (4 bytes), the two networks.
    pub fn load(b: &[u8], limit: f32) -> Option<Faller> { let n = u32::from_le_bytes(b.get(..4)?.try_into().ok()?) as usize; let (a, p) = (Net::load(b.get(4..4 + n)?).0, Net::load(b.get(4 + n..)?).0); (a.n[0] == NALARM && p.n[0] == NSENSE && *p.n.last()? == NDO).then(|| Faller::new(a, Some(p), limit)) }
    pub fn join(alarm: &Net, pi: &Net) -> Vec<u8> { let a = alarm.save(&[]); let mut b = (a.len() as u32).to_le_bytes().to_vec(); b.extend(a); b.extend(pi.save(&[])); b }
    pub fn up(&mut self) { self.fall = None; self.n = 0; self.feet = [0.0; 8]; }
    /// One step of the solver. `tone`: what the task asks of her while she stands.
    pub fn step(&mut self, s: &mut Sim, tone: &[f64; NJ]) { let start = self.n % SUB == 0; self.n += 1;
        if start && self.fall.is_none() && self.n > 4 * SUB && s.felt.is_some() && (s.fallen() || chance(&self.alarm, &balance_sense(s, &self.feet), &mut self.tape) > self.limit) { self.fall = Some(Fall::new(s, s.case.seed)); } if start { self.feet = [0.0; 8]; }
        if let Some(f) = &mut self.fall { if start { let mut a = [0f32; NDO]; if let Some(p) = &self.pi { let mut o = [0f32; NSENSE]; f.sense(s, &mut o); p.run(&o, &mut self.tape); a.copy_from_slice(self.tape.a.last().unwrap()); } f.decide(&a); } f.each(s); } else { s.step(&[0.0; NM], tone); let mut skin = [0.0; super::skin::TOUCHES]; press(s, &mut self.feet, &mut skin, 1.0 / SUB as f64); } }
}
#[cfg(test)] mod tests { use super::*;
    #[test] fn the_senses_fit_and_a_trial_ends() { let m = Arc::new(ana().with(FIRM_FEET + FLESH)); let net = Arc::new(Net::new(&[NALARM, 4, 1], 0.1, &mut Rng(1))); let mut l = Lesson::new(m, net, 2.0, 3); let mut o = [0f32; NSENSE]; let mut j = [0f32; NJUDGE]; for _ in 0..END { l.sense(&mut o); l.judge(&mut j); assert!(j.iter().all(|x| x.is_finite())); assert_eq!(o[NSENSE - 1], j[NSENSE - 1]); assert!(l.act(&[0.0; NDO]).is_finite()); } assert_eq!(l.over(), Some(false)); assert!(l.fall.mark.fell && l.fall.mark.first < NB); l.next(); assert_eq!(l.done.len(), 1); assert!(l.over().is_none()); }
}
