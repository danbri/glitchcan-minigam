//! Ana: link lengths, masses, joints and muscle pairs. X forward, Y up, Z to her right; the ground is y = 0. SI units.
//!
//! Sources in this repository. Lengths, masses, mass centres and radii of gyration in the side plane: `parts`, `fitLinks` in
//! src/engine/characters/avbd-body.js and `runningRig` in avbd-run.js, with Ana's 74 kg, shoulder change -49 mm and reach 0.957 from
//! scripts/heath-presets.mjs. Hip half width 0.09353: reflex-lateral.js. Shoulder half width 0.184: avbd-frontal.js. Sole: SOLE,
//! soleHalfWidth in reflex-balance.js. Joint places are the rest places of her mesh (scripts/build-heath-human.py), so a solved
//! link moves the mesh with no other fit. Peak moments of hip, knee, ankle, shoulder and elbow: near `pathsRun` in avbd-run.js, scaled
//! as there with (mass / 80)^0.7. The rig has one trunk: its split into pelvis (0.142) and upper trunk (0.356), the split of forearm
//! and hand, and the ranges and peaks of the other joints are from general anatomy tables or are my choice (marked *).
use super::{human::{Shoulder, PARTS, RANGE}, math::*};
/// Body 2: 17 links, 31 hinges. The feature `hands` adds the links and hinges of two real hands behind them (hand.rs).
pub const BB: usize = 17; pub const BJ: usize = 31; pub const BM: usize = 2 * BJ; pub const REAL: bool = cfg!(feature = "hands");
// The existing 49 skin frames keep their public IDs. Internal links may be
// numbered after their children, so dynamics traverses the joint tree.
pub const SKIN_FRAMES: usize = if REAL { 49 } else { BB };
pub const GIRDLE: usize = 56;
pub const ELEVATE: usize = 78;
pub const SCAPULA: usize = 58;
pub const UPWARD: usize = 80;
/// Public joint IDs are stable. The four girdle axes precede the arms
/// in the tree even though they were appended to the state.
pub fn solve_order(i: usize, on: usize) -> usize {
    if !REAL || on != ND || i < 9 { i }
    else if i < 13 { ELEVATE + 6 + i - 9 }
    else { i - 4 }
}
pub const RIGHT_ULNA: usize = 49;
pub const NB: usize = if REAL { 60 } else { BB };
pub fn link_order() -> impl DoubleEndedIterator<Item = usize> {
    // Both metacarpals precede their phalanges. Keep the original
    // renderer IDs while enforcing parent-first order on every body.
    (0..UPPER).chain(56..NB).chain(UPPER..FORE).chain(REAL.then_some(RIGHT_ULNA))
        .chain(FORE..PALM).chain(REAL.then_some(54))
        .chain(PALM..SKIN_FRAMES.min(17))
        .chain(50..NB.min(52)).chain(17..SKIN_FRAMES.min(33)).chain(REAL.then_some(55)).chain(33..SKIN_FRAMES.min(34))
        .chain(52..NB.min(54)).chain(34..SKIN_FRAMES)
}
pub const NJ: usize = if REAL { 82 } else { BJ }; pub const ND: usize = NJ + 6; pub const NM: usize = 2 * NJ;
/// One bit for each degree of freedom.
#[cfg(feature = "hands")] pub type Mask = u128; #[cfg(not(feature = "hands"))] pub type Mask = u64;
pub const MASS: f64 = 74.0; pub const RISE: f64 = -0.049; pub const REACH: f64 = 0.957; pub const FLOOR: f64 = 0.082;
pub const HIP_Y: f64 = 0.88 + FLOOR; pub const SOLE: [f64; 2] = [-0.055, 0.16]; pub const SOLE_HALF: f64 = 0.044;
pub const PELVIS: usize = 0; pub const CHEST: usize = 1; pub const UPPER: usize = 2; pub const FORE: usize = 3; pub const PALM: usize = 4;
pub const FINGER: usize = 5; pub const FINGER2: usize = 6; pub const THUMB: usize = 7; pub const LUPPER: usize = 8; pub const RTHIGH: usize = 10; pub const RFOOT: usize = 12; pub const LFOOT: usize = 15; pub const HEAD: usize = 16;
/// First driven joint of each group (add 6 for the degree of freedom).
pub const SPINE: usize = 0; pub const ARM: usize = 3; pub const HAND: usize = 10; pub const LARM: usize = 13; pub const RLEG: usize = 17; pub const LLEG: usize = 23; pub const NECK: usize = 29;
// The original 31 channels stay in place. The articulated model adds
// lateral cervical flexion before the remaining bilateral hand axes.
pub const NECK_SIDE: usize = NECK + 2;
/// Point between the digit pads, in the palm frame (origin at the wrist).
pub const GRIP: V3 = [-0.011, -0.137, -0.018];
// Same rest-space skull, a different physical rotation centre. Rebase
// the local landmarks together so contact, vision and inertia agree.
#[cfg(feature = "hands")]
const NECK_SHIFT: V3 = super::paths::HEAD_SHIFT;
#[cfg(not(feature = "hands"))]
const NECK_SHIFT: V3 = [0.; 3];
// Keep the symmetric head mass and contact centres on the fitted
// sagittal plane. Leaving them on world z=0 creates a false roll moment.
pub(super) const HEAD_REBASE: V3 = [NECK_SHIFT[0], NECK_SHIFT[1], 0.];
#[cfg(feature = "hands")]
pub const EYES: V3 = super::paths::EYE_OFFSET;
#[cfg(not(feature = "hands"))]
pub const EYES: V3 = [0.088, 0.170, 0.];

/// One capsule fixed to a body.
#[derive(Clone, Copy, Debug)] pub struct Cap { pub body: usize, pub a: V3, pub b: V3, pub r: f64, pub zone: usize }
/// One antagonist pair on one hinge. Each muscle has a moment arm r(q) = r0 (0.6 + 0.4 cos(q - best)) and pulls only.
/// lo, hi: the angles that set the muscle paths. lim: the range of the joint (human.rs).
#[derive(Clone, Copy, Debug)] pub struct Pair { pub lo: f64, pub hi: f64, pub lim: [f64; 2], pub r0: [f64; 2], pub best: [f64; 2], pub peak: [f64; 2], pub damp: f64, pub stop: f64 }
#[derive(Clone, Debug)] pub struct Hinge { pub name: &'static str, pub body: usize, pub axis: usize, pub sign: f64, pub skew: f64 }
impl Hinge {
    /// Rotate the instantaneous joint basis about local Z, apply the
    /// signed hinge angle and return to the original bone basis. This
    /// changes the axis of both motion and force, never the neutral pose.
    pub fn rotate(&self, frame: M3, angle: f64) -> (V3, M3) {
        let r = if self.skew == 0. { frame } else { turn(&frame, 2, self.skew) };
        let axis = r.map(|row| row[self.axis] * self.sign);
        let next = turn(&r, self.axis, angle * self.sign);
        (axis, if self.skew == 0. { next } else { turn(&next, 2, -self.skew) })
    }
}
/// at: the joint in the parent frame. rest: the joint in the world at rest. c: mass centre from the joint. i: principal inertia.
#[derive(Clone, Debug)] pub struct Link { pub parent: usize, pub at: V3, pub rest: V3, pub m: f64, pub c: V3, pub i: V3, /// Fixed turn of this link against its parent at angle zero.
    pub tilt: Option<M3> }
#[derive(Clone, Debug)] pub struct Model { pub links: Vec<Link>, pub hinges: Vec<Hinge>, pub pairs: Vec<Pair>, pub caps: Vec<Cap>, pub first: [usize; NB], pub count: [usize; NB], pub parent: [usize; ND], pub depth: Vec<Vec<usize>>, pub dim: super::people::Dim, /** HARD_END or SOFT_END */ pub end: u32, pub mask: [Mask; NB],
    /// Coupled limits. `couple`: the range of joint a shrinks by `share` when joint b is at its limit. `shoulder`: reach cone and arm turn.
    /// `tissue`: moment at the limit as a share of `stop`, width of the soft zone (rad), loss time (s). `arm_stop`: the same stiffness for the shoulder (N m/rad: cone, turn).
    pub couple: Vec<(usize, usize, f64)>, pub shoulder: Shoulder, pub tissue: [f64; 3], pub arm_stop: [f64; 2],
    /// Contact of her own parts: shapes, and pairs with the gap at which they start to press (soft tissue already overlaps at rest).
    pub parts: Vec<Cap>, pub own: Vec<(usize, usize, f64)>,
    /// Real hands (hand.rs), empty in body 2: tendons, ligaments between two joints, pairs of shapes inside a hand (0 thumb on finger, 1 neighbours, 2 finger on palm), scale of the soft ligaments, weight of each joint in the share-out of a torque.
    pub tendons: Vec<super::hand::Tendon>, pub ties: Vec<super::hand::Tie>, pub within: Vec<(usize, usize, usize)>, pub soft: f64, pub even: Vec<f64> }
pub const NONE: usize = usize::MAX;
fn rad(d: f64) -> f64 { d.to_radians() }

/// Versions of the body. HARD_END: a muscle keeps its torque up to the end of the range. SOFT_END: near the end of the range of forearm, wrist, shoulder and elbow the muscle fades and tissue pulls back
/// (`soft_end` in world.rs; docs/people-body/soft-end.md). FIRM_FEET is added to one of the two: the feet do not creep while she stands (the friction of the last step is kept in full), and in a step that catches her the hip of the
/// standing leg turns the body with no more than the friction of the foot holds (docs/people-body/fall-well.md, "The foot that spins"). A network works only on the body that it learned on, or on one that it was tested on again (`version3`).
pub const HARD_END: u32 = 0; pub const SOFT_END: u32 = 1; pub const FIRM_FEET: u32 = 2;
impl Model { /// The same person with the ends of a version of the body.
    pub fn with(mut self, end: u32) -> Model { assert!(end <= SOFT_END + FIRM_FEET, "this program does not know the body version {end}"); self.end = end; self }
    pub fn soft(&self) -> bool { self.end & SOFT_END > 0 } pub fn firm(&self) -> bool { self.end & FIRM_FEET > 0 } }
/// Stops the program when a network runs on a body that it did not learn on. `Brain::act` calls it at each step; a program with its own `Net` calls it at each new trial.
pub fn agree(n: &crate::net::Net, m: &Model) { assert!(n.body == m.end, "wrong body: the network learned on body version {}, this body has version {}", n.body, m.end); }
/// Ana, with real hands if the feature is on.
pub fn ana() -> Model { let mut m = plain(); finish(&mut m, super::people::hand_force(&super::people::CAST[0])); m }
/// Real hands if the feature is on, then the tables of the tree. `force`: muscle force of the hand against a young man.
pub(super) fn finish(m: &mut Model, force: f64) {
    if REAL {
        // Rebase after anthropometric scaling, before building the tree.
        // Inertia is about the centre of mass, on the new midline.
        let head = &mut m.links[HEAD];
        head.rest = add(head.rest, NECK_SHIFT);
        head.at = add(head.at, NECK_SHIFT);
        head.c = sub(head.c, HEAD_REBASE);
        for shape in m.caps.iter_mut().chain(m.parts.iter_mut()).filter(|c| c.body == HEAD) {
            shape.a = sub(shape.a, HEAD_REBASE);
            shape.b = sub(shape.b, HEAD_REBASE);
        }
        // Side bend and end-range turn cannot both be fully expressed.
        m.couple.extend([(NECK_SIDE, NECK, 0.25), (NECK_SIDE, NECK + 1, 0.35),
                         (NECK + 1, NECK_SIDE, 0.35)]);
        let d = m.dim;
        super::hand::attach(m, HAND_LENGTH * d.hand, force / d.mass, 1.0 / (d.mass * d.len));
    }
    m.tree();
}
/// Length of Ana's hand: 0.191 m in the picture, times her reach.
pub const HAND_LENGTH: f64 = 0.191 * REACH;
impl Model {
    /// Tree of degrees of freedom: 0..3 pelvis translation, 3..6 pelvis rotation, then the hinges.
    fn tree(&mut self) { let mut parent = [NONE; ND]; for d in 1..6 { parent[d] = d - 1; } let (mut first, mut count) = ([0; NB], [0; NB]); count[0] = 6;
        for (j, h) in self.hinges.iter().enumerate() { let d = j + 6; if count[h.body] == 0 { first[h.body] = d;  } else { parent[d] = d - 1; } count[h.body] += 1; }
        for b in 1..NB {
            let p = self.links[b].parent;
            parent[first[b]] = first[p] + count[p] - 1;
        }
        self.depth = (0..ND).map(|d| { let mut v = vec![]; let mut p = parent[d]; while p != NONE { v.push(p); p = parent[p]; } v }).collect();
        for b in 0..NB { let l = first[b] + count[b] - 1; self.mask[b] = 1 << l; for a in &self.depth[l] { self.mask[b] |= 1 << a; } } self.first = first; self.count = count; self.parent = parent; }
}
pub(super) fn plain() -> Model {
    let k = REACH; let m = MASS; let mut links: Vec<Link> = vec![]; let mut hinges = vec![]; let mut pairs = vec![];
    // Rest places of the joints in the mesh frame, raised by the sole.
    let y = |v: f64| v + FLOOR; let hip = [0.0, y(0.88), 0.0]; let spine = [-0.02, y(1.00), 0.0]; // * joint at the lower lumbar level
    let sh = |s: f64| [-0.009, y(1.346 + RISE), s * 0.184]; let el = |s: f64| [-0.021, y(1.346 + RISE - 0.291 * k), s * 0.225]; let wr = |s: f64| [-0.018, y(1.346 + RISE - 0.538 * k), s * 0.235];
    let hj = |s: f64| [0.0, y(0.88), s * 0.09353]; let kn = |s: f64| [-0.00554, y(0.42722), s * 0.086]; let an = |s: f64| [0.0, y(0.0), s * 0.0772];
    let neck = [0.0, y(0.88 + 0.552 + RISE), 0.0];
    let link = |parent: usize, rest: V3, frac: f64, com: V3, g: V3, links: &mut Vec<Link>| { let at = if parent == NONE { rest } else { sub(rest, links[parent].rest) }; links.push(Link { parent, at, rest, m: frac * m, c: sub(com, rest), i: [frac * m * g[0] * g[0], frac * m * g[1] * g[1], frac * m * g[2] * g[2]], tilt: None }); };
    let mid = |a: V3, d: f64, x: f64| [a[0] + x, a[1] - d, a[2]];
    link(NONE, hip, 0.142, mid(hip, -0.03, -0.005), [0.09, 0.10, 0.09], &mut links);
    // With the pelvis this gives the trunk mass centre (0.208 above the hips) and radius (0.177) of runningRig.
    link(PELVIS, spine, 0.356, mid(hip, -0.279, 0.002), [0.151, 0.115, 0.151], &mut links);
    link(CHEST, sh(1.0), 0.027, mid(sh(1.0), 0.135 * k, -0.006), [0.088 * k, 0.03, 0.088 * k], &mut links);
    link(UPPER, el(1.0), 0.0172, mid(el(1.0), 0.0965, 0.003), [0.064, 0.025, 0.064], &mut links);
    let w = wr(1.0); link(FORE, w, 0.0058 - 3.0 * 0.0009, mid(w, 0.050, -0.012), [0.030, 0.028, 0.036], &mut links);
    let knuckle = [w[0] + 0.006, w[1] - 0.080, w[2] + 0.004]; let knuckle2 = [w[0] - 0.030, w[1] - 0.078, w[2] + 0.004]; let base = [w[0] - 0.011, w[1] - 0.066, w[2] - 0.042];
    for p in [knuckle, knuckle2, base] { link(PALM, p, 0.0009, mid(p, 0.034, 0.0), [0.022, 0.010, 0.022], &mut links); }
    link(CHEST, sh(-1.0), 0.027, mid(sh(-1.0), 0.135 * k, -0.006), [0.088 * k, 0.03, 0.088 * k], &mut links);
    link(LUPPER, el(-1.0), 0.023, mid(el(-1.0), 0.156 * k, 0.005), [0.112 * k, 0.025, 0.112 * k], &mut links);
    for s in [1.0, -1.0] { let n = links.len();
        link(PELVIS, hj(s), 0.10, mid(hj(s), 0.20, -0.003), [0.132, 0.055, 0.132], &mut links);
        link(n, kn(s), 0.046, mid(kn(s), 0.19, 0.003), [0.124, 0.035, 0.124], &mut links);
        link(n + 1, an(s), 0.014, mid(an(s), 0.033, 0.047), [0.035, 0.067, 0.067], &mut links); }
    link(CHEST, neck, 0.082, mid(neck, -0.107, 0.012), [0.092, 0.075, 0.092], &mut links);
    // Hinges. The sign makes the named motion positive. Range (deg), peak moments (N m) of the + and - muscle at 80 kg, their arms (m).
    let scale = (m / 80.0f64).powf(0.7);
    let mut hinge = |name: &'static str, body: usize, axis: usize, sign: f64, lo: f64, hi: f64, peak: (f64, f64), arm: (f64, f64), damp: f64| {
        let (lo, hi) = (rad(lo), rad(hi)); let (a, b) = (lo + 0.45 * (hi - lo), lo + 0.55 * (hi - lo)); hinges.push(Hinge { name, body, axis, sign, skew: 0. });
        let lim = if pairs.len() == NECK_SIDE { [lo, hi] } else { let (l, h, _) = RANGE[pairs.len()]; [rad(l), rad(h)] }; pairs.push(Pair { lo, hi, lim, r0: [arm.0, arm.1], best: [a, b], peak: [peak.0 * scale / arm.0, peak.1 * scale / arm.1], damp, stop: 15.0 * peak.0.max(peak.1) }); };
    hinge("spine flexion", CHEST, 2, -1.0, -20.0, 70.0, (150.0, 320.0), (0.07, 0.06), 24.0); // *
    hinge("spine side bend right", CHEST, 0, 1.0, -30.0, 30.0, (150.0, 150.0), (0.08, 0.08), 12.0); // *
    hinge("spine twist left", CHEST, 1, 1.0, -40.0, 40.0, (90.0, 90.0), (0.06, 0.06), 10.0); // *
    macro_rules! arm { ($s:expr, $u:expr) => {
        hinge("shoulder flexion", $u, 2, 1.0, -45.0, 165.0, (75.0, 70.0), (0.036, 0.036), 0.5);
        hinge("shoulder abduction", $u, 0, -$s, -35.0, 100.0, (60.0, 60.0), (0.036, 0.036), 0.5); // *
        hinge("shoulder rotation in", $u, 1, $s, -70.0, 80.0, (40.0, 30.0), (0.025, 0.022), 0.3); // *
        hinge("elbow flexion", $u + 1, 2, 1.0, 2.0, 145.0, (62.0, 48.0), (0.032, 0.025), 0.3); } }
    arm!(1.0, UPPER);
    hinge("forearm pronation", FORE, 1, 1.0, -85.0, 85.0, (9.0, 9.0), (0.010, 0.010), 0.08); // *
    hinge("wrist flexion", PALM, 0, 1.0, -65.0, 75.0, (11.0, 8.0), (0.015, 0.013), 0.06); // *
    hinge("wrist to thumb side", PALM, 2, 1.0, -30.0, 22.0, (10.0, 10.0), (0.018, 0.018), 0.06); // *
    hinge("index flexion", FINGER, 0, 1.0, -50.0, 60.0, (2.4, 0.9), (0.010, 0.008), 0.006); // *
    hinge("middle flexion", FINGER2, 0, 1.0, -50.0, 60.0, (2.4, 0.9), (0.010, 0.008), 0.006); // *
    hinge("thumb flexion", THUMB, 0, -1.0, -50.0, 60.0, (4.0, 1.5), (0.011, 0.009), 0.008); // *
    arm!(-1.0, LUPPER);
    for (s, b) in [(1.0, 10), (-1.0, 13)] {
        hinge("hip flexion", b, 2, 1.0, -25.0, 125.0, (240.0, 340.0), (0.052, 0.062), 4.0);
        hinge("hip abduction", b, 0, -s, -28.0, 45.0, (150.0, 150.0), (0.052, 0.052), 3.0); // *
        hinge("hip rotation in", b, 1, s, -45.0, 40.0, (60.0, 60.0), (0.03, 0.03), 1.5); // *
        hinge("knee flexion", b + 1, 2, -1.0, -3.0, 145.0, (170.0, 300.0), (0.036, 0.044), 2.0);
        hinge("ankle toes up", b + 2, 2, 1.0, -50.0, 35.0, (90.0, 240.0), (0.038, 0.047), 1.5);
        hinge("ankle sole in", b + 2, 0, s, -28.0, 28.0, (55.0, 55.0), (0.03, 0.03), 0.8); // *
    }
    hinge("neck flexion", HEAD, 2, -1.0, -45.0, 55.0, (25.0, 42.0), (0.035, 0.035), 0.6);
    hinge("neck twist left", HEAD, 1, 1.0, -65.0, 65.0, (15.0, 15.0), (0.03, 0.03), 0.4); // *
    if REAL {
        // Estimated adult working range. Opposing lateral moments come
        // from the bilateral SCM and splenius paths, not a joint motor.
        hinge("neck side bend right", HEAD, 0, 1.0, -40., 40., (16., 16.), (0.035, 0.035), 0.5);
    }
    // Collision shapes. Zones 0..6 digits (near, tip) and palm, 7 forearm, 8 upper arm, 9 trunk and pelvis, 10 leg.
    let mut caps = vec![]; let mut cap = |body: usize, a: V3, b: V3, r: f64, zone: usize| caps.push(Cap { body, a, b, r, zone });
    for (n, b, z) in [(0, FINGER, -1.0), (1, FINGER2, -1.0), (2, THUMB, 1.0)] { let (p, d) = if b == THUMB { (0.048, 0.036) } else { (0.042, 0.036) }; let (s, c) = rad(38.0).sin_cos(); let e = [0.0, -p, 0.0];
        cap(b, [0.0, -0.004, 0.0], e, 0.0085, 2 * n); cap(b, e, [0.0, -p - d * c, z * d * s], 0.0085, 2 * n + 1); }
    cap(PALM, [0.010, -0.018, 0.004], [0.004, -0.074, 0.004], 0.013, 6); cap(PALM, [-0.026, -0.018, 0.004], [-0.030, -0.072, 0.004], 0.013, 6);
    cap(FORE, [0.0, -0.03, 0.0], [0.003, -0.216, 0.008], 0.031, 7); cap(UPPER, [0.0, -0.05, 0.01], [-0.012, -0.2785, 0.041], 0.040, 8);
    cap(CHEST, [0.0, 0.03, -0.06], [0.0, 0.03, 0.06], 0.105, 9); cap(CHEST, [0.01, 0.25, -0.09], [0.01, 0.25, 0.09], 0.10, 9); cap(PELVIS, [0.0, 0.02, -0.07], [0.0, 0.02, 0.07], 0.11, 9);
    for b in [10, 13] { cap(b, [0.0, -0.05, 0.0], [-0.00554, -0.45278, 0.0], 0.066, 10); cap(b + 1, [0.0, 0.0, 0.0], [0.00554, -0.36, 0.0], 0.048, 10); }
    cap(HEAD, [0.005, 0.09, 0.0], [0.015, 0.16, 0.0], 0.09, 9);
    // The left arm. Zone 11: she has no touch sense there.
    cap(LUPPER, [0.0, -0.05, -0.01], [-0.012, -0.2785, -0.041], 0.040, 11); cap(LUPPER + 1, [0.0, -0.03, 0.0], [0.003, -0.216, -0.008], 0.031, 11); cap(LUPPER + 1, [-0.005, -0.265, -0.010], [-0.005, -0.385, -0.004], 0.016, 11);
    let zone = |n: &str| if n.starts_with("left") && (n.contains("arm") || n.contains("hand")) { 11 } else if n.contains("hand") { 6 } else if n.contains("forearm") { 7 } else if n.contains("upper") { 8 } else if n == "trunk" || n == "head" { 9 } else { 10 };
    let parts: Vec<Cap> = PARTS.iter().map(|p| Cap { body: p.1, a: p.2, b: p.3, r: p.4, zone: zone(p.0) }).collect(); let own = super::human::pairs(&parts, &links);
    Model { links, hinges, pairs, caps, first: [0; NB], count: [0; NB], parent: [NONE; ND], depth: vec![], dim: super::people::SAME, end: HARD_END, mask: [0; NB], couple: vec![(SPINE + 1, SPINE, 0.4), (SPINE + 2, SPINE, 0.4), (SPINE + 2, SPINE + 1, 0.3), (ARM + 6, ARM + 5, 0.5), (NECK + 1, NECK, 0.3)], shoulder: Shoulder::new(), tissue: [0.008, 0.21, 0.02], arm_stop: [1000.0, 500.0], parts, own, tendons: vec![], ties: vec![], within: vec![], soft: 1.0, even: vec![] }
}
