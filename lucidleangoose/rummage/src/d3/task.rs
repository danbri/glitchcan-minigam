//! The apple-core task for the standing body: cases, senses, the training judge and the scripted opponent.
use super::{body::*, eye, hand, math::*, mood::{self, Mood}, step::{Phase, Stepper, STEP}, world::*};
use crate::sim::Rng;
use libm::exp;
use std::sync::Arc;
/// The policy drives each antagonist pair (one signed value: more on one muscle, less on the other) and the co-contraction of four groups.
/// The last outputs drive no muscle: they are a small memory that she writes and reads at the next step (what she is doing, where her hand goes).
pub const NDRIVE: usize = BJ + 4; pub const NMEM: usize = 13; pub const NACT: usize = NDRIVE + NMEM;
/// What she believes: core (x, y, z), rim height, near wall, side of the bin. It is her own network output of the step before.
pub const NBEL: usize = 6;
pub const NT: usize = 11; /// The newest inputs come first: joint angles (share of the range) and the capacity of each muscle. An older network gets them with zero weights (brain.rs).
pub const NINNER: usize = BJ + BM + BJ + 5 + BM;
/// Cost of effort for each control step. Environment EFFORT changes it.
pub fn effort_cost() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("EFFORT").ok().and_then(|x| x.parse().ok()).unwrap_or(0.5)) }
/// Cost of discomfort for each control step. Environment COMFORT changes it for a trial of the cost.
pub fn comfort_cost() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("COMFORT").ok().and_then(|x| x.parse().ok()).unwrap_or(0.02)) } pub const NBODY: usize = NINNER + 3 * BM + 3 * NT + 6 + 8 + 6 + 11 + 9 + 1 + 6; pub const NOWN: usize = NBODY + 2 * NBEL + NMEM; // senses without sight, with the belief
pub const NOBS: usize = NOWN + eye::NIMG; pub const NPRIV: usize = NOWN + 34;
/// What the policy does with the eyes of the wide retina: move the gaze to her right and up from the believed core, and hold the red reflex back.
pub const NLOOK: usize = 3; pub const NFULL: usize = NOBS + eye::NFOV;
/// With a Mood (mood.rs): its state for the main network, and a bias of the attention for each patch.
pub const NFEEL: usize = mood::NSTATE + eye::NPATCH; pub const NMOST: usize = NFULL + NFEEL;
pub const LIMIT: usize = 360; pub const HOLD: usize = 10; /// Practice goes on for this many control steps after a win (3 s): she must keep the core.
pub const AFTER: usize = 90;
/// The same in practice: longer, so that the end of the hold is never near the end that the tests measure.
pub const LONG: usize = 150;
/// Groups of senses that a test can remove.
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Cut { None, Sight, Dim, Touch, Balance, Feet, Length, Speed, Load, Hand, /** joint angles */ Angle, /** capacity that is left */ Left, /** distance from the resting posture, and ache */ Comfort, /** the drives that she sent */ Sent,
    /// Only for the wide retina: nothing beyond 25 degrees; no detail inside 12 degrees. For both kinds of eye: no colour. For the network: equal attention to all patches.
    Wide, Fine, Red, Flat }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Set { Practice, Height, Place, Strength, All, Push, Shape, Wide, /** Practice cases with a dull body sense (1.5 times that of the age) and tired muscles (up to 60 %). */ Body, /** Practice cases, but the bin stands farther to a side than any practice bin (0.04 to 0.18 m): -0.04 to 0.03 or 0.19 to 0.26 m. Never practised. */ Beside }
/// Wide is what she practises since body 2: 40 % of the cases from Practice, the others with any bin height and strength: a quarter of all
/// cases has a rim above 0.75 m and a fifth has a strength above 130 %. So Height and Strength are
/// practised ranges, and Place, Push and Shape (narrower or wider, deep bins, nearer or farther) stay unseen.
pub const SETS: [Set; 7] = [Set::Practice, Set::Height, Set::Place, Set::Strength, Set::All, Set::Push, Set::Shape];
/// Steps are part of practice (Wide). For a test, the environment says it for every set: STEPS=1 or STEPS=0.
fn steps(set: Set) -> bool { static S: std::sync::OnceLock<Option<bool>> = std::sync::OnceLock::new(); S.get_or_init(|| std::env::var("STEPS").ok().map(|x| x == "1")).unwrap_or(set == Set::Wide) }
/// Size of the extra cost of a knock deeper than 1.5 mm, in practice (environment KNOCK, usual 0).
/// Practice only (GROW=1 in train3): share of the costs for pose, effort, knocks and a drop after the win. Usual 1. With full costs from the start a beginner learns not to try: her first lifts are dropped, and a lift with a drop paid 2 - 4 (run 51228908490).
pub static TOLL: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0x3ff0_0000_0000_0000);
/// Practice only (NEAR=1 in train3): 1 = nearly all part-way starts are with the open hand at the core, 0 = the usual mix.
pub static CLOSE: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
fn close(z: f64) -> f64 { let c = f64::from_bits(CLOSE.load(std::sync::atomic::Ordering::Relaxed)); if c > 0.0 { z * (1.0 - 0.8 * c) } else { z } }
/// Practice at the tree (STRIKE): cost for each m/s over 0.35 m/s of the hand at the first touch. Without it she struck the apple down (run 51228501790). The script comes with about 0.3 m/s.
fn strike_cost() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("STRIKE").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0)) }
/// Practice only (FAIR=1): a drop after the win costs at most what the lift paid (2), so a try is never worth less than no try.
fn drop_cost() -> f64 { static S: std::sync::OnceLock<bool> = std::sync::OnceLock::new(); if *S.get_or_init(|| std::env::var("FAIR").is_ok()) { 2.0 } else { 4.0 } }
/// Practice only (LEAN=1, at the tree): 0.02 in each step for each 5 degrees that the trunk leans back beyond the first 3 (lean3). A counterweight for the arm needs about 5.
fn lean_cost() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("LEAN").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0)) }
/// Practice only (STOOP=n, at the tree): price for a back that bends more than its share (`stoop`), 0.02 n per step for each 5 degrees, at most three times that. In the hold it makes the pay smaller, after a lost apple it costs a little.
fn stoop_cost() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("STOOP").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0)) }
/// Practice only (SNAP=n, at the tree): price for a stalk that breaks before thumb and finger have held the apple.
fn snap_cost() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("SNAP").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0)) }
/// Practice only (WING=6, at the tree): how much an upper arm that stands away from the body makes the pay for holding smaller, for each radian over 15 degrees.
fn wing_cost() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("WING").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0)) }
/// Practice only (AFTER=1, at the tree): the trial goes on for 3 s after the lost apple is on the ground, and a raised right arm costs. Without this she never practised that moment and kept the arm up (after3).
fn aftermath() -> usize { static S: std::sync::OnceLock<bool> = std::sync::OnceLock::new(); if *S.get_or_init(|| std::env::var("AFTER").is_ok_and(|x| x == "1")) { 90 } else { 0 } }
/// The line about the trunk for every table of poses. The first number has a limit for a new network: worst under 10 degrees, median under 6 (docs/people-body/orchard-pick.md).
pub fn stance_line(v: &[[f64; 5]]) -> String { let q = |k: usize, s: f64, p: f64| { let mut x: Vec<f64> = v.iter().map(|a| s * a[k]).collect(); x.sort_by(f64::total_cmp); if x.is_empty() { f64::NAN } else { x[((x.len() - 1) as f64 * p) as usize] } };
    format!("Trunk against quiet standing: most back in the first 1.5 s, median {:.1}, worst {:.1} degrees; in the whole trial back {:.1}, {:.1}, forward {:.1}, {:.1}. First 1.5 s, bend backward: low back {:.1}, {:.1} (limit 20), neck {:.1}, {:.1} (limit 45)", q(0, -1.0, 0.5), q(0, -1.0, 1.0), q(1, -1.0, 0.5), q(1, -1.0, 1.0), q(2, 1.0, 0.5), q(2, 1.0, 1.0), q(3, -1.0, 0.5), q(3, -1.0, 1.0), q(4, -1.0, 0.5), q(4, -1.0, 1.0)) }
pub fn toll() -> f64 { f64::from_bits(TOLL.load(std::sync::atomic::Ordering::Relaxed)) }
fn knock_cost() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("KNOCK").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0)) }
/// The inner body sense with noise and delay, and fatigue: as `steps`, environment INNER=1 or 0.
pub fn inner(set: Set) -> bool { static S: std::sync::OnceLock<Option<bool>> = std::sync::OnceLock::new(); S.get_or_init(|| std::env::var("INNER").ok().map(|x| x == "1")).unwrap_or(set == Set::Wide || set == Set::Body) }
/// With steps, a trial also ends when the middle of her feet is farther than this from its start (m, her own size): she left the bin.
pub const LEAVE: f64 = 0.40;
/// Practice only (PLACE=<share>): this share of the practice bins has the core in the outer band of the floor, as in the set Place. Then Place is a practised range, not a new one.
fn outer() -> f64 { static S: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *S.get_or_init(|| std::env::var("PLACE").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0)) }
pub fn draw(set: Set, r: &mut Rng) -> Case {
    let two = |r: &mut Rng, a: f64, b: f64, c: f64, d: f64| if r.u() < 0.5 { r.range(a, b) } else { r.range(c, d) }; let all = set == Set::All; let wide = set == Set::Wide && r.u() < 0.6; let shape = set == Set::Shape;
    let rim = if set == Set::Height || all { two(r, 0.56, 0.61, 0.73, 0.78) } else if wide { if r.u() < 0.42 { r.range(0.75, 0.80) } else { r.range(0.55, 0.75) } } else { r.range(0.62, 0.72) };
    // Place: one of the two directions, or both, lies in the outer band of the floor.
    let edge = set == Set::Wide && outer() > 0.0 && r.u() < outer(); let core = if set == Set::Place || all || edge { let a = two(r, 0.0, 0.15, 0.85, 1.0); let b = r.u(); if r.u() < 0.5 { [a, b] } else { [b, a] } } else { [r.range(0.2, 0.8), r.range(0.2, 0.8)] };
    let strength = if set == Set::Strength || all { two(r, 0.70, 0.82, 1.2, 1.4) } else if wide { let u = r.u(); if u < 0.4 { r.range(0.5, 1.0) } else if u < 0.65 { r.range(1.0, 1.3) } else { r.range(1.3, 1.5) } } else { r.range(0.88, 1.15) };
    let (push, when) = if set == Set::Push { let a = r.range(0.0, 6.2832); let j = r.range(4.0, 8.0); ([j * libm::cos(a), j * libm::sin(a)], (r.range(1.0, 3.0) / DT) as usize) } else { ([0.0; 2], 0) };
    let on = inner(set); Case { rim, core, strength, push, when, near: if shape { two(r, 0.24, 0.26, 0.34, 0.36) } else { r.range(0.27, 0.33) }, side: if set == Set::Beside { two(r, -0.04, 0.03, 0.19, 0.26) } else { r.range(0.04, 0.18) }, width: if shape { two(r, 0.28, 0.31, 0.39, 0.42) } else { r.range(0.32, 0.38) }, span: r.range(0.34, 0.42), depth: if shape { r.range(0.27, 0.30) } else { r.range(0.20, 0.26) }, turn: r.range(-3.1, 3.1), mu: r.range(0.6, 1.0), junk: (r.u() * 3.0) as usize, light: 1.0, seed: r.next(), steps: steps(set), dull: if on { if set == Set::Body { 1.5 } else if set == Set::Wide { if r.u() < 0.2 { r.range(1.2, 1.6) } else { r.range(0.3, 1.2) } } else { 1.0 } } else { 0.0 }, weary: if !on { -1.0 } else if set == Set::Body { 0.6 } else if set == Set::Wide && r.u() < 0.5 { r.range(0.1, 0.7) } else { 0.0 } }
}
fn grey(col: &mut [V3]) { for c in col { *c = [0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]; 3]; } }
/// The wide retina of one body: the image that has arrived, the one on its way, and the eyes.
#[derive(Clone)] pub struct Fov { pub img: Vec<f32>, coming: Vec<f32>, pub view: eye::Gaze, pub next: eye::Gaze, pub eyes: eye::Eyes, rng: Rng, glim: [Vec<[f32; 2]>; 3], hint: Rng, was: eye::Gaze, /// What moved, on the base grid, and the share of the field that moved.
    pub mov: Vec<f32>, pub rush: f64 }
#[derive(Clone)] pub struct Env {
    /// Rest or danger. None: the code is skipped.
    pub mood: Option<Box<Mood>>, 
    pub fov: Option<Box<Fov>>, pub old_eye: bool, /// What the wide retina lacks, for comparisons.
    pub lack: Cut, /// Help for a teacher in lessons, never for her: 1 = the two old images look at the true core, 2 = they have no noise, 4 = they are not late.
    pub aid: u8, pub look: [f64; NLOOK], /// A goal for eyes and head in place of the place that she believes in (the page, between two apples). Never in practice or in a test.
    pub glance: Option<V3>,
    /// Experimental exteroceptive channel. Physics and the full touch map
    /// retain hand-to-hand contact even when the policy input excludes it.
    pub external_touch: bool,
    pub sim: Sim, pub t: usize, pub held: usize, pub touch: [f64; NT], shear: [f64; 6], fast: [f64; NT], slow: [f64; NT], last: [f64; 11], pub feet: [f64; 8], pub image: Vec<f32>, coming: Vec<f32>, rng: Rng, rays: Arc<Vec<V3>>, pub view: eye::Gaze, next: eye::Gaze,
    pub belief: [f64; NBEL], pub mem: [f64; NMEM], pub done: bool, pub won: bool, /// With steps: she went too far from the bin.
    pub left: bool, trod: usize, /// Control steps after a win (0: the trial ends at the win, as in the tests), how many are done, and the core came below the rim in that time.
    /// Ache of each limb (comfort.rs), and control steps with the forearm turn, the wrist bend or the wrist side bend beyond 80 % of its range; the last value: any of them.
    pub ache: [f64; 5], pub sent: [f64; NM], /** cost of the knocks of this step, 0 to 3 */ pub pain: f64, /** sum of the effort of each step (comfort.rs) */ pub toil: f64, /** practice: the trial began with the core in the hand, just won */ pub given: bool, /** and [4]: palm up */ pub odd: [usize; 5],
    /** trunk angle at the start */ pub tall: f64, /** Trunk against quiet standing (degrees): most back in the first 1.5 s, most back and most forward in the whole trial; most backward bend of the low back and of the neck in the first 1.5 s. */ pub stance: [f64; 5], /** practice (AFTER=1): control steps since the lost apple reached the ground, from 1 */ pub gone: usize, pub after: usize, since: usize, /** all heights that she knows are this much lower (orchard.rs) */ lift: f64, pub dropped: bool, pub fell: bool, /** at the tree: the hand has touched the apple */ pub hit: bool, /** the stalk was whole at the end of the last step */ hung: bool, /** speed of the hand at the end of the last step */ pub pace: f64, pub had: bool, pub top: f64, pub overlap: f64, core0: f64, phi: f64, pub cut: Cut, pub lean: f64, origin: V3 }
impl Env {
    pub fn new(m: &Arc<Model>, rays: &Arc<Vec<V3>>, case: Case, cut: Cut) -> Env { Env::from(Sim::new(m.clone(), case), rays, cut) }
    pub fn from(mut sim: Sim, rays: &Arc<Vec<V3>>, cut: Cut) -> Env {
        if sim.case.steps && sim.stepper.is_none() { sim.stepper = Some(Stepper::new(STEP)); }
        sim.weary(sim.case.weary); sim.feel(sim.case.dull * sim.model.dim.dull);
        if cut == Cut::Dim { sim.case.light = 0.2; } let core0 = sim.objs[0].x[1]; let origin = sim.mid_feet(); let rng = Rng(sim.case.seed ^ 0xE7E); let lift = if sim.tree.is_some() { super::orchard::LIFT } else { 0.0 }; let g = eye::gaze(&sim, add(origin, [0.42, 0.45 + lift, 0.11])); let mut e = Env { external_touch: false, mood: None, fov: None, old_eye: true, lack: Cut::None, aid: 0, look: [0.0; NLOOK], glance: None, sim, t: 0, held: 0, touch: [0.0; NT], shear: [0.0; 6], fast: [0.0; NT], slow: [0.0; NT], last: [0.0; 11], feet: [0.0; 8], image: vec![0.0; eye::NIMG], coming: vec![0.0; eye::NIMG], rng, rays: rays.clone(), view: g, next: g, belief: [0.0; NBEL], mem: [0.0; NMEM], done: false, won: false, fell: false, left: false, trod: 0, ache: [0.0; 5], sent: [0.0; NM], pain: 0.0, toil: 0.0, given: false, odd: [0; 5], tall: 0.0, stance: [0.0; 5], gone: 0, after: 0, since: 0, lift, dropped: false, had: false, hit: false, hung: true, pace: 0.0, top: 0.0, overlap: 0.0, core0, phi: 0.0, cut, lean: 0.0, origin };
        e.see(); e.see(); e.phi = e.potential(); e.tall = e.trunk(); e
    }
    /// Practice also starts part-way: hand around the core, over it, or above the bin. Tests always start from quiet standing.
    pub fn practice(m: &Arc<Model>, rays: &Arc<Vec<V3>>, rng: &mut Rng, part: f64) -> Env { let mut e = Env::start(m, rays, rng, part); e.after = LONG; e }
    fn wing(&self) -> f64 { let c = wing_cost(); if c == 0.0 { return 0.0; } let k = &self.sim.kin; let u = sub(k.p[FORE], k.p[UPPER]); c * (libm::acos((-u[1] / len(u)).clamp(-1.0, 1.0)) - 0.26).max(0.0) }
    /// How far the back bends forward past its share (rad): 6 degrees and half of the bend of the whole trunk. The teacher stays inside this; the rest of a bend belongs to the hips (bend3).
    pub fn stoop(&self) -> f64 { (self.sim.q[SPINE] - 0.105 - 0.5 * (self.trunk() - self.tall).max(0.0)).max(0.0) }
    /// Angle of the line from the pelvis to the top of the chest against vertical, forward + (rad).
    pub fn trunk(&self) -> f64 { let u = sub(self.sim.place(CHEST, [0.0, 0.25, 0.0]), self.sim.kin.p[PELVIS]); u[0].atan2(u[1]) }
    /// The step in which the trial was won, when it goes on after the win.
    pub fn just_won(&self) -> bool { self.won && self.since == 0 && self.after > 0 && !self.done }
    fn start(m: &Arc<Model>, rays: &Arc<Vec<V3>>, rng: &mut Rng, part: f64) -> Env { if super::orchard::on() { return Env::orchard(m, rays, rng, part); }
        let mut c = draw(Set::Wide, rng); if m.dim.len != 1.0 && rng.u() < 0.5 { c.rim *= m.dim.len; } let mut s = Sim::new(m.clone(), c); let c = s.case; let z = rng.u(); if z >= part { return Env::from(s, rays, Cut::None); } let z = close(z / part); let keep = s.clone(); let k = s.objs[0].x; let fl = c.rim - c.depth;
        let zr = |v: f64, a: f64, w: f64, e: f64| v.clamp(a + e, a + w - e); let near = 0.012;
        let (g, open, yaw) = if z < 0.35 { let ax = mv(&qmat(s.objs[0].q), [1.0, 0.0, 0.0]); let yaw = libm::atan2(-ax[2], ax[0]); let yaw = if yaw > 1.57 { yaw - 3.1416 } else if yaw < -1.57 { yaw + 3.1416 } else { yaw }.clamp(-0.7, 0.7); ([k[0] + near * rng.normal(), fl + rng.range(0.013, 0.045), k[2] + near * rng.normal()], rng.range(0.3, 0.6), yaw) }
            else if z < 0.65 { ([k[0] + 0.03 * rng.normal(), fl + rng.range(0.09, 0.17), k[2] + 0.03 * rng.normal()], rng.range(0.2, 0.8), rng.range(-0.4, 0.4)) }
            else { ([rng.range(c.near + 0.08, c.near + c.width - 0.08), rng.range(c.rim, c.rim + 0.25), c.side + rng.range(-0.1, 0.1)], rng.range(-0.1, 0.6), rng.range(-0.4, 0.4)) };
        let g = [zr(g[0], c.near, c.width, 0.075), g[1], zr(g[2], c.side - c.span / 2.0, c.span, 0.075)]; let e = s.reach_pose(g, open, yaw); let u = [0.0; NM]; let mut p = s.clone(); p.step(&u, &[0.0; NJ]);
        if e > 0.02 || p.worst_gap() < -0.002 { return Env::from(keep, rays, Cut::None); } let mut e = Env::from(s, rays, Cut::None); e.t = if z < 0.35 { 170 } else { 110 }; let h = e.hand(); let g = Self::scale([h[0], h[1], h[2], 0.67, 0.25, 0.11]); e.mem[(z < 0.65) as usize] = 1.5; for i in 0..3 { e.mem[5 + i] = g[i].clamp(-3.0, 3.0); } e // she remembers what she was doing
    }
    /// Practice at the tree. Some trials start with the open hand at the apple or on its way. She remembers what she was doing.
    fn orchard(m: &Arc<Model>, rays: &Arc<Vec<V3>>, rng: &mut Rng, part: f64) -> Env {
        use super::orchard::*; let late = inner(Set::Wide); let mut s = grow(m.clone(), plant(Crop::Wide, rng, late, late)); let z = rng.u(); let k = s.objs[0].x; if z >= part || k[1] > 2.0 { return Env::from(s, rays, Cut::None); } let z = close(z / part); let keep = s.clone();
        let mid = s.mid_feet(); let dir = unit(sub(k, [mid[0] - 0.02, 1.2, mid[2] + 0.2])); let side = unit(sub([0.0, 0.0, 1.0], mul(dir, dir[2]))); let back = mul(dir, -1.0); let front = cross(back, side); let near = if z < 0.45 { rng.range(-0.01, 0.03) } else { rng.range(0.06, 0.20) }; let j = if z < 0.45 { 0.008 } else { 0.03 };
        let goal = add(sub(k, mul(dir, near)), [j * rng.normal(), j * rng.normal(), j * rng.normal()]); let e = s.reach_with(goal, rng.range(0.6, 0.8), back, front); // The free left arm can end inside the thigh: move its shoulder away from the body until it is free.
        for d in [0.0, 0.15, 0.3, 0.45, -0.15, -0.3, -0.45] { let mut t = s.clone(); t.q[LARM + 1] += d; t.q[LARM + 3] += 0.5 * d.abs(); t.kin(); t.brace(); let mut p = t.clone(); p.asleep = false; p.step(&[0.0; NM], &[0.0; NJ]); if p.worst_gap() > -0.002 { s = t; break; } }
        let mut p = s.clone(); p.asleep = false; p.step(&[0.0; NM], &[0.0; NJ]); if e > 0.02 || p.worst_gap() < -0.002 { return Env::from(keep, rays, Cut::None); }
        let mut e = Env::from(s, rays, Cut::None); e.t = if z < 0.45 { 120 } else { 60 }; let near = add(k, [0.02 * rng.normal(), 0.02 * rng.normal(), 0.02 * rng.normal()]); e.believe(near); let h = e.hand(); let g = Self::scale([h[0], h[1], h[2], 0.67, 0.25, 0.11]); e.mem[(z < 0.45) as usize] = 1.5; for i in 0..3 { e.mem[5 + i] = g[i].clamp(-3.0, 3.0); } e
    }
    /// A new image each 100 ms. What she sees is one image old.
    fn see(&mut self) { self.see_wide(); if !self.old_eye { return; } let mut col = [[0.0; 3]; eye::NPIX]; self.view = self.next; self.next = eye::gaze(&self.sim, if self.aid & 1 > 0 { self.sim.objs[0].x } else { self.believed_core() }); eye::look(&self.sim, &self.next, &self.rays, &mut col); self.veil(&mut col); std::mem::swap(&mut self.image, &mut self.coming); if self.aid & 2 > 0 { for (n, c) in col.iter().enumerate() { let l = 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]; self.coming[2 * n] = (3.0 * (l - 0.33)) as f32; self.coming[2 * n + 1] = (4.0 * (c[0] - c[1]) - 0.4) as f32; } } else { eye::nerve(&col, &mut self.rng, &mut self.coming); } if self.aid & 4 > 0 { self.image.copy_from_slice(&self.coming); self.view = self.next; } }
    /// A test can close her eyes or take the colour away.
    fn veil(&self, col: &mut [V3]) { if self.cut == Cut::Sight { col.fill([0.33; 3]); } if self.cut == Cut::Red { grey(col); } }
    /// Give this body the wide retina. `old`: keep the two small images too.
    pub fn wake(&mut self, old: bool) { self.old_eye = old; if self.fov.is_some() { return; } let d = unit(sub(self.believed_core(), self.sim.place(HEAD, EYES))); let g = eye::gaze(&self.sim, self.believed_core());
        self.fov = Some(Box::new(Fov { img: vec![0.0; eye::NSEEN], coming: vec![0.0; eye::NSEEN], view: g, next: g, eyes: eye::Eyes::new(&self.sim.kin.r[HEAD], d), rng: Rng(self.sim.case.seed ^ 0xF0EA), glim: Default::default(), hint: Rng(self.sim.case.seed ^ 0x3073), was: g, mov: vec![0.0; eye::NBASE], rush: 0.0 })); self.see_wide(); self.see_wide(); let f = self.fov.as_mut().unwrap(); f.mov.fill(0.0); f.rush = 0.0; }
    fn see_wide(&mut self) { let Some(mut f) = self.fov.take() else { return }; let o = self.sim.place(HEAD, EYES); let h = self.sim.kin.r[HEAD]; let to = sub(self.glance.unwrap_or_else(|| self.believed_core()), o); let l = len(to); f.was = f.view; f.glim.rotate_left(1); f.view = f.next; std::mem::swap(&mut f.img, &mut f.coming);
        // The gaze: her goal, moved by the policy, or a strong red pop.
        let d = unit(to); let side = unit(cross(d, [0.0, 1.0, 0.0])); let up = cross(side, d); let k = self.look; let goal = unit(add(d, add(mul(side, 0.15 * k[0]), mul(up, 0.15 * k[1])))); let calm = if self.cut == Cut::Red || self.lack == Cut::Red { 1.0 } else { (0.5 * k[2]).clamp(0.0, 1.0) }; let mut own: Vec<(V3, f64)> = Vec::with_capacity(48); for c in self.sim.model.caps.iter().filter(|c| c.zone <= 8) { for k in 0..3 { let p = self.sim.place(c.body, add(c.a, mul(sub(c.b, c.a), 0.5 * k as f64))); let p = sub(p, f.view.o); let l = len(p); let w = ((c.r + 0.05) / l).min(0.9); own.push((mul(p, 1.0 / l), libm::sqrt(1.0 - w * w))); } }
        { let v = f.view.o; let all: Vec<(V3, f64)> = self.sim.model.caps.iter().filter(|c| c.body != HEAD && c.zone > 8).flat_map(|c| [0.0, 0.5, 1.0].map(|k| (c, k))).map(|(c, k)| { let p = sub(self.sim.place(c.body, add(c.a, mul(sub(c.b, c.a), k))), v); let l = len(p); let w = ((c.r + 0.05) / l).min(0.9); (mul(p, 1.0 / l), libm::sqrt(1.0 - w * w)) }).chain(own.iter().copied()).collect(); f.rush = eye::moved(&f.glim[1], &f.view.r, &f.glim[0], &f.was.r, &all, &mut f.mov); }
        let k = self.mood.as_ref().map_or(mood::PLAIN, |m| m.eyes()); f.eyes.choose(&f.img, &f.view.r, goal, calm, 0.1, &own, &f.mov, &k);
        if let Some(m) = &mut self.mood { let v = len(sub(f.view.o, f.was.o)) / 0.1; m.image(f.rush * exp(-(v / 0.2) * (v / 0.2))); // her balance organ tells how fast her head travels: then near things seem to move
        m.red(f.eyes.glow); }
        let r = f.eyes.frame(&h); f.next = eye::Gaze { o, r, at: add(o, mul([r[0][0], r[1][0], r[2][0]], l)) }; let mut col = [[0.0; 3]; eye::NRET]; let mut rays = [[0.0; 3]; eye::NBASE * eye::SUBRAY]; eye::look_wide(&self.sim, &f.next, &mut col, &mut rays); self.veil(&mut rays); if self.cut == Cut::Sight { rays.fill([0.33 / 4.0; 3]); } eye::glimpse(&rays, &mut f.hint, &mut f.glim[2]); self.veil(&mut col); let e = eye::retina(); let not = |c| self.cut == c || self.lack == c; if self.lack == Cut::Red { grey(&mut col); }
        if not(Cut::Wide) { for (c, a) in col.iter_mut().zip(&e.ecc) { if *a > 0.436 { *c = [0.33; 3]; } } }
        if not(Cut::Fine) { for v in e.whole.iter().filter(|v| e.ecc[v[v.len() - 1]] < 0.21) { let mut m = [0.0; 3]; for n in v { m = add(m, mul(col[*n], 1.0 / v.len() as f64)); } for n in v { col[*n] = m; } } }
        eye::nerve_wide(&col, &mut f.rng, &mut f.coming); self.fov = Some(f); }
    /// The thumb and a finger press the core from opposite sides.
    pub fn gripped(&self) -> bool { let mut n = [[0.0; 3]; 2]; for c in &self.sim.contacts { if c.b == CORE && super::hand::finger_or_thumb(c.a).is_some() { let k = super::hand::finger_or_thumb(c.a).unwrap(); n[k] = add(n[k], mul(c.n, c.lam[0] / DT)); } } let (a, b) = (len(n[0]), len(n[1])); a > 0.3 && b > 0.3 && dot(n[0], n[1]) < -0.3 * a * b }
    /// The point where she must press to stop is inside the soles.
    pub fn steady(&self) -> bool { let k = &self.sim.kin; let m = self.sim.mid_feet(); let x = k.com[0] + 0.32 * k.vcom[0] - m[0]; let z = k.com[2] + 0.32 * k.vcom[2] - m[2]; x > -0.10 && x < 0.115 && z.abs() < 0.13 }
    fn way(&self) -> f64 { let c = &self.sim.case; let g = self.sim.grip(); let k = self.sim.objs[0].x; let (x0, x1, z0, z1) = (c.near + 0.03, c.near + c.width - 0.03, c.side - c.span / 2.0 + 0.03, c.side + c.span / 2.0 - 0.03);
        if (g[0] > x0 && g[0] < x1 && g[2] > z0 && g[2] < z1) || k[1] > c.rim { len(sub(g, k)) } else { let top = [k[0].clamp(x0 + 0.04, x1 - 0.04), c.rim + 0.10, k[2].clamp(z0 + 0.04, z1 - 0.04)]; len(sub(g, top)) + len(sub(top, k)) } }
    fn potential(&self) -> f64 { if self.sim.tree.is_some() { return self.picking(); } let k = self.sim.objs[0].x; let goal = self.sim.case.rim + 0.10; let up = ((k[1] - self.core0) / (goal - self.core0)).clamp(0.0, 1.0); let d = self.way(); let r = &self.sim.palm_two(); let down = r[1][1]; let mut on = [false; 2]; for b in 0..NB { if let Some(k) = super::hand::finger_or_thumb(b) { on[k] |= self.sim.push(b, CORE) > 0.15; } }
        -2.0 * d + 0.5 * exp(-(d / 0.04) * (d / 0.04)) + 0.15 * down.min(0.9) + if self.gripped() { 0.9 + 4.0 * up } else { 0.15 * (on[1] as u8 as f64 + on[0] as u8 as f64) } }
    /// Go on after a win for n control steps. True when she still has the core above the rim and stands.
    pub fn keeps(&mut self, n: usize, mut act: impl FnMut(&mut Env)) -> bool { if !self.won { return false; } self.after = n; self.done = false; while !self.done { act(self); } self.won && !self.dropped && !self.fell && !self.left }
    /// One control step (1/30 s). Returns the reward of the training judge.
    pub fn step(&mut self, drive: &[f64; NM], extra: &[f64; NJ]) -> f64 {
        let dim = self.sim.model.dim; self.sent = *drive; let mut asked = *drive; for m in 0..NM { asked[m] /= dim.ease[m / 2]; } if let Some(m) = &self.mood { for j in 0..NJ { (asked[2 * j], asked[2 * j + 1]) = m.tone(asked[2 * j], asked[2 * j + 1]); } self.sim.reflex = m.gains(); if let Some(f) = self.fov.as_ref().filter(|f| f.eyes.why > 0) { let g = m.eyes().head * 0.5; let k = NECK + 1; asked[2 * k] -= g * f.eyes.yaw; asked[2 * k + 1] += g * f.eyes.yaw; } } let given = &asked; // the same drive gives the same share of the load of her own body
        let mut tc = [0.0; NT]; let mut sh = [0.0; 6]; let mut ft = [0.0; 8]; let w = 1.0 / (SUB as f64 * DT);
        let (mut knock, mut jab, mut near) = (0.0f64, 0.0f64, 0.0f64); let shove = len(self.sim.ext); for _ in 0..SUB { self.sim.step(given, extra); for c in &self.sim.contacts { if c.b >= NB && c.b != GROUND && c.b != super::orchard::BRANCH && c.gap < self.overlap { self.overlap = c.gap; } if c.a < NB && c.b >= NB && c.b != GROUND && c.b != super::orchard::BRANCH { let deep = if REAL && hand::skin(c.zone) { c.spring() / 1.5e4 } else { -c.gap }; near = near.max(deep - 0.0015); if c.b == STATIC { jab = jab.max(deep - 0.0020); } else { knock = knock.max(deep - 0.0025); } } let f = c.lam[0]; if f <= 0.0 { continue; }
            if c.zone >= 30 { ft[c.zone - 30] += f * w; continue; } if c.a < NB && c.b == STATIC && c.zone >= 7 { self.lean += c.n[1].max(0.0) * f; }
            if REAL && self.external_touch && hand::same_right_hand(c.a, c.b) { continue; }
            for (z, sg) in [(c.zone, 1.0), (c.zone_b, -1.0)] { if z < NT && !(sg < 0.0 && c.b >= NB) { tc[z] += f * w; if z < 6 && z % 2 == 1 { let s = add(mul(c.t[0], c.lam[1]), mul(c.t[1], c.lam[2])); let r = &self.sim.palm_two(); let l = tmv(r, s); sh[z - 1] += sg * l[1] * w; sh[z] += sg * l[0] * w; } } } } }
        let sq = |x: f64, k: f64| x / (x.abs() + k); for z in 0..NT { self.touch[z] = 1.5 * sq(tc[z] * dim.mass, if z < 7 { 4.0 } else { 20.0 }); if self.cut == Cut::Touch { self.touch[z] = 0.0; } self.fast[z] += 0.12 * (self.touch[z] - self.fast[z]); self.slow[z] += 0.02 * (self.touch[z] - self.slow[z]); } for z in 0..6 { self.shear[z] = 1.5 * sq(sh[z] * dim.mass, 2.0); } for z in 0..8 { self.feet[z] = ft[z] / 90.0 - 1.0; }
        if self.touch[..7].iter().any(|x| *x > 0.05) { let g = self.hand(); let q = &hand::seen(self.sim.felt.as_ref().map_or(&self.sim.q, |f| &f.q)); self.last = [g[0], g[1], g[2], q[HAND], q[HAND + 1], q[HAND + 2], q[ARM + 5], q[ARM + 6], g[3], g[6], 1.0]; }
        self.t += 1; self.nod(); if let Some(f) = &mut self.fov { f.eyes.turn(&self.sim.kin.r[HEAD], SUB as f64 * DT * dim.time()); } if self.t % 3 == 0 { self.see(); }
        let mut work = 0.0; for j in 0..NM { work += drive[j] * drive[j]; }
        { let x = (self.trunk() - self.tall).to_degrees(); let s = &mut self.stance; s[1] = s[1].min(x); s[2] = s[2].max(x); if self.t <= 45 { s[0] = s[0].min(x); s[3] = s[3].min(self.sim.q[SPINE].to_degrees()); s[4] = s[4].min(self.sim.q[NECK].to_degrees()); } }
        let toll = toll(); let mut strike = 0.0; if strike_cost() > 0.0 && self.sim.tree.is_some() && !self.hit && self.sim.contacts.iter().any(|c| c.b == CORE && c.a < NB && c.lam[0] > 0.0) { self.hit = true; strike = strike_cost() * (self.pace - 0.35).max(0.0); } self.pace = len(self.sim.speed_at(PALM, self.sim.grip())); let phi = self.potential(); let mut r = 0.99 * phi - self.phi - 0.004 * work - 0.01; r -= toll * strike; self.phi = phi; let c = self.sim.case; let k = self.sim.objs[0].x; let grip = self.gripped(); self.had |= grip; if grip { self.top = self.top.max(k[1] - self.core0); }
        // Discomfort (comfort.rs) of the true pose. After the win it makes the pay for holding smaller instead of costing: a cost there taught her to drop the core, because a drop ends the cost.
        let far = super::comfort::away(&self.sim.model, &self.sim.q); let ill = (0..BJ).map(|j| super::comfort::weight(j) * super::comfort::strain(far[j])).sum::<f64>(); let up = if self.sim.tree.is_some() && !self.won { 0.0 } else { -self.sim.kin.r[PALM][1][2] }; let tree = self.sim.tree.is_some(); let good = if tree { self.brought() } else { grip && k[1] > c.rim + 0.06 / self.sim.model.dim.len }; let idle = 4.0 * (LARM..RLEG).map(|j| far[j] * far[j]).sum::<f64>(); let bent = idle + (0..3).chain(NECK..BJ).map(|j| super::comfort::strain(far[j])).sum::<f64>(); let ease = 0.3 * (1.0 - (ill + bent + 3.0 * up.max(0.0) + if tree { self.wing() } else { 0.0 } + if tree && stoop_cost() > 0.0 { 12.0 * self.stoop() } else { 0.0 }) / 8.0).max(0.0); // trunk and neck count twice here; the left arm has no work, so it pays to let it hang (without this she held it out to the side). A straight line: 0.2 / (1 + discomfort) had almost no slope at her bad pose, and the wrist stayed there (run 51155616768)
        if good { r += if self.won { 0.05 + ease } else { 0.15 }; if self.steady() { self.held += 1; } else { self.held = 0; } } else { self.held = 0; }
        // Before the win: forearm and wrist cost in full, the joints that a reach must bend a quarter. With the full cost for all, one of two networks stopped reaching (run 51139224939).
        // A person who reaches down has the palm down or to the side.
        if !self.won { let hand = super::comfort::WRIST.iter().map(|j| super::comfort::weight(*j) * super::comfort::strain(far[*j])).sum::<f64>(); r -= toll * comfort_cost() * (hand + 0.25 * (ill - hand) + idle + 4.0 * up.max(0.0)); }
        let mut any = up > 0.3; self.odd[4] += any as usize; any = false; for (n, j) in super::comfort::WRIST.iter().enumerate() { if far[*j].abs() > 0.8 { self.odd[n] += 1; any = true; } } self.odd[3] += any as usize;
        let felt = self.sim.felt.as_ref().map_or(far, |f| super::comfort::away(&self.sim.model, &f.q)); super::comfort::ache(&mut self.ache, &felt, SUB as f64 * DT * self.sim.model.dim.time());
        if lean_cost() > 0.0 && self.sim.tree.is_some() { let back = self.tall - self.trunk() - 0.052; r -= toll * lean_cost() * 0.02 * (back / 0.087).clamp(0.0, 3.0); }
        if stoop_cost() > 0.0 && tree && !self.won { r -= toll * stoop_cost() * 0.02 * (self.stoop() / 0.087).min(3.0); }
        if tree { let whole = self.sim.tree.as_ref().unwrap().whole(); if self.hung && !whole && !self.had { r -= toll * snap_cost(); } self.hung = whole; }
        // Effort against the capacity that is left (comfort.rs).
        let effort = super::comfort::effort(&self.sim.act, &self.sim.tired); self.toil += effort; r -= toll * effort_cost() * effort;
        #[cfg(feature = "paths")]
        if !self.won { r -= toll * self.sim.paths.motion_cost(&self.sim.qd); }
        // Pain: a knock that presses a part more than 2.5 mm into something (about 38 N on a finger tip) costs 0.3 for each mm more. The soft pads of body 3 give way more: there the force counts, as the depth that the finger of body 2 has with that force.
        // A knock on the bin is short (one step), so it costs more: 0.6 for each mm over 2 mm. With the small cost her thumb hit the floor in two of three wins (jab3).
        self.pain = (300.0 * knock).min(1.0) + (600.0 * jab).min(2.0); r -= toll * self.pain;
        // KNOCK: an extra cost from 1.5 mm, so that practice keeps away from the 3 mm limit of the pass rule. The knocks are short and never in the grip (jab3).
        r -= toll * knock_cost() * (600.0 * near).min(2.0);
        if let Some(m) = &self.mood { r -= toll * 0.012 * m.rest() * work; } // at rest effort costs up to four times as much, in practice only
        if self.mood.is_some() { self.rouse(300.0 * knock.max(jab).max(0.0), shove); }
        if let Some(s) = &self.sim.stepper { if s.phase == Phase::Swing { self.held = 0; } let n = s.steps; if n > self.trod { r -= 0.2; } self.trod = n; let d = sub(self.sim.mid_feet(), self.origin); if d[0] * d[0] + d[2] * d[2] > LEAVE * LEAVE { self.left = true; self.done = true; r -= 4.0; } }
        if self.won { self.since += 1; if if tree { k[1] < 0.55 } else { k[1] < c.rim } { self.dropped = true; self.done = true; r -= drop_cost() * toll; } if self.since >= self.after { self.done = true; if grip { r += 3.0; } } }
        else if self.held >= HOLD && !self.left { self.won = true; self.done = self.after == 0; r += 2.0; } // the other 3 points come when she still holds it at the end
        if self.sim.fallen() { self.done = true; self.fell = true; self.won = false; r -= 4.0; }
        if !self.sim.finite() { self.done = true; self.fell = true; self.won = false; r = -5.0; }
        if self.gone > 0 { self.won = false; self.held = 0; if self.done { return -4.0; } self.gone += 1; self.done = self.gone > aftermath(); return -0.03 * (4.0 * (ARM..HAND).map(|j| far[j] * far[j]).sum::<f64>()).min(2.0) - if stoop_cost() > 0.0 { 0.03 * (3.0 * self.stoop()).min(1.0) } else { 0.0 } - 0.004 * work; }
        if tree && k[1] < 0.15 && !self.done && aftermath() > 0 { self.gone = 1; return r - 2.0; }
        if if tree { k[1] < 0.15 } else { k[1] < c.rim - c.depth - 0.03 } { self.done = true; r -= 2.0; } if self.t >= LIMIT && !self.won { self.done = true; } r
    }
    /// What her other senses tell the Mood: a push on the skin of her chest (N s), her feet and balance, pain.
    fn rouse(&mut self, pain: f64, push: f64) { let k = &self.sim.kin; let f = self.sim.mid_feet(); let out = |a: usize, lo: f64, hi: f64| { let x = k.com[a] + 0.32 * k.vcom[a] - f[a]; (x - hi).max(lo - x).max(0.0) }; let off = out(0, -0.10, 0.115).max(out(2, -0.13, 0.13)); let firm = off == 0.0 && self.feet[..4].iter().sum::<f64>() > -3.6 && self.feet[4..].iter().sum::<f64>() > -3.6; let dt = SUB as f64 * DT * self.sim.model.dim.time();
        // Tiredness as she feels it: the limb that has lost the largest share of its capacity.
        let s = &self.sim; let (mut lost, mut n) = ([0.0; 5], [0.0; 5]); for m in 0..BM { let k = super::comfort::limb(m / 2); lost[k] += 1.0 - s.felt.as_ref().map_or_else(|| s.left(m), |f| f.cap[m]) / s.case.strength; n[k] += 1.0; } let tired = (0..5).map(|k| lost[k] / n[k]).fold(0.0, f64::max);
        let m = self.mood.as_mut().unwrap(); m.feel(2, push / 6.0); m.feel(3, off / 0.08); m.feel(4, pain); m.feel(5, tired); m.step(dt, firm); }
    /// Let her have a state between rest and danger. `place`: -1 home, 0 nothing special, 1 dangerous.
    pub fn stir(&mut self, place: f64) { self.mood = Some(Box::new(Mood::new(place, self.sim.reflex))); }
    /// Her own hand from her joint angles and her known limb lengths, from a point between her feet: place, fingers direction, palm direction.
    pub fn hand(&self) -> [f64; 9] { let k = self.sim.felt.as_ref().map_or(&self.sim.kin, |f| &f.kin); let r = &hand::palm_view(&k.r[PALM]); let g = sub(add(k.p[PALM], mv(&k.r[PALM], mul(hand::meet_view(), self.sim.model.dim.hand))), self.origin); [g[0], g[1] - self.lift, g[2], -r[0][1], -r[1][1], -r[2][1], -r[0][2], -r[1][2], -r[2][2]] }
    /// The truth behind the belief. The training judge uses it as the target; the policy never gets it.
    pub fn truth(&self) -> [f64; NBEL] { let k = sub(self.sim.objs[0].x, self.origin); let c = &self.sim.case; Self::scale([k[0], k[1] + self.origin[1] - self.lift, k[2], c.rim - self.lift + if self.lift > 0.0 { 0.22 } else { 0.0 }, c.near - self.origin[0], c.side - self.origin[2]]) }
    fn scale(k: [f64; NBEL]) -> [f64; NBEL] { [(k[0] - 0.42) * 6.0, (k[1] - 0.45) * 5.0, (k[2] - 0.11) * 6.0, (k[3] - 0.67) * 8.0, (k[4] - 0.25) * 8.0, (k[5] - 0.11) * 8.0] }
    pub fn origin(&self) -> V3 { self.origin }
    pub fn ray(&self, n: usize) -> V3 { self.rays[n] }
    /// The script puts its estimate where the network has its belief.
    pub fn believe(&mut self, x: V3) { let b = sub(x, self.origin); self.belief = Self::scale([b[0], b[1] + self.origin[1] - self.lift, b[2], 0.67, 0.25, 0.11]); }
    /// At the tree the head follows the height of the place that she believes in, at most 2 rad/s. The eyes do the rest.
    /// Between two apples (`glance`) the eyes go first: the head takes half of the angle, slowly.
    fn nod(&mut self) { if self.sim.tree.is_some() { let d = sub(self.glance.unwrap_or_else(|| self.believed_core()), self.sim.place(HEAD, EYES)); let low = libm::atan2(-d[1], libm::sqrt(d[0] * d[0] + d[2] * d[2])); let (w, v) = if self.glance.is_some() { (0.5 * low, 0.8) } else { (0.7 * low - 0.2, 2.0) }; let w = w.clamp(-0.6, 0.8); let s = v * SUB as f64 * DT; self.sim.nod += (w - self.sim.nod).clamp(-s, s); } }
    /// The apple is off the tree, in the hand and in front of her.
    fn brought(&self) -> bool { let k = self.sim.objs[0].x; self.sim.tree.as_ref().is_some_and(|t| !t.whole()) && k[1] > 0.70 && k[1] < 1.30 && k[0] - self.sim.mid_feet()[0] < 0.45 && self.gripped() }
    /// Progress at the tree: to the apple, on it, load on the stalk, and down to the place of the hold.
    fn picking(&self) -> f64 { let s = &self.sim; let Some(t) = &s.tree else { return 0.0 }; let k = s.objs[0].x; let d = len(sub(s.grip(), k)); let r = &s.palm_two(); let to = unit(sub(k, s.place(UPPER, [0.0; 3]))); let along = -(r[0][1] * to[0] + r[1][1] * to[1] + r[2][1] * to[2]);
        let grip = self.gripped(); let mut on = [false; 2]; for b in 0..NB { if let Some(k) = super::hand::finger_or_thumb(b) { on[k] |= s.push(b, CORE) > 0.15; } } let near = -2.0 * d + 0.5 * exp(-(d / 0.04) * (d / 0.04));
        if t.whole() { near + 0.15 * along + if grip { 0.9 + t.load.min(1.0) } else { 0.15 * (on[0] as u8 as f64 + on[1] as u8 as f64) } }
        else { let m = s.mid_feet(); let far = libm::sqrt((k[1] - 1.05).powi(2) + (k[0] - m[0] - 0.32).powi(2)); near + if grip { 2.4 + 2.0 * (1.0 - far / 0.8).max(0.0) } else { 0.0 } } }
    pub fn believed_core(&self) -> V3 { let b = &self.belief; add(self.origin, [b[0] / 6.0 + 0.42, b[1] / 5.0 + 0.45 + self.lift - self.origin[1], b[2] / 6.0 + 0.11]) }
    /// Write the memory from the last outputs of the network.
    pub fn keep(&mut self, a: &[f32]) { for i in 0..NMEM { self.mem[i] = (a[NDRIVE + i] as f64).clamp(-3.0, 3.0); } }
    /// The senses: muscles, touch, feet, balance, memory of the last touch, own hand, belief, sight.
    pub fn sense(&self, o: &mut [f32]) {
        let s = &self.sim; let mut n = 0; let cut = self.cut; { let mut put = |x: f64, out: bool| { o[n] = if out { 0.0 } else { x.clamp(-4.0, 4.0) as f32 }; n += 1; };
        let (q, kin, len, speed, force) = match &s.felt { Some(f) => (&f.q, &f.kin, &f.len, &f.speed, &f.force), None => (&s.q, &s.kin, &s.len, &s.speed, &s.force) };
        let felt_q = q; let q = &hand::seen(q); for j in 0..BJ { let (lo, hi) = super::human::range(&s.model, q, j); put(2.0 * (q[j] - 0.5 * (lo + hi)) / (hi - lo).max(0.1), cut == Cut::Angle); } for m in 0..BM { put(2.0 * (s.felt.as_ref().map_or_else(|| s.left(m), |f| f.cap[m]) - 1.0), cut == Cut::Left); }
        let far = super::comfort::away(&s.model, felt_q); for d in far { put(d, cut == Cut::Comfort); } for a in self.ache { put(2.0 * a, cut == Cut::Comfort); }
        // The drives that she sent in the last step. She knows them at once, so she can work with senses that are late.
        for u in self.sent[..BM].iter().copied() { put(u, cut == Cut::Sent); }
        for m in 0..BM { put(3.0 * (len[m] - 1.0), cut == Cut::Length); } for m in 0..BM { let g = if (2 * HAND..2 * LARM).contains(&m) { 0.25 } else { 0.7 }; put(g * speed[m], cut == Cut::Speed); } for m in 0..BM { put(2.0 * force[m] * s.model.dim.ease[m / 2], cut == Cut::Load); }
        let t = cut == Cut::Touch; for z in 0..NT { put(self.touch[z], t); } for z in 0..NT { put(2.0 * self.fast[z], t); } for z in 0..NT { put(4.0 * self.slow[z], t); } for x in self.shear { put(x, t); }
        for x in self.feet { put(x, cut == Cut::Feet); }
        let b = cut == Cut::Balance; let r = &kin.r[CHEST]; put(2.0 * r[1][0], b); put(2.0 * (r[1][1] - 0.8), b); put(2.0 * r[1][2], b); let w = tmv(r, kin.vel[CHEST].w); for a in 0..3 { put(0.7 * w[a], b); }
        for (i, x) in self.last.iter().enumerate() { put(if i == 10 { *x } else if i < 3 { 3.0 * (x - [0.42, 0.5, 0.11][i]) * self.last[10] } else { *x }, t); }
        let h = self.hand(); let g = Self::scale([h[0], h[1], h[2], 0.67, 0.25, 0.11]); for i in 0..9 { put(if i < 3 { g[i] } else { h[i] }, cut == Cut::Hand); }
        put(self.t as f64 / 150.0 - 1.0, false); let v = if self.old_eye { &self.view } else { &self.fov.as_ref().unwrap().view }; let a = Self::scale([v.at[0] - self.origin[0], v.at[1] - self.lift, v.at[2] - self.origin[2], 0.67, 0.25, 0.11]); for i in 0..3 { put(a[i], false); } for i in 0..3 { put(4.0 * (v.o[i] - self.origin[i] * (i != 1) as u8 as f64 - [0.2, 1.35, 0.0][i]), false); }
        for x in self.belief { put(x, false); } for x in self.mem { put(x, false); } for i in 0..3 { put(self.belief[i] - g[i], false); } put(self.belief[3] - (h[1] - 0.67) * 8.0, false); put(self.belief[4] - (h[0] - 0.25) * 8.0, false); put(self.belief[5] - (h[2] - 0.11) * 8.0, false); }
        if o.len() >= NOBS { o[NOWN..NOBS].copy_from_slice(&self.image); }
        if o.len() >= NFULL { if let Some(f) = &self.fov { let (a, b) = o[NOBS..NFULL].split_at_mut(eye::NSEEN); a.copy_from_slice(&f.img); let e = eye::retina(); let c = self.believed_core(); let g = &f.view;
            for (p, q) in b.chunks_exact_mut(eye::NGEO).enumerate() { let d = mv(&g.r, e.axis[p]); let t = (c[1] - g.o[1]) / d[1].min(-0.02); let ok = self.lift == 0.0 && d[1] < -0.02 && t > 0.0 && t < 3.0; let z = if self.lift > 0.0 { let l = len(sub(c, g.o)); [6.0 * (g.o[1] + l * d[1] - c[1]), 6.0 * (g.o[2] + l * d[2] - c[2])] } else if ok { [6.0 * (g.o[0] + t * d[0] - c[0]), 6.0 * (g.o[2] + t * d[2] - c[2])] } else { [4.0 * d[0], 4.0 * d[2]] };
                let moves = e.patch[p].iter().map(|n| f.mov[e.parent[*n]]).fold(0.0, f32::max) as f64; for (q, x) in q.iter_mut().zip([z[0], z[1], ok as u8 as f64, e.place[p][0], e.place[p][1], e.place[p][2], 2.0 * (d[1] + 0.7), moves]) { *q = x.clamp(-4.0, 4.0) as f32; } } } }
    }
    /// The state for a network that has it: NSTATE values, then for each patch the bias of the attention. Danger draws it to red pops and movement that are not
    /// at the place of the task; rest keeps it away from them and from the side.
    pub fn sense_mood(&self, o: &mut [f32]) { o.fill(0.0); let (Some(m), Some(f)) = (&self.mood, &self.fov) else { return }; for (o, x) in o.iter_mut().zip(m.state()) { *o = x as f32; } let e = eye::retina(); let (d, q) = (m.danger(), m.rest()); let goal = unit(sub(self.believed_core(), f.view.o));
        for (p, o) in o[mood::NSTATE..].iter_mut().enumerate() { let mut t = 0f32; for n in &e.patch[p] { let b = e.parent[*n]; let x = f.img[eye::CHAN * n + 2].max(f.mov[b]); if x > t && dot(mv(&f.view.r, e.mid[*n]), goal) < 0.985 { t = x; } } *o = ((1.0 * d - 1.5 * q) * t.min(2.0) as f64 - if e.place[p][0] > 0.4 { q } else { 0.0 }) as f32; } }
    /// The state for the critic, in training only.
    pub fn judge(&self, o: &mut [f32]) {
        self.sense(&mut o[..NOWN]); let s = &self.sim; let c = &s.case; let g = s.grip(); let k = &s.objs[0]; let r = qmat(k.q); let m = s.mid_feet(); let mut n = NOWN; let mut put = |x: f64| { o[n] = x.clamp(-4.0, 4.0) as f32; n += 1; }; let d = sub(k.x, g);
        for x in [d[0] * 5.0, d[1] * 5.0, d[2] * 5.0, r[0][0], r[1][0], r[2][0], k.v[0], k.v[1], k.v[2], (c.rim - g[1]) * 4.0, (c.near - g[0]) * 4.0, (c.side - g[2]) * 5.0, s.tree.as_ref().map_or((c.width - 0.35) * 20.0, |t| 2.0 * t.load), s.tree.as_ref().map_or((c.span - 0.38) * 20.0, |t| t.whole() as u8 as f64), s.tree.as_ref().map_or((c.depth - 0.23) * 30.0, |t| t.f / 15.0 - 1.0), (c.strength - 1.0) * 5.0, (c.mu - 0.8) * 5.0,
            self.way() * 3.0, self.gripped() as u8 as f64, self.held.min(HOLD + 5) as f64 / 5.0, (k.x[1] - c.rim) * 5.0, self.phi, 5.0 * (s.kin.com[0] - m[0]), 5.0 * (s.kin.com[1] - 0.9), 5.0 * (s.kin.com[2] - m[2]), 2.0 * s.kin.vcom[0], 2.0 * s.kin.vcom[1], 2.0 * s.kin.vcom[2]] { put(x); }
        for b in 1..3 { if let Some(b) = s.objs.get(b) { let d = sub(b.x, g); for a in 0..3 { put(5.0 * d[a]); } } else { put(3.0); put(-3.0); put(3.0); } }
    }
}
/// Greatest change of excitation for a drive of 1, for each pair.
pub fn gain(j: usize) -> f64 { match j { 0..=2 => 0.10, 3..=6 => 0.14, 7..=9 => 0.18, 10..=12 => 0.30, 13..=16 => 0.10, 17..=28 => 0.05, _ => 0.18 } }
pub fn drive(a: &[f32]) -> [f64; NM] {
    let mut u = [0.0; NM]; for j in 0..BJ { let g = gain(j) * (a[j] as f64).clamp(-4.0, 4.0); let grp = match j { 0..=2 | 29.. => 0, 3..=9 => 1, 10..=12 => 2, _ => 3 }; let co = if grp == 0 && j > 28 { 0.0 } else { 0.05 * (a[BJ + grp] as f64).clamp(0.0, 4.0) }; u[2 * j] = g + co; u[2 * j + 1] = -g + co; } u
}
/// The action of the policy that does the same as a torque request of the script.
pub fn as_action(e: &Env, extra: &[f64; NJ]) -> [f32; NACT] { let g = e.sim.as_drive(extra); let mut a = [0f32; NACT]; for j in 0..BJ { a[j] = (g[j] / gain(j)).clamp(-3.0, 3.0) as f32; } a }
/// The scripted opponent. The same muscles, the same reflex, the same senses. From the same pixels a simple detector takes the centre of
/// the reddest patch and puts it on a floor of the usual height. It moves the hand by torque requests, feels for a contact, closes,
/// judges what it holds by the angles of the digits, and lifts or tries another place.
pub const NS: usize = 21;
#[derive(Clone, Debug)] pub struct Script { pub p: [f64; NS], pub phase: u8, pub t: f64, pub est: V3, seen: f64, pub tries: usize, pub goal: V3, base: V3, sum: V3, /// Only for a teacher or a check of the body: the rim is this much higher than the script expects.
    pub told: f64 }
/// how much redder than its surround, pull of a new sight, height over the bin, speed down, contact level, close time, squeeze, narrowest, widest, lift speed, hand stiffness, hand damping, turning stiffness, opening, retry step x, retry step z, offset x, offset z, look time, usual core height, integral gain
pub const P0: [f64; NS] = [0.45, 0.4, 0.85, 0.40, 0.25, 0.40, 1.0, -1.1, 0.30, 0.40, 300.0, 60.0, 6.0, 0.5, 0.04, 0.04, -0.02, -0.01, 0.4, 0.44, 400.0];
impl Script {
    pub fn new(p: [f64; NS]) -> Script { Script { p, phase: 0, t: 0.0, est: [0.44, p[19], 0.11], seen: 0.0, tries: 0, goal: [0.0; 3], base: [0.0; 3], sum: [0.0; 3], told: 0.0 } }
    /// The script that is told the rim. It is a teacher and a measure of the body, never a fair opponent.
    pub fn aided(p: [f64; NS], e: &Env) -> Script { let mut s = Script::new(p); s.told = e.sim.case.rim - 0.67; s }
    /// What the script remembers, as targets for the memory of the network in the lessons.
    pub fn state(&self, e: &Env) -> [f32; NMEM] { let g = Env::scale([self.goal[0] - e.origin[0], self.goal[1], self.goal[2] - e.origin[2], 0.67, 0.25, 0.11]); let mut m = [0f32; NMEM]; m[self.phase.min(4) as usize] = 1.5; for i in 0..3 { m[5 + i] = g[i] as f32; m[8 + i] = (self.sum[i] / 80.0) as f32; } m[11] = (self.t / 1.5).min(2.5) as f32; m[12] = (self.tries as f32 / 2.0).min(2.5); m }
    fn spot(&mut self, e: &Env) { // the detector
        let mut p = self.p; p[19] += self.told; let g = &e.view; let (nc, nr, _) = eye::FIELDS[1]; let at = |x: usize, y: usize| e.image[2 * (eye::WIDE + y * nc + x) + 1] as f64; let (mut s, mut w) = ([0.0; 3], 0.0); let mut best = p[0];
        let spot = |x: usize, y: usize| { let (mut m, mut n) = (0.0, 0.0); for b in y.saturating_sub(2)..(y + 3).min(nr) { for a in x.saturating_sub(2)..(x + 3).min(nc) { if a.abs_diff(x).max(b.abs_diff(y)) == 2 { m += at(a, b); n += 1.0; } } } at(x, y) - m / n }; // redder than its surround
        let mut peak = (0, 0); for y in 0..nr { for x in 0..nc { let k = spot(x, y); if k > best { best = k; peak = (x, y); } } }
        if best > p[0] { for y in peak.1.saturating_sub(1)..(peak.1 + 2).min(nr) { for x in peak.0.saturating_sub(1)..(peak.0 + 2).min(nc) { let k = (spot(x, y) - 0.3 * best).max(0.0); let n = 4 * (eye::WIDE + y * nc + x); let d = mv(&g.r, mul(add(e.rays[n], e.rays[n + 3]), 0.5)); if d[1] < -0.2 { let q = add(g.o, mul(d, (p[19] - g.o[1]) / d[1])); if q[0] > 0.2 && q[0] < 0.75 && q[2] > -0.25 && q[2] < 0.45 { s = add(s, mul(q, k)); w += k; } } } } }
        if w > 0.3 { let x = mul(s, 1.0 / w); let k = if self.seen == 0.0 { 1.0 } else { p[1] }; self.est = add(self.est, mul(sub(x, self.est), k)); self.seen += 1.0; } }
    /// One control step. The eyes follow the estimate of the script, as they follow the belief of the policy.
    pub fn go(&mut self, e: &mut Env) -> f64 { let x = self.act(e); let b = sub(self.est, e.origin); e.belief = Env::scale([b[0], b[1] + e.origin[1], b[2], 0.67, 0.25, 0.11]); e.step(&[0.0; NM], &x) }
    pub fn act(&mut self, e: &Env) -> [f64; NJ] {
        let mut p = self.p; p[2] += self.told; let dt = SUB as f64 * DT; self.t += dt; let s = &e.sim; let g = s.grip(); let hand = e.touch[..7].iter().cloned().fold(0.0, f64::max); let mut close = false; if e.t == 0 { self.goal = g; }
        if self.phase == 0 && e.t % 3 == 0 { self.spot(e); } let toward = |a: V3, b: V3, v: f64| { let d = sub(b, a); let l = len(d); if l > v { add(a, mul(d, v / l)) } else { b } };
        match self.phase {
            0 => { let ring = [[0.0, 0.0], [1.0, 0.0], [-1.0, 0.0], [0.0, 1.0], [0.0, -1.0], [1.0, 1.0], [-1.0, -1.0]][self.tries % 7];  self.base = [self.est[0] + p[16] + p[14] * ring[0], p[2], self.est[2] + p[17] + p[15] * ring[1]]; if self.t > p[18] || self.tries > 0 { // first back and up, then over the bin
                    let up = g[1] < p[2] - 0.08 && g[0] < 0.30; let aim = if up { [0.12, p[2] + 0.05, self.base[2]] } else { self.base }; self.goal = toward(self.goal, aim, 0.9 * dt); if (len(sub(g, self.base)) < 0.04 || self.t > 3.5) && len(sub(self.goal, self.base)) < 0.01 { self.phase = 1; self.t = 0.0; } } }
            1 => { self.goal[1] = (self.goal[1] - p[3] * dt).max(g[1] - 0.12); if (hand > p[4] && g[1] < 0.60 + self.told) || g[1] < 0.36 + self.told || self.t > 4.0 { self.phase = 2; self.t = 0.0; self.goal[1] = g[1]; } }
            2 => { close = true; if self.t > p[5] { let q = |j| s.as_two(j).0; let w = q(HAND).min(q(HAND + 1)) + q(HAND + 2); let ok = w > p[7] && w < p[8]; self.t = 0.0; self.phase = if ok { 3 } else { 4 }; } }
            3 => { close = true; self.goal[1] = (self.goal[1] + p[9] * dt).min(p[2] + 0.06); }
            _ => { self.goal[1] += 0.5 * dt; if self.goal[1] > p[2] - 0.05 { self.tries += 1; self.phase = 0; self.t = 0.0; } } }
        // The wanted force and moment on the hand, carried through arm, trunk and hips; the reflex keeps the balance.
        let v = s.speed_at(PALM, g); let err = sub(self.goal, g); self.sum = add(self.sum, mul(err, p[20] * dt)); let big = len(self.sum); if big > 160.0 { self.sum = mul(self.sum, 160.0 / big); } let f = sub(add(mul(err, p[10]), self.sum), mul(v, p[11])); let l = len(f); let f = if l > 200.0 { mul(f, 200.0 / l) } else { f }; let r = &s.palm_two(); let up = [r[0][1], r[1][1], r[2][1]]; let fw = [r[0][0], r[1][0], r[2][0]]; let w = s.kin.vel[PALM].w;
        let n = sub(mul(add(cross(up, [0.0, 1.0, 0.0]), mul(cross(fw, [1.0, 0.0, 0.0]), 0.5)), p[12]), mul(w, 0.08 * p[12])); let wr = Sf { n: add(cross(sub(g, s.x), f), n), f }; let mut t = [0.0; NJ]; for d in s.model.depth[HAND + 6].iter().filter(|d| **d >= 6) { t[d - 6] = s.kin.s[*d].dot(wr); }
        for (l, k) in [(RLEG, 0.5), (LLEG, 0.5)] { for j in l..l + 3 { t[j] = -k * s.kin.s[j + 6].dot(wr); } }
        for (j, sg) in [(HAND, 1.0), (HAND + 1, 1.0), (HAND + 2, 1.6)] { t[j] = if close { sg * p[6] } else { 2.0 * (-p[13] - s.as_two(j).0) }; } t[NECK] = 2.0; t
    }
}
/// Tuned on practice cases only: script3, CI run 50971107850, seed 1 (40 minutes, 4 threads): 202 of 400 practice cases, 20 falls.
pub const BEST: [f64; NS] = [0.3263, 0.9866, 0.8514, 0.1919, 0.4192, 0.4950, 0.8834, -1.5566, 0.0518, 0.2489, 550.7585, 36.7868, 9.2351, 0.8128, -0.0060, 0.0453, -0.0059, -0.0078, 1.0148, 0.4283, 900.5931];
/// The same, tuned while it is told the rim.
pub const BEST_TOLD: [f64; NS] = [0.3203, 0.9511, 0.8502, 0.1501, 0.3377, 0.2907, 0.9716, -1.6961, 0.1341, 0.2722, 385.6816, 31.8055, 10.1063, 0.9539, 0.0697, 0.0179, -0.0087, -0.0080, 0.9300, 0.4234, 564.4008];

