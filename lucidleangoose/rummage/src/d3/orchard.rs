//! One apple on a branch, and the scripted picker. Task, sources and pass rule: docs/people-body/orchard-pick.md.
use super::{body::*, eye, math::*, task::*, world::*}; use crate::sim::Rng; use libm::{atan2, cos, sin, sqrt};
/// Contacts with the branch. It gives way with its own stiffness, so a gap below zero is a bend, not an overlap.
pub const BRANCH: usize = 1002;
/// Least, quartiles and most: pull that breaks the stalk (N) and stiffness of the branch (N/m). Velasquez, Grimm and Davidson 2024, table III.
pub const PULL: [f64; 5] = [7.0, 11.0, 15.0, 28.0, 38.0]; pub const STIFF: [f64; 5] = [71.0, 234.0, 410.0, 780.0, 1324.0];
/// Turning moment against pull at the break (m), and the turn (rad) that breaks the stalk alone.
pub const ARM_OF: f64 = 0.257 / 28.3; pub const TURN: f64 = 1.2; pub const DENSITY: f64 = 850.0;
/// The task sees and remembers all heights this much lower, so the numbers are near those of the bin (m).
pub const LIFT: f64 = 0.90;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Crop { Practice, High, Low, Far, Strong, Push, Never, /** what she practises */ Wide }
pub const CROPS: [Crop; 7] = [Crop::Practice, Crop::High, Crop::Low, Crop::Far, Crop::Strong, Crop::Push, Crop::Never];
#[derive(Clone, Debug)] pub struct Tree {
    /// Rest place of the end of the branch, and of its thick end.
    pub at: V3, pub root: V3, /// stalk length, branch stiffness and damping, pull and moment that break the stalk, turning stiffness and damping
    pub l: f64, pub k: f64, pub c: f64, pub f: f64, pub m: f64, pub kt: f64, pub ct: f64, /// radius of the apple; place of its centre at rest
    pub r: f64, pub rest: V3, /// Share of the breaking load now, and at the break (0 before it).
    pub load: f64, pub broke: f64, /// Pull (N) and moment (N m) now, and the force on the apple for the check of momentum.
    pub pull: f64, pub twist: f64, pub force: V3, /// Where the end of the branch is now, and its speed after the break.
    pub tip: V3, v: V3, pub leaves: Vec<(V3, f64)> }
fn pick(t: &[f64; 5], u: f64) -> f64 { let x = (4.0 * u).clamp(0.0, 3.999_999); let i = x as usize; t[i] + (x - i as f64) * (t[i + 1] - t[i]) }
impl Tree {
    /// Turn vector of the apple against its rest direction.
    fn turned(q: Quat) -> V3 { let s = if q[0] < 0.0 { -1.0 } else { 1.0 }; let v = [s * q[1], s * q[2], s * q[3]]; let n = len(v); if n < 1e-9 { mul(v, 2.0) } else { mul(v, 2.0 * atan2(n, s * q[0]) / n) } }
    pub fn whole(&self) -> bool { self.broke == 0.0 }
    /// Force on the apple and moment about its centre, for one step. The stalk breaks here.
    pub(super) fn act(&mut self, o: &Obj) -> (V3, V3) {
        self.force = [0.0; 3]; let top = o.place([0.0, self.r, 0.0]);
        if !self.whole() { // the free branch springs back; 50 g of wood and leaves move with its end (my value; only for the picture and for contacts)
            let a = add(mul(sub(self.at, self.tip), self.k / 0.05), mul(self.v, -4.0)); self.v = add(self.v, mul(a, DT)); let s = len(self.v); if s > 4.0 { self.v = mul(self.v, 4.0 / s); }
            self.tip = add(self.tip, mul(self.v, DT)); self.load = 0.0; self.pull = 0.0; self.twist = 0.0; return ([0.0; 3], [0.0; 3]); }
        let e = sub(self.at, top); let d = len(e); let u = mul(e, 1.0 / d.max(1e-9)); let arm = sub(top, o.x); let v = add(o.v, cross(o.w, arm));
        let t = if d > self.l { (self.k * (d - self.l) - self.c * dot(v, u)).max(0.0) } else { 0.0 };
        let m = add(mul(Tree::turned(o.q), -self.kt), mul(o.w, -self.ct)); self.tip = if d > self.l { add(top, mul(u, self.l)) } else { self.at };
        self.pull = t; self.twist = len(m); self.load = t / self.f + self.twist / self.m;
        if self.load >= 1.0 { self.broke = self.load; self.v = [0.0; 3]; return ([0.0; 3], [0.0; 3]); }
        let f = mul(u, t); self.force = f; (f, add(cross(arm, f), m)) }
}
/// Environment TREE: practice at the tree and not at the bin.
pub fn on() -> bool { static S: std::sync::OnceLock<bool> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("TREE").is_ok()) }
/// Practice only (MIX=practice,high,low,far): shares of the kinds of apple, the rest hangs out of reach. Without it: 0.33, 0.18, 0.32, 0.13.
fn mix() -> [f64; 4] { static S: std::sync::OnceLock<[f64; 4]> = std::sync::OnceLock::new(); *S.get_or_init(|| { let mut m = [0.33, 0.18, 0.32, 0.13]; if let Ok(x) = std::env::var("MIX") { for (m, x) in m.iter_mut().zip(x.split(',')) { *m = x.parse().unwrap(); } } m }) }
/// Practice only (SPOTS=0.15): share of the trials whose apple hangs within 1.5 cm of one of the places of the page (src/engine/ana/crop.js), each with its weight. Mass, stalk, twigs, strength and tiredness stay free.
fn spots() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("SPOTS").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0)) }
/// Practice only (NEARBY=0.15): share of the trials whose apple hangs 30 to 50 cm from the resting hand. There she touched the apple too early and too high, and the stalk broke before the grip (orchard-pick.md).
fn nearby() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("NEARBY").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0)) }
/// The resting hand before, over and beside the middle of the feet (m).
pub const HAND_REST: V3 = [0.02, 0.74, 0.25];
const SPOT: [([f64; 3], f64); 5] = [([0.4178, 1.4468, 0.0626], 1.0), ([0.4677, 1.8605, 0.2406], 2.0), ([0.5011, 0.6646, 0.0652], 3.0), ([0.6862, 1.2695, 0.3228], 5.0), ([0.4501, 1.0191, 0.3242], 4.0)];
/// A case and its tree. The case holds what the tree does not: strength, friction, push, light, seed.
pub fn plant(set: Crop, r: &mut Rng, late: bool, tired: bool) -> (Case, Tree) {
    let wide = set == Crop::Wide; let u = r.u(); let like = if !wide { set } else { let m = mix(); if u < m[0] { Crop::Practice } else if u < m[0] + m[1] { Crop::High } else if u < m[0] + m[1] + m[2] { Crop::Low } else if u < m[0] + m[1] + m[2] + m[3] { Crop::Far } else { Crop::Never } };
    let (y, x, z) = match like { Crop::High => (r.range(1.70, 1.90), r.range(0.35, 0.50), r.range(0.05, 0.30)), Crop::Low => (r.range(0.60, 1.00), r.range(0.40, 0.60), r.range(0.0, 0.35)), Crop::Far => (r.range(1.00, 1.60), r.range(0.55, 0.70), r.range(0.0, 0.35)), Crop::Never => (r.range(2.25, 2.50), r.range(0.35, 0.55), r.range(0.0, 0.30)), _ => (r.range(1.00, 1.70), r.range(0.35, 0.55), r.range(0.0, 0.35)) };
    let (y, x, z) = if wide && spots() > 0.0 && r.u() < spots() { let mut u = r.u() * SPOT.iter().map(|s| s.1).sum::<f64>(); let p = SPOT.iter().find(|s| { u -= s.1; u < 0.0 }).unwrap_or(&SPOT[4]).0; let mut j = || r.range(-0.015, 0.015); (p[1] + j(), p[0] + j(), p[2] + j()) } else { (y, x, z) };
    let (y, x, z) = if wide && nearby() > 0.0 && r.u() < nearby() { loop { let p = [r.range(0.35, 0.60), r.range(0.60, 1.25), r.range(0.0, 0.35)]; if (0.30..0.50).contains(&len(sub(p, HAND_REST))) { break (p[1], p[0], p[2]); } } } else { (y, x, z) };
    let f = if like == Crop::Strong { r.range(28.0, 38.0) } else { pick(&PULL, r.u()) }; let k = pick(&STIFF, r.u()); let mass = r.range(0.10, 0.20);
    let rad = libm::cbrt(mass / DENSITY * 0.75 / std::f64::consts::PI); let l = r.range(0.020, 0.030); let i = 0.4 * mass * rad * rad;
    let rest = [x, y, z]; let at = [x, y + rad + l + mass * G / k, z]; let a = r.range(-0.9, 0.9); let root = add(at, [0.55 * cos(a), r.range(0.02, 0.20), 0.55 * sin(a)]); let m = ARM_OF * f; let kt = m / TURN;
    let n = 4 + (r.u() * 5.0) as usize; let leaves = (0..n).map(|_| { let t = r.range(0.0, 0.35); let b = add(at, mul(sub(root, at), t)); (add(b, [r.range(-0.07, 0.07), r.range(-0.07, 0.05), r.range(-0.07, 0.07)]), r.range(0.015, 0.030)) }).collect();
    let (push, when) = if set == Crop::Push { let a = r.range(0.0, 6.2832); let j = r.range(4.0, 8.0); ([j * cos(a), j * sin(a)], (r.range(0.5, 2.5) / DT) as usize) } else { ([0.0; 2], 0) };
    let strength = if wide { r.range(0.75, 1.35) } else { r.range(0.88, 1.15) };
    let case = Case { rim: y, near: x - 0.17, side: z, width: 0.34, span: 0.38, depth: 0.23, core: [0.5; 2], turn: 0.0, strength, mu: r.range(0.6, 1.0), junk: 0, push, when, light: 1.0, seed: r.next(), steps: true, dull: if !late { 0.0 } else if wide { r.range(0.3, 1.3) } else { 1.0 }, weary: if !tired { -1.0 } else if wide && r.u() < 0.5 { r.range(0.1, 0.7) } else { 0.0 } };
    (case, Tree { at, root, l, k, c: 0.2 * sqrt(k * mass), f, m, kt, ct: 0.4 * sqrt(kt * i), r: rad, rest, load: mass * G / f, broke: 0.0, pull: mass * G, twist: 0.0, force: [0.0; 3], tip: [x, y + rad + l, z], v: [0.0; 3], leaves })
}
/// Ana stands in front of the tree. There is no bin.
pub fn grow(model: std::sync::Arc<Model>, (case, tree): (Case, Tree)) -> Sim {
    let mass = 4.0 / 3.0 * std::f64::consts::PI * tree.r.powi(3) * DENSITY; let mut s = Sim::new(model, case); s.walls.clear(); let i = 0.4 * mass * tree.r * tree.r; let mid = s.mid_feet(); let mut t = tree;
    for p in [&mut t.at, &mut t.root, &mut t.rest, &mut t.tip].into_iter().chain(t.leaves.iter_mut().map(|l| &mut l.0)) { p[0] += mid[0]; p[2] += mid[2]; }
    s.objs = vec![Obj::new(t.rest, [1.0, 0.0, 0.0, 0.0], mass, [i; 3], vec![([0.0; 3], [0.0; 3], t.r)], [0.72, 0.16, 0.12])]; s.asleep = true; s.tree = Some(Box::new(t)); s }

/// The next apple for the same body, as on the page (ana-bin, bin_tree_next): eyes and head go to it and the arm rests for `n` control steps, then it is real. Posture, speed, strength and tiredness stay. None: she fell.
pub fn between(e: &mut Env, mut g: Sim, n: usize) -> Option<Sim> { let (p, q) = (e.sim.mid_feet(), g.mid_feet()); let by = [p[0] - q[0], 0.0, p[2] - q[2]]; let t = g.tree.as_mut().unwrap(); for p in [&mut t.at, &mut t.root, &mut t.rest, &mut t.tip].into_iter().chain(t.leaves.iter_mut().map(|l| &mut l.0)) { *p = add(*p, by); } g.objs[0].x = t.rest;
    let c = Picker::new(PICK0); e.glance = Some(g.objs[0].x); for _ in 0..n { e.t = e.t.min(LIMIT - 1); let mut x = c.relax(&e.sim); for j in HAND..HAND + 3 { x[j] = 2.0 * (-PICK0[14] - e.sim.as_two(j).0); } let u = drive(&as_action(e, &x)[..NACT]); e.step(&u, &[0.0; NJ]); if e.fell || !e.sim.finite() { return None; } }
    let mut s = e.sim.clone(); let hold = s.case.strength; s.objs = g.objs; s.asleep = true; s.case = g.case; s.case.strength = hold; s.case.weary = s.case.weary.min(0.0); s.tree = g.tree; Some(s) }

/// The scripted picker: the same muscles, reflexes and senses as the network. It finds the reddest spot in the two small images, judges the distance by its size, brings
/// the open hand along a line from below or in front until a touch, closes, and moves the hand to the hold place. The stalk breaks or it does not.
pub const NP: usize = 18;
#[derive(Clone, Debug)] pub struct Picker { pub p: [f64; NP], pub phase: u8, pub t: f64, pub est: V3, pub seen: f64, pub blind: usize, pub tries: usize, pub goal: V3, pub from: V3, pub dir: V3, pub sum: V3, /// A teacher is told where the apple is. Never for the opponent in a test.
    pub told: Option<V3>, /// Corrections of the teacher: at the break of the stalk the stored pull goes and the way to the hold starts from where the hand is (measured: no effect); above this force (N) on the thumb or on both fingers together the digits close with less, and with none at 1.3 times the force; 0 = off. The limit grows by `follow` N for each N of pull in the stalk, as a person grips firmer when the load grows.
    pub ease: bool, pub yield_at: f64, pub follow: f64, pull: f64, off: bool, /// Pick by a turn: how the teacher rolls the apple about its stalk.
    pub roll: Option<Roll>, /** `Some`: a teacher for lessons. The holding force is computed (`holding`), the integral is only a trim of at most so many N, and in the reach the goal is a fixed distance before the hand. Then almost nothing runs on in the teacher while the pupil drives. */ /** time that the digits have closed without a firm grip (s) */ pub shut: f64, /** with `now`: `sync` is on */ pub follows: bool, pub now: Option<f64>, /** with `now`: the push of the hips fades from so many degrees of backward lean on, over so many degrees more */ pub upright: (f64, f64), /** with `now`: how she folds for an apple under the height of her hips (`fold`) */ pub folds: [f64; 6], /** with `now`: stiffness of the hand in the reach and the grip, as a multiple, and speed of the reach (m/s) */ pub push: (f64, f64), /** so much more push for the lowest apples */ pub low: f64, /** wanted force on the hand (N) */ pub force: V3, turn: f64, axis: V3, want: [V3; 2], level: f64, carry: f64, fast: V3 }
/// The turn of the teacher. She rolls the apple about the stalk with the forearm and the wrist, away from the nearer end of their range, with the stalk slack. It breaks by bend and twist. Only if it holds she also pulls.
/// `firm`: grip force (N) until the break. Then the carry force for the heaviest apple and the least friction of the task, 0.2 kg and 0.6: weight and acceleration over friction on two sides, times `spare`; never under `least` (N).
#[derive(Clone, Copy, Debug)] pub struct Roll { pub rate: f64, pub most: f64, pub wrist: f64, pub lift: f64, pub firm: f64, pub spare: f64, pub least: f64, pub soft: f64 }
pub const ROLL0: Roll = Roll { rate: 2.0, most: 1.2, wrist: 0.5, lift: 0.012, firm: 22.0, spare: 1.75, least: 12.0, soft: 0.3 };
/// 0 least redness, 1 pull of a new sight, 2 look time, 3 distance before the apple, 4 approach speed, 5 contact level, 6 close time, 7 squeeze, 8 narrowest grip, 9 pull speed, 10 stiffness, 11 damping, 12 integral gain, 13 turning stiffness, 14 opening, 15 way past the apple, 16 height of the line's start, 17 scale of the size
/// Tuned for 60 minutes with one process, seed 1 (docs/people-body/rummage/ana/orchard/tune-1.txt).
pub const PICK0: [f64; NP] = [0.4456, 0.5603, 0.6638, 0.1798, 0.2901, 0.4385, 0.4445, 0.6309, -1.3448, 0.3300, 571.3181, 21.6791, 693.9724, 5.5691, 0.9014, 0.0385, 1.2556, 0.9972];
/// The force (N) on the hand that gives it no acceleration at this moment: it carries the weight of the arm and works against the posture reflex and the soft ends. F = (J M^-1 J^T)^-1 J M^-1 t, with t the missing
/// torque of the seven joints of the right arm. `n`: moment on the hand that is there too. It is a function of the present state only.
pub fn holding(s: &Sim, n: V3) -> V3 { const K: usize = HAND - ARM; let g = s.grip(); let t = s.missing(); let col: [[f64; 3]; K] = std::array::from_fn(|k| { let a = s.kin.s[ARM + 6 + k]; [0, 1, 2].map(|i| { let mut f = [0.0; 3]; f[i] = 1.0; a.dot(Sf { n: cross(sub(g, s.x), f), f }) }) });
    let mut a = [[0.0; K + 4]; K]; for i in 0..K { for j in 0..K { let (p, q) = (ARM + 6 + i.max(j), ARM + 6 + i.min(j)); a[i][j] = s.kin.m[p][q]; } a[i][i] += 0.01; for c in 0..3 { a[i][K + c] = col[i][c]; } a[i][K + 3] = t[ARM + i] - s.kin.s[ARM + 6 + i].dot(Sf { n, f: [0.0; 3] }); } gauss(&mut a);
    let mut b = [[0.0; 4]; 3]; for i in 0..3 { for c in 0..4 { b[i][c] = (0..K).map(|k| col[k][i] * a[k][K + c]).sum(); } b[i][i] += 0.02; } gauss(&mut b); [b[0][3], b[1][3], b[2][3]] }
fn gauss<const N: usize, const W: usize>(a: &mut [[f64; W]; N]) { for p in 0..N { let d = a[p][p]; for q in p..W { a[p][q] /= d; } for k in 0..N { if k != p { let f = a[k][p]; for q in p..W { a[k][q] -= f * a[p][q]; } } } } }
/// Environment UPRIGHT=from,over: for the search of these two values (lean3 with OFF=teacher). 90,1 is the old teacher.
fn upright() -> (f64, f64) { std::env::var("UPRIGHT").ok().map_or((2.0, 4.0), |x| { let v: Vec<f64> = x.split(',').map(|y| y.parse().unwrap()).collect(); (v[0], v[1]) }) }
/// Environment FOLD=knees,more,hinge,more,back,hold: for the search of these values (bend3 with WHO=teacher). Knees and forward tilt of the pelvis for an apple at the height of the hips (degrees), how much more for each metre lower, share of the reach torque that the back keeps, the same when she holds the picked apple. 0,0,0,0,1,1 is the teacher before.
fn folds() -> [f64; 6] { std::env::var("FOLD").ok().map_or(FOLD0, |x| { let v: Vec<f64> = x.split(',').map(|y| y.parse().unwrap()).collect(); [v[0], v[1], v[2], v[3], v[4], v[5]] }) }
pub const FOLD0: [f64; 6] = [15.0, 40.0, 10.0, 30.0, 0.7, 0.0];
impl Picker {
    /// A low apple belongs to hips and knees too. The same set points as in the stance reflex: a crouch bends knee, hip and ankle 1 : 0.5 : 0.5, and the pelvis tilts forward over the hips. A function of the place of the apple and the phase only.
    fn fold(&self, s: &Sim, t: &mut [f64; NJ]) { let f = self.folds; if self.phase == 3 && self.off { for j in 0..3 { t[SPINE + j] *= f[5]; } } if self.phase > 2 && (self.phase != 3 || self.off) { return; } let low = HIP_Y - self.est[1]; let on = ((low + 0.10) / 0.10).clamp(0.0, 1.0); if on == 0.0 { return; } let deep = low.max(0.0); let (c, h) = (on * (f[0] + f[1] * deep).to_radians(), on * (f[2] + f[3] * deep).to_radians()); let p = &s.reflex.p;
        t[SPINE] *= 1.0 - on * (1.0 - f[4]); for l in [RLEG, LLEG] { t[l] += p[7] * (0.5 * c + h); t[l + 3] += p[15] * c; t[l + 4] += 15.0 * 0.5 * c; for j in l..l + 3 { t[j] += 0.5 * p[3] * sin(h) * s.kin.s[j + 6].w[2]; } } }
    /// After a loss: a weak pull to the resting pose, the arm at her side. It must be active, because the posture reflex carries the weight of the arm: with no drive the hand sinks only 4 to 7 cm in 6 s (after3).
    pub fn relax(&self, s: &Sim) -> [f64; NJ] { rest_arm(s) }
    /// For lessons: the phase follows the present state, not only the clock, because she drives and the teacher watches. A grip is a thumb and both fingers with force. She turns only while thumb and a finger press;
    /// she closes as long as the apple is in reach of the digits; when the apple is off and out of the hand, the arm goes down slowly (phase 5, `relax`).
    fn sync(&mut self, e: &Env) { let s = &e.sim; let g = s.grip(); let d = sub(g, self.est); let deep = dot(d, self.dir); let side = len(sub(d, mul(self.dir, deep))); let (th, a, b) = (s.push(THUMB, CORE), s.push(FINGER, CORE), s.push(FINGER2, CORE)); let whole = s.tree.as_ref().is_some_and(|t| t.whole());
        let firm = th > 4.0 && a + b > 4.0 && a.min(b) > 1.5; let weak = th < 1.0 || a + b < 1.0; let was = self.phase;
        if !whole && len(d) > 0.12 { self.phase = 5; } else if firm && self.phase != 3 && self.t > 0.4 { if whole { self.phase = 3; self.turn = 0.0; } else { self.takes(e); } }
        else if self.phase == 0 && self.t > self.p[2] && side < 0.04 && deep > -self.p[3] { self.phase = 1; }
        else if self.phase == 3 && whole && weak && self.t > 0.2 && len(d) < 0.06 && self.shut < 1.2 && self.turn < self.roll.map_or(9.0, |o| o.most) { self.phase = 2; self.shut += 0.2; } // not two sides: close again before the turn goes on
        if self.phase != was { self.t = 0.0; self.off = !whole; } }
    /// The teacher takes over at the moment when the apple is off and in the hand: it only carries.
    pub fn takes(&mut self, e: &Env) { let s = &e.sim; let r = &s.palm_two(); self.phase = 3; self.t = 0.6; self.turn = 9.0; self.off = true; self.sum = [0.0; 3]; self.goal = s.grip(); self.want = [[-r[0][1], -r[1][1], -r[2][1]], [r[0][2], r[1][2], r[2][2]]]; self.pull = s.push(THUMB, CORE).max(s.push(FINGER, CORE) + s.push(FINGER2, CORE)).max(12.0); self.level = 0.0; }
    /// Direction of the reach.
    pub fn way(&self) -> V3 { self.dir }
    /// The same teacher, started again at this moment: it keeps the phase, its clock and the number of tries, but no integral, and its goal is the hand.
    pub fn again(&self, e: &Env) -> Picker { let mut c = self.clone(); c.sum = [0.0; 3]; c.goal = e.sim.grip(); c }
    pub fn new(p: [f64; NP]) -> Picker { Picker { p, phase: 0, t: 0.0, est: [0.44, 1.35, 0.17], seen: 0.0, blind: 0, tries: 0, goal: [0.0; 3], from: [0.0; 3], dir: [0.0, 1.0, 0.0], sum: [0.0; 3], told: None, ease: false, yield_at: 0.0, follow: 0.0, pull: 0.0, off: false, roll: None, shut: 0.0, follows: true, now: None, push: (0.7, 1.5), low: 1.0, upright: upright(), folds: folds(), force: [0.0; 3], turn: 0.0, axis: [0.0; 3], want: [[0.0; 3]; 2], level: 0.3, carry: 0.0, fast: [0.0; 3] } }
    /// What the script remembers, as targets for the memory of the network in the lessons.
    pub fn state(&self, e: &Env) -> [f32; NMEM] { let o = e.origin(); let g = [(self.goal[0] - o[0] - 0.42) * 6.0, (self.goal[1] - LIFT - 0.45) * 5.0, (self.goal[2] - o[2] - 0.11) * 6.0]; let mut m = [0f32; NMEM]; if self.phase < 5 { m[self.phase as usize] = 1.5; } for i in 0..3 { m[5 + i] = g[i] as f32; m[8 + i] = (self.sum[i] / 80.0) as f32; } m[11] = (self.t / 1.5).min(2.5) as f32; m[12] = (self.tries as f32 / 2.0).min(2.5); m }
    fn spot(&mut self, e: &Env) {
        let p = &self.p; let g = &e.view; let (nc, nr, half) = eye::FIELDS[1]; let s = &e.sim; let (a, b) = (s.place(FORE, [0.0; 3]), add(s.grip(), mul(sub(s.grip(), s.place(PALM, [0.0; 3])), 0.6)));
        // Her body sense tells where her own hand and forearm are; she does not take their red for the apple.
        let own = |n: usize| { let d = mv(&g.r, unit(add(e.ray(4 * n), e.ray(4 * n + 3)))); (0..7).any(|i| { let q = sub(add(a, mul(sub(b, a), i as f64 / 6.0)), g.o); let t = dot(q, d); t > 0.0 && len(sub(q, mul(d, t))) < 0.055 }) };
        let at = |x: usize, y: usize| { let n = eye::WIDE + y * nc + x; if own(n) { 0.0 } else { e.image[2 * n + 1] as f64 + 0.4 } }; let (mut best, mut peak) = (p[0], None);
        // The mean of nine pixels, against the noise.
        for y in 0..nr { for x in 0..nc { let (mut m, mut n) = (0.0, 0.0); for b in y.saturating_sub(1)..(y + 2).min(nr) { for a in x.saturating_sub(1)..(x + 2).min(nc) { m += at(a, b); n += 1.0; } } if m / n > best { best = m / n; peak = Some((x, y)); } } }
        let Some((px, py)) = peak else { // nothing in the narrow image: turn to the reddest pixel of the wide one
            let (wc, wr, _) = eye::FIELDS[0]; let (mut b, mut d) = (0.45, None); for n in 0..wc * wr { if own(n) { continue; } let k = e.image[2 * n + 1] as f64 + 0.4; if k > b { b = k; d = Some(n); } }
            if let Some(n) = d { let d = mv(&g.r, unit(add(e.ray(4 * n), e.ray(4 * n + 3)))); let l = len(sub(self.est, g.o)); if d[0] > 0.2 { self.est = add(g.o, mul(d, l)); } }
            else { self.blind += 1; if self.blind > 1 { let i = self.blind % 10; let m = e.origin(); self.est = [m[0] + 0.45, [1.35, 1.62, 1.85, 1.05, 0.75][i / 2], m[2] + [0.02, 0.32][(i + i / 2) % 2]]; } } return }; self.blind = 0;
        let (mut s, mut w) = ([0.0; 3], 0.0); for y in py.saturating_sub(4)..(py + 5).min(nr) { for x in px.saturating_sub(4)..(px + 5).min(nc) { let k = at(x, y).max(0.0); if k > 0.35 * best { let n = 4 * (eye::WIDE + y * nc + x); s = add(s, mul(unit(add(e.ray(n), e.ray(n + 3))), k)); w += (k / best).min(1.0); } } }
        // w pixels, each (2 tan(half) / columns) wide: the disc has the half angle a, a usual apple has a radius of 34 mm.
        let px = 2.0 * libm::tan(half) / nc as f64; let a = sqrt(w / std::f64::consts::PI) * px * p[17]; let l = (0.034 / a.max(0.02)).clamp(0.30, 1.5); let x = add(g.o, mul(mv(&g.r, unit(s)), l)); let k = if self.seen == 0.0 || len(sub(x, self.est)) > 0.25 { 1.0 } else { p[1] };
        self.est = add(self.est, mul(sub(x, self.est), k)); self.seen += 1.0; }
    pub fn go(&mut self, e: &mut Env) -> f64 { let x = self.act(e); e.believe(self.est); e.step(&[0.0; NM], &x) }
    pub fn act(&mut self, e: &Env) -> [f64; NJ] {
        let mut p = self.p; let dt = SUB as f64 * DT; self.t += dt; let s = &e.sim; let g = s.grip(); let mid = e.origin(); let mut close = false;
        if e.t == 0 { self.goal = g; self.est = add(self.est, [mid[0], 0.0, mid[2]]); }
        let toward = |a: V3, b: V3, v: f64| { let d = sub(b, a); let l = len(d); if l > v { add(a, mul(d, v / l)) } else { b } };
        // Her own hand is red too: near the apple she keeps the last estimate.
        if let Some(x) = self.told { self.est = x; self.seen = 1.0; } else if e.t % 3 == 0 && (self.phase == 0 || self.phase == 1 && len(sub(g, self.est)) > 0.22) { self.spot(e); }
        if self.phase < 2 { self.dir = unit(sub(self.est, [mid[0] - 0.02, p[16], mid[2] + 0.20])); }
        if self.now.is_some() && self.follows && e.t > 0 { self.sync(e); if self.phase == 5 { self.goal = g; self.sum = [0.0; 3]; self.force = [0.0; 3]; return self.relax(s); } }
        match self.phase {
            0 => { let ring = [[0.0, 0.0], [0.0, 1.0], [0.0, -1.0], [1.0, 0.0], [-1.0, 0.0]][self.tries % 5]; self.from = add(sub(self.est, mul(self.dir, p[3])), [0.0, 0.025 * ring[0], 0.025 * ring[1]]);
                if self.t > 0.5 * p[2] { self.goal = toward(self.goal, self.from, 1.2 * dt); } if self.t > p[2] && self.seen > 0.0 && (len(sub(g, self.from)) < 0.04 || self.t > 3.0) { self.phase = 1; self.t = 0.0; self.goal = self.from; } }
            1 => { let deep = dot(sub(g, self.est), self.dir); self.goal = add(self.goal, mul(self.dir, p[4] * dt)); if len(sub(self.goal, g)) > 0.10 { self.goal = add(g, mul(unit(sub(self.goal, g)), 0.10)); }
                let palm = e.touch[6].max(e.touch[0]).max(e.touch[2]).max(e.touch[4]); if palm > p[5] || deep > p[15] || self.t > 2.5 { self.phase = 2; self.t = 0.0; self.goal = g; } }
            2 => { close = true; if self.t > p[6] { let q = |j| s.as_two(j).0; let w = q(HAND).min(q(HAND + 1)) + q(HAND + 2); self.t = 0.0; let both = s.push(THUMB, CORE).min(s.push(FINGER, CORE) + s.push(FINGER2, CORE)) > 4.0 && (self.tries > 3 || s.push(FINGER, CORE).min(s.push(FINGER2, CORE)) > 1.5); self.phase = if self.now.is_some() && self.follows && !both && len(sub(g, self.est)) < 0.06 && self.shut < 1.2 { self.shut += p[6]; 2 } else if if self.roll.is_some() { both } else { w > p[8] && w < 1.2 } { 3 } else { 4 }; /* the turn judges a grip by the force on both sides, with both fingers (one finger lets the apple roll out), not by how far the digits close */ } }
            3 if self.roll.is_some() => { close = true; let o = self.roll.unwrap(); let r = &s.palm_two(); let whole = s.tree.as_ref().is_some_and(|t| t.whole());
                if self.turn == 0.0 { self.from = g; self.goal = g; self.sum = mul(self.sum, 0.5); self.want = [[-r[0][1], -r[1][1], -r[2][1]], [r[0][2], r[1][2], r[2][2]]]; let far = super::comfort::away(&s.model, &s.q); let way = |j: usize| if far[j] > 0.0 { -1.0 } else { 1.0 };
                    self.axis = unit(add(mul(s.kin.s[ARM + 10].w, way(ARM + 4)), mul(s.kin.s[ARM + 11].w, o.wrist * way(ARM + 5)))); }
                if whole && self.turn < o.most { let a = o.rate * dt; self.turn += a; let k = self.axis; for v in self.want.iter_mut() { *v = add(add(mul(*v, cos(a)), mul(cross(k, *v), sin(a))), mul(k, dot(k, *v) * (1.0 - cos(a)))); } self.goal = add(self.from, [0.0, o.lift * (self.turn / (0.3 * o.most)).min(1.0), 0.0]); }
                else { if !whole && !self.off { self.off = true; self.goal = g; self.sum = [0.0; 3]; } let hold = [mid[0] + 0.32, 1.08, mid[2] + 0.18]; self.goal = toward(self.goal, hold, p[9] * dt);
                    if !whole { let aim = unit([1.0, 0.1, -0.1]); let side = unit(sub([0.0, 0.0, 1.0], mul(aim, aim[2]))); for (v, t) in self.want.iter_mut().zip([aim, side]) { *v = unit(add(mul(*v, 1.0 - 1.5 * dt), mul(t, 1.5 * dt))); } } }
                if e.touch[..6].iter().sum::<f64>() < 0.05 && self.t > 0.4 { self.phase = 4; self.t = 0.0; } }
            3 => { close = true; let hold = [mid[0] + 0.32, 1.08, mid[2] + 0.18]; self.goal = toward(self.goal, hold, p[9] * dt); if e.touch[..6].iter().sum::<f64>() < 0.05 && self.t > 0.4 { self.phase = 4; self.t = 0.0; } }
            _ => { let back = sub(self.est, mul(self.dir, 0.16)); self.goal = toward(self.goal, back, 0.8 * dt); if self.t > 0.7 { self.tries += 1; self.shut = 0.0; self.phase = 0; self.t = 0.0; self.sum = [0.0; 3]; self.turn = 0.0; } } }
        if self.ease && self.phase == 3 && !self.off && s.tree.as_ref().is_some_and(|t| !t.whole()) { self.off = true; self.sum = [0.0; 3]; self.goal = g; }
        // The wanted force and moment on the hand, as in the script of the bin.
        if self.now.is_some() { if self.phase == 1 || self.phase == 2 { p[10] *= self.push.0; p[11] *= sqrt(self.push.0); } let lead = |v: f64| v * p[11] / p[10]; let down = ((1.25 - self.est[1]) / 0.35).clamp(0.0, 1.0); /* she must lean for a low apple */ // so far before the hand, the pull and the damping agree at the speed v
            let most = match self.phase { 0 | 4 => { let to = if self.phase == 0 { self.from } else { sub(self.est, mul(self.dir, 0.16)) }; self.goal = if self.phase == 4 || self.t > 0.5 * p[2] { to } else { g }; lead(if self.phase == 0 { 1.2 } else { 0.8 }) } 1 | 2 => { let d = sub(g, self.est); self.goal = add(self.est, mul(self.dir, dot(d, self.dir) + if self.phase == 1 { lead(self.push.1 * (1.0 + self.low * down)) } else { 0.0 })); 0.09 * (1.0 + self.low * down) } _ => 0.06 }; let d = sub(self.goal, g); if len(d) > most { self.goal = add(g, mul(d, most / len(d))); } }
        let v = s.speed_at(PALM, g); let err = sub(self.goal, g); self.sum = add(self.sum, mul(err, p[12] * dt)); let most = self.now.unwrap_or(120.0); let big = len(self.sum); if big > most { self.sum = mul(self.sum, most / big); }
        let f = sub(add(mul(err, p[10]), self.sum), mul(v, p[11])); self.force = f; let r = &s.palm_two(); let tip = [-r[0][1], -r[1][1], -r[2][1]]; let out = [r[0][2], r[1][2], r[2][2]]; let w = s.kin.vel[PALM].w;
        let aim = if self.phase == 3 && self.t > 0.5 { unit([1.0, 0.1, -0.1]) } else { self.dir }; let side = unit(sub([0.0, 0.0, 1.0], mul(aim, aim[2]))); let n = sub(mul(add(cross(tip, aim), mul(cross(out, side), 0.5)), p[13]), mul(w, 0.08 * p[13]));
        let n = if self.roll.is_some() && self.phase == 3 { sub(mul(add(cross(tip, self.want[0]), mul(cross(out, self.want[1]), 0.5)), p[13]), mul(w, 0.08 * p[13])) } else { n };
        let f = if self.now.is_some() { add(self.force, holding(s, n)) } else { self.force }; let l = len(f); let f = if l > 180.0 { mul(f, 180.0 / l) } else { f }; self.force = f; let wr = Sf { n: add(cross(sub(g, s.x), f), n), f }; let mut t = [0.0; NJ]; for d in s.model.depth[HAND + 6].iter().filter(|d| **d >= 6) { t[d - 6] = s.kin.s[*d].dot(wr); }
        let hips = if self.now.is_some() { let back = (e.tall - e.trunk()).to_degrees(); 1.0 - ((back - self.upright.0) / self.upright.1).clamp(0.0, 1.0) } else { 1.0 }; for l in [RLEG, LLEG] { for j in l..l + 3 { t[j] = -0.5 * hips * s.kin.s[j + 6].dot(wr); } } if self.now.is_some() { self.fold(s, &mut t); }
        let now = s.tree.as_ref().map_or(0.0, |t| if t.whole() { len(t.force) } else { 0.0 }); self.pull = now.max(self.pull * (1.0 - dt / 1.0)); // the grip follows the load up at once and down in about 1 s
        if let Some(o) = self.roll { // grip by force: the torque follows the error between the wanted and the felt force
            let a = len(mul(sub(v, self.fast), 1.0 / dt)).min(8.0); self.fast = v; self.carry = a.max(self.carry * (1.0 - 2.0 * dt)); let light = (o.spare * 0.2 * (G + self.carry) / (2.0 * 0.6)).max(o.least); let whole = s.tree.as_ref().is_some_and(|t| t.whole());
            let want = if whole { o.firm } else { light }; let push = s.push(THUMB, CORE).max(s.push(FINGER, CORE) + s.push(FINGER2, CORE)); if !close { self.level = 0.0; self.pull = 0.0; } else { self.pull += (want - self.pull) * (dt / if whole { 0.15 } else { o.soft }).min(1.0); self.level = (self.level + 0.02 * (self.pull - push) * dt * 3.0).clamp(-0.25, 0.4); }
            for (j, sg) in [(HAND, 1.0), (HAND + 1, 1.0), (HAND + 2, 1.6)] { t[j] = if close { sg * p[7] * (self.pull / 50.0 + self.level).clamp(0.03, 1.0) } else { 2.0 * (-p[14] - s.as_two(j).0) }; } return t; }
        for (j, sg) in [(HAND, 1.0), (HAND + 1, 1.0), (HAND + 2, 1.6)] { t[j] = if close { let push = if self.yield_at > 0.0 { s.push(THUMB, CORE).max(s.push(FINGER, CORE) + s.push(FINGER2, CORE)) } else { 0.0 }; let most = self.yield_at + self.follow * self.pull; let less = if self.yield_at > 0.0 { ((1.3 * most - push) / (0.3 * most)).clamp(0.0, 1.0) } else { 1.0 }; let less = if self.phase == 2 && self.yield_at > 0.0 { less * (0.35 + 0.65 * (self.t / 0.35).min(1.0)) } else { less }; sg * p[7] * less } else { 2.0 * (-p[14] - s.as_two(j).0) }; } t }
}
/// Number of the values of the teacher: those of the script, then the limit of the grip force (N), how it follows the pull, and the damping torque share of the wrist rule (N m).
pub const NTEACH: usize = NP + 3;
/// The teacher before the common tuning: the script, no limit of the force, a wrist that keeps from the end of its range.
pub const TEACH0: [f64; NTEACH] = { let mut o = [0.0; NTEACH]; let mut i = 0; while i < NP { o[i] = PICK0[i]; i += 1; } o[NP + 2] = 5.0; o };
pub fn teacher(p: &[f64; NTEACH]) -> Picker { let mut q = [0.0; NP]; q.copy_from_slice(&p[..NP]); let mut c = Picker::new(q); c.ease = p[NP] > 0.0; c.yield_at = p[NP]; c.follow = p[NP + 1]; c }
/// The teacher as a guide for her posture only (train3 with ANCHOR): back, legs, neck and the free arm; the reaching arm only after a loss, when it must go down. NaN: no advice.
pub fn guide() -> Picker { let mut c = Picker::new(PICK0); c.roll = Some(ROLL0); c.now = Some(10.0); c }
/// `part`: advice only where the teacher is better than she is: a low apple, the hold and the time after a loss, not the reach to an apple over the hips. True: she lost it now.
pub fn stance(e: &Env, c: &mut Picker, part: bool, out: &mut [f32]) -> bool { let a = taught(e, c, 5.0); if part && c.phase != 5 && !(c.phase == 3 && c.off) && c.est[1] > HIP_Y + 0.15 { out[..NDRIVE].fill(f32::NAN); return false; } for j in 0..NDRIVE { out[j] = if j < BJ && (!(ARM..LARM).contains(&j) || c.phase == 5 && j < HAND) { a[j] } else { f32::NAN }; } c.phase == 5 }
/// Drives of the teacher: it is told where the apple is, and a torque of forearm or wrist toward the end of the range fades to zero at 70 % of the range; from 60 % on a torque pulls back.
pub fn taught(e: &Env, c: &mut Picker, wrist: f64) -> [f32; NACT] { c.told = Some(e.sim.objs[0].x); let mut x = c.act(e); if wrist > 0.0 { let far = super::comfort::away(&e.sim.model, &e.sim.q); for j in ARM + 4..ARM + 7 { let d = far[j].signum() * (far[j].abs() - 0.6).max(0.0); if far[j] * x[j] > 0.0 { x[j] *= (1.0 - far[j].abs() / 0.7).max(0.0); } x[j] -= wrist * d + 0.02 * wrist * e.sim.qd[j + 6]; } } as_action(e, &x) }

/// Arm support and damping only. Digit effort belongs to the hand policy.
pub fn rest_arm(s: &Sim) -> [f64; NJ] { let far = super::comfort::away(&s.model, &s.q); let miss = s.missing(); let mut t = [0.0; NJ]; for j in ARM..HAND { let (k, most, c) = if j < ARM + 4 { (20.0, 5.0, 2.5) } else { (1.5, 0.4, 0.08) }; t[j] = miss[j] + (-k * far[j]).clamp(-most, most) - c * s.qd[j + 6]; } t }
