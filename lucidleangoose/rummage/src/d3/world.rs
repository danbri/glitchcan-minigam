//! The 3D solver. Ana is a tree of links in reduced coordinates, so a joint cannot open. Contacts and friction are impulses that act
//! equally and oppositely (projected Gauss-Seidel with a true circular cone). Muscles, tissue damping and joint stops act between two
//! links only, and enter as a linearised implicit term. No other force exists except gravity and a push that a test asks for.
use super::{body::*, human::range, math::*};
use crate::sim::Rng;
use libm::{cos, sin, sqrt};
pub const DT: f64 = 1.0 / 240.0; pub const SUB: usize = 8; pub const G: f64 = 9.81; pub const WALL: f64 = 0.008; pub const MAXO: usize = 3;
/// Fingers of one hand enter the solver at this gap (m): a closing speed of 2 m/s; with 4 mm a fast change of pose pressed 8 mm deep. When both hands move freely (the bench): 15 mm. Neighbours that lie side by side: a quarter of it.
const NEAR: f64 = 0.008;
const NZ: usize = (ND + 3 * 6).div_ceil(8) * 8; pub const STATIC: usize = 1000; pub const GROUND: usize = 1001; pub const OBJ: usize = 100; pub const CORE: usize = OBJ;

/// One trial. The bin is an open box that is fixed to the ground. `push`: impulse on the trunk (N s, x and z) at step `when`.
#[derive(Clone, Copy, Debug)] pub struct Case { pub rim: f64, pub near: f64, pub side: f64, pub width: f64, pub span: f64, pub depth: f64, pub core: [f64; 2], pub turn: f64, pub strength: f64, pub mu: f64, pub junk: usize, pub push: [f64; 2], pub when: usize, pub light: f64, pub seed: u64, /// She may step to catch herself (the step reflex of step.rs); this changes the fall rule too.
    pub steps: bool, /// Dullness of the inner body sense for a person of 22 years (0: exact and immediate, as before 22 December), and the greatest share of tired muscle at the start. Below 0: no fatigue at all.
    pub dull: f64, pub weary: f64 }
#[derive(Clone, Debug)] pub struct Obj { pub x: V3, pub q: Quat, pub v: V3, pub w: V3, pub m: f64, pub i: V3, pub caps: Vec<(V3, V3, f64)>, pub colour: V3, r: M3 }
#[derive(Clone, Copy, Debug)] pub struct Wall { pub lo: V3, pub hi: V3, pub n: usize }
#[derive(Clone, Copy, Debug)] pub struct Contact { pub key: u64, pub a: usize, pub b: usize, pub zone: usize, pub zone_b: usize, pub pt: V3, pub n: V3, pub t: [V3; 2], pub gap: f64, pub mu: f64, pub(super) k: f64, pub(super) d: f64, /// Depth for the spring: the gap, except on a soft pad.
    pub(super) press: f64, pub lam: V3 }
impl Contact { /// Force of the pad spring at this depth.
    pub(super) fn spring(&self) -> f64 { -self.press * self.k } }
#[derive(Clone, Copy)] struct Row { z: [f64; NZ], a: f64 }

/// Kinematics at the start of a step. O is the pelvis origin.
#[derive(Clone)] pub struct Kin { pub(super) contact_impulse: V3, pub r: [M3; NB], pub p: [V3; NB], pub s: [Sv; ND], pub vel: [Sv; NB], pub comp: [Mass; NB], pub com: V3, pub vcom: V3, pub m: Box<[[f64; ND]; ND]>, bias: [f64; ND] }
#[derive(Clone)] pub struct Sim {
    pub motor: super::motor::Motor,
    #[cfg(feature = "paths")] pub paths: super::paths::Paths,
    pub model: std::sync::Arc<Model>, pub case: Case, pub x: V3, pub quat: Quat, pub q: [f64; NJ], pub qd: [f64; ND], pub act: [f64; NM], pub force: [f64; NM], pub len: [f64; NM], pub speed: [f64; NM],
    pub(super) arm: [f64; NM], pub(super) fl: [f64; NM], pub objs: Vec<Obj>, pub walls: Vec<Wall>, pub contacts: Vec<Contact>, old: Vec<Contact>, rows: Vec<[Row; 3]>, pub kin: Kin, pub steps: usize, pub iters: usize, pub reflex: Reflex, /** Set point of the balance reflex: side place of the mass centre (m), more bend of the knees, wider feet (rad). Zero for all but the dance. */ pub wish: [f64; 3], pub ext: V3, l0: [f64; NM], trig: [[f64; 3]; NM],
    /// Loose objects at rest are not solved until Ana comes within 15 mm of one of them.
    pub asleep: bool, calm: usize,
    /// The whole body can touch the ground, not only the soles. Off in practice, where a fall ends the trial. On for the push page.
    pub floor: bool,
    pub terrain: Option<Box<super::terrain::Terrain>>,
    /// Step reflex (step.rs). None in practice: then the feet stay where they are.
    pub stepper: Option<super::step::Stepper>,
    /// Her own strength as her tendons report it: what the reflex counts on. She starts with the true value (she is used to her body); a sudden
    /// change is felt with a delay of 0.4 s.
    pub know: f64,
    /// Protective reaction after the balance is lost (fall.rs). None in practice.
    pub tumble: Option<super::fall::Tumble>,
    /// Tendons of the real hands (hand.rs). Empty in body 2.
    pub tendon: super::hand::Pull, /// Joints that a test bench holds: their speed stays zero.
    pub held: Option<Vec<bool>>, /// Body 3: the left hand keeps its relaxed posture as one rigid piece, as in body 2. For tasks of the right hand: about two times faster.
    pub still: bool,
    /// Tired share of each muscle (felt.rs); stays 0 when case.weary < 0.
    pub tired: [f64; NM],
    /// What she feels of her own body. None: the exact state.
    pub felt: Option<Box<super::felt::Felt>>,
    /// A branch with one apple (object 0) in place of the bin.
    pub tree: Option<Box<super::orchard::Tree>>, /// Pitch that the head reflex keeps (rad, down).
    pub nod: f64,
}
/// Gains of the posture and balance reflex. The same values serve the policy, the script and the control with no drive.
#[derive(Clone, Copy, Debug)] pub struct Reflex { pub p: [f64; NR] }
pub const NR: usize = 17;
/// lead time of the mass centre, gain on its error (x, z), pelvis stiffness (pitch, roll, yaw), its damping, stance stiffness and damping of the legs (hip pitch, others), spine stiffness (flexion, others), damping, arm damping scale, neck stiffness, knee stiffness, place of the wanted pressure in front of the ankle (m)
pub const REFLEX: Reflex = Reflex { p: [0.4234, 1.0004, 0.6246, 16.5, 69.6, 154.8, 23.5, 13.5, 132.9, 16.3, 24.9, 75.8, 46.5, 2.043, 15.0, 92.4, 0.0477] };

pub fn seg_seg(p1: V3, q1: V3, p2: V3, q2: V3) -> (V3, V3) {
    let (d1, d2, r) = (sub(q1, p1), sub(q2, p2), sub(p1, p2)); let (a, e, f) = (dot(d1, d1), dot(d2, d2), dot(d2, r)); let c = dot(d1, r); let b = dot(d1, d2); let den = a * e - b * b;
    let mut s = if den > 1e-10 * a * e + 1e-18 { ((b * f - c * e) / den).clamp(0.0, 1.0) } else { 0.5 }; let mut t = if e > 1e-14 { (b * s + f) / e } else { 0.0 };
    if e <= 1e-14 || !(0.0..=1.0).contains(&t) { t = t.clamp(0.0, 1.0); s = if a > 1e-14 { ((b * t - c) / a).clamp(0.0, 1.0) } else { 0.0 }; }
    (add(p1, mul(d1, s)), add(p2, mul(d2, t)))
}
fn clampbox(p: V3, w: &Wall) -> V3 { [p[0].clamp(w.lo[0], w.hi[0]), p[1].clamp(w.lo[1], w.hi[1]), p[2].clamp(w.lo[2], w.hi[2])] }

/// Moment (N m) and stiffness of the tissue at x rad past the limit (negative: before it). It rises as a square in the soft zone.
fn tissue(x: f64, stop: f64, t: [f64; 3], span: f64) -> (f64, f64) { let w = t[1].min(0.2 * span); if x <= -w { (0.0, 0.0) } else if x < 0.0 { let u = (x + w) / w; let m = t[0] * stop; (m * u * u, 2.0 * m * u / w) } else { (t[0] * stop + stop * x, stop) } }

// A passive joint reaction has no tangential friction. Bounds are on
// the rate of coupled excursion, in rad/s, over this one contact step.
struct JointStop {
    z: [f64; NZ],
    inverse_mass: f64,
    lower: f64,
    upper: f64,
    impulse: f64,
}

// A coupled joint uses the excursion q/scale in its nominal range.
// Differentiating this single coordinate gives the reaction on every
// contributing axis, including the hinge that tightens the ligament.
// The same gradient projects the damping and the implicit stiffness.
fn coupled_excursion(md: &Model, q: &[f64; NJ], j: usize) -> (f64, [(usize, f64); 8], usize) {
    let mut row = [(0, 0.); 8];
    row[0] = (j + 6, 1.);
    let mut count = 1;
    let mut scale = 1.;
    for &(axis, other, share) in &md.couple {
        if axis != j { continue; }
        let limit = md.pairs[other].lim[(q[other] >= 0.) as usize];
        let ratio = q[other] / limit;
        let factor = 1. - share * ratio.min(1.).powi(2);
        scale *= factor;
        if ratio < 1. {
            row[count] = (other + 6, q[j] * 2. * share * ratio / (limit * factor));
            count += 1;
        }
    }
    for (_, g) in &mut row[..count] { *g /= scale; }
    (q[j] / scale, row, count)
}

impl Kin { fn new() -> Kin { Kin { contact_impulse: [0.;3], r: [EYE; NB], p: [[0.0; 3]; NB], s: [Sv::default(); ND], vel: [Sv::default(); NB], comp: [Mass::default(); NB], com: [0.0; 3], vcom: [0.0; 3], m: Box::new([[0.0; ND]; ND]), bias: [0.0; ND] } } }
impl Obj {
    pub fn move_to(&mut self, x: V3, q: Quat) { self.x = x; self.q = q; self.r = qmat(q); }
    pub fn new(x: V3, q: Quat, m: f64, i: V3, caps: Vec<(V3, V3, f64)>, colour: V3) -> Obj { Obj { x, q, v: [0.0; 3], w: [0.0; 3], m, i, caps, colour, r: qmat(q) } }
    fn refresh(&mut self) { self.r = qmat(self.q); }
    pub fn place(&self, p: V3) -> V3 { add(self.x, mv(&self.r, p)) }
}
pub fn walls(c: &Case) -> Vec<Wall> {
    let (x0, x1, z0, z1, y0, y1) = (c.near, c.near + c.width, c.side - c.span / 2.0, c.side + c.span / 2.0, c.rim - c.depth, c.rim);
    vec![Wall { lo: [x0, y0, z0], hi: [x0, y1, z1], n: 0 }, Wall { lo: [x1, y0, z0], hi: [x1, y1, z1], n: 0 }, Wall { lo: [x0, y0, z0], hi: [x1, y1, z0], n: 2 }, Wall { lo: [x0, y0, z1], hi: [x1, y1, z1], n: 2 }, Wall { lo: [x0, y0, z0], hi: [x1, y0, z1], n: 1 }]
}
/// Broad phase shared by vision and contact. The first container alone
/// need not enclose the other surfaces (e.g. a second crate on the ground).
pub(super) fn wall_bounds(walls: &[Wall]) -> (V3, V3) {
    let Some((first, rest)) = walls.split_first() else { return ([0.; 3], [0.; 3]) };
    let (mut lo, mut hi) = (first.lo, first.hi);
    for w in rest {
        for i in 0..3 {
            lo[i] = lo[i].min(w.lo[i]);
            hi[i] = hi[i].max(w.hi[i]);
        }
    }
    (lo, hi)
}

pub const STAND: [f64; 3] = [0.10, 0.20, 0.10]; // hip, knee, ankle in quiet stance (rad)

impl Sim {
    /// Ana stands at rest; the objects have settled. The muscles start with the excitation that holds the pose.
    pub fn new(model: std::sync::Arc<Model>, case: Case) -> Sim {
        Self::with_core_scale(model,case,1.)
    }
    /// Domain randomisation at creation. Keep density fixed and let all the
    /// props settle together before the first observation.
    pub fn with_core_scale(model: std::sync::Arc<Model>, case: Case, scale:f64) -> Sim {
        assert!(scale.is_finite() && (0.8..=1.2).contains(&scale));
        let case = model.dim.case(case); // from here on all lengths, masses and times are in the units of the body (people.rs)
        let mut l0 = [0.0; NM]; let mut trig = [[0.0; 3]; NM]; for (j, p) in model.pairs.iter().enumerate() { for s in 0..2 { trig[2 * j + s] = [sin(p.best[s]), cos(p.best[s]), 0.6 * p.lo + 0.4 * sin(p.lo - p.best[s])]; let e = |q: f64| p.r0[s] * (0.6 * q + 0.4 * sin(q - p.best[s])); l0[2 * j + s] = (e(p.hi) - e(p.lo)) / 0.76; } }
        let mut s = Sim {
            motor: Default::default(),
            #[cfg(feature = "paths")] paths: super::paths::Paths::new(),
            tendon: super::hand::Pull::new(model.tendons.len()), held: None, still: false, walls: walls(&case), model, case, x: [0.0, HIP_Y, 0.0], wish: [0.0; 3], quat: [1.0, 0.0, 0.0, 0.0], q: [0.0; NJ], qd: [0.0; ND], act: [0.02; NM], force: [0.0; NM], len: [1.0; NM], speed: [0.0; NM], arm: [0.01; NM], fl: [1.0; NM], objs: vec![], contacts: vec![], old: vec![], rows: vec![], kin: Kin::new(), steps: 0, iters: 14, reflex: REFLEX, ext: [0.0; 3], l0, trig, asleep: false, calm: 0, floor: false, terrain: None, stepper: None, tumble: None, tired: [0.0; NM], felt: None, tree: None, nod: 0.52, know: case.strength };
        for l in [RLEG, LLEG] { s.q[l] = STAND[0]; s.q[l + 3] = STAND[1]; s.q[l + 4] = STAND[2]; }
        s.q[ARM + 3] = 0.25; s.q[ARM + 1] = 0.05; s.q[LARM + 3] = 0.25; s.q[LARM + 1] = 0.05; s.q[HAND] = -0.2; s.q[HAND + 1] = -0.2; s.q[HAND + 2] = -0.2; s.q[NECK] = 0.52; if REAL { s.easy_hands(); }
        s.ground(); s.fill(scale); s
    }
    /// Put the lower sole on the ground, and the feet under the mass centre.
    pub fn ground(&mut self) { self.kin(); let y = (0..8).map(|k| self.sole(k).1[1]).fold(f64::INFINITY, f64::min); self.x[1] -= y; let f = self.mid_feet(); self.x[0] += 0.02 - f[0]; self.x[2] -= f[2]; self.kin(); self.brace(); }
    /// Set the activation that the reflex wants in this pose.
    pub fn brace(&mut self) { self.lengths(); let u = self.excite(&[0.0; NJ]); self.act = u; self.contacts.clear(); self.old.clear(); }
    fn fill(&mut self, scale:f64) {
        let c = self.case; let (len, mass) = (1.0 / self.model.dim.len, 1.0 / self.model.dim.mass); let mut rng = Rng(c.seed ^ 0xA11CE); let fl = c.rim - c.depth; let mut o = |x: V3, q: Quat, m: f64, i: V3, caps: Vec<(V3, V3, f64)>, colour: V3| self.objs.push(Obj { x, q, v: [0.0; 3], w: [0.0; 3], m: m * mass, i: mul(i, mass * len * len), caps: caps.into_iter().map(|c| (mul(c.0, len), mul(c.1, len), c.2 * len)).collect(), colour, r: qmat(q) });
        let at = |u: f64, w: f64, lo: f64| lo + 0.045 * len + u * (w - 0.09 * len);
        // The core: a thin middle between two thicker ends (red skin and cream flesh).
        o([at(c.core[0], c.width, c.near), fl + 0.03 * len, at(c.core[1], c.span, c.side - c.span / 2.0)], qturn([1.0, 0.0, 0.0, 0.0], [0.0, c.turn, 0.0]), 0.045, [6.0e-6, 2.3e-5, 2.3e-5], vec![([-0.020, 0.0, 0.0], [0.020, 0.0, 0.0], 0.009), ([-0.020, 0.0, 0.0], [-0.020, 0.0, 0.0], 0.016), ([0.020, 0.0, 0.0], [0.020, 0.0, 0.0], 0.016)], [0.80, 0.42, 0.25]);
        // Balls of paper, some with nearly the colour of the core.
        for k in 0..c.junk.min(MAXO - 1) { let r = rng.range(0.020, 0.032); let m = 0.012; let red = rng.u() < 0.4; let g = rng.range(0.55, 0.95); let col = if red { [0.75, 0.40, 0.30] } else { [g, g, g * 0.95] };
            o([at(rng.u(), c.width, c.near), fl + (0.08 + 0.07 * k as f64) * len, at(rng.u(), c.span, c.side - c.span / 2.0)], [1.0, 0.0, 0.0, 0.0], m, [0.5 * m * r * r; 3], vec![([0.0; 3], [0.0; 3], r)], col); }
        if scale != 1. {
            let core = &mut self.objs[0];
            core.m *= scale.powi(3);
            core.i = mul(core.i, scale.powi(5));
            for (a,b,r) in &mut core.caps {
                *a = mul(*a, scale);
                *b = mul(*b, scale);
                *r *= scale;
            }
        }
        // Let them settle. Damping acts only here, before the trial starts.
        for n in 0..160 { self.contacts_of(false); self.solve(false); for b in self.objs.iter_mut() { let f = if n < 60 { 0.99 } else { 0.93 }; b.v = mul(b.v, f); b.w = mul(b.w, f - 0.03); } }
        for b in self.objs.iter_mut() { b.v = [0.0; 3]; b.w = [0.0; 3]; } self.contacts.clear(); self.old.clear(); self.steps = 0; self.asleep = true;
    }
    pub fn place(&self, b: usize, p: V3) -> V3 { add(self.kin.p[b], mv(&self.kin.r[b], p)) }
    pub fn speed_at(&self, b: usize, x: V3) -> V3 { self.kin.vel[b].at(sub(x, self.x)) }
    pub fn grip(&self) -> V3 { if REAL { return self.grip_real(); } self.place(PALM, mul(GRIP, self.model.dim.hand)) }
    /// Corner k of the soles: 0..4 right (heel in, heel out, toe in, toe out), 4..8 left.
    pub fn sole(&self, k: usize) -> (usize, V3) { let (b, s) = if k < 4 { (RFOOT, 1.0) } else { (LFOOT, -1.0) }; (b, self.place(b, [SOLE[k % 4 / 2], -FLOOR, s * if k % 2 == 0 { -SOLE_HALF } else { SOLE_HALF }])) }
    pub(super) fn turn_contacts(&mut self, p: impl Fn(V3) -> V3, v: impl Fn(V3) -> V3) { for c in self.contacts.iter_mut().chain(self.old.iter_mut()) { c.pt = p(c.pt); c.n = v(c.n); c.t = [v(c.t[0]), v(c.t[1])]; } }
    pub fn mid_feet(&self) -> V3 { mul(add(self.place(RFOOT, [0.045, -FLOOR, 0.0]), self.place(LFOOT, [0.045, -FLOOR, 0.0])), 0.5) }

    /// Positions, velocities, mass matrix and velocity-dependent forces.
    pub fn kin(&mut self) {
        let md = &*self.model; let k = &mut self.kin; let o = self.x; let r0 = qmat(self.quat); let mut acc = [Sv::default(); NB]; let mut own = [Mass::default(); NB];
        for b in link_order() { let l = &md.links[b];
            let (mut r, mut v, mut a, p);
            if b == 0 { r = r0; p = [0.0; 3]; v = Sv::default(); a = Sv { w: [0.0; 3], v: [0.0, G, 0.0] };
                for n in 0..3 { let mut e = [0.0; 3]; e[n] = 1.0; k.s[n] = Sv { w: [0.0; 3], v: e }; v.v[n] = self.qd[n]; }
                let base = v; for n in 0..3 { let mut e = [0.0; 3]; e[n] = 1.0; let s = Sv { w: e, v: [0.0; 3] }; k.s[3 + n] = s; a = a.plus(base.carry(s), self.qd[3 + n]); v = v.plus(s, self.qd[3 + n]); }
            } else { let u = l.parent; p = add(sub(k.p[u], o), mv(&k.r[u], l.at)); r = k.r[u]; v = k.vel[u]; a = acc[u]; if let Some(t) = &l.tilt { let m = r; for i in 0..3 { for j in 0..3 { r[i][j] = m[i][0] * t[0][j] + m[i][1] * t[1][j] + m[i][2] * t[2][j]; } } }
                for d in md.first[b]..md.first[b] + md.count[b] { let h = &md.hinges[d - 6]; let (w, next) = h.rotate(r, self.q[d - 6]); let s = Sv { w, v: cross(p, w) }; let qd = self.qd[d];
                    a = a.plus(v.carry(s), qd); v = v.plus(s, qd); k.s[d] = s; r = next; } }
            k.r[b] = r; k.p[b] = add(o, p); k.vel[b] = v; acc[b] = a;
            let c = add(p, mv(&r, l.c)); let i = l.i; let g = |x: usize, y: usize| r[x][0] * r[y][0] * i[0] + r[x][1] * r[y][1] * i[1] + r[x][2] * r[y][2] * i[2]; let cc = dot(c, c); let m = l.m;
            own[b] = Mass { m, c: mul(c, m), i: [g(0, 0) + m * (cc - c[0] * c[0]), g(0, 1) - m * c[0] * c[1], g(0, 2) - m * c[0] * c[2], g(1, 1) + m * (cc - c[1] * c[1]), g(1, 2) - m * c[1] * c[2], g(2, 2) + m * (cc - c[2] * c[2])] };
        }
        let mut f = [Sf::default(); NB]; for b in 0..NB { let h = own[b].on(k.vel[b]); let g = own[b].on(acc[b]); let v = k.vel[b]; f[b] = Sf { n: add(g.n, add(cross(v.w, h.n), cross(v.v, h.f))), f: add(g.f, cross(v.w, h.f)) }; }
        k.comp = own;
        for b in link_order().rev() { for d in md.first[b]..md.first[b] + md.count[b] { k.bias[d] = k.s[d].dot(f[b]); let g = k.comp[b].on(k.s[d]); k.m[d][d] = k.s[d].dot(g); for &a in &md.depth[d] { k.m[d][a] = k.s[a].dot(g); } }
            let u = md.links[b].parent; if u != NONE { let c = k.comp[b]; k.comp[u].add(&c); f[u] = Sf { n: add(f[u].n, f[b].n), f: add(f[u].f, f[b].f) }; } }
        let c = k.comp[0]; k.com = add(o, mul(c.c, 1.0 / c.m)); let mut p = [0.0; 3]; for b in 0..NB { p = add(p, own[b].on(k.vel[b]).f); } k.vcom = mul(p, 1.0 / c.m);
    }
    /// Moment arms, lengths and speeds of the muscles.
    pub(super) fn lengths(&mut self) { for (j, p) in self.model.pairs.iter().enumerate() { let (q, qd) = self.as_two(j); let (sn, cs) = (sin(q), cos(q));
        for s in 0..2 { let m = 2 * j + s; let [sb, cb, lo] = self.trig[m]; let r = p.r0[s] * (0.6 + 0.4 * (cs * cb + sn * sb)); let path = p.r0[s] * (0.6 * q + 0.4 * (sn * cb - cs * sb) - lo) / self.l0[m];
            self.arm[m] = r; self.len[m] = if s == 0 { 1.38 - path } else { 0.62 + path }; let z = (self.len[m] - 1.0) / 0.62; self.fl[m] = (1.0 - z * z).max(0.05); self.speed[m] = qd * r / self.l0[m] * if s == 0 { -1.0 } else { 1.0 }; } } }
    /// Posture and balance reflex. It uses joint angles and speeds, the tilt and turning rate of the pelvis, and the known weight of a
    /// nominal body. It asks the legs for the ground force that returns the mass centre over the feet, inside the soles.
    pub fn balance(&self) -> [f64; NJ] {
        if let Some(f) = &self.tumble {
            #[cfg(feature="hands")]
            if let Some(r) = self.motor.recovery.as_ref().filter(|r| r.active()) {return r.effort(self);}
            return self.protect(f);
        }
        let p = &self.reflex.p; let k = &self.kin; let md = &*self.model; let mut t = [0.0; NJ]; let o = self.x;
        for d in 6..ND { let c = &k.comp[md.hinges[d - 6].body]; t[d - 6] = -k.s[d].dot(Sf { n: cross(c.c, [0.0, -G, 0.0]), f: [0.0, -G * c.m, 0.0] }); }
        let mid = self.mid_feet(); let feet = [self.place(RFOOT, [0.0, -FLOOR, 0.0]), self.place(LFOOT, [0.0, -FLOOR, 0.0])]; let h = (k.com[1] - mid[1]).max(0.4);
        let mut cop = [0.0; 2]; for (n, a) in [0usize, 2].into_iter().enumerate() { let xi = k.com[a] + p[0] * k.vcom[a]; let aim = mid[a] + if a == 0 { p[16] - 0.045 } else { self.wish[0] }; cop[n] = xi + p[1 + n] * (xi - aim); }
        let (lo, hi) = (feet[0][0].max(feet[1][0]) + SOLE[0] + 0.01, feet[0][0].min(feet[1][0]) + SOLE[1] - 0.015); cop[0] = cop[0].clamp(lo.min(hi), hi.max(lo));
        let (zr, zl) = (feet[0][2], feet[1][2]); let w = ((cop[1] - zl) / (zr - zl).max(0.05)).clamp(0.0, 1.0); let over = (cop[1] - (zl + w * (zr - zl))).clamp(-SOLE_HALF + 0.008, SOLE_HALF - 0.008); let cz = zl + w * (zr - zl) + over;
        let f = [MASS * G / h * (k.com[0] - cop[0]), MASS * G, MASS * G / h * (k.com[2] - cz)];
        let up = [k.r[0][0][1], k.r[0][1][1], k.r[0][2][1]]; let om = k.vel[0].w; let yaw = libm::atan2(-k.r[0][2][0], k.r[0][0][0]); // up x lean gives the righting moment
        let mw = [-p[4] * up[2] - p[6] * om[0], -p[5] * yaw - p[6] * om[1], p[3] * up[0] - p[6] * om[2]];
        if let Some(st) = self.stepper.filter(|s| s.free || s.phase != super::step::Phase::Quiet) { self.step_legs(&st, &mut t); } else { for (n, l, share) in [(0usize, RLEG, w), (1, LLEG, 1.0 - w)] { let at = [cop[0], feet[n][1], feet[n][2] + over]; let g = mul(f, share); let wr = Sf { n: cross(sub(at, o), g), f: g };
            for j in l..l + 6 { t[j] -= k.s[j + 6].dot(wr); } for j in l..l + 3 { t[j] -= share * dot(k.s[j + 6].w, mw); }
            let c = self.wish[1]; let wide = self.wish[2]; let want = [STAND[0] + 0.5 * c, wide, 0.0, STAND[1] + c, STAND[2] + 0.5 * c, wide]; let kp = [p[7], p[8], p[8] * 0.4, p[15], 15.0, 15.0]; for j in 0..6 { t[l + j] += kp[j] * (want[j] - self.q[l + j]) - p[9] * if j == 3 || j == 0 { 1.6 } else if j == 2 || j > 4 { 0.4 } else { 1.0 } * self.qd[l + j + 6]; } } }
        for j in 0..3 { t[SPINE + j] += -(if j == 0 { p[10] } else { p[11] }) * self.q[SPINE + j] - p[12] * self.qd[6 + SPINE + j]; }
        let c = &k.r[CHEST]; let hang = (0.6 * libm::atan2(c[0][1], c[1][1])).clamp(0.0, 0.9); // the free arm hangs when the trunk bends
        const DAMP: [f64; 10] = [6.0, 6.0, 2.0, 3.0, 0.4, 0.3, 0.3, 0.012, 0.012, 0.015]; for j in 0..10 { t[ARM + j] -= p[13] * DAMP[j] * self.qd[6 + ARM + j]; if j < 4 { t[LARM + j] -= p[13] * DAMP[j] * self.qd[6 + LARM + j] + 8.0 * (self.q[LARM + j] - [hang, 0.05, 0.0, 0.25][j]); } }
        // At the tree the reflex bends the neck at most to 65 % of its range; the eyes do the rest.
        let mut look = self.neck_aim(); if self.tree.is_some() { for j in 0..2 { let (lo, hi) = range(md, &self.q, NECK + j); look[j] = look[j].clamp(0.65 * lo, 0.65 * hi); } } for j in 0..2 { t[NECK + j] += -p[14] * (self.q[NECK + j] - look[j]) - 1.5 * self.qd[6 + NECK + j]; }
        t
    }
    /// Head reflex: the neck turns against the trunk, so the head keeps its direction in space (as the vestibulocollic reflex does).
    pub fn neck_aim(&self) -> [f64; 2] { let r = &self.kin.r[CHEST]; let pitch = libm::atan2(r[0][1], r[1][1]); let yaw = libm::atan2(-r[2][0], r[0][0]); [(self.nod - pitch).clamp(-0.70, 0.90), (-yaw).clamp(-1.0, 1.0)] }
    /// The signed drive (more on one muscle, less on the other) that gives the same net torque as the request `extra`. For teaching.
    pub fn as_drive(&self, extra: &[f64; NJ]) -> [f64; NJ] {
        let (u, w) = (self.excite(&[0.0; NJ]), self.excite(extra)); let mut out = [0.0; NJ]; for j in 0..NJ { let k = |s: usize| self.arm[2 * j + s] * self.fl[2 * j + s] * self.model.pairs[j].peak[s]; let (a, b) = (k(0), k(1)); let want = a * w[2 * j] - b * w[2 * j + 1];
            let (mut lo, mut hi) = (-1.0, 1.0); for _ in 0..14 { let g = 0.5 * (lo + hi); let n = a * (u[2 * j] + g).clamp(0.0, 1.0) - b * (u[2 * j + 1] - g).clamp(0.0, 1.0); if n < want { lo = g; } else { hi = g; } } out[j] = 0.5 * (lo + hi); } out
    }
    /// One step. `drive` adds to the excitation of each muscle; `extra` is a torque request (the script). All of it goes through muscles.
    pub fn step(&mut self, drive: &[f64; NM], extra: &[f64; NJ]) {
        self.step_recorded(drive, extra);
    }
    /// Return a copy of the actual excitation request after reflexes and limits.
    pub(super) fn step_recorded(&mut self, drive: &[f64; NM], extra: &[f64; NJ]) -> [f64; NM] {
        let extra = &self.request(extra);
        self.know += (self.case.strength - self.know) * DT / 0.4; self.fall_on(); let mut u = match self.felt.take() { Some(mut f) if f.reflex => { // The arms resist a movement with the muscle itself, at once; legs, trunk and balance use the late body.
            let keep = (f.q, f.qd); for j in ARM..RLEG { f.q[j] = self.q[j]; f.qd[j + 6] = self.qd[j + 6]; } self.swap(&mut f); self.plan(); let u = self.excite(extra); self.swap(&mut f); (f.q, f.qd) = keep; self.felt = Some(f); u } f => { self.felt = f; self.plan(); self.excite(extra) } }; for m in 0..NM {
            let x = drive[m];
            #[cfg(feature = "paths")]
            let x = self.transfer_drive(m, x);
            u[m] = (u[m] + x).clamp(0.0, 1.0);
        }
        #[cfg(all(feature = "paths", not(feature = "hands")))]
        if let Some(curl) = self.paths.release_hand {
            // Local stretch reflex at the physics rate. Replace only the
            // wrist and digit excitation requests during deliberate release.
            for j in ARM + 5..HAND + 3 {
                let (k, d, goal) = if j < HAND { (0.35, 0.03, 0.) } else { (0.28, 0.005, curl) };
                let ask = (k * (goal - self.q[j]) - d * self.qd[6 + j]).clamp(-0.2, 0.2);
                u[2 * j] = ask.max(0.);
                u[2 * j + 1] = (-ask).max(0.);
            }
        }
        self.integrate_excitation(u);
        u
    }
    pub(super) fn integrate_excitation(&mut self,u:[f64;NM]) {
        let was = self.asleep; self.contacts_of(true); if was && !self.asleep { std::mem::swap(&mut self.contacts, &mut self.old); self.contacts_of(true); }
        if !self.asleep { let near = self.contacts.iter().any(|c| c.a < NB && c.b >= OBJ && c.b < STATIC); let still = self.objs.iter().all(|o| dot(o.v, o.v) < 1e-5 && dot(o.w, o.w) < 0.01); self.calm = if still && !near { self.calm + 1 } else { 0 };
            if self.calm > 48 { self.asleep = true; for o in self.objs.iter_mut() { o.v = [0.0; 3]; o.w = [0.0; 3]; } self.contacts.retain(|c| c.a < NB); } }
        if self.case.weary >= 0.0 { self.tire(); self.tendon.tires = true; } self.advance(&u, None); self.kin(); self.lengths(); self.sense_body();
        self.motor.record(&u, &self.act);
    }
    #[cfg(feature="hands")]
    pub fn integrate_fibres(&mut self, drives:&[f32]) {
        use super::paths::N;
        assert_eq!(drives.len(), N+self.model.tendons.len());
        // Discard any stale requests from an offline experiment.
        self.tendon.ask.fill(0.);
        self.tendon.want.fill(0.);
        for (d,&u) in self.tendon.drive.iter_mut().zip(&drives[N..]) {*d=u as f64;}
        self.contacts_of(true);
        self.case_impulse();
        let total = self.free_momentum();
        self.advance(&[0.;NM],Some(drives));
        self.transport_momentum(total);
        self.motor.tick+=1;
    }
    /// Number of the degrees of freedom that move: the left hand has the last ones.
    fn on(&self) -> usize { if REAL && self.still { super::hand::HANDS[1].turn + 6 } else { ND } }
    /// Body version SOFT_END, for forearm and wrist, both shoulders and both elbows. `x`: angle as a share of the range from rest to the end, with its sign. From 70 % on the torque of the muscle that pulls toward the end
    /// fades, to zero at the end (`fade`). From 60 % on tissue pulls back: 5 N m for a full range at forearm and wrist, 20 at shoulder and elbow. The numbers are choices, not from a source.
    fn soft_end(j: usize) -> f64 { if (ARM + 4..HAND).contains(&j) { 5.0 } else if (ARM..HAND).contains(&j) || (LARM..RLEG).contains(&j) { 20.0 } else { 0.0 } }
    /// Torque (N m) that each joint of the right arm needs to stay still, above what the posture reflex and the soft ends give now.
    pub fn missing(&self) -> [f64; NJ] { let t = self.balance(); let far = if self.model.soft() { super::comfort::away(&self.model, &self.q) } else { [0.0; BJ] }; let mut o = [0.0; NJ]; for j in ARM..HAND { let e = far[j]; let back = Self::soft_end(j) * e.signum() * (e.abs() - 0.6).max(0.0); o[j] = self.kin.bias[j + 6] - t[j] + back; } o }
    #[cfg(not(feature = "paths"))]
    fn fade(x: f64, s: usize) -> f64 { if x * (if s == 0 { 1.0 } else { -1.0 }) > 0.7 { ((1.0 - x.abs()) / 0.3).max(0.0) } else { 1.0 } }
    fn case_impulse(&mut self) {
        if self.steps == self.case.when && (self.case.push[0] != 0.0 || self.case.push[1] != 0.0) { self.ext = [self.case.push[0], 0.0, self.case.push[1]]; }
    }
    fn advance(&mut self, u: &[f64; NM], direct: Option<&[f32]>) { let soft = self.model.soft(); let far = if soft { super::comfort::away(&self.model, &self.q) } else { [0.0; BJ] }; let on = self.on();
        let mut tau = [0.0; ND]; let mut kd = [0.0; ND]; let mut req = [0.0; NJ]; let mut cords = vec![]; let md = self.model.clone();
        #[cfg(not(feature = "paths"))]
        let time = md.dim.time(); // the muscles have their speed in seconds
        #[cfg(feature = "paths")]
        let routed = {
            #[cfg(feature="hands")]
            if let Some(drives)=direct { self.contract_routes(drives) } else { self.recruit_paths(u) }
            #[cfg(not(feature="hands"))]
            self.recruit_paths(u)
        };
        let mut stops = [0.; ND];
        for j in 0..on - 6 { let p = &md.pairs[j]; let d = j + 6; let qd = self.qd[d]; let mut k = 0.0;
            #[cfg(not(feature = "paths"))]
            let mut t = 0.0;
            let back = if soft { Self::soft_end(j) } else { 0.0 }; let edge = if back > 0.0 { far[j] } else { 0.0 };
            #[cfg(feature = "paths")]
            let mut t = routed[j];
            #[cfg(not(feature = "paths"))]
            for s in 0..2 { let m = 2 * j + s; let tc = if u[m] > self.act[m] { 0.025 } else { 0.05 } * md.dim.slow / time; self.act[m] = (self.act[m] + (u[m] - self.act[m]) * DT / (tc + DT)).min(1.0 - self.tired[m]);
                let v = (-self.speed[m] / (10.0 * time)).clamp(-1.0, 1.0); let (fv, df) = if v >= 0.0 { let e = 1.0 + 4.0 * v; ((1.0 - v) / e, 5.0 / (e * e)) } else { let e = 1.0 - 7.56 * v; (1.4 - 0.4 * (1.0 + v) / e, 0.4 * 8.56 / (e * e)) };
                let g = p.peak[s] * self.case.strength * self.fl[m] * self.act[m]; let g = if edge != 0.0 { g * Self::fade(edge, s) } else { g }; self.force[m] = g * fv / p.peak[s]; let r = self.arm[m]; t += g * fv * r * if s == 0 { 1.0 } else { -1.0 }; k += g * r * r * df / (10.0 * time * self.l0[m]); }
            if REAL && super::hand::is_hand(j) { // Only wrist and forearm requests belong to the body network.
                // The three historical action slots alias real knuckles.
                if direct.is_none() && (j < HAND || (super::hand::HANDS[1].turn..=super::hand::HANDS[1].side).contains(&j)) {
                    req[j] = self.ask_pair(j, u);
                }
                // Preserve routed biceps tension across the radioulnar
                // joint. The legacy pair request is never a physical torque.
                #[cfg(not(feature = "paths"))]
                { t = 0.; }
                k = 0.;
            }
            k += p.damp * 0.25; t -= p.damp * 0.25 * qd; 
            if edge.abs() > 0.6 { t -= back * (edge.signum() * (edge.abs() - 0.6) + 0.02 * qd); k += 0.02 * back; }
            #[cfg(feature="hands")]
            if j <= NECK_SIDE {
                let (moment, bound) = super::passive::spring(j,self.q[j],p.lim);
                t += moment - DT * bound * qd;
                k += DT * bound;
            }
            // Ligaments: a soft zone before the limit, then a stiff stop.
            let (x, row, count) = coupled_excursion(&md, &self.q, j);
            let [lo, hi] = p.lim;
            let (sign, gap) = if x > 0.5 * (lo + hi) { (1., x - hi) } else { (-1., lo - x) };
            let (elastic, slope) = tissue(gap, p.stop, md.tissue, hi - lo);
            if slope > 0. {
                let c = slope * (md.tissue[2] + DT);
                let rate = row[..count].iter().map(|&(i, g)| self.qd[i] * g).sum::<f64>();
                let load = sign * elastic + c * rate;
                // Defer contributions until all local torques are set.
                for &(i, g) in &row[..count] { stops[i] -= load * g; }
                cords.push((row, count, c));
            }
            tau[d] = t; kd[d] = k; }
        for d in 6..on { tau[d] += stops[d]; }
        if REAL { if direct.is_none(){
            self.digit_reflex(&mut req);
            // The CPU reference tasks also have to support the girdle
            // through recruitment. Never inject this request into torque.
            if !self.still {
                for (side,arm) in [ARM,LARM].into_iter().enumerate() {
                    let j=ELEVATE+side;
                    let c=&self.kin.comp[GIRDLE+side];
                    let gravity=self.kin.s[j+6].dot(Sf { n:cross(c.c,[0.,-G,0.]), f:[0.,-G*c.m,0.] });
                    let a=(self.q[arm].cos()*self.q[arm+1].cos()).clamp(-1.,1.).acos();
                    let u=((a-0.30)/1.65).clamp(0.,1.);
                    req[j]=-gravity+68.*(0.31*u*u*(3.-2.*u)-self.q[j])-5.*self.qd[j+6];
                    let k=UPWARD+side;
                    let c=&self.kin.comp[SCAPULA+side];
                    let gravity=self.kin.s[k+6].dot(Sf { n:cross(c.c,[0.,-G,0.]), f:[0.,-G*c.m,0.] });
                    req[k]=-gravity+32.*(0.39*u*u*(3.-2.*u)-self.q[k])-2.8*self.qd[k+6];
                }
            }
        } self.pull(&req, &mut tau, &mut kd, &mut cords); }
        // The shoulder: its reach cone and the turn of the arm. The torque is the gradient of the angle past the edge, so it does the same work on both sides.
        let mut ties: Vec<(usize, [f64; 3], f64)> = vec![]; for a in [ARM, LARM] { let q = [self.q[a], self.q[a + 1], self.q[a + 2]]; let x = md.shoulder.past(q); for i in 0..3 { let (f, s) = tissue(x[i], md.arm_stop[(i > 0) as usize], md.tissue, 2.0); if s <= 0.0 { continue; } let mut g = [0.0; 3]; for n in 0..3 { let mut z = q; z[n] += 1e-4; g[n] = ((md.shoulder.past(z)[i] - x[i]) / 1e-4).clamp(-3.0, 3.0); }
            let c = s * (md.tissue[2] + DT); let v = f + c * (0..3).map(|n| g[n] * self.qd[a + 6 + n]).sum::<f64>(); for n in 0..3 { tau[a + 6 + n] -= v * g[n]; } ties.push((a + 6, g, c)); } }
        // (M + h K) v' = (M + h K) v + h (torque - bias) + push. Factor M + h K = L^T D L along the tree.
        let mut l = self.kin.m.clone(); let mut b = [0.0; ND]; for d in 0..on { l[d][d] += DT * kd[d]; b[d] = DT * (tau[d] - self.kin.bias[d]); }
        for (a, g, c) in &ties { for i in 0..3 { for j in 0..=i { l[a + i][a + j] += DT * c * g[i] * g[j]; } } }
        for (a, n, c) in &cords { for x in &a[..*n] { for y in &a[..*n] { if y.0 <= x.0 { l[x.0][y.0] += DT * c * x.1 * y.1; } } } }
        if let Some(h) = &self.held { for d in 0..ND { if h[d] { l[d][d] += 1e9; b[d] = 0.0; } } }
        if direct.is_none() { self.case_impulse(); }
        if self.ext != [0.0; 3] { let at = sub(self.place(CHEST, [0.0, 0.25, 0.0]), self.x); let w = Sf { n: cross(at, self.ext), f: self.ext }; let mut d = md.first[CHEST] + md.count[CHEST] - 1; loop { b[d] += self.kin.s[d].dot(w); d = md.parent[d]; if d == NONE { break; } } }
        let mut di = [0.0; ND]; for slot in (0..on).rev() { let i=solve_order(slot,on); let e = 1.0 / l[i][i]; let anc = &md.depth[i]; let mut own = l[i]; for (n, &j) in anc.iter().enumerate() { let a = own[j] * e; let to = &mut l[j]; for &g in &anc[n..] { to[g] -= a * own[g]; } own[j] = a; } l[i] = own; di[i] = sqrt(e); }
        // y = D^-1/2 L^-T b. In these coordinates each contact row is a plain vector.
        let down = |b: &mut [f64], mask: Mask| { for slot in (0..on).rev() { let i=solve_order(slot,on); if mask & (1 << i) == 0 {continue;} let (v, own) = (b[i], &l[i]); for &j in &md.depth[i] { b[j] -= own[j] * v; } } for i in 0..on { b[i] *= di[i]; } };
        self.rows.clear(); let mut vel = [0.0; NZ]; // free velocity, in the same scaled coordinates: D^1/2 L v
        down(&mut b, Mask::MAX); for i in 0..on { let mut s = self.qd[i]; for &j in &md.depth[i] { s += l[i][j] * self.qd[j]; } vel[i] = s / di[i] + b[i]; }
        for c in &self.contacts { self.rows.push([Row { z: [0.0; NZ], a: 0.0 }; 3]); let Some(r) = self.rows.last_mut() else { break }; let at = sub(c.pt, self.x);
            for (n, dir) in [c.n, c.t[0], c.t[1]].into_iter().enumerate() { let z = &mut r[n].z; let mut mask: Mask = 0;
                for (b, sg) in [(c.a, 1.0), (c.b, -1.0)] { if b < NB { let w = Sf { n: cross(at, dir), f: dir }; let mut m = md.mask[b]; mask |= m; while m != 0 { let d = m.trailing_zeros() as usize; m &= m - 1; if d >= on { break; } z[d] += sg * self.kin.s[d].dot(w); } } }
                down(&mut z[..ND], mask); } }
        // Ground impact can load the neck, wrist and palm after ligament
        // forces are evaluated. Factor reactions with the contact rows so
        // the trunk and limbs share the impulse.
        let mut limits = Vec::new();
        if REAL {
            let hands = super::hand::HANDS.into_iter().flat_map(|hand|
                [hand.bend, hand.midcarpal, hand.side, hand.cup[0], hand.cup[1]]);
            // A fingertip can take the first impact before the palm.
            // Include flexion, spread and opposition for every digit.
            let digits = super::hand::HANDS.into_iter().flat_map(|hand|
                hand.all().into_iter().skip(3));
            for j in hands.chain(NECK..=NECK_SIDE).chain(digits) {
                if j + 6 >= on { continue; }
                let (x, gradient, count) = coupled_excursion(&md, &self.q, j);
                let mut z = [0.; NZ];
                for &(d, g) in &gradient[..count] { z[d] = g; }
                down(&mut z[..ND], Mask::MAX);
                let inverse_mass = z[..on].iter().map(|a| a*a).sum::<f64>();
                if inverse_mass <= 1e-9 { continue; }
                let [lo, hi] = md.pairs[j].lim;
                // Never drive the limb back into range. Existing strain
                // is relieved by the elastic tissue, not a bias impulse.
                limits.push(JointStop {
                    z, inverse_mass, lower: (lo-x).min(0.) / DT,
                    upper: (hi-x).max(0.) / DT, impulse: 0.,
                });
            }
            // The scapula can glide tangentially over the ribs. Only a
            // closing velocity can load a contact. No positional bias.
            #[cfg(feature = "hands")]
            for (side, planes) in super::paths::SCAPULAR_CONTACT.iter().enumerate() {
                let (j, k) = (ELEVATE + side, UPWARD + side);
                if k + 6 >= on { continue; }
                for &[slope, intercept] in planes {
                    let gap = self.q[j] + slope * self.q[k] - intercept;
                    let mut z = [0.; NZ];
                    z[j + 6] = 1.;
                    z[k + 6] = slope;
                    down(&mut z[..ND], Mask::MAX);
                    let inverse_mass = z[..on].iter().map(|a| a*a).sum::<f64>();
                    if inverse_mass <= 1e-9 { continue; }
                    limits.push(JointStop {
                        z, inverse_mass, lower: -gap.max(0.) / DT,
                        upper: f64::INFINITY, impulse: 0.,
                    });
                }
            }
        }
        self.solve_rows(&mut vel, &mut limits);
        for slot in 0..on { let i=solve_order(slot,on); let mut s = vel[i] * di[i]; for &j in &md.depth[i] { s -= l[i][j] * self.qd[j]; } self.qd[i] = s; }
        for j in 0..NJ { self.q[j] += DT * self.qd[j + 6]; } let v = [self.qd[0], self.qd[1], self.qd[2]]; self.x = add(self.x, mul(v, DT)); self.quat = qturn(self.quat, mul([self.qd[3], self.qd[4], self.qd[5]], DT)); self.steps += 1; self.ext = [0.0; 3];
    }
    fn solve(&mut self, _body: bool) { self.rows.clear(); for _ in 0..self.contacts.len() { self.rows.push([Row { z: [0.0; NZ], a: 0.0 }; 3]); } let mut vel = [0.0; NZ]; self.solve_rows(&mut vel, &mut []); }
    fn solve_rows(&mut self, vel: &mut [f64; NZ], limits: &mut [JointStop]) {
        let on = self.on();
        // Loose objects: six scaled velocities each, free motion keeps the angular momentum.
        let awake = if self.asleep { 0 } else { self.objs.len() };
        for (n, o) in self.objs[..awake].iter_mut().enumerate() { o.v[1] -= G * DT; if let Some(t) = self.tree.as_mut().filter(|_| n == 0) { let (f, m) = t.act(o); o.v = add(o.v, mul(f, DT / o.m)); o.w = add(o.w, mul(m, DT / o.i[0])); } let l = tmv(&o.r, o.w); let at = on + 6 * n; let s = sqrt(o.m); for a in 0..3 { vel[at + a] = o.v[a] * s; vel[at + 3 + a] = l[a] * sqrt(o.i[a]); } }
        for (c, r) in self.contacts.iter_mut().zip(self.rows.iter_mut()) { for (b, sg) in [(c.a, 1.0), (c.b, -1.0)] { if b >= OBJ && b < STATIC { let n = b - OBJ; let o = &self.objs[n]; let at = on + 6 * n; let arm = sub(c.pt, o.x); let s = 1.0 / sqrt(o.m);
                for (k, dir) in [c.n, c.t[0], c.t[1]].into_iter().enumerate() { let w = tmv(&o.r, cross(arm, dir)); for a in 0..3 { r[k].z[at + a] += sg * dir[a] * s; r[k].z[at + 3 + a] += sg * w[a] / sqrt(o.i[a]); } } } }
            for k in 0..3 { r[k].a = r[k].z.iter().map(|x| x * x).sum::<f64>().max(1e-9); if c.lam[k] != 0.0 { for (v, z) in vel.iter_mut().zip(&r[k].z) { *v += z * c.lam[k]; } } } }
        let parts = if REAL { (on + 6 * awake).div_ceil(8) } else { NZ / 8 }; let dz = |a: &[f64; NZ], b: &[f64; NZ]| dz(a, b, parts); let ax = |v: &mut [f64; NZ], z: &[f64; NZ], s: f64| ax(v, z, s, parts);
        #[inline(always)] fn dz(a: &[f64; NZ], b: &[f64; NZ], parts: usize) -> f64 { let mut s = [0.0; 8]; for (a, b) in a[..8 * parts].chunks_exact(8).zip(b[..8 * parts].chunks_exact(8)) { for i in 0..8 { s[i] += a[i] * b[i]; } } s.iter().sum() }
        #[inline(always)] fn ax(v: &mut [f64; NZ], z: &[f64; NZ], s: f64, parts: usize) { for (v, z) in v[..8 * parts].chunks_exact_mut(8).zip(z[..8 * parts].chunks_exact(8)) { for i in 0..8 { v[i] += z[i] * s; } } }
        for _ in 0..self.iters { for (c, r) in self.contacts.iter_mut().zip(&self.rows) {
            // Digit on digit can have almost no free motion along the normal; a rigid row then gives forces of many kN.
            let digits = c.a < NB && c.b < NB; let (soft, bias) = if c.gap > 0.0 { (if digits { 1.0 / (DT * (c.d + DT * c.k)) } else { 0.0 }, c.gap / DT) } else { let e = c.d + DT * c.k; (1.0 / (DT * e), c.press * c.k / e) };
            let old = c.lam[0]; c.lam[0] = (old - (dz(vel, &r[0].z) + bias + soft * old) / (r[0].a + soft)).max(0.0); if c.lam[0] != old { ax(vel, &r[0].z, c.lam[0] - old); }
            let cap = c.mu * c.lam[0]; if cap == 0.0 && c.lam[1] == 0.0 && c.lam[2] == 0.0 { continue; }
            let a = r[1].a.max(r[2].a); let (o1, o2) = (c.lam[1], c.lam[2]); let (mut x, mut y) = (o1 - dz(vel, &r[1].z) / a, o2 - dz(vel, &r[2].z) / a); let l = sqrt(x * x + y * y); if l > cap { x *= cap / l; y *= cap / l; }
            c.lam[1] = x; c.lam[2] = y; ax(vel, &r[1].z, x - o1); ax(vel, &r[2].z, y - o2); }
            for row in limits.iter_mut() {
                let free = dz(vel, &row.z) - row.inverse_mass * row.impulse;
                let next = (free.clamp(row.lower, row.upper) - free) / row.inverse_mass;
                if next != row.impulse { ax(vel, &row.z, next - row.impulse); }
                row.impulse = next;
            }
        }
        for (n, o) in self.objs[..awake].iter_mut().enumerate() { let at = on + 6 * n; let s = 1.0 / sqrt(o.m); let mut l = [0.0; 3]; for a in 0..3 { o.v[a] = vel[at + a] * s; l[a] = vel[at + 3 + a] / sqrt(o.i[a]); } o.w = mv(&o.r, l); let big = mv(&o.r, [l[0] * o.i[0], l[1] * o.i[1], l[2] * o.i[2]]);
            o.x = add(o.x, mul(o.v, DT)); o.q = qturn(o.q, mul(o.w, DT)); o.refresh(); let b = tmv(&o.r, big); o.w = mv(&o.r, [b[0] / o.i[0], b[1] / o.i[1], b[2] / o.i[2]]); }
    }
    fn touch(&mut self, id: (usize, usize, usize), a: usize, b: usize, zone: usize, zone_b: usize, pt: V3, n: V3, gap: f64, mu: f64, k: f64, d: f64) {
        let key = ((a as u64) << 40) | ((b as u64) << 24) | ((id.0 as u64) << 16) | ((id.1 as u64) << 8) | id.2 as u64; let t0 = if n[1].abs() > 0.7 { unit(cross(n, [0.0, 0.0, 1.0])) } else { unit(cross(n, [0.0, 1.0, 0.0])) }; let t1 = cross(n, t0);
        let mut lam = [0.0; 3]; if gap <= 0.002 { if let Some(o) = self.old.iter().find(|o| o.key == key) { let w = add(mul(o.t[0], o.lam[1]), mul(o.t[1], o.lam[2])); let k = if self.model.firm() && b == GROUND && (a == RFOOT || a == LFOOT) { 1.0 } else { 0.95 }; lam = [o.lam[0] * k, dot(w, t0) * k, dot(w, t1) * k]; } }
        // A finger pad is soft: little force in the first 2 mm, then it gets stiff (hand.rs, `pad`).
        // Ground and walls use zero as a placeholder zone. Zone zero
        // denotes a finger pad only when it belongs to an actual link.
        let pad_a = a < NB && super::hand::skin(zone);
        let pad_b = b < NB && super::hand::skin(zone_b);
        use super::hand::{digit_depth, digit_surface, digit_pair, wide, pad};
        let (k, d, press) = if REAL && (pad_a || pad_b) {
            let (da, db) = if pad_a && pad_b { (digit_depth(a), digit_depth(b)) } else { (0., 0.) };
            if da != 0. && db != 0. {
                let left = digit_surface(da, tmv(&self.kin.r[a], n)[2]);
                let right = digit_surface(db, -tmv(&self.kin.r[b], n)[2]);
                let dim = &self.model.dim;
                digit_pair(gap, left, right, HAND_LENGTH * dim.hand / 190., dim.mass)
            } else {
                pad(gap, wide(zone).max(wide(zone_b)))
            }
        } else { (k, d, gap) };
        self.contacts.push(Contact { key, a, b, zone, zone_b, pt, n, t: [t0, t1], gap, mu, k, d, press, lam });
    }
    fn contacts_of(&mut self, body: bool) {
        std::mem::swap(&mut self.contacts, &mut self.old); self.contacts.clear(); const M: f64 = 0.015; let md = self.model.clone(); let walls = std::mem::take(&mut self.walls); let mu = self.case.mu;
        // World capsules: Ana's first, then the objects.
        let mut ws: [(usize, usize, usize, V3, V3, f64); WS] = [(0, 0, 0, [0.0; 3], [0.0; 3], 0.0); WS]; const WS: usize = if REAL { 80 } else { 40 }; let mut n = 0;
        if body { for (i, c) in md.caps.iter().enumerate() { ws[n] = (c.body, i, c.zone, self.place(c.body, c.a), self.place(c.body, c.b), c.r); n += 1; }
            // On the ground, or when she steps, her feet can meet the bin too.
            if self.floor || self.stepper.is_some() { for (i, c) in md.parts.iter().enumerate() { if c.body == RFOOT || c.body == LFOOT { ws[n] = (c.body, 50 + i, 10, self.place(c.body, c.a), self.place(c.body, c.b), c.r); n += 1; } } } } let first = n;
        for (i, o) in self.objs.iter().enumerate() { for (j, c) in o.caps.iter().enumerate() { ws[n] = (OBJ + i, j, 20, o.place(c.0), o.place(c.1), c.2); n += 1; } }
        if body { for k in 0..8 { let (b, p) = self.sole(k); let (h, normal) = self.surface(p[0]); let gap = (p[1] - h) * normal[1]; let gap = if gap.abs() < 2e-7 { 0. } else { gap }; if gap < M { self.touch((60, k, 0), b, GROUND, 30 + k, 0, [p[0], h, p[2]], normal, gap, 0.8, 2.0e5, 2500.0); } } }
        if body && self.floor {
            for i in 0..first { let (b, id, zone, p, q, r) = ws[i]; for (e, x) in [p, q].into_iter().enumerate() { if x[1] > r + M + 0.03 { continue; } let (h, normal) = self.surface(x[0]); let gap = (x[1] - h) * normal[1] - r; if gap < M { self.touch((62, id, e), b, GROUND, zone, 0, [x[0], h, x[2]], normal, gap, 0.6, 6.0e4, 1500.0); } if p == q { break; } } }
        }
        let c = self.case; let (blo, bhi) = ([c.near, c.rim - c.depth, c.side - c.span / 2.0], [c.near + c.width, c.rim, c.side + c.span / 2.0]);
        // The legs of the bin, as the page draws them. They matter when she is down or steps: a person who stands still does not reach them.
        if body && !walls.is_empty() && (self.floor || self.stepper.is_some()) { let len = 1.0 / self.model.dim.len; let inset = 0.03 * len; for i in 0..first { let (b, id, zone, p, q, r) = ws[i]; for (n, (x, z)) in [(blo[0], blo[2]), (blo[0], bhi[2]), (bhi[0], blo[2]), (bhi[0], bhi[2])].into_iter().enumerate() { let (x, z) = (if n < 2 { x + inset } else { x - inset }, if n % 2 == 0 { z + inset } else { z - inset }); self.caps((90 + n, id, 0), b, STATIC, zone, 0, (p, q, r), ([x, 0.0, z], [x, blo[1], z], 0.012 * len), 0.5, 4.0e4, 400.0); } } }
        if let Some((a, b, k)) = self.tree.as_ref().filter(|_| body).map(|t| (t.tip, add(t.root, mul(sub(t.tip, t.at), 0.3)), t.k)) { for i in 0..first { let (w, id, zone, p, q, r) = ws[i]; self.caps((95, id, 0), w, super::orchard::BRANCH, zone, 0, (p, q, r), (a, b, 0.008), 0.5, k, 5.0); } }
        let (lo, hi) = wall_bounds(&walls);
        let mut wake = false; for i in 0..n { let (b, id, zone, p, q, r) = ws[i]; let me = b < NB; if !me && self.asleep { break; } let f = if zone < 9 { mu } else if me { 0.5 } else { 0.4 }; let hand = REAL && super::hand::skin(zone); let f = if hand { mu } else { f }; let (k, d) = if zone < 7 || hand { (1.5e4, 40.0) } else if me { (4.0e4, 400.0) } else { (3.0e4, 30.0) }; let m = r + WALL + M;
            if !walls.is_empty() && (0..3).all(|a| p[a].min(q[a]) < hi[a] + m && p[a].max(q[a]) > lo[a] - m) { for (wn, w) in walls.iter().enumerate() {
                if (0..3).any(|a| p[a].min(q[a]) > w.hi[a] + m || p[a].max(q[a]) < w.lo[a] - m) { continue; }
                let dir = sub(q, p); let ball = dot(dir, dir) < 1e-12; let mut t = 0.0;
                if !ball { let sl = |t: f64| { let x = add(p, mul(dir, t)); dot(sub(x, clampbox(x, w)), dir) }; if sl(0.0) >= 0.0 { t = 0.0; } else if sl(1.0) <= 0.0 { t = 1.0; } else { let (mut a, mut b) = (0.0, 1.0); for _ in 0..12 { let m = 0.5 * (a + b); if sl(m) > 0.0 { b = m; } else { a = m; } } t = 0.5 * (a + b); } }
                let put = |s: &mut Sim, t: f64, tag: usize| { let x = add(p, mul(dir, t)); let y = clampbox(x, w); let e = sub(x, y); let l = len(e); if l > m { return; }
                    let nrm = if l > 1e-6 { mul(e, 1.0 / l) } else { let mut v = [0.0; 3]; let c = add(p, mul(dir, 0.5)); v[w.n] = if c[w.n] >= w.lo[w.n] { 1.0 } else { -1.0 }; v }; 
                    // A wall is thin. If a large part is pressed through it, the wall still pushes it back to the side that it came from.
                    let mut nrm = nrm; let mut gap = l - r - WALL; if me && zone >= 7 { let key = ((b as u64) << 40) | ((STATIC as u64) << 24) | ((id as u64) << 16) | ((wn as u64) << 8) | tag as u64; if let Some(o) = s.old.iter().find(|o| o.key == key) { if o.gap < 0.0 && dot(o.n, nrm) < -0.3 { nrm = o.n; gap = -l - r - WALL; } } }
                    s.touch((id, wn, tag), b, STATIC, zone, 0, add(y, mul(nrm, WALL)), nrm, gap, f, k, d); };
                put(self, t, 0); if !ball && len(dir) > 0.02 { for (e, tag) in [(0.0, 1), (1.0, 2)] { if (e - t).abs() > 0.3 { put(self, e, tag); } } } } }
            if !me && p[1].min(q[1]) < r + M { for (e, x) in [p, q].into_iter().enumerate() { if x[1] < r + M { self.touch((id, 61, e), b, GROUND, zone, 0, [x[0], 0.0, x[2]], [0.0, 1.0, 0.0], x[1] - r, 0.5, 3.0e4, 30.0); } if p == q { break; } } }
            for j in (i + 1).max(first)..n { let (b2, id2, z2, p2, q2, r2) = ws[j]; if b2 == b { continue; } if zone >= 9 && zone < 20 && !hand { continue; } wake |= me & self.caps((id, id2, 0), b, b2, zone, z2, (p, q, r), (p2, q2, r2), if me { f } else { 0.4 }, if me { 1.0e4 } else { 2.0e4 }, 25.0); }
            // The digits can touch each other.
            if zone < 4 && me && !REAL { for j in i + 1..first { let (b2, id2, z2, p2, q2, r2) = ws[j]; if z2 == 4 || z2 == 5 { self.caps((id, id2, 1), b, b2, zone, z2, (p, q, r), (p2, q2, r2), mu, 1.0e4, 25.0); } } }
        }
        // Real hands: fingers on their neighbours, on the thumb and on the palm. Neighbours lie 3 mm in each other at rest (soft skin).
        if body { for &(i, j, kind) in &md.within { if self.still && md.caps[i].zone > 6 { continue; } let (b, _, z, p, q, r) = ws[i]; let (b2, _, z2, p2, q2, r2) = ws[j]; let r = if kind == 1 { r - 0.003 * r / 0.009 } else { r }; self.caps_near((i, j, 3), b, b2, z, z2, (p, q, r), (p2, q2, r2), if kind == 1 { 0.2 } else { mu }, 1.0e4, 25.0, (if self.still { NEAR } else { 0.015 }) * if kind == 1 { 0.25 } else { 1.0 }); } }
        // Her own parts press on each other.
        if body { let e: Vec<(V3, V3, f64)> = md.parts.iter().map(|c| (self.place(c.body, c.a), self.place(c.body, c.b), c.r)).collect(); for &(i, j, z) in &md.own { let (a, b) = (&md.parts[i], &md.parts[j]); let mut p = e[i]; p.2 += z; self.caps((70 + i, j, 0), a.body, b.body, a.zone, b.zone, p, e[j], 0.4, 2.0e4, 300.0); } }
        self.walls = walls; if wake { self.asleep = false; self.calm = 0; }
    }
    fn caps(&mut self, id: (usize, usize, usize), a: usize, b: usize, za: usize, zb: usize, p: (V3, V3, f64), q: (V3, V3, f64), mu: f64, k: f64, d: f64) -> bool { self.caps_near(id, a, b, za, zb, p, q, mu, k, d, 0.015) }
    /// The same, with the gap (m) at which the pair enters the solver.
    fn caps_near(&mut self, id: (usize, usize, usize), a: usize, b: usize, za: usize, zb: usize, p: (V3, V3, f64), q: (V3, V3, f64), mu: f64, k: f64, d: f64, near: f64) -> bool {
        let m = p.2 + q.2 + near; for a in 0..3 { if p.0[a].min(p.1[a]) > q.0[a].max(q.1[a]) + m || q.0[a].min(q.1[a]) > p.0[a].max(p.1[a]) + m { return false; } }
        let (x, y) = seg_seg(p.0, p.1, q.0, q.1); let e = sub(x, y); let l = len(e); if l > m || l < 1e-7 { return false; } let n = mul(e, 1.0 / l); let gap = l - p.2 - q.2; self.touch(id, a, b, za, zb, add(y, mul(n, q.2 + 0.5 * gap)), n, gap, mu, k, d); true
    }
    /// Normal force between two things, N.
    pub fn push(&self, a: usize, b: usize) -> f64 { self.contacts.iter().filter(|c| (c.a == a && c.b == b) || (c.a == b && c.b == a)).map(|c| c.lam[0] / DT).sum() }
    pub fn worst_gap(&self) -> f64 { self.contacts.iter().map(|c| c.gap).fold(0.0, f64::min) }
    /// She has fallen. This is what the pages do then: the protective reaction starts, and her whole body can touch the ground.
    pub fn drop(&mut self) { self.floor = true; self.stepper = None; if self.tumble.is_none() { self.tumble = Some(super::fall::Tumble::new(self)); } }
    pub fn finite(&self) -> bool { self.qd.iter().chain(&self.q).chain(&self.x).all(|x| x.is_finite() && x.abs() < 500.0) && self.objs.iter().all(|o| o.x.iter().chain(&o.v).all(|x| x.is_finite() && x.abs() < 500.0)) }
    /// Lost: the mass centre is low, or it is far outside the feet, or the trunk, a hip or a knee is at the ground.
    pub fn fallen(&self) -> bool { let c = self.kin.com; let m = self.mid_feet(); c[1] < 0.58 || self.stepper.is_none() && ((c[0] - m[0]).abs() > 0.32 || (c[2] - m[2]).abs() > 0.36) || self.x[1] < 0.55 || self.kin.p[CHEST][1] < 0.5 || self.kin.p[11][1] < 0.12 || self.kin.p[14][1] < 0.12 }
}

#[cfg(all(test, feature="hands"))]
mod contact_tests {
    use super::*;
    use crate::d3::{people::*, step::standing};

    #[test]
    fn joint_limit_reactions_follow_the_excursion_gradient() {
        let m = person(&CAST[0]);
        let mut q = [0.; NJ];
        for (j, x) in q.iter_mut().enumerate() {
            *x = 0.7 * m.pairs[j].lim[1];
        }
        for &(axis, _, _) in &m.couple {
            for sign in [-1., 1.] {
                let mut pose = q.map(|x| sign*x);
                let (_, row, count) = coupled_excursion(&m, &pose, axis);
                for &(i, g) in &row[..count] {
                    pose[i-6] += 1e-6;
                    let hi = coupled_excursion(&m, &pose, axis).0;
                    pose[i-6] -= 2e-6;
                    let lo = coupled_excursion(&m, &pose, axis).0;
                    pose[i-6] += 1e-6;
                    assert!(((hi-lo)/2e-6-g).abs() < 1e-7, "axis {axis}, component {i}");
                }
            }
        }
    }

    #[cfg(feature = "hands")]
    #[test]
    fn blades_glide_on_the_ribs_and_release() {
        for (side, planes) in super::super::paths::SCAPULAR_CONTACT.iter().enumerate() {
            let (j, k) = (ELEVATE + side, UPWARD + side);
            for (plane, &[slope, intercept]) in planes.iter().enumerate() {
                let mut s = standing(person(&CAST[0]).into(), 1.);
                s.x[1] += 3.;
                s.q.fill(0.);
                s.qd.fill(0.);
                // Approach the relevant face with the other one clear.
                s.q[k] = if plane == 0 { -0.045 } else { 0.1 };
                s.q[j] = intercept - slope * s.q[k] + 0.0005;
                s.qd[j+6] = -2.;
                s.qd[k+6] = 1.;
                let start = s.q;
                s.kin();
                s.step(&[0.; NM], &[0.; NJ]);
                let gap = s.q[j] + slope * s.q[k] - intercept;
                assert!(gap.abs() < 1e-6, "side {side} plane {plane} gap {gap}");
                for a in [j, k] {
                    assert!((s.q[a]-start[a]-DT*s.qd[a+6]).abs() < 1e-10);
                }
                assert!((s.q[k]-start[k]).abs() > 1e-4, "locked blade");
                assert!(s.qd[6..9].iter().any(|v| v.abs() > 1e-4), "no trunk response");
                s.qd.fill(0.);
                s.qd[j+6] = 1.;
                s.kin();
                s.step(&[0.; NM], &[0.; NJ]);
                assert!(s.q[j] + slope*s.q[k] - intercept > 0.001, "stuck on release");
            }
        }
    }

    #[test]
    fn a_neck_impact_loads_the_trunk_and_releases() {
        for j in NECK..=NECK_SIDE {
            for sign in [-1., 1.] {
                let mut s = standing(person(&CAST[0]).into(), 1.);
                s.x[1] += 3.;
                s.q.fill(0.);
                s.qd.fill(0.);
                let end = s.model.pairs[j].lim[usize::from(sign > 0.)];
                let start = end - sign * 0.001;
                s.q[j] = start;
                s.qd[j+6] = sign * 50.;
                s.kin();
                s.step(&[0.; NM], &[0.; NJ]);
                assert!((s.q[j]-end).abs() < 5e-5, "axis {j}, {} vs {end}", s.q[j]);
                assert!((s.q[j]-start-DT*s.qd[j+6]).abs() < 1e-10);
                assert!(s.qd[6..9].iter().any(|v| v.abs() > 0.01));
                for _ in 0..8 { s.step(&[0.; NM], &[0.; NJ]); }
                assert!(sign*s.qd[j+6] < 0., "axis {j} stayed loaded");
                for _ in 0..8 { s.step(&[0.; NM], &[0.; NJ]); }
                assert!(sign*(s.q[j]-end) < -0.003, "axis {j} did not clear the limit");
            }
        }
    }

    #[test]
    fn capsule_and_point_use_the_same_closest_sites_in_both_orders() {
        let a = [0., 0., 0.];
        let b = [0., 0.05, 0.];
        for t in [-0.3_f64, 0., 0.05, 0.76, 1.3] {
            let point = [0.01, t * b[1], 0.];
            let site = mul(b, t.clamp(0., 1.));
            let (x,y) = seg_seg(a,b,point,point);
            let (u,v) = seg_seg(point,point,a,b);
            assert_eq!(y,point);
            assert_eq!(u,point);
            assert!(len(sub(site,x)) < 1e-12 && len(sub(site,v)) < 1e-12);
        }
        assert_eq!(seg_seg(a,a,b,b), (a,b));
    }

    #[test]
    fn digit_contacts_match_the_two_tissue_curves_and_their_tangent() {
        use super::super::hand::*;
        for person in &CAST {
            let m = super::super::people::person(person);
            let mm = HAND_LENGTH * m.dim.hand / 190.;
            let mass = m.dim.mass;
            assert_eq!((0..NB).filter(|&b| digit_depth(b)!=0.).count(),28);
            for (side,h) in HANDS.iter().enumerate() {
                let sign = if side == 0 { 1. } else { -1. };
                let finger = digit_depth(h.mid[0]);
                let thumb = digit_depth(h.tend);
                assert_eq!(finger, 1.35 * sign);
                assert_eq!(thumb, 1.85 * sign);
                assert_eq!(digit_depth(h.meta),0.);
                for (a,b) in [(-1.,-1.),(-1.,1.),(0.,0.),(1.,1.),(-0.42,0.75)] {
                    let first = digit_surface(finger,a*sign);
                    let second = digit_surface(thumb,b*sign);
                    let row = |gap| digit_pair(gap,first,second,mm,mass);
                    let force = |gap| { let (k,_,p)=row(gap); -k*p };
                    for f in [0.001, 0.5, 3.5, 7., 12., 14.] {
                        let distance = |z:f64,depth:f64| {
                            let w = 0.5 + 0.5*z;
                            depth*w*f/(f+3.5) + 0.65*(1.-w)*f/(f+7.)
                        };
                        let gap = -mm*(distance(a,1.35)+distance(b,1.85));
                        let (k,d,p) = row(gap);
                        assert!(k>0. && d>0.);
                        assert!((-k*p*mass-f).abs()<1e-10);
                        assert_eq!(row(gap),digit_pair(gap,second,first,mm,mass));
                        let dk = (force(gap-1e-10)-force(gap+1e-10))/2e-10;
                        assert!((dk/k-1.).abs()<1e-5);
                    }
                    assert_eq!(row(0.001).2,0.001);
                    assert_eq!(force(0.),0.);
                    assert!(force(-0.01).is_finite() && force(-0.01)>force(-0.005));
                }
            }
        }
    }

    #[test]
    fn a_ground_zone_is_not_a_finger_pad() {
        let mut s = standing(person(&CAST[0]).into(), 1.);
        s.contacts_of(true);
        let soles: Vec<_> = s.contacts.iter()
            .filter(|c| c.b == GROUND && (30..38).contains(&c.zone)).collect();
        assert_eq!(soles.len(), 8);
        for c in soles {
            assert_eq!((c.k, c.d), (2e5, 2500.));
        }
        s.touch((0,0,0), PALM, GROUND, 6, 0, [0.;3], [0.,1.,0.], -0.002, 0.6, 6e4, 1500.);
        let c = s.contacts.last().unwrap();
        assert_eq!((c.k,c.d,c.press), super::super::hand::pad(-0.002,3.));
    }
}
