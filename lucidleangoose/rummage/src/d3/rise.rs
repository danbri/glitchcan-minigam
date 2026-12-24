//! Getting up as a skill: from the pose in which a fall ended, by her own muscles, to a squat or a stand from which the balance reflex goes on. Record: docs/people-body/fall-well.md
use super::{body::*, comfort, falling::*, math::*, step::*, world::*}; use crate::{net::*, ppo::Trial, sim::Rng}; use std::sync::{Arc, Mutex}; use super::world::SUB;
/// A squat with flat feet and the mass centre over them. `knee`: bend (rad). The lean of the trunk follows from the balance.
pub fn squat(s: &mut Sim, knee: f64, spine: f64, arms: f64, wide: f64) { s.tumble = None; s.stepper = None; s.qd = [0.0; ND]; let toes = (0.4 * knee).min(0.50); s.q[SPINE] = spine; for a in [ARM, LARM] { s.q[a] = arms; s.q[a + 1] = 0.1; s.q[a + 2] = 0.0; s.q[a + 3] = 0.4; }
    let mut set = |lean: f64| { for l in [RLEG, LLEG] { s.q[l] = lean + knee - toes; s.q[l + 1] = wide; s.q[l + 3] = knee; s.q[l + 4] = toes; s.q[l + 5] = wide; } s.quat = [libm::cos(0.5 * lean), 0.0, 0.0, -libm::sin(0.5 * lean)]; s.x = [0.0, 0.5, 0.0]; s.kin(); s.kin.com[0] - s.mid_feet()[0] };
    let (mut lo, mut hi) = (-0.6, 1.4); for _ in 0..20 { let m = 0.5 * (lo + hi); if set(m) > 0.0 { hi = m; } else { lo = m; } } set(0.5 * (lo + hi)); s.ground(); }
/// Hands over to the balance reflex: she stands on both feet, as after a step.
pub fn hand_over(s: &mut Sim) { s.tumble = None; let mut st = Stepper::new(STEP); st.phase = Phase::Double; st.tall = s.x[1]; s.stepper = Some(st); }


/// Yaw of her two feet together, and how far they point apart (rad).
fn toes(k: &Kin) -> (f64, f64) { let d = |b: usize| [k.r[b][0][0], k.r[b][2][0]]; let (a, b) = (d(RFOOT), d(LFOOT)); (libm::atan2(-a[1] - b[1], a[0] + b[0]), (a[0] * b[0] + a[1] * b[1]).clamp(-1.0, 1.0).acos()) }
/// May the balance reflex go on from here? She feels both soles flat with her weight on them, the hips high enough, and the point where she would come to rest between the feet.
pub fn ready(s: &Sim, feet: &[f64; 8]) -> bool { let k = s.felt.as_ref().map_or(&s.kin, |f| &f.kin); let x = s.felt.as_ref().map_or(s.x, |f| f.x); let (r, l) = (feet[..4].iter().sum::<f64>(), feet[4..].iter().sum::<f64>()); let w = s.model.dim.mass * MASS * G;
    let low = k.p[RFOOT][1].min(k.p[LFOOT][1]) - FLOOR; if r.min(l) < 0.12 * w || r + l < 0.8 * w || x[1] - low < 0.64 || (k.p[RFOOT][1] - k.p[LFOOT][1]).abs() > 0.05 { return false; } if [RFOOT, LFOOT].iter().any(|&b| k.r[b][1][1] < 0.96) { return false; }
    let (yaw, apart) = toes(k); if apart > 1.2 || len(k.vcom) > 0.6 { return false; } let om = (G / k.com[1].max(0.5)).sqrt(); let mid = mul(add(k.p[RFOOT], k.p[LFOOT]), 0.5); let c = turn_back(sub(add(k.com, mul(k.vcom, 1.0 / om)), mid), yaw); let d = turn_back(sub(k.p[RFOOT], k.p[LFOOT]), yaw); d[2] > 0.09 && d[2] < 0.6 && d[0].abs() < 0.3 && (c[0] - 0.045).abs() < 0.085 && c[2].abs() < 0.5 * d[2] + 0.01 }
/// The body lies or stands with its lowest part on the ground.
fn settle(s: &mut Sim) { s.kin(); let md = s.model.clone(); let mut y = f64::INFINITY; for c in md.caps.iter().chain(&md.parts) { for p in [c.a, c.b] { y = y.min(s.place(c.body, p)[1] - c.r); } } for k in 0..8 { y = y.min(s.sole(k).1[1]); } s.x[1] -= y; s.kin(); s.contacts.clear(); }
/// Places where a trial of the practice can start. DESIGNED poses, for the practice only: near the end of the way first. In a test she always starts where a fall ended.
pub const WAYS: usize = 5; pub const WAY: [&str; WAYS] = ["squat", "one knee", "hands and knees", "sitting", "after a fall"];
fn pose(s: &mut Sim, way: usize, r: &mut Rng) { s.stepper = None; s.tumble = None; s.floor = true; s.qd = [0.0; ND]; let lean = |s: &mut Sim, a: f64| s.quat = [libm::cos(0.5 * a), 0.0, 0.0, -libm::sin(0.5 * a)];
    let (a, b) = if r.u() < 0.5 { (RLEG, LLEG) } else { (LLEG, RLEG) }; let leg = |s: &mut Sim, l: usize, h: f64, k: f64, t: f64| { s.q[l] = h; s.q[l + 1] = 0.1; s.q[l + 2] = 0.0; s.q[l + 3] = k; s.q[l + 4] = t; s.q[l + 5] = 0.0; }; let arms = |s: &mut Sim, f: f64, e: f64| for l in [ARM, LARM] { s.q[l] = f; s.q[l + 1] = 0.15; s.q[l + 2] = 0.0; s.q[l + 3] = e; }; s.x = [0.0, 1.0, 0.0];
    match way { 0 => { let (k, w) = (r.range(1.2, 1.95), r.range(0.0, 0.2)); squat(s, k, 0.25, 0.9, w); s.floor = true; }
        1 => { let n = r.range(0.0, 0.35); lean(s, n); leg(s, a, 1.45 + n, 1.45, 0.0); leg(s, b, n, 1.7, -0.6); s.q[SPINE] = 0.15; let f = r.range(0.0, 0.9); arms(s, f, 0.5); }
        2 => { lean(s, 1.45); leg(s, a, 1.45, 1.5, -0.7); leg(s, b, 1.45, 1.5, -0.7); s.q[SPINE] = 0.1; arms(s, 1.5, 0.15); s.q[ARM + 5] = -1.0; s.q[NECK] = -0.4; }
        _ => { let n = r.range(-0.3, 0.3); lean(s, n); leg(s, a, 1.6 + n, 1.7, 0.1); leg(s, b, 1.6 + n, 1.7, 0.1); s.q[SPINE] = 0.4; let f = r.range(-0.6, 0.9); arms(s, f, 0.3); } }
    let g = r.range(0.0, 0.18); for &j in &MOVES { let (lo, hi) = super::human::range(&s.model, &s.q, j); s.q[j] = (s.q[j] + g * r.normal()).clamp(lo + 0.02, hi - 0.02); } let w = [0.5 * g * r.normal(), 0.0, 0.5 * g * r.normal()]; s.quat = qturn(s.quat, w); let y = r.range(-3.1, 3.1); s.kin(); s.reframe(y, [0.0; 3]); settle(s); s.drop(); if let Some(t) = &mut s.tumble { t.down = 3.0; } s.brace();
    // She holds the pose for a moment, so that the muscles have their tone.
    let q = s.q; for _ in 0..8 * SUB { let mut e = [0.0; NJ]; for &j in &MOVES { let k = if (ARM..LARM + 4).contains(&j) { 40.0 } else if j >= NECK { 15.0 } else { 200.0 }; e[j] = k * (q[j] - s.q[j]) - 0.06 * k * s.qd[j + 6]; } s.step(&[0.0; NM], &e); } }
/// Senses: those of the fall, and the places of hands and feet from her mass centre.
pub const NRISE: usize = NSENSE + 13; pub const NRJUDGE: usize = NRISE + 16 + 3;
/// Longest trial of the practice, in control steps: 9 s.
pub const LONG: usize = 270;
/// From the hand-over on the balance reflex has 2.5 s to stand.
const STANDS: usize = 75;
#[derive(Clone)] pub struct Rise { pub body: Fall, pub t: usize, paid: f64, pub up: Option<bool>, last: [f32; NDO], /** highest place of the hips so far (m) */ pub top: f64 }
impl Rise {
    /// From lying, or from any pose with `tumble` set.
    pub fn new(s: &mut Sim, seed: u64) -> Rise { let mut body = Fall::new(s, seed); body.mark = Mark { first: 99, ..Default::default() }; if let Some(t) = &mut s.tumble { t.down = t.down.max(3.0); } Rise { body, t: 0, paid: 0.0, up: None, last: [0.0; NDO], top: 0.0 } }
    pub fn sense(&self, s: &Sim, o: &mut [f32]) { self.body.sense(s, &mut o[..NSENSE]); let k = &s.felt.as_ref().expect("she must feel").kin; let r = &k.r[PELVIS]; let yaw = libm::atan2(-r[2][0], r[0][0]); let mut n = NSENSE; for (b, p) in [(PALM, [0.0, -0.08, 0.0]), (LUPPER + 1, [0.0, -0.33, 0.0]), (RFOOT, [0.045, -FLOOR, 0.0]), (LFOOT, [0.045, -FLOOR, 0.0])] { let d = turn_back(sub(add(k.p[b], mv(&k.r[b], p)), k.com), yaw); for x in d { o[n] = (2.0 * x).clamp(-4.0, 4.0) as f32; n += 1; } } o[n] = (3.0 * (k.p[RFOOT][1].min(k.p[LFOOT][1]) - FLOOR)).clamp(-4.0, 4.0) as f32; }
    pub fn tell(&self, s: &Sim, o: &mut [f32]) { self.sense(s, &mut o[..NRISE]); let mut z = [0f32; NJUDGE]; self.body.tell(s, &mut z); o[NRISE..NRISE + 16].copy_from_slice(&z[NSENSE..]); let (a, b, c) = Rise::parts(s, &self.body.feet); o[NRISE + 16] = a as f32; o[NRISE + 17] = b as f32; o[NRISE + 18] = c as f32; }
    /// How far on the way: height of head and hips, and weight on the soles near the mass centre, each 0 to 1.
    fn parts(s: &Sim, feet: &[f64; 8]) -> (f64, f64, f64) { let k = &s.kin; let head = (s.place(HEAD, [0.01, 0.12, 0.0])[1] / 1.25).clamp(0.0, 1.0); let hips = ((s.x[1] - 0.10) / 0.56).clamp(0.0, 1.0); let mut on = 0.0; for (n, b) in [RFOOT, LFOOT].into_iter().enumerate() { let d = sub(k.com, add(k.p[b], mv(&k.r[b], [0.045, 0.0, 0.0]))); let far = (d[0] * d[0] + d[2] * d[2]).sqrt(); let load = feet[4 * n..4 * n + 4].iter().sum::<f64>() / (MASS * G); let flat = ((k.r[b][1][1] - 0.5) / 0.45).clamp(0.0, 1.0); on += 0.5 * flat * (0.35 * (-far * far / 0.12).exp() + 0.65 * (2.0 * load).min(1.0)); } (head, hips, on) }
    /// One control step of the practice. Gives the pay.
    pub fn go(&mut self, s: &mut Sim, a: &[f32]) -> f64 { let last = self.last; self.last.copy_from_slice(a); self.t += 1; self.body.decide(a); for _ in 0..SUB { self.body.each(s); if !s.finite() { self.up = Some(false); return -5.0; } }
        let p = Fall::price(&self.body.mark); let mut r = 0.7 * (self.paid - p); self.paid = p; let far = comfort::away(&s.model, &s.q); r -= 0.01 * MOVES.iter().map(|&j| ((far[j].abs() - 0.85) / 0.15).clamp(0.0, 1.5)).sum::<f64>(); r -= 0.001 * a.iter().map(|x| (*x as f64).powi(2)).sum::<f64>() / 10.0 + 0.001 * a.iter().zip(last).map(|(x, y)| ((*x - y) as f64).powi(2)).sum::<f64>() / 10.0;
        let (head, hips, on) = Rise::parts(s, &self.body.feet); self.top = self.top.max(s.x[1]); r += 0.05 * (0.3 * head + 0.3 * hips + 0.4 * on - 0.5);
        if ready(s, &self.body.feet) { let ok = stand(s); self.up = Some(ok); r += if ok { 4.0 } else { -0.5 }; } r }
}
/// The balance reflex takes over. True: she stands 2.5 s later.
pub fn stand(s: &mut Sim) -> bool { let (yaw, _) = toes(&s.kin); s.reframe(-yaw, s.kin.com); hand_over(s); for _ in 0..STANDS * SUB { let t = super::dance::upright(s, HANG); s.step(&[0.0; NM], &t); if !s.finite() || s.fallen() { return false; } } s.x[1] > 0.85 }
/// Share of the trials that end well, for each start of the way: all bodies of the practice add to it.
pub type Score = Arc<Mutex<[[f64; 2]; WAYS]>>;
pub struct Lesson2 { pub sim: Sim, pub rise: Rise, pub way: usize, rng: Rng, model: Arc<Model>, pool: Arc<Vec<Sim>>, score: Score, /** way, stood, time (control steps), marks */ pub done: Vec<(usize, bool, usize, Mark, f64)> }
impl Lesson2 {
    pub fn new(model: Arc<Model>, pool: Arc<Vec<Sim>>, score: Score, seed: u64) -> Lesson2 { let mut rng = Rng(seed); let (sim, rise, way) = Lesson2::draw(&model, &pool, &score, &mut rng); Lesson2 { sim, rise, way, rng, model, pool, score, done: vec![] } }
    fn draw(m: &Arc<Model>, pool: &[Sim], score: &Score, r: &mut Rng) -> (Sim, Rise, usize) { let z = *score.lock().unwrap(); let good = |k: usize| z[k][0] / z[k][1].max(1.0); // a start is practised more when the one before it goes well, and less when it goes well itself
        let w: Vec<f64> = (0..WAYS).map(|k| 0.12 + if k == 0 { 1.0 } else if k < 4 { good(0).max(good(k - 1)) } else { good(2).max(good(3)).max(0.3) } * (1.05 - good(k))).collect(); let mut x = r.u() * w.iter().sum::<f64>(); let mut way = 0; while way < WAYS - 1 && x > w[way] { x -= w[way]; way += 1; }
        let mut s = if way == 4 { let mut s = pool[(r.next() % pool.len() as u64) as usize].clone(); let y = r.range(-3.1, 3.1); s.reframe(y, s.kin.com); s } else { let mut s = pushed(m, r, 0.0, 0.0).sim; pose(&mut s, way, r); s }; s.case.strength = r.range(0.85, 1.2); let seed = r.next(); let k = Rise::new(&mut s, seed); (s, k, way) }
}
impl Trial for Lesson2 { const IN: usize = NRISE; const JUDGE: usize = NRJUDGE; const DO: usize = NDO; const T: usize = 64; const GAMMA: f32 = 0.985;
    fn sense(&mut self, o: &mut [f32]) { self.rise.sense(&self.sim, o); } fn judge(&mut self, o: &mut [f32]) { self.rise.tell(&self.sim, o); } fn act(&mut self, a: &[f32]) -> f32 { self.rise.go(&mut self.sim, a) as f32 } fn over(&self) -> Option<bool> { if self.rise.up.is_some() { Some(false) } else { (self.rise.t >= LONG).then_some(true) } }
    fn next(&mut self) { let ok = self.rise.up == Some(true); { let mut z = self.score.lock().unwrap(); let z = &mut z[self.way]; z[0] = 0.995 * z[0] + ok as u8 as f64; z[1] = 0.995 * z[1] + 1.0; } self.done.push((self.way, ok, self.rise.t, self.rise.body.mark, self.rise.top)); (self.sim, self.rise, self.way) = Lesson2::draw(&self.model, &self.pool, &self.score, &mut self.rng); } }
/// Where her own falls end: pushes, the falling skill, 5 s. For the practice and the test.
pub fn fallen(m: &Arc<Model>, alarm: &Net, pi: &Net, r: &mut Rng) -> Sim { let (mut t, mut t2) = (Tape::default(), Tape::default()); let mut o = [0f32; NSENSE]; loop { let mut w = pushed(m, r, 45.0, 100.0); let mut late = false; if !until(&mut w, alarm, 0.98, &mut t, &mut late) { continue; } let mut s = w.sim; let mut f = Fall::new(&mut s, r.next()); while f.t < 150 { let mut a = [0f32; NDO]; f.sense(&s, &mut o); pi.run(&o, &mut t2); a.copy_from_slice(t2.a.last().unwrap()); f.go(&mut s, &a); } if s.finite() { return s; } } }
#[cfg(test)] mod tests { use super::*;
    #[test] fn the_senses_of_rising_fit() { let m = Arc::new(ana().with(FIRM_FEET + FLESH)); let mut l = Lesson2::new(m, Arc::new(vec![]), Arc::new(Mutex::new([[1.0, 1.0]; WAYS])), 4); for way in 0..4 { let mut s = pushed(&l.model.clone(), &mut l.rng, 0.0, 0.0).sim; pose(&mut s, way, &mut l.rng); l.rise = Rise::new(&mut s, 1); l.sim = s; let mut j = [0f32; NRJUDGE]; let mut o = [0f32; NRISE]; for _ in 0..20 { l.sense(&mut o); l.judge(&mut j); assert!(j.iter().all(|x| x.is_finite())); assert_eq!(o[NRISE - 1], j[NRISE - 1]); assert!(l.act(&[0.0; NDO]).is_finite()); if l.over().is_some() { break; } } assert!(l.sim.finite()); } }
}
