//! Real hands: body 3. `attach` puts five digits with their joints and tendons on both arms of a body-2 model. Only the feature `hands` calls it.
//! Sources, reductions and choices: docs/people-body/hands.md. Lengths in m and forces in N of a hand of 0.190 m of a young man; `attach` scales them.
//!
//! Frames. Every link frame is parallel to the palm at rest (x to the thumb side, -y to the finger tips, z out of the back of a right hand; the left hand is the mirror
//! image in z), except where `Link::tilt` turns it: the thumb, and a small roll of each finger. Angles: flexion positive, to the thumb side positive, thumb away from the palm positive.
use super::{body::*, felt, math::*, world::*};
/// One hand: hinge numbers and link numbers. f: index, middle, ring, little.
#[derive(Clone, Copy, Debug)] pub struct Hand { pub turn: usize, pub bend: usize, pub side: usize, pub mcp: [usize; 4], pub spread: [usize; 4], pub pip: [usize; 4], pub dip: [usize; 4], pub cmc: [usize; 2], pub tmp: usize, pub tip: usize,
    pub carpus: usize, pub midcarpal: usize, pub cup: [usize; 2], pub ray: [usize; 2],
    pub fore: usize, pub palm: usize, pub prox: [usize; 4], pub mid: [usize; 4], pub end: [usize; 4], pub meta: usize, pub tprox: usize, pub tend: usize }
/// Parent axes precede children. The extra right wrist axis takes slot 10.
/// The index MCP moves to 32 and its terminal joint to 77, preserving both
/// arm roots, the leg and neck layout and the shared biceps route IDs.
pub const HANDS: [Hand; 2] = [
    Hand { turn: 7, bend: 8, carpus: 54, midcarpal: 9, side: 10, cup: [38, 43], ray: [50, 51],
        mcp: [32, 11, 39, 44], spread: [33, 35, 40, 45], pip: [34, 36, 41, 46], dip: [77, 37, 42, 47],
        cmc: [12, 48], tmp: 49, tip: 50, fore: 3, palm: 4, prox: [17, 20, 23, 26],
        mid: [18, 21, 24, 27], end: [19, 22, 25, 28], meta: 29, tprox: 30, tend: 31 },
    Hand { turn: 51, bend: 52, carpus: 55, midcarpal: 53, side: 54, cup: [63, 68], ray: [52, 53],
        mcp: [55, 59, 64, 69], spread: [56, 60, 65, 70], pip: [57, 61, 66, 71], dip: [58, 62, 67, 72],
        cmc: [73, 74], tmp: 75, tip: 76, fore: 32, palm: 33, prox: [34, 37, 40, 43],
        mid: [35, 38, 41, 44], end: [36, 39, 42, 45], meta: 46, tprox: 47, tend: 48 }];
// Estimated neutral return stiffness in Nm/rad. The fifth ray is more mobile.
pub(super) const CUP_K: [f64; 2] = [0.65, 0.40];
pub const DIGIT_DAMPING:[f64;4]=[0.018,0.010,0.009,0.004];
impl Hand { /// The original 23 readouts: turn, proximal bend, side, then 4 for each finger (knuckle, spread, middle joint, end joint), then the thumb (2 at its base, knuckle, end joint).
    pub const fn all(&self) -> [usize; 23] { let mut o = [0; 23]; o[0] = self.turn; o[1] = self.bend; o[2] = self.side; let mut f = 0; while f < 4 { o[3 + 4 * f] = self.mcp[f]; o[4 + 4 * f] = self.spread[f]; o[5 + 4 * f] = self.pip[f]; o[6 + 4 * f] = self.dip[f]; f += 1; } o[19] = self.cmc[0]; o[20] = self.cmc[1]; o[21] = self.tmp; o[22] = self.tip; o }
    pub fn has(&self, j: usize) -> bool { j == self.midcarpal || self.cup.contains(&j) || self.all().contains(&j) }
    /// The 15 segments with a sense of touch: near, middle and end of the index, middle, ring and little finger; ball, near and end of the thumb. Then the palm.
    pub fn segments(&self) -> [usize; 16] { let mut o = [0; 16]; for f in 0..4 { o[3 * f] = self.prox[f]; o[3 * f + 1] = self.mid[f]; o[3 * f + 2] = self.end[f]; } o[12] = self.meta; o[13] = self.tprox; o[14] = self.tend; o[15] = self.palm; o } }
/// Both contact endpoints belong to the manipulating hand, not a prop.
pub fn same_right_hand(a: usize, b: usize) -> bool {
    let h = HANDS[0];
    let on = |i| h.ray.contains(&i) || i == h.palm || (h.prox[0]..=h.tend).contains(&i);
    REAL && on(a) && on(b)
}

/// Joint ranges (deg) in the order of `Hand::all`.
pub const LIMIT: [(f64, f64); 23] = [(-85.0, 80.0), (-65.0, 75.0), (-30.0, 20.0), (-25.0, 88.0), (-20.0, 25.0), (-5.0, 103.0), (-8.0, 78.0), (-25.0, 90.0), (-20.0, 20.0), (-5.0, 103.0), (-8.0, 78.0), (-25.0, 92.0), (-20.0, 20.0), (-5.0, 103.0), (-8.0, 78.0), (-25.0, 95.0), (-28.0, 20.0), (-5.0, 103.0), (-8.0, 78.0), (-27.0, 26.0), (-21.0, 21.0), (-10.0, 58.0), (-15.0, 78.0)];
/// Lengths of the bones as shares of the length of the hand (Buchholz 1992): wrist to knuckle, near, middle, end; thumb: base to knuckle, near, end.
pub const BONES: [[f64; 4]; 4] = [[0.463, 0.245, 0.143, 0.097], [0.446, 0.266, 0.170, 0.108], [0.421, 0.244, 0.165, 0.107], [0.414, 0.204, 0.117, 0.093]]; pub const THUMB_BONES: [f64; 3] = [0.251, 0.196, 0.158];
/// Knuckles to the thumb side of the third metacarpal, as shares of the breadth of the hand (Buchholz 1992). Palm side offset (m) and roll of the flexion axis (deg): my choice.
const ACROSS: [f64; 4] = [0.251, 0.0, -0.206, -0.402]; const ARCH: [f64; 4] = [0.0, 0.0, -0.001, -0.004]; const ROLL: [f64; 4] = [-3.0, 0.0, 6.0, 13.0]; const BREADTH: f64 = 0.42;
// Estimated saddle geometry. Flexion about an oblique axis carries
// axial rotation into opposition (about 13 degrees for 26 degrees
// flexion). Keep only a small phalangeal offset in the unloaded thumb.
const CMC_SKEW: f64 = 30.;
const PHALANX_ROLL: f64 = 5.;
/// Radius of each finger segment and of the thumb (m).
pub const THICK: [[f64; 3]; 5] = [[0.0092, 0.0082, 0.0074], [0.0094, 0.0084, 0.0076], [0.0088, 0.0079, 0.0071], [0.0079, 0.0070, 0.0064], [0.0125, 0.0098, 0.0093]];
/// Angles (deg) where the ligaments of a joint alone would hold it, in the order of `Hand::all`, and their stiffness (N m/rad). My choice; the muscles and gravity decide the rest.
pub(super) const HOME: [f64; 23] = [0.0, -6.0, -3.0, 20.0, -2.0, 27.0, 10.0, 27.0, -1.0, 32.0, 11.0, 34.0, 1.0, 37.0, 12.0, 41.0, 3.0, 41.0, 13.0, 12.0, -12.0, 10.0, 12.0]; pub(super) fn soft(k: usize) -> f64 { match k { 0 => 0.15, 1 => 0.60, 2 => 0.60, 19 | 20 => 0.10, 21 => 0.05, 22 => 0.03, _ => [0.040, 0.060, 0.090, 0.030][(k - 3) % 4] } }

/// A usual relaxed posture (deg), the start of a simulation. The physics moves it from here.
pub const EASY: [f64; 23] = [0.0, -12.0, -2.0, 30.0, 0.0, 32.0, 12.0, 35.0, 0.0, 36.0, 13.0, 39.0, 0.0, 38.0, 13.0, 43.0, 0.0, 36.0, 13.0, 12.0, -12.0, 10.0, 12.0];
/// Start of the search for the pinch of thumb and index (deg).
pub const PINCH: [f64; 23] = [0.0, -25.0, 0.0, 48.0, 0.0, 45.0, 22.0, 30.0, 0.0, 30.0, 10.0, 25.0, 0.0, 25.0, 10.0, 25.0, 0.0, 25.0, 10.0, 12.0, 10.0, 15.0, 20.0];
/// Is this hinge in a hand or a forearm turn?
pub fn is_hand(j: usize) -> bool { (ARM + 4..LARM).contains(&j) || j > NECK_SIDE }
/// Body 3 seen as body 2 (one hinge for each digit), for the networks that practised with body 2. Angle of a digit: the sum of its joint angles times SHARE, less OFFSET (deg), so that the
/// pads meet on the core at the same angle in both bodies. Read-only features for the arm network. Digit 1 is the mean of the middle, ring and little finger.
/// Finger: knuckle, middle joint, end joint. Thumb: base, knuckle, end joint. Choice, tuned with the bin (docs/people-body/hands.md).
pub const SHARE: [[f64; 3]; 2] = [[1.0, 0.076, 0.272], [1.0, 1.72, -0.006]]; pub const OFFSET: [f64; 3] = [50.83, 85.94, 28.32];
/// The real pinch point lies further in front of the palm than the grip point of body 2. So the networks see the palm turned: wrist bend and side bend are this much (deg) more than in truth, and
/// the grip point is where the pads of thumb, index and middle finger meet (m, palm frame, hand of 0.183 m).
pub const TURNED: [f64; 2] = [22.63, 1.83]; pub const MEET: V3 = [0.0407, -0.1674, -0.0787];
type View = ([[f64; 3]; 2], [f64; 3], [f64; 2], V3);
fn view() -> &'static View { static S: std::sync::OnceLock<View> = std::sync::OnceLock::new(); S.get_or_init(|| { let mut v = (SHARE, OFFSET, TURNED, MEET); if let Ok(t) = std::env::var("TURN") { let x: Vec<f64> = t.split(',').map(|x| x.parse().unwrap()).collect(); v.2 = [x[0], x[1]]; if x.len() > 4 { v.3 = [x[2], x[3], x[4]]; } } if let Ok(t) = std::env::var("VIEW") { let x: Vec<f64> = t.split(',').map(|x| x.parse().unwrap()).collect(); for i in 0..3 { v.0[0][i] = x[i]; v.0[1][i] = x[3 + i]; v.1[i] = x[6 + i]; } } v }) }
/// The joints of digit d of the right hand with their shares.
fn digit(d: usize) -> ([(usize, f64); 9], usize) { let h = &HANDS[0]; let s = &view().0; let mut o = [(0, 0.0); 9]; if d == 2 { for (i, j) in [h.cmc[0], h.tmp, h.tip].into_iter().enumerate() { o[i] = (j, s[1][i]); } return (o, 3); }
    let (f, k) = if d == 0 { (0..1, 1.0) } else { (1..4, 1.0 / 3.0) }; let mut n = 0; for f in f { for (i, j) in [h.mcp[f], h.pip[f], h.dip[f]].into_iter().enumerate() { o[n] = (j, k * s[0][i]); n += 1; } } (o, n) }
/// Is this link part of a digit that can press the core? 0: a finger, 1: the thumb.
pub fn finger_or_thumb(b: usize) -> Option<usize> { if b == THUMB { return Some(1); } if b == FINGER || b == FINGER2 { return Some(0); } if !REAL { return None; } let h = &HANDS[0]; if [h.meta, h.tprox, h.tend].contains(&b) { Some(1) } else if h.prox.contains(&b) || h.mid.contains(&b) || h.end.contains(&b) { Some(0) } else { None } }
fn two_of(q: &[f64; NJ], qd: &[f64; ND], j: usize) -> (f64, f64) { if !REAL || !(ARM + 5..HAND + 3).contains(&j) { return (q[j], qd[j + 6]); } if j < HAND {
        // The reduced readout reports flexion across both rows, then
        // deviation. Axis 9 now carries distal flexion in the solver.
        let h = HANDS[0];
        let (a,v) = if j == h.bend {
            (q[h.bend]+q[h.midcarpal], qd[6+h.bend]+qd[6+h.midcarpal])
        } else { (q[h.side], qd[6+h.side]) };
        return (a + view().2[j - ARM - 5].to_radians(), v);
    } let (v, n) = digit(j - HAND); let mut o = (-view().1[j - HAND].to_radians(), 0.0); for (i, k) in &v[..n] { o.0 += k * q[*i]; o.1 += k * qd[*i + 6]; } o }
/// Joint angles with the wrist and the digits as the networks know them.
pub fn seen(q: &[f64; NJ]) -> [f64; NJ] { let mut o = *q; if REAL { for j in ARM + 5..HAND + 3 { o[j] = two_of(q, &[0.0; ND], j).0; } } o }
/// A palm frame, and the place where thumb and fingers meet, as the networks know them.
pub fn palm_view(r: &M3) -> M3 { if !REAL { return *r; } let a = view().2; turn(&turn(r, 0, a[0].to_radians()), 2, a[1].to_radians()) }
/// Offline reach initialisation. Preserve all digit angles on the real
/// hands. Opening a hand is a motor task, including in practice.
pub fn opened(q: &[f64; NJ], open: f64) -> [Option<f64>; NJ] {
    let mut o = [None; NJ];
    if REAL {
        for h in HANDS {
            for j in h.all().into_iter().skip(if h.palm == PALM { 3 } else { 0 }) {
                o[j] = Some(q[j]);
            }
        }
    } else {
        for d in 0..3 { o[HAND + d] = Some(-open); }
    }
    o
}
pub fn meet_view() -> V3 { if REAL { view().3 } else { GRIP } }
impl Sim {
    /// Newton sum, each internal contact counted once. Includes no object forces.
    #[cfg(feature = "hands")]
    pub fn right_self_force(&self) -> f64 {
        self.contacts.iter()
            .filter(|c| same_right_hand(c.a, c.b))
            .map(|c| c.lam[0].max(0.) * self.model.dim.mass / DT).sum()
    }
    /// Where thumb and fingers meet, as the networks know it.
    pub fn meet(&self) -> V3 { if !REAL { return self.grip(); } add(self.kin.p[PALM], mv(&self.kin.r[PALM], mul(meet_view(), self.model.dim.hand))) }
    /// Angle and speed of hinge j of body 2.
    pub fn as_two(&self, j: usize) -> (f64, f64) { two_of(&self.q, &self.qd, j) }
    /// Directions of the palm, as the networks know them.
    pub fn palm_two(&self) -> M3 { palm_view(&self.kin.r[PALM]) }
    /// Where thumb and fingers meet.
    pub fn grip_real(&self) -> V3 { self.place(PALM, mul(view().3, self.model.dim.hand)) }
    /// Digit excitation is independent of the arm network. The only
    /// substep feedback here is damping, routed through the same muscles.
    pub(super) fn digit_reflex(&self, req: &mut [f64; NJ]) {
        if self.tendon.independent {
            for (n, &j) in HANDS[0].all()[3..].iter().enumerate() {
                req[j] = -DIGIT_DAMPING[n % 4] * self.qd[j + 6];
            }
        }
    }
}
/// Zones of the skin of a hand: right 0 to 6, left 12 to 18.
pub fn skin(z: usize) -> bool { z < 7 || (12..19).contains(&z) }
/// A soft finger pad: force A (exp(B x) - 1) at the depth x: 1 N at 2 mm, 4 N at 3 mm, 200 N at 6 mm, then a straight line (choice, near what is known of the finger pulp).
/// Gives the slope there, the damping, and the depth (negative) at which a straight spring with that slope gives the same force. A secant in place of the slope chatters.
/// `wide`: how many finger pads one contact stands for. The palm and the ball of the thumb have one contact point for the breadth of about three fingers (choice), so 3 times the force at the same depth.
pub fn pad(gap: f64, wide: f64) -> (f64, f64, f64) { let a = 0.079 * wide; const B: f64 = 1310.0; let x = (-gap).max(0.0); let y = x.min(0.006); let e = libm::exp(B * y); let k = a * B * e; let f = a * (e - 1.0) + k * (x - y); (k, 5.0 + 0.002 * k, if gap > 0.0 { gap } else { -f / k }) }

/// Two phalanges press on each other. Use the same two estimated
/// indentation curves as hand-gpu.js. The signed pad depth encodes the
/// side of the hand, so either local frame can receive the contact.
pub const DORSAL_MM: f64 = 0.65;
pub const PAD_HALF_N: f64 = 3.5;

pub fn digit_depth(link: usize) -> f64 {
    for (side, h) in HANDS.iter().enumerate() {
        let sign = if side == 0 { 1. } else { -1. };
        if h.end.contains(&link) || h.tend == link { return sign * 1.85; }
        if h.prox.contains(&link) || h.mid.contains(&link) || h.tprox == link {
            return sign * 1.35;
        }
    }
    0.
}

/// Effective soft depths in reference mm. The local inward normal
/// points dorsally when the palmar surface is loaded. At the side the
/// two tissues contribute equally. Keep the transition continuous.
pub fn digit_surface(depth: f64, inward_z: f64) -> [f64; 2] {
    let w = (0.5 + 0.5 * depth.signum() * inward_z).clamp(0., 1.);
    [w * depth.abs(), (1. - w) * DORSAL_MM]
}

/// Invert x = A f/(1+f) + B f/(2+f), where f = force / PAD_HALF_N.
/// The two tissues carry equal normal force, and their indentations add.
/// Use the tangent beyond 14 N to keep the implicit row finite on impact.
pub fn digit_pair(gap: f64, a: [f64; 2], b: [f64; 2], mm: f64, mass: f64) -> (f64,f64,f64) {
    let (p, d) = (a[0] + b[0], a[1] + b[1]);
    let x = (-gap / mm).max(0.);
    let y = x.min(0.8 * p + (2./3.) * d);
    let u = p + d - y;
    let v = 2.*p + d - 3.*y;
    let disc = (v*v + 8.*u*y).sqrt();
    let f = if v >= 0. { 4.*y / (disc+v) } else { (disc-v) / (2.*u) };
    let compliance = p/((1.+f)*(1.+f)) + 2.*d/((2.+f)*(2.+f));
    let k = PAD_HALF_N / (mass * mm * compliance);
    let press = if gap > 0. { gap } else { -mm * (f*compliance + x-y) };
    (k, 5. + 0.002*k, press)
}

/// `wide` of a zone.
pub fn wide(z: usize) -> f64 { if z == 6 || z == 18 { 3.0 } else { 1.0 } }

pub const TENDONS_PER_HAND: usize = 35;
pub const OPPONENS: usize = 22;
/// The original 34 reports on each hand precede the fifth-ray and
/// shoulder extensions, irrespective of how their leverage is calculated.
pub fn extended_report(i:usize) -> bool {
    i>=2*TENDONS_PER_HAND || i%TENDONS_PER_HAND==TENDONS_PER_HAND-1
}

/// Straight, tension-only path. The two endpoints are expressed in the
/// frames before the first joint and after the last joint, respectively.
#[derive(Clone, Debug)]
pub struct Span {
    pub origin: V3,
    pub insertion: V3,
    pub course: Course,
}
#[derive(Clone, Debug)]
pub enum Course {
    // Rodrigues gives L² = A + B cos(q) + C sin(q).
    Hinge(V3),
    // Two parallel axes. Origin relative to SC and offset to AC.
    Girdle(V3,V3),
    // Two intersecting oblique axes. Keep the fitted neutral basis and
    // both hinge signs, including the right hand's intermediate carrier.
    Saddle(Box<Saddle>),
}
#[derive(Clone, Debug)]
pub struct Saddle {
    pub pivot: V3,
    pub tilt: M3,
    pub hinges: [Hinge;2],
}
impl Span {
    fn new(origin: V3, insertion: V3, pivot: V3, axis: V3) -> Self {
        let a = sub(origin,pivot);
        let b = insertion;
        let fixed = dot(a,axis)*dot(b,axis);
        let abc = [dot(a,a)+dot(b,b)-2.*fixed,
                   -2.*(dot(a,b)-fixed), -2.*dot(a,cross(axis,b))];
        Self { origin, insertion, course: Course::Hinge(abc) }
    }
    fn excursion(&self, q: f64) -> (f64,f64) {
        let Course::Hinge([a,b,c]) = self.course else { unreachable!() };
        let (s,t) = q.sin_cos();
        let length = (a+b*t+c*s).sqrt();
        ((a+b).sqrt()-length, (b*s-c*t)/(2.*length))
    }
}

/// A muscle with its tendon. `path`: hinge, moment arm at 30 degrees (m, positive when it flexes), growth of the arm for each radian (share). `mix`: hinges a, b and c: the length also changes by c q_a q_b.
#[derive(Clone, Debug)] pub struct Tendon { pub name: &'static str, pub hand: usize, /// 0 to 3 finger, 4 thumb, 5 wrist and forearm.
    pub span: Option<Span>, pub digit: usize, pub path: Vec<(usize, f64, f64)>, pub mix: Vec<(usize, usize, f64)>, pub peak: f64, pub fibre: f64, /// Excursion (m) in the posture where the fibres have their best length.
    pub best: f64, /// Wrist hinge, and the part of its moment arm that grows with the square of the angle (m/rad^2).
    pub bow: (usize, f64) }
/// A ligament between the two end joints of a finger: it pulls when the end joint bends more than `share` x middle joint + `free`.
#[derive(Clone, Copy, Debug)] pub struct Tie { pub a: usize, pub b: usize, pub share: f64, pub free: f64, pub k: f64 }
/// Active fraction and magnitude of its derivative with respect to
/// shortening speed in units of ten fibre lengths per second.
pub(super) fn force_velocity(v: f64) -> (f64, f64) {
    let v=v.clamp(-1.,1.);
    if v >= 0. {
        let e=1.+4.*v;
        ((1.-v)/e,5./(e*e))
    } else {
        let e=1.-7.56*v;
        (1.4-0.4*(1.+v)/e,0.4*8.56/(e*e))
    }
}
impl Tendon { /// How far the tendon has moved toward the muscle at these angles (m), and its moment arm at each hinge of `path`.
    pub fn at(&self, q: &[f64; NJ], arms: &mut [(usize, f64); 8]) -> (f64, usize) {
        if let Some(span) = &self.span {
            let j = self.path[0].0;
            if let Course::Saddle(ref base) = span.course {
                let k = self.path[1].0;
                let (u, r) = base.hinges[0].rotate(base.tilt,q[j]);
                let (v, r) = base.hinges[1].rotate(r,q[k]);
                let distal = mv(&r,span.insertion);
                let anchor = sub(span.origin,base.pivot);
                let line = sub(anchor,distal);
                let moment = cross(distal,unit(line));
                arms[0] = (j,dot(u,moment));
                arms[1] = (k,dot(v,moment));
                return (len(sub(anchor,mv(&base.tilt,span.insertion))) - len(line),2);
            }
            if let Course::Girdle(anchor,offset) = span.course {
                let k = self.path[1].0;
                let sign = if self.hand == 0 { -1. } else { 1. };
                let axis = [sign, 0., 0.];
                let distal = mv(&turn(&EYE,0,sign*(q[j]+q[k])),span.insertion);
                let endpoint = add(mv(&turn(&EYE,0,sign*q[j]),offset),distal);
                let line = sub(anchor,endpoint);
                let dir = unit(line);
                arms[0] = (j,dot(axis,cross(endpoint,dir)));
                arms[1] = (k,dot(axis,cross(distal,dir)));
                return (len(sub(anchor,add(offset,span.insertion))) - len(line),2);
            }
            let (e,r) = span.excursion(q[j]);
            arms[0] = (j,r);
            return (e,1);
        }
        // A long tendon spans both centres. Use total flexion for all
        // polynomial terms, including bowing. Its derivative contributes
        // the same arm to each centre (chain rule), with only one tension.
        let h = HANDS[self.hand];
        let mut angles = *q;
        angles[h.bend] += angles[h.midcarpal];
        let q = &angles;
        let mut e = 0.0; const Q0: f64 = 0.5235987755982988; for (n, (j, r, g)) in self.path.iter().enumerate() { let x = q[*j]; e += r * (x * (1.0 - g * Q0) + 0.5 * g * x * x); arms[n] = (*j, r * (1.0 + g * (x - Q0))); }
        for (a, b, c) in &self.mix { e += c * q[*a] * q[*b]; for m in arms[..self.path.len()].iter_mut() { if m.0 == *a { m.1 += c * q[*b]; } if m.0 == *b { m.1 += c * q[*a]; } } } let (w, c) = self.bow; if c != 0.0 { let x = q[w]; e += c * x * x * x / 3.0; for m in arms[..self.path.len()].iter_mut() { if m.0 == w { m.1 += c * x * x; } } }
        let n = self.path.len();
        if let Some(i) = self.path.iter().position(|p| p.0 == h.bend) {
            arms[n] = (h.midcarpal, arms[i].1);
            (e,n+1)
        } else { (e,n) }
    }
}

/// State of the tendons in a simulation.
#[derive(Clone, Default)] pub struct Pull { pub act: Vec<f64>, pub force: Vec<f64>, pub len: Vec<f64>, pub speed: Vec<f64>, pub tired: Vec<f64>, /// Do they get tired?
    pub tires: bool, /// Wanted activation, added to what the torque request of a joint needs.
    pub drive: Vec<f64>, pub ask: Vec<f64>, /// Joint torques that the controller asks for in the hands (N m).
    pub want: Vec<f64>, /// Right, left: the hand does not follow the posture reflex and the drives of the joint pairs.
    pub loose: [bool; 2],
    /// Independent right digit requests through the same muscle allocator.
    pub independent: bool, k: Vec<f64> }
impl Pull { pub fn new(n: usize) -> Pull { let z = vec![0.0; n]; Pull { act: vec![0.0; n], force: z.clone(), len: vec![1.0; n], speed: z.clone(), tired: z.clone(), tires: false, drive: z.clone(), ask: z.clone(), want: vec![0.0; NJ], loose: [false; 2], independent: false, k: z } } }
/// Passive tension of a muscle at this length, as a share of its peak: exponential, all of it at 60 % stretch (Zajac 1989). And its slope.
fn passive(l: f64) -> (f64, f64) { let s = (l - 1.0) / 0.6; if s <= 0.0 { return (0.0, 0.0); } let s = s.min(1.4); let e = libm::exp(4.0 * s); ((e - 1.0) / 53.598, 4.0 / 0.6 * e / 53.598) }
/// First web space. Approximate the line of pull from the second metacarpal
/// head to the proximal thumb just distal to its knuckle. Both anchors live
/// on the existing skeleton. Measure in first-metacarpal lengths so the
/// same law scales across the cast. Slack and stiffness are estimates.
fn web(md: &Model, h: &Hand, q: &[f64; NJ]) -> (f64, [f64; 3]) {
    let [c, a] = h.cmc;
    let m = h.tmp;
    let base = &md.links[md.hinges[c].body];
    let index = &md.links[md.hinges[h.mcp[0]].body];
    let proximal = &md.links[h.tprox];
    let scale = -proximal.at[1];
    let mut r = base.tilt.unwrap();
    let mut axes = [[0.; 3]; 3];
    let mut knuckle = [0.; 3];
    for (i, j) in [c, a, m].into_iter().enumerate() {
        if i == 2 {
            knuckle = mv(&r, proximal.at);
            r = turn(&r, 1, PHALANX_ROLL.to_radians() * md.hinges[c].sign);
        }
        (axes[i], r) = md.hinges[j].rotate(r, q[j]);
    }
    let offset = mv(&r, mul(md.links[h.tend].at, 0.25));
    let arm = add(knuckle, offset);
    let line = add(sub(base.at, index.at), arm);
    let length = len(line);
    let direction = mul(line, 1. / (length * scale));
    let gradient = [0, 1, 2].map(|i| {
        dot(direction, cross(axes[i], if i == 2 { offset } else { arm }))
    });
    ((length / scale - 1.10).max(0.), gradient)
}

const WEB_K: f64 = 5.0;
const PLATE_K: f64 = 4.5;

/// Damping of a tendon unit without activation (N s/m), my choice.
const SYRUP: f64 = 4.0;

impl Sim {
    /// Tendon forces: joint torques into `tau`, and for the implicit step a list of (arms, number, stiffness). `req`: joint torques that the pair layer of body 2 asks for.
    pub(super) fn pull(&mut self, req: &[f64; NJ], tau: &mut [f64; ND], kd: &mut [f64; ND], out: &mut Vec<([(usize, f64); 8], usize, f64)>) {
        let md = self.model.clone(); let time = md.dim.time(); let n = if self.still { md.tendons.iter().position(|t| t.hand == 1).unwrap_or(0) } else { md.tendons.len() }; let mut arms = vec![([(0usize, 0.0f64); 8], 0usize); n]; let mut p = std::mem::take(&mut self.tendon); let (len, mass) = (1.0 / md.dim.len, 1.0 / md.dim.mass);
        for (i, t) in md.tendons[..n].iter().enumerate() { let (e, m) = t.at(&self.q, &mut arms[i].0); arms[i].1 = m; p.len[i] = 1.0 - (e - t.best) / t.fibre; p.speed[i] = -arms[i].0[..m].iter().map(|(j, r)| r * self.qd[j + 6]).sum::<f64>() / t.fibre; }
        // Which muscles give the wanted torques: least squares with a small cost on activation, none below zero. The start is the last answer.
        if md.tendons[..n].iter().enumerate().any(|(i, _)| p.ask[i] > 0.0) || req.iter().zip(&p.want).any(|(a, b)| a + b != 0.0) { let mut miss = [0.0; NJ]; for j in 0..NJ { let loose = HANDS.iter().zip(p.loose).any(|(h, l)| l && h.has(j)); miss[j] = p.want[j] + if loose { 0.0 } else { req[j] }; }
            for (i, t) in md.tendons[..n].iter().enumerate() { let z = (p.len[i] - 1.0) / 0.62; let cap = t.peak * self.know.max(0.3) * (1.0 - z * z).max(0.05); p.k[i] = cap; for (j, r) in &arms[i].0[..arms[i].1] { miss[*j] -= cap * r * p.ask[i]; } }
            for _ in 0..3 { for i in 0..n { let a = &arms[i].0[..arms[i].1]; let c = p.k[i]; let (mut g, mut h) = (0.0, 0.0); for (j, r) in a { let w = md.even[*j]; g += w * c * r * miss[*j]; h += w * c * c * r * r; } const COST: f64 = 0.004; let x = ((g + h * p.ask[i]) / (h + COST)).clamp(0.0, 1.0); let d = x - p.ask[i]; if d != 0.0 { p.ask[i] = x; for (j, r) in a { miss[*j] -= c * r * d; } } } } }
        for (i, t) in md.tendons[..n].iter().enumerate() { let u = (p.drive[i] + p.ask[i]).clamp(0.0, 1.0); let tc = if u > p.act[i] { 0.025 } else { 0.05 } * md.dim.slow / time; if p.tires { p.tired[i] = felt::fatigue(p.tired[i], p.act[i], felt::rates(ARM + 4), DT * time); }
            p.act[i] = (p.act[i] + (u - p.act[i]) * DT / (tc + DT)).min(1.0 - p.tired[i]); let z = (p.len[i] - 1.0) / 0.62; let fl = (1.0 - z * z).max(0.05); let v = (-p.speed[i] / (10.0 * time)).clamp(-1.0, 1.0);
            let (fv, df) = force_velocity(v);
            let g = t.peak * self.case.strength * fl * p.act[i]; let (pf, pk) = passive(p.len[i]); let syrup = SYRUP * mass / len * len * time; let lv = p.speed[i] * t.fibre; let pas = t.peak * pf + syrup * lv; let f = g * fv + pas; p.force[i] = f.max(0.0); if f <= 0.0 { continue; } let k = t.peak * pk / t.fibre; // a tendon cannot push
            // f at the end of the step: f + (damping + h k) x stretch speed. Only the part h k v is new now; the rest enters through the matrix.
            let c = g * df / (10.0 * time * t.fibre) + syrup + DT * k; let f = f + DT * k * lv; for (j, r) in &arms[i].0[..arms[i].1] { tau[j + 6] += f * r; } let mut a = arms[i].0; for x in a.iter_mut() { x.0 += 6; } out.push((a, arms[i].1, c)); }
        // The web resists opening as a unit, and the volar plate takes
        // load as the thumb MCP extends. No force while slack. Use the
        // same excursion derivatives in the force and implicit solve.
        for h in &HANDS[..if self.still { 1 } else { 2 }] {
            let (stretch, grad) = web(&md, h, &self.q);
            if stretch > 0. {
                let k = WEB_K * md.soft;
                let damping = k * (0.012 + DT);
                let joints = [h.cmc[0], h.cmc[1], h.tmp].map(|j| j + 6);
                let speed = dot(grad, joints.map(|j| self.qd[j]));
                let tension = k * stretch + damping * speed;
                if tension > 0. {
                    let mut row = [(0, 0.); 8];
                    for i in 0..3 {
                        tau[joints[i]] -= tension * grad[i];
                        row[i] = (joints[i], grad[i]);
                    }
                    out.push((row, 3, damping));
                }
            }
            let j = h.tmp + 6;
            if self.q[h.tmp] < 0. {
                let k = PLATE_K * md.soft;
                let damping = k * (0.012 + DT);
                let force = -k * self.q[h.tmp] - damping * self.qd[j];
                if force > 0. {
                    tau[j] += force;
                    kd[j] += damping;
                }
            }
        }
        for t in &md.ties { if self.still && t.a >= HANDS[1].turn { continue; } let x = self.q[t.b] - t.share * self.q[t.a] - t.free; if x > 0.0 { let v = self.qd[t.b + 6] - t.share * self.qd[t.a + 6]; let c = t.k * (0.01 + DT); let f = t.k * x + c * v; tau[t.b + 6] -= f; tau[t.a + 6] += t.share * f; let mut a = [(0, 0.0); 8]; a[0] = (t.a + 6, -t.share); a[1] = (t.b + 6, 1.0); out.push((a, 2, c)); } }
        for h in &HANDS[..if self.still { 1 } else { 2 }] { for (n, j) in h.all().into_iter().enumerate().chain([(1,h.midcarpal)]) { let c = md.soft * soft(n); tau[j + 6] -= c * (self.q[j] + DT * self.qd[j + 6] - HOME[n].to_radians()); kd[j + 6] += DT * c; } }
        for h in &HANDS[..if self.still { 1 } else { 2 }] {
            for (j, stiffness) in h.cup.into_iter().zip(CUP_K) {
                let c = md.soft * stiffness;
                tau[j+6] -= c * (self.q[j] + DT * self.qd[j+6]);
                kd[j+6] += DT * c;
            }
        }
        self.tendon = p;
    }
    /// Energy in the passive tissues of the hands: tendons, soft ligaments, ties and stops (body units).
    pub fn stored(&self) -> f64 { let md = &self.model; let mut e = 0.0; let mut a = [(0, 0.0); 8]; for t in &md.tendons { let (x, _) = t.at(&self.q, &mut a); let s = (-(x - t.best) / t.fibre / 0.6).clamp(0.0, 1.4); e += t.peak * t.fibre * 0.6 * (libm::exp(4.0 * s) / 4.0 - s - 0.25) / 53.598; }
        for h in &HANDS {
            for (j, stiffness) in h.cup.into_iter().zip(CUP_K) {
                e += 0.5 * md.soft * stiffness * self.q[j].powi(2);
            }
            for (n, j) in h.all().into_iter().enumerate().chain([(1,h.midcarpal)]) { e += 0.5 * md.soft * soft(n) * (self.q[j] - HOME[n].to_radians()).powi(2); let (lo, hi) = super::human::range(md, &self.q, j); let x = if self.q[j] > 0.5 * (lo + hi) { self.q[j] - hi } else { lo - self.q[j] }; let w = md.tissue[1].min(0.2 * (hi - lo)); let m = md.tissue[0] * md.pairs[j].stop; if x > 0.0 { e += m * w / 3.0 + m * x + 0.5 * md.pairs[j].stop * x * x; } else if x > -w { let u = (x + w) / w; e += m * w * u * u * u / 3.0; } } }
        for h in &HANDS {
            let (stretch, _) = web(md, h, &self.q);
            e += 0.5 * md.soft * (WEB_K * stretch.powi(2) + PLATE_K * self.q[h.tmp].min(0.).powi(2));
        }
        for t in &md.ties { let x = (self.q[t.b] - t.share * self.q[t.a] - t.free).max(0.0); e += 0.5 * t.k * x * x; } e }
    /// Torque that the joint pair of body 2 asks for (N m), without lag: the tendons have their own.
    pub(super) fn ask_pair(&mut self, j: usize, u: &[f64; NM]) -> f64 { let p = self.model.pairs[j]; let mut t = 0.0; for s in 0..2 { let m = 2 * j + s; self.act[m] = u[m]; t += p.peak[s] * self.case.strength * self.fl[m] * u[m] * self.arm[m] * if s == 0 { 1.0 } else { -1.0 }; } t }
    /// Put both hands in the usual relaxed posture.
    pub fn easy_hands(&mut self) { for h in &HANDS { for (n, j) in h.all().into_iter().enumerate() { self.q[j] = EASY[n].to_radians(); } self.q[h.bend] *= 0.5; self.q[h.midcarpal] = self.q[h.bend]; } }
    /// Force on each of the 16 parts of a hand (`Hand::segments`): pad side, back, sideways: friction, and pressure on the side of a finger (N).
    pub fn touch_map(&self, hand: usize) -> [[f64; 3]; 16] { let seg = HANDS[hand].segments(); let s = if hand == 0 { 1.0 } else { -1.0 }; let mut o = [[0.0; 3]; 16]; let w = self.model.dim.mass / DT;
        for c in &self.contacts { for (b, sg) in [(c.a, 1.0), (c.b, -1.0)] { if let Some(k) = seg.iter().position(|x| *x == b).or_else(|| HANDS[hand].ray.contains(&b).then_some(15)) { let n = tmv(&self.kin.r[b], mul(c.n, sg)); let f = c.lam[0] * w; let z = n[2] * s; if z.abs() < 0.3 { o[k][2] += f; } else { o[k][(z < 0.0) as usize] += f; } o[k][2] += w * libm::sqrt(c.lam[1] * c.lam[1] + c.lam[2] * c.lam[2]); } } } o }
}

/// Give a body-2 model two real hands. `length`: length of the hand (m, body units). `force`: muscle force against a young man (body units). `load`: 1 / (mass x length) for ligaments.
pub fn attach(md: &mut Model, length: f64, force: f64, load: f64) {
    let k = length / 0.190; let rad = |d: f64| d.to_radians(); let blank = Link { parent: 0, at: [0.0; 3], rest: [0.0; 3], m: 0.0, c: [0.0; 3], i: [0.0; 3], tilt: None };
    md.links.resize(NB, blank); md.hinges.resize(NJ, Hinge { name: "", body: 0, axis: 0, sign: 1.0, skew: 0. }); let p0 = md.pairs[HAND]; md.pairs.resize(NJ, p0); md.soft = load; md.even = vec![0.0; NJ];
    let kg = 1.0 / md.dim.mass / md.dim.len.powi(-3); // volume in body units to mass in body units
    let hand_mass = md.links[PALM].m + 3.0 * md.links[FINGER].m;
    let flip = |v: V3| [v[0], v[1], -v[2]];
    let l = LUPPER + 1;
    // Both forearms have a proximal elbow frame and a pronating radius.
    // Split the fitted mass (including soft tissue) between these two groups.
    // Estimated spacing, scaled to the segment. Preserve the neutral COM
    // and all three fitted inertias by removing the parallel-axis terms.
    let fore = md.links[FORE].clone();
    let dx = 0.008 * len(md.links[PALM].at) / 0.247;
    let mut half_i = mul(fore.i, 0.5);
    for i in [1, 2] { half_i[i] -= 0.5 * fore.m * dx * dx; }
    assert!(half_i.iter().all(|i| *i > 0.));
    for (side, (ulna, upper)) in [(RIGHT_ULNA, UPPER), (l, LUPPER)].into_iter().enumerate() {
        let elbow = &md.links[upper + 1];
        let (at, rest) = (elbow.at, elbow.rest);
        let c = if side == 0 { fore.c } else { flip(fore.c) };
        let half = |parent, at, offset| Link {
            parent, at, rest, m: 0.5 * fore.m, c: add(c, [offset, 0., 0.]),
            i: half_i, tilt: None,
        };
        md.links[ulna] = half(upper, at, -dx);
        md.links[HANDS[side].fore] = half(ulna, [0.; 3], dx);
        md.hinges[[ARM, LARM][side] + 3].body = ulna;
    }
    let rest = md.links[l].rest;
    let wrist = flip(md.links[PALM].at); let pr = [rest[0] + wrist[0], rest[1] + wrist[1], rest[2] + wrist[2]]; let mut p = md.links[PALM].clone(); p.parent = HANDS[1].fore; p.at = wrist; p.rest = pr; md.links[HANDS[1].palm] = p;
    md.caps.retain(|c| !(PALM..=THUMB).contains(&c.body)); if let Some(i) = md.caps.iter().rposition(|c| c.body == l) { md.caps.remove(i); } for c in md.caps.iter_mut() { if c.body == l { c.body = HANDS[1].fore; } }
    for (s, h) in HANDS.iter().enumerate() { let sg = if s == 0 { 1.0 } else { -1.0 }; let z = |v: V3| [v[0], v[1], sg * v[2]]; let mirror = |r: M3| { let mut o = r; for i in 0..3 { for j in 0..3 { if (i == 2) != (j == 2) { o[i][j] *= sg; } } } o };
        let mut left = hand_mass;
        let mut put = |b: usize, parent: usize, at: V3, long: f64, r: f64, tilt: Option<M3>, md: &mut Model| { let vol = std::f64::consts::PI * r * r * long; let m = 1100.0 * kg * vol; left -= m; let i = m * (long * long / 12.0 + r * r / 4.0); let rest = add(md.links[parent].rest, at); md.links[b] = Link { parent, at, rest, m, c: [0.0, -0.5 * long, 0.0], i: [i, 0.5 * m * r * r, i], tilt }; };
        let hl = length; let hb = BREADTH * hl;
        for f in 0..4 { let b = BONES[f]; let kn = z([ACROSS[f] * hb, -b[0] * hl, ARCH[f] * k]); let t = mirror(turn(&EYE, 1, rad(-ROLL[f]))); let r = THICK[f];
            // The index and middle rays remain fixed. IV and V flex and
            // rotate about oblique CMC axes. Each carries its entire digit.
            let (parent, origin) = if f >= 2 {
                let n = f - 2;
                let base = z([ACROSS[f] * hb * 0.55, -0.12 * hl, -0.002 * k]);
                let span = sub(kn, base);
                put(h.ray[n], h.palm, base, len(span), 0.010 * k, None, md);
                md.links[h.ray[n]].c = mul(span, 0.5);
                let j = h.cup[n];
                md.hinges[j] = Hinge {
                    name: ["ring metacarpal cupping", "little metacarpal cupping"][n],
                    body: h.ray[n], axis: 0, sign: sg, skew: rad([-10., -22.][n]),
                };
                let (lo, hi) = (rad(-3.), rad([10., 22.][n]));
                md.pairs[j] = Pair {
                    lo, hi, lim: [lo, hi], damp: 0.045 * load * md.dim.time(),
                    stop: 32. * load, best: [0.; 2], r0: [0.004*k; 2], peak: [0.; 2],
                };
                md.even[j] = 1. / (0.8 * force * k).powi(2);
                (h.ray[n], span)
            } else { (h.palm, kn) };
            // Links 5 and 6 of body 2 carry only the bend of the knuckle; the next link has the spread and the bone.
            if s == 0 && f < 2 { put(FINGER + f, h.palm, kn, 0.004 * k, 0.006 * k, Some(t), md); put(h.prox[f], FINGER + f, [0.0; 3], b[1] * hl, r[0] * k, None, md); } else { put(h.prox[f], parent, origin, b[1] * hl, r[0] * k, Some(t), md); }
            put(h.mid[f], h.prox[f], [0.0, -b[1] * hl, 0.0], b[2] * hl, r[1] * k, None, md); put(h.end[f], h.mid[f], [0.0, -b[2] * hl, 0.0], b[3] * hl, r[2] * k, None, md);
            for (n, q) in [h.prox[f], h.mid[f], h.end[f]].into_iter().enumerate() { let tip = if n == 2 { b[3] * hl - r[2] * k } else { b[n + 1] * hl }; let zn = (2 * f.min(1) + (n > 0) as usize) + 12 * s; md.caps.push(Cap { body: q, a: [0.0, if n == 0 { -0.004 * k } else { 0.0 }, 0.0], b: [0.0, -tip, 0.0], r: r[n] * k, zone: zn }); }
            for (j, bd, ax, sn, name) in [(h.mcp[f], if s == 0 && f < 2 { FINGER + f } else { h.prox[f] }, 0, sg, ["index knuckle", "middle finger knuckle", "ring finger knuckle", "little finger knuckle"][f]), (h.spread[f], h.prox[f], 2, 1.0, ["index to thumb side", "middle finger to thumb side", "ring finger to thumb side", "little finger to thumb side"][f]), (h.pip[f], h.mid[f], 0, sg, ["index middle joint", "middle finger middle joint", "ring finger middle joint", "little finger middle joint"][f]), (h.dip[f], h.end[f], 0, sg, ["index end joint", "middle finger end joint", "ring finger end joint", "little finger end joint"][f])] { md.hinges[j] = Hinge { name, body: bd, axis: ax, sign: sn, skew: 0. }; } }
        // Thumb. Middle of its base joint against the third metacarpal: 36 deg to the side, 30 deg to the palm (choice; the trapezium itself is at 48 and 38 deg), turned by 80 deg (Cooney 1981).
        let (a, b) = (rad(36.0), rad(30.0)); let d = [a.sin() * b.cos(), -a.cos() * b.cos(), -b.sin()]; let u = unit(sub([0.0, 0.0, -1.0], mul(d, -d[2]))); let mut v = cross(d, u); if v[0] > 0.0 { v = mul(v, -1.0); } let pad = add(mul(u, rad(80.0).cos()), mul(v, rad(80.0).sin())); let (ey, ez) = (mul(d, -1.0), mul(pad, -1.0)); let ex = cross(ey, ez); let t = mirror([[ex[0], ey[0], ez[0]], [ex[1], ey[1], ez[1]], [ex[2], ey[2], ez[2]]]);
        let base = z([0.085 * hl, -0.118 * hl, -0.055 * hl]); let b = [THUMB_BONES[0] * hl, THUMB_BONES[1] * hl, THUMB_BONES[2] * hl]; let r = THICK[4];
        if s == 0 { put(THUMB, h.palm, base, 0.004 * k, 0.006 * k, Some(t), md); put(h.meta, THUMB, [0.0; 3], b[0], r[0] * k, None, md); } else { put(h.meta, h.palm, base, b[0], r[0] * k, Some(t), md); }
        put(h.tprox, h.meta, [0.0, -b[0], 0.0], b[1], r[1] * k, Some(mirror(turn(&EYE, 1, rad(PHALANX_ROLL)))), md); put(h.tend, h.tprox, [0.0, -b[1], 0.0], b[2], r[2] * k, None, md); let zt = 12 * s;
        md.caps.push(Cap { body: h.meta, a: [0.0, -0.4 * b[0], 0.0], b: [0.0, -b[0], 0.0], r: r[0] * k, zone: 6 + zt }); md.caps.push(Cap { body: h.tprox, a: [0.0; 3], b: [0.0, -b[1], 0.0], r: r[1] * k, zone: 4 + zt }); md.caps.push(Cap { body: h.tend, a: [0.0; 3], b: [0.0, -b[2] + r[2] * k, 0.0], r: r[2] * k, zone: 5 + zt });
        for (j, bd, ax, sn, name) in [(h.cmc[0], if s == 0 { THUMB } else { h.meta }, 0, sg, "thumb base across the palm"), (h.cmc[1], h.meta, 2, 1.0, "thumb base away from the palm"), (h.tmp, h.tprox, 0, sg, "thumb knuckle"), (h.tip, h.tend, 0, sg, "thumb end joint"), (h.turn, h.fore, 1, sg, "forearm pronation"), (h.bend, h.carpus, 0, sg, "radiocarpal flexion"), (h.midcarpal, h.palm, 0, sg, "midcarpal flexion"), (h.side, h.palm, 2, 1.0, "wrist to thumb side")] { md.hinges[j] = Hinge { name, body: bd, axis: ax, sign: sn, skew: 0. }; }
        md.hinges[h.cmc[0]].skew = rad(CMC_SKEW);
        // Keep the old neutral contact envelope. The hypothenar pad
        // rides with V and receives its own load via the contact Jacobian.
        let mut pad = |body: usize, a: V3, b: V3| {
            let base = if body == h.palm { [0.; 3] } else { md.links[body].at };
            md.caps.push(Cap { body, a: sub(z(a), base), b: sub(z(b), base),
                r: 0.0115 * k, zone: 6 + zt });
        };
        for f in 0..4 {
            pad(if f < 2 { h.palm } else { h.ray[f-2] },
                [ACROSS[f] * hb * 0.55, -0.12 * hl, -0.002 * k],
                [ACROSS[f] * hb, (-BONES[f][0] + 0.03) * hl, (ARCH[f] - 0.002) * k]);
        }
        pad(h.ray[1], [-0.024*k,-0.026*k,-0.007*k], [-0.031*k,-0.060*k,-0.009*k]);
        // Deduct both moving groups from the fitted palm. Preserve its
        // neutral first moment and diagonal inertia about the old COM.
        let centre = z([-0.004 * k, -0.045 * k, 0.0]);
        let total = left + h.ray.iter().map(|&b| md.links[b].m).sum::<f64>();
        let mut inertia = mul([2.6e-4, 1.7e-4, 4.0e-4], total / 0.31 * k * k);
        let mut moment = mul(centre, total);
        for b in h.ray {
            let l = &md.links[b];
            moment = sub(moment, mul(add(l.at, l.c), l.m));
        }
        assert!(left > 0.);
        let c = mul(moment, 1. / left);
        for b in h.ray.into_iter().chain([h.palm]) {
            let l = &md.links[b];
            let core = b == h.palm;
            let r = sub(if core { c } else { add(l.at, l.c) }, centre);
            for axis in 0..3 {
                inertia[axis] -= (if core { left } else { l.m }) * (dot(r,r)-r[axis]*r[axis]);
                if !core { inertia[axis] -= l.i[axis]; }
            }
        }
        assert!(inertia.iter().all(|v| *v > 0.));
        // Split the proximal carpal row from the palm. The distal row
        // stays with the metacarpal bases. Keep the original capitate
        // landmark and subtract the row's first and diagonal second moments.
        let palm = &md.links[h.palm];
        let span = 0.012 * k;
        let proximal = [0.,span,0.];
        let mass = 0.060 * total;
        let row_com = [0.,0.5*span,0.];
        let r2 = [0.042*k,span,0.016*k].map(|x| x*x);
        let row_i = [0,1,2].map(|a| mass*(r2[(a+1)%3]+r2[(a+2)%3])/12.);
        let row = Link { parent:h.fore, at:add(palm.at,proximal),
            rest:add(palm.rest,proximal), m:mass, c:sub(row_com,proximal),
            i:row_i, tilt:None };
        let rest_c = mul(sub(mul(c,left),mul(row_com,mass)),1./(left-mass));
        left -= mass;
        for axis in 0..3 {
            inertia[axis] -= row_i[axis];
            for (offset,mass) in [(sub(row_com,c),mass),(sub(rest_c,c),left)] {
                inertia[axis] -= mass*(dot(offset,offset)-offset[axis]*offset[axis]);
            }
            assert!(inertia[axis]>0.);
        }
        let c = rest_c;
        md.links[h.carpus] = row;
        md.links[h.palm].at = mul(proximal,-1.);
        md.links[h.palm].parent = h.carpus;
        md.links[h.palm].m = left;
        md.links[h.palm].c = c;
        md.links[h.palm].i = inertia;
        // Ranges, stops and damping. The pair muscles of these hinges only carry a request (world.rs); the tendons do the work.
        for (n, j) in h.all().into_iter().enumerate() { let (lo, hi) = (rad(LIMIT[n].0), rad(LIMIT[n].1)); let (stop, damp, arm, peak) = match n { 0 => (135.0, 0.08, 0.010, 9.0), 1 => (165.0, 0.06, 0.014, 9.5), 2 => (150.0, 0.06, 0.018, 10.0), 19 | 20 => (40.0, 0.010, 0.012, 3.0), 21 => (30.0, 0.005, 0.010, 2.0), 22 => (15.0, 0.002, 0.007, 1.2), _ => [(36.0, 0.006, 0.010, 2.4), (18.0, 0.004, 0.006, 0.8), (20.0, 0.0028, 0.007, 1.6), (10.0, 0.0012, 0.004, 0.7)][(n - 3) % 4] };
            let keep = md.pairs[j]; let old = j < BJ; let e = &mut md.pairs[j]; e.lim = [lo, hi]; e.damp = damp * load * md.dim.time(); e.stop = stop * load; if !old { e.lo = lo; e.hi = hi; e.r0 = [arm * k; 2]; e.best = [lo + 0.45 * (hi - lo), lo + 0.55 * (hi - lo)]; e.peak = [peak * force / arm; 2]; } else { let _ = keep; } md.even[j] = 1.0 / (peak * force * k).powi(2); }
        md.couple.extend((0..4).map(|f| (h.spread[f], h.mcp[f], 0.75)));
        // Estimate the split of the previous whole-wrist envelope. The
        // two neutral springs act in series. The reciprocal ties model
        // passive intercarpal restraint with a small differential slack.
        if s == 0 { md.couple.retain(|&(a,b,_)| (a,b)!=(ARM+6,ARM+5)); }
        let mut p = md.pairs[h.bend];
        // Two identical passive elements in series each need twice
        // the damping and end-stop stiffness of the original wrist.
        p.damp *= 2.;
        p.stop *= 2.;
        for (j,lo,hi) in [(h.bend,-35.,40.),(h.midcarpal,-30.,35.)] {
            p.lo=rad(lo); p.hi=rad(hi); p.lim=[p.lo,p.hi];
            md.pairs[j]=p;
            md.even[j]=0.5/(9.5*force*k).powi(2);
            md.couple.push((h.side,j,1. - 0.5f64.sqrt()));
        }
        for (a,b) in [(h.bend,h.midcarpal),(h.midcarpal,h.bend)] {
            md.ties.push(Tie {a,b,share:1.,free:rad(5.),k:1.2*load});
        }
        // Reduced intermetacarpal restraint. The mobile rays share
        // tension only after a differential excursion. Both directions
        // use the same slack and stiffness, with zero common-mode work.
        for (a,b) in [(h.cup[0],h.cup[1]),(h.cup[1],h.cup[0])] {
            md.ties.push(Tie { a, b, share:1., free:rad(3.), k:0.55*load });
        }
        for f in 0..4 { md.ties.push(Tie { a: h.pip[f], b: h.dip[f], share: 0.85, free: rad(14.0), k: 0.5 * load }); }
        let mut pulls = tendons(s, h, k, force);
        // Opponens pollicis. Estimate the retinacular origin and radial
        // shaft insertion inside the palm field. Local dimensions scale
        // with hand length. Both CMC moments arise from one moving line.
        let [j,l] = h.cmc;
        let carrier = &md.links[md.hinges[j].body];
        let span = Span {
            origin: z(mul([0.00675,-0.0218,-0.0166],k)),
            insertion: z([0.0052*k,-0.81*b[0],-0.00312*k]),
            course: Course::Saddle(Box::new(Saddle {
                pivot:carrier.at, tilt:carrier.tilt.unwrap(),
                hinges:[md.hinges[j].clone(),md.hinges[l].clone()],
            })),
        };
        let mut op = Tendon {
            name:"opponens", hand:s, digit:4,
            peak:120.*force, fibre:0.026*k, best:0.,
            path:vec![(j,0.,0.),(l,0.,0.)], mix:vec![], bow:(h.bend,0.), span:Some(span),
        };
        let mut arms=[(0,0.);8];
        op.at(&[0.;NJ],&mut arms);
        for (p,(_,r)) in op.path.iter_mut().zip(arms) { p.1=r; }
        pulls.insert(OPPONENS,op);
        md.tendons.extend(pulls);
        // Opponens digiti minimi. Estimate the hook of hamate and the
        // ulnar edge of MC V in the fitted palm and ray frames. No new
        // mass here: the hypothenar tissue is already in the palm budget.
        let j = h.cup[1];
        let pivot = md.links[h.ray[1]].at;
        let origin = add(pivot,z(mul([0.006,0.004,-0.013],k)));
        let insertion = add(mul(md.links[h.prox[3]].at,0.74),z(mul([-0.004,0.,-0.004],k)));
        let span = Span::new(origin,insertion,pivot,md.hinges[j].rotate(EYE,0.).0);
        let (_,r) = span.excursion(0.);
        md.tendons.push(Tendon {
            name:"opponens digiti minimi", hand:s, digit:3,
            peak:33.*force, fibre:0.026*k, best:0.,
            path:vec![(j,r,0.)], mix:vec![], bow:(h.bend,0.), span:Some(span),
        });
        assert_eq!(md.tendons.len(), (s+1)*TENDONS_PER_HAND);
    }
    attach_girdles(md,load);
    for c in md.parts.iter_mut() { // shapes that press on the rest of her body
        let k = length / 0.190; match c.body { FINGER | FINGER2 => { let f = c.body - FINGER; let h = &HANDS[0]; c.body = h.prox[f]; c.a = [0.0; 3]; c.b = [0.0, -BONES[f][1] * length, 0.0]; c.r = THICK[f][0] * k; } PALM => { c.a = [-0.004 * k, -0.03 * k, 0.0]; c.b = [-0.004 * k, -0.07 * k, 0.0]; }
            b if b == l && c.b[1] < -0.3 => { c.body = HANDS[1].palm; c.a = [-0.004 * k, -0.03 * k, 0.0]; c.b = [-0.004 * k, -0.07 * k, 0.0]; } b if b == l => c.body = HANDS[1].fore, _ => {} } }
    // Pairs of shapes inside one hand that can meet: fingers on their neighbours, thumb on fingers, fingers on the palm.
    for h in &HANDS { let at = |b: usize| -> Vec<usize> { md.caps.iter().enumerate().filter(|(_, c)| c.body == b).map(|(i, _)| i).collect() }; let palm = || [h.palm, h.ray[0], h.ray[1]].into_iter().flat_map(at).collect::<Vec<_>>(); let fing = |f: usize| [h.prox[f], h.mid[f], h.end[f]]; let mut v = vec![];
        for f in 0..4 { let a = fing(f); if f < 3 { let b = fing(f + 1); for i in 0..3usize { for j in 0..3usize { if i.abs_diff(j) < 2 { v.push((at(a[i])[0], at(b[j])[0], 1)); } } } } for i in 0..3 { for t in [h.tprox, h.tend] { v.push((at(a[i])[0], at(t)[0], 0)); } } for i in 1..3 { for q in palm().into_iter().chain(at(h.meta)) { v.push((at(a[i])[0], q, 2)); } } }
        for q in palm() { if md.caps[q].b[0] < 0.01 { v.push((at(h.tend)[0], q, 2)); } } md.within.extend(v); }
}
/// Reduced clavicle and scapula. The medial clavicle is the pivot and
/// the glenoid a point on the moving assembly. Distances, specific force
/// and excursion bounds are estimates. Preserve the fitted neutral mass,
/// first moments and diagonal inertias while transferring paired tissue.
fn attach_girdles(md: &mut Model, load:f64) {
    // Retain the reference actor's effective peaks (~295 N / 213 N)
    // from the initial fit. Vary strength with the upper arm, independently
    // of the hand size and grip calibration passed to attach(). dim.power
    // is a moment ratio, so convert back to force in model units.
    const REFERENCE_SCALE: f64 = 0.6864758033217477;
    let force = REFERENCE_SCALE * md.dim.power[ARM] * md.dim.len;
    let chest = md.links[CHEST].clone();
    let mut first = mul(chest.c,chest.m);
    let mut inertia = chest.i;
    let offset = |v:V3, m:f64| v.map(|x|m*(dot(v,v)-x*x));
    for (side,upper) in [UPPER,LUPPER].into_iter().enumerate() {
        let (b,j)=(GIRDLE+side,ELEVATE+side);
        let sign=if side==0 {1.} else {-1.};
        let socket=md.links[upper].at;
        let scale=socket[2].abs()/0.184;
        let fit=|x,y,z|mul([x,y,sign*z],scale);
        // Reference sternoclavicular centre from bone-rig.json relative
        // to Ana's neutral humeral head. Scale the span with shoulder width.
        let at=add(socket,fit(0.037200989,0.053230269,-0.1585355));
        // AC relative to SC from the same two landmarks. Keep the fitted
        // neutral glenoid position when inserting the scapula into the tree.
        let ac=fit(-0.045389822,-0.020925451,0.138828988);
        let (blade,k)=(SCAPULA+side,UPWARD+side);
        // Both fitted mass centres are offsets from SC, as is ac.
        // The trunk ledger needs chest coordinates. Each link needs
        // its own local displacement from SC or AC respectively.
        for (id,parent,pivot,sc_offset,fraction,radii) in [
            (b,CHEST,at,mul(ac,0.5),0.006,[0.043,0.045,0.011]),
            (blade,b,add(at,ac),fit(-0.112,-0.098,0.105),0.012,[0.056,0.044,0.049]),
        ] {
            let centre=add(at,sc_offset);
            let m=chest.m*fraction;
            let i=mul(radii.map(|r|r*r),m*scale*scale);
            first=sub(first,mul(centre,m));
            inertia=sub(inertia,add(i,offset(sub(centre,chest.c),m)));
            md.links[id]=Link{parent,at:if parent==CHEST {at} else {ac},
                rest:add(chest.rest,pivot),c:sub(centre,pivot),m,i,tilt:None};
        }
        md.links[upper].parent=blade;
        md.links[upper].at=sub(sub(socket,at),ac);
        for (id,body,name,min,max,damping,stop,radius) in [
            (j,b,"clavicle elevation",-10f64,27f64,5.,480.,0.085),
            (k,blade,"scapular upward rotation",-8.,31.,2.4,240.,0.055),
        ] {
            md.hinges[id]=Hinge{name,body,axis:0,sign:-sign,skew:0.};
            let (lo,hi)=(min.to_radians(),max.to_radians());
            md.pairs[id]=Pair{lo,hi,lim:[lo,hi],r0:[radius*scale;2],best:[0.;2],
                peak:[430.*force,310.*force],damp:damping*load*md.dim.time(),stop:stop*load};
            md.even[id]=1./(32.*force*scale).powi(2);
        }
        // Estimated effective fascicles. The trapezius inserts on the
        // lateral clavicle. The three scapular insertions are AC-local.
        for (name,a,z,peak,fibre,on_blade) in [
            ("upper trapezius",fit(-0.106,0.105,-0.010),fit(-0.046,-0.020,0.126),430.,0.134,false),
            ("pectoralis minor",fit(0.012,-0.194,0.042),fit(0.039,-0.022,-0.022),310.,0.131,true),
            ("serratus anterior, lower",fit(-0.018,-0.245,0.146),fit(-0.076,-0.134,-0.069),390.,0.144,true),
            ("rhomboid major",fit(-0.168,-0.082,-0.009),fit(-0.081,-0.093,-0.080),260.,0.104,true),
        ] {
            let mut span=Span::new(add(at,a),z,at,md.hinges[j].rotate(EYE,0.).0);
            let mut path=vec![(j,0.,0.)];
            if on_blade { span.course=Course::Girdle(a,ac); path.push((k,0.,0.)); }
            let mut tendon=Tendon{name,hand:side,digit:6,span:Some(span),
                peak:peak*force,fibre:fibre*scale,best:0.,path,mix:vec![],bow:(j,0.)};
            let mut arms=[(0,0.);8];
            tendon.at(&[0.;NJ],&mut arms);
            for (i,row) in tendon.path.iter_mut().enumerate() {row.1=arms[i].1;}
            md.tendons.push(tendon);
        }
    }
    let l=&mut md.links[CHEST];
    l.m=chest.m*(1.-2.*0.018);
    l.c=mul(first,1./l.m);
    l.i=sub(inertia,offset(sub(l.c,chest.c),l.m));
    assert!(l.i.iter().all(|x|*x>0.));
}

/// The muscles of one hand. Moment arms (mm): fingers from Lee et al. 2015, tables 3 to 6; wrist, forearm and long thumb muscles from the MyoHand / ARMS model; short thumb muscles near Smutz 1998. Forces: see the record.
fn tendons(s: usize, h: &Hand, k: f64, force: f64) -> Vec<Tendon> { let mut v = vec![]; let rad = |d: f64| d.to_radians(); let (w, d, t) = (h.bend, h.side, h.turn);
    // Posture where the fibres have their best length: wrist 20 deg back, fingers half closed; for the long finger flexors a little more open (choice, from the relaxed hand and the total grip). With straight fingers (McFarland 2023, equation 1) the grip and the shares of the fingers were worse.
    // Wrist arms: `bow` is the change with the angle (mm/rad, mm/rad^2), fitted to the model of the source from 60 back to 60 bent. The four wrist muscles have a constant arm, as measured (Horii 1993, Garland 2018); an arm of the model more than 2 SD from the tendon measurement of Garland 2018 has the measured value. Finger flexors: a line through the two measured radii of the deep flexor, 10.5 back and 16.6 bent (Armstrong and Chaffin 1978, mean of the small woman and the large man); the superficial flexor lies 3 mm further to the palm, as in the model.
    let mut q0 = [0.0; NJ]; q0[h.bend] = rad(-20.0); for f in 0..4 { q0[h.mcp[f]] = rad(40.0); q0[h.pip[f]] = rad(45.0); q0[h.dip[f]] = rad(20.0); } q0[h.tmp] = rad(15.0); q0[h.tip] = rad(20.0);
    let mut put = |name: &'static str, digit: usize, peak: f64, fibre: f64, slack: f64, path: &[(usize, f64, f64)], mix: &[(usize, usize, f64)], bow: [f64; 2]| { let mut t = Tendon { name, hand: s, digit, span: None, path: path.iter().filter(|x| x.1 != 0.0).map(|x| (x.0, x.1 * 1e-3 * k, x.2)).collect(), mix: mix.iter().map(|x| (x.0, x.1, x.2 * 1e-3 * k)).collect(), peak: peak * force, fibre: fibre * 1e-3 * k, best: 0.0, bow: (w, bow[1] * 1e-3 * k) }; if bow[0] != 0.0 { t.mix.push((w, w, 0.5e-3 * k * bow[0])); } let mut a = [(0, 0.0); 8]; let mut q1 = q0; if name.contains("flexor") && digit < 4 { for f in 0..4 { q1[h.mcp[f]] = rad(30.0); q1[h.pip[f]] = rad(35.0); q1[h.dip[f]] = rad(15.0); } } t.best = t.at(&q1, &mut a).0 + slack * t.fibre; v.push(t); };
    const DEEP: [&str; 4] = ["deep flexor, index", "deep flexor, middle finger", "deep flexor, ring finger", "deep flexor, little finger"]; const TOP: [&str; 4] = ["superficial flexor, index", "superficial flexor, middle finger", "superficial flexor, ring finger", "superficial flexor, little finger"]; const LONG: [&str; 4] = ["extensor, index", "extensor, middle finger", "extensor, ring finger", "extensor, little finger"]; const RAD: [&str; 4] = ["interosseous and lumbrical, thumb side, index", "interosseous and lumbrical, thumb side, middle finger", "interosseous and lumbrical, thumb side, ring finger", "interosseous and lumbrical, thumb side, little finger"]; const ULN: [&str; 4] = ["interosseous, little finger side, index", "interosseous, little finger side, middle finger", "interosseous, little finger side, ring finger", "interosseous and abductor, little finger"];
    for f in 0..4 { let (m, b, p, e) = (h.mcp[f], h.spread[f], h.pip[f], h.dip[f]);
        put(DEEP[f], f, [197.0, 212.0, 173.0, 150.0][f], 72.0, 0.03, &[(m, [11.4, 11.8, 9.1, 8.8][f], 0.15), (b, [1.3, -0.1, -2.1, -2.2][f], 0.0), (p, [8.5, 7.9, 6.2, 8.0][f], 0.20), (e, [5.0, 5.2, 3.3, 5.5][f], 0.05), (w, 13.5, 0.0), (d, [9.6, 5.3, 2.7, 0.9][f], 0.0)], &[], [4.3, 0.0]);
        put(TOP[f], f, [162.0, 259.0, 171.0, 75.0][f], 66.0, 0.03, &[(m, [12.4, 15.7, 9.7, 10.4][f], 0.15), (b, [0.7, 0.3, 0.1, 2.2][f], 0.0), (p, [7.4, 6.5, 5.0, 7.2][f], 0.20), (w, 16.5, 0.0), (d, [9.6, 7.3, 1.3, -0.4][f], 0.0)], &[], [4.3, 0.0]);
        // The pull on the end joint gets smaller when the middle joint bends (the side bands move to the palm side).
        put(LONG[f], f, [96.0, 94.0, 109.0, 111.0][f], 56.0, -0.03, &[(m, [-7.4, -6.7, -5.8, -4.5][f], 0.0), (b, [-1.0, 0.4, 3.2, 2.9][f], 0.0), (p, [-3.6, -4.2, -2.9, -3.0][f], -0.15), (e, [-3.1, -2.8, -1.7, -2.0][f], 0.0), (w, [-15.4, -18.0, -17.2, -10.6][f], 0.0), (d, [0.0, -2.2, -6.0, -11.0][f], 0.0)], &[(p, e, [1.6, 1.5, 0.9, 1.0][f])], [[6.4, 9.7, 9.9, 9.6][f], [1.9, 2.1, 2.2, 0.2][f]]);
        put(RAD[f], f, [122.0, 130.0, 110.0, 80.0][f], 38.0, 0.0, &[(m, [4.6, 6.0, 4.2, 4.8][f], 0.0), (b, [6.0, 6.0, 3.4, 3.2][f], 0.0), (p, [-1.8, -1.6, -1.5, -1.5][f], 0.0), (e, -1.0, 0.0)], &[(p, e, 0.5)], [0.0; 2]);
        put(ULN[f], f, [61.0, 98.0, 77.0, 93.0][f], 30.0, 0.0, &[(m, [1.9, 2.2, 1.9, 2.2][f], 0.0), (b, [-6.7, -3.8, -3.8, -6.1][f], 0.0), (p, -1.5, 0.0), (e, -1.0, 0.0)], &[(p, e, 0.5)], [0.0; 2]); }
    let (c, a, m, e) = (h.cmc[0], h.cmc[1], h.tmp, h.tip);
    put("long thumb flexor", 4, 201.0, 55.0, 0.05, &[(c, 13.0, 0.0), (a, 1.0, 0.0), (m, 11.0, 0.1), (e, 8.8, 0.1), (w, 11.3, 0.0), (d, 9.0, 0.0)], &[], [3.3, -2.5]);
    put("short thumb flexor", 4, 66.0, 40.0, 0.0, &[(c, 14.0, 0.0), (a, 3.0, 0.0), (m, 8.0, 0.0)], &[], [0.0; 2]);
    // Slot 22 is inserted during attachment, using the fitted CMC frames.
    put("short thumb abductor", 4, 68.0, 40.0, 0.0, &[(c, 3.0, 0.0), (a, 15.0, 0.0), (m, 3.0, 0.0)], &[], [0.0; 2]);
    put("thumb adductor", 4, 180.0, 36.0, 0.0, &[(c, 26.0, 0.0), (a, -11.0, 0.0), (m, 8.0, 0.0)], &[], [0.0; 2]);
    put("long thumb abductor", 4, 117.0, 71.0, 0.0, &[(c, -9.0, 0.0), (a, 10.0, 0.0), (d, 24.0, 0.0), (w, 6.8, 0.0)], &[], [5.7, -1.8]);
    put("short thumb extensor", 4, 46.0, 68.0, 0.0, &[(c, -13.0, 0.0), (a, 3.0, 0.0), (m, -8.5, 0.0), (d, 24.0, 0.0), (w, -1.0, 0.0)], &[], [3.9, 0.2]);
    put("long thumb extensor", 4, 88.0, 57.0, 0.0, &[(c, -9.0, 0.0), (a, -9.5, 0.0), (m, -9.0, 0.0), (e, -5.2, 0.0), (w, -13.6, 0.0), (d, 14.0, 0.0)], &[], [3.9, 3.2]);
    put("wrist flexor, thumb side (with palmaris)", 5, 509.0, 63.0, 0.0, &[(w, 14.8, 0.0), (d, 9.6, 0.0), (t, 2.6, 0.0)], &[], [0.0; 2]);
    put("wrist flexor, little finger side", 5, 480.0, 51.0, 0.0, &[(w, 11.3, 0.0), (d, -10.4, 0.0)], &[], [0.0; 2]);
    put("wrist extensors, thumb side", 5, 589.0, 70.0, 0.02, &[(w, -13.4, 0.0), (d, 19.6, 0.0)], &[], [0.0; 2]);
    put("wrist extensor, little finger side", 5, 193.0, 62.0, 0.02, &[(w, -4.0, 0.0), (d, -27.8, 0.0)], &[], [0.0; 2]);
    put("pronators", 5, 842.0, 45.0, 0.0, &[(t, 10.0, 0.0)], &[], [0.0; 2]);
    // Both biceps heads now wind their own distal tendon around the radius.
    // The remaining monoarticular supinator capacity is an estimate.
    put("supinator", 5, 250.0, 60.0, 0.0, &[(t, -10.0, 0.0)], &[], [0.0; 2]);
    // Reduced wrap radii (m) of FDP, FDS and EDC across CMC IV/V.
    // Keep the leverage in the excursion function so speed and joint
    // moments on both sides come from the same tendon tension.
    for t in &mut v {
        if !(2..=3).contains(&t.digit) { continue; }
        let n = t.digit - 2;
        let r = if t.name == DEEP[t.digit] { [0.003, 0.0045][n] }
            else if t.name == TOP[t.digit] { [0.004, 0.0055][n] }
            else if t.name == LONG[t.digit] { [-0.003, -0.004][n] }
            else { continue };
        t.path.push((h.cup[n], r*k, 0.));
    }
    v }

/// Skin frame tree. The internal right elbow and radius share an origin,
/// so interpolation of the radius translation uses the upper arm directly.
/// Querying the tree must not require a particular activity to be initialised.
#[cfg(feature = "hands")]
#[no_mangle]
pub extern "C" fn hand_parent(b: usize) -> i32 {
    static PARENTS: std::sync::OnceLock<Vec<i32>> = std::sync::OnceLock::new();
    PARENTS.get_or_init(|| super::body::ana().links.iter().map(|l| if l.parent == RIGHT_ULNA { UPPER as i32 } else { l.parent as i32 }).collect())
        .get(b).copied().unwrap_or(-1)
}

#[cfg(all(test, feature = "hands"))]
mod first_web {
    use super::*;

    #[test]
    fn shoulder_mass_centres_follow_the_bones() {
        let mut model = plain();
        finish(&mut model, 1.);
        for side in 0..2 {
            let sign = if side == 0 { 1. } else { -1. };
            let collar = &model.links[GIRDLE + side];
            let blade = &model.links[SCAPULA + side];
            let sc_to_ac = sub(blade.rest, collar.rest);
            assert!(len(sub(collar.c, mul(sc_to_ac, 0.5))) < 1e-12);
            // The blade centroid lies behind, below and medial to AC,
            // inside the approximate height and width of the scapula.
            let [x, y, z] = blade.c;
            assert!((-0.10..-0.03).contains(&x));
            assert!((-0.13..-0.03).contains(&y));
            assert!((-0.09..-0.01).contains(&(sign * z)));
        }
    }

    #[test]
    fn girdles_redistribute_neutral_mass_and_do_not_depend_on_grip() {
        let original = plain();
        let torso = &original.links[CHEST];
        let mut weak = plain();
        let mut strong = plain();
        finish(&mut weak, 0.3);
        finish(&mut strong, 1.2);
        let mut mass = 0.;
        let mut moment = [0.; 3];
        let mut inertia = [0.; 3];
        for b in [CHEST, GIRDLE, GIRDLE + 1, SCAPULA, SCAPULA + 1] {
            let link = &weak.links[b];
            let c = add(sub(link.rest, torso.rest), link.c);
            mass += link.m;
            moment = add(moment, mul(c, link.m));
            let d = sub(c, torso.c);
            for k in 0..3 {
                inertia[k] += link.i[k] + link.m * (d[(k+1)%3].powi(2) + d[(k+2)%3].powi(2));
            }
        }
        assert!((mass - torso.m).abs() < 1e-12);
        assert!(len(sub(moment, mul(torso.c, torso.m))) < 1e-12);
        assert!(len(sub(inertia, torso.i)) < 1e-12);
        assert!(weak.tendons[0].peak < strong.tendons[0].peak);
        for i in 2*TENDONS_PER_HAND..weak.tendons.len() {
            assert_eq!(weak.tendons[i].peak, strong.tendons[i].peak);
        }
    }

    #[test]
    fn metacarpals_carry_their_own_knuckles_and_share_tendon_work() {
        let mut sim = crate::d3::step::standing(ana().into(), 1.);
        for n in 0..2 {
            let mut delta = [[0.; 3]; 2];
            for (side, h) in HANDS.iter().enumerate() {
                let (j,b,child) = (h.cup[n],h.ray[n],h.prox[n+2]);
                assert_eq!(sim.model.links[b].parent,h.palm);
                assert_eq!(sim.model.links[child].parent,b);
                let local = |s:&Sim, i| tmv(&s.kin.r[h.palm],sub(s.kin.p[i],s.kin.p[h.palm]));
                sim.q[j] = 0.;
                sim.kin();
                let start = local(&sim,child);
                let fixed = local(&sim,h.prox[1]);
                sim.q[j] = 0.15;
                sim.kin();
                delta[side] = sub(local(&sim,child),start);
                assert!(len(delta[side]) > 0.005);
                assert!(len(sub(local(&sim,h.prox[1]),fixed)) < 1e-10);
                let mut signs = [0;2];
                for t in &sim.model.tendons {
                    let mut arms = [(0,0.);8];
                    let (x,count) = t.at(&sim.q,&mut arms);
                    if let Some(&(_,r)) = arms[..count].iter().find(|(a,_)| *a==j) {
                        let mut q = sim.q;
                        q[j] += 1e-6;
                        assert!(((t.at(&q,&mut arms).0-x)/1e-6-r).abs() < 1e-8);
                        signs[(r>0.) as usize] += 1;
                    }
                }
                assert_eq!(signs,[1,2+n]);
            }
            let [x,y,z] = delta[0];
            assert!(len(sub(delta[1],[x,y,-z])) < 1e-10);
        }
    }

    #[test]
    fn both_wrist_centres_share_excursion_but_carry_separate_mass() {
        for person in &super::super::people::CAST {
            let mut s = crate::d3::step::standing(super::super::people::person(person).into(),1.);
            for h in HANDS {
                let row = h.carpus;
                assert_eq!(s.model.links[row].parent,h.fore);
                assert_eq!(s.model.links[h.palm].parent,row);
                s.q.fill(0.);
                s.qd.fill(0.);
                // Equal, opposite rates leave the hand orientation fixed.
                // Its origin must still translate about the proximal pivot.
                s.qd[6+h.bend]=2.;
                s.qd[6+h.midcarpal]=-2.;
                s.kin();
                assert!(len(s.kin.vel[h.palm].w)<1e-12);
                let ledger = s.mass_motion();
                assert!(ledger[row][0]>0. && ledger[row][22]>0. && ledger[row][23]>0.);
                let span=len(sub(s.kin.p[h.palm],s.kin.p[row]));
                let speed=len([ledger[h.palm][4],ledger[h.palm][5],ledger[h.palm][6]]);
                assert!((speed-2.*span*s.model.dim.len/s.model.dim.time()).abs()<1e-9);
                let mut crossing=0;
                for t in &s.model.tendons {
                    if !t.path.iter().any(|p| p.0==h.bend) { continue; }
                    crossing+=1;
                    for theta in [-0.35,0.,0.45] {
                        let mut q=[0.;NJ];
                        q[h.bend]=theta;
                        q[h.midcarpal]=theta*0.7;
                        let mut arms=[(0,0.);8];
                        let (e,n)=t.at(&q,&mut arms);
                        for j in [h.bend,h.midcarpal] {
                            let r=arms[..n].iter().find(|a|a.0==j).unwrap().1;
                            let mut next=q;
                            next[j]+=1e-6;
                            let de=t.at(&next,&mut [(0,0.);8]).0-e;
                            assert!((de/1e-6-r).abs()<2e-8,"{} {}",t.name,j);
                        }
                        q[h.bend]+=0.1;
                        q[h.midcarpal]-=0.1;
                        assert!((t.at(&q,&mut arms).0-e).abs()<1e-12);
                    }
                }
                assert!(crossing>=16);
            }
        }
    }

    #[test]
    fn thumb_opposition_work_matches_both_moving_attachments() {
        for person in &super::super::people::CAST {
            let mut sim = crate::d3::step::standing(super::super::people::person(person).into(),1.);
            for (side,h) in HANDS.iter().enumerate() {
                let t = sim.model.tendons[side*TENDONS_PER_HAND+OPPONENS].clone();
                let span = t.span.as_ref().unwrap();
                let [j,k] = h.cmc;
                let length = |s: &Sim| len(sub(s.place(h.palm,span.origin),s.place(h.meta,span.insertion)));
                sim.q[j]=0.;
                sim.q[k]=0.;
                sim.kin();
                let rest=length(&sim);
                // Include upstream motion. A force internal to the hand
                // must do no work against rigid motion of the whole hand.
                sim.qd[0]=0.76;
                sim.qd[4]=-1.1;
                sim.qd[6+h.turn]=1.2;
                sim.qd[6+h.bend]=-0.45;
                sim.qd[6+j]=1.45;
                sim.qd[6+k]=-0.83;
                for (flex,spread) in [(0.,0.),(-0.37,0.23),(0.16,-0.2),(0.37,0.31)] {
                    sim.q[j]=flex;
                    sim.q[k]=spread;
                    sim.kin();
                    let mut arms=[(0,0.);8];
                    let (shortened,n)=t.at(&sim.q,&mut arms);
                    assert_eq!((n,arms[0].0,arms[1].0),(2,j,k));
                    assert!((rest-length(&sim)-shortened).abs()<1e-12);
                    let a=sim.place(h.palm,span.origin);
                    let b=sim.place(h.meta,span.insertion);
                    let power=dot(sub(sim.speed_at(h.meta,b),sim.speed_at(h.palm,a)),unit(sub(a,b)));
                    let work:f64=arms[..n].iter().map(|&(axis,r)|r*sim.qd[6+axis]).sum();
                    assert!((power-work).abs()<1e-10);
                    for &(axis,r) in &arms[..n] {
                        let measure=|d| {
                            let mut s=sim.clone();
                            s.q[axis]+=d;
                            s.kin();
                            length(&s)
                        };
                        assert!(((measure(-1e-6)-measure(1e-6))/2e-6-r).abs()<1e-8);
                        if flex==0. {assert!(r>0.004 && r<0.012);}
                    }
                }
            }
        }
    }

    #[test]
    fn hypothenar_force_matches_the_moving_insertions_and_virtual_work() {
        for person in &super::super::people::CAST {
            let mut sim = crate::d3::step::standing(super::super::people::person(person).into(),1.);
            for (side,h) in HANDS.iter().enumerate() {
                let t = sim.model.tendons[(side+1)*TENDONS_PER_HAND-1].clone();
                let span = t.span.as_ref().unwrap();
                let j = h.cup[1];
                let length = |s: &Sim| len(sub(s.place(h.palm,span.origin),s.place(h.ray[1],span.insertion)));
                sim.q[j]=0.;
                sim.kin();
                let rest = length(&sim);
                for angle in [-3_f64,0.,10.,22.] {
                    sim.q[j]=angle.to_radians();
                    sim.kin();
                    let mut arms=[(0,0.);8];
                    let (e,n)=t.at(&sim.q,&mut arms);
                    assert_eq!((n,arms[0].0),(1,j));
                    assert!((length(&sim)+e-rest).abs()<1e-10);
                    let arm=arms[0].1;
                    assert!(arm>0.004 && arm<0.020);
                    let before=length(&sim);
                    sim.q[j]+=1e-6;
                    sim.kin();
                    assert!(((before-length(&sim))/1e-6-arm).abs()<2e-8);
                }
            }
        }
    }

    #[test]
    fn intermetacarpal_restraint_is_passive_and_only_responds_to_relative_motion() {
        let m = ana();
        for h in HANDS {
            let ties = m.ties.iter().filter(|t| h.cup.contains(&t.a)).collect::<Vec<_>>();
            assert_eq!(ties.len(),2);
            let energy = |x: f64, y:f64| {
                let mut q=[0.;NJ];
                q[h.cup[0]]=x;
                q[h.cup[1]]=y;
                ties.iter().map(|t|0.5*t.k*(q[t.b]-t.share*q[t.a]-t.free).max(0.).powi(2)).sum::<f64>()
            };
            assert_eq!(energy(0.1,0.1),0.);
            assert_eq!(energy(0.,0.04),0.);
            assert!(energy(0.,0.15)>0.);
            assert_eq!(energy(0.,0.15),energy(0.15,0.));
            assert!((energy(0.,0.15)-energy(0.1,0.25)).abs()<1e-12);
        }
    }

    #[test]
    fn passive_rest_and_initial_hands_are_inside_the_joint_ranges() {
        for angles in [HOME, EASY] {
            for (n, (q, (lo, hi))) in angles.into_iter().zip(LIMIT).enumerate() {
                assert!((lo..=hi).contains(&q), "Hand axis {n} rests outside its range");
            }
        }
    }

    #[test]
    fn thumb_opposition_follows_the_mirrored_oblique_axis() {
        use crate::d3::step::standing;
        let mut sim = standing(ana().into(), 1.);
        for (i, h) in HANDS.iter().enumerate() {
            for (j, angle) in h.all().into_iter().zip(EASY) {
                sim.q[j] = angle.to_radians();
            }
            let j = h.cmc[0];
            sim.q[j] = 0.35;
            sim.kin();
            let axis = sim.kin.s[j+6].w;
            let base = sim.kin.p[h.meta];
            let end = |s: &Sim| add(s.kin.p[h.tend],
                mv(&s.kin.r[h.tend], [0., -HAND_LENGTH*THUMB_BONES[2], 0.]));
            let tip = end(&sim);
            let derivative = cross(axis, sub(tip, base));
            let long = mv(&sim.kin.r[h.meta], [0.,1.,0.]);
            // The axial component changes sign on reflection, carrying
            // nail orientation through opposition without an extra motor.
            let roll = (CMC_SKEW.to_radians() - sim.q[h.cmc[1]]).sin();
            assert!((dot(axis,long) - if i == 0 { roll } else { -roll }).abs() < 1e-9);
            let shifted = |angle: f64| {
                let mut s = sim.clone();
                s.q[j] += angle;
                s.kin();
                end(&s)
            };
            let numeric = mul(sub(shifted(1e-6), shifted(-1e-6)), 0.5e6);
            assert!(len(sub(derivative,numeric)) < 1e-8);
        }
        let [r,l] = HANDS;
        for (rb,lb) in r.segments().into_iter().zip(l.segments()) {
            let local = |p: usize, b: usize| tmv(&sim.kin.r[p],sub(sim.kin.p[b],sim.kin.p[p]));
            let [x,y,z] = local(r.palm,rb);
            assert!(len(sub([x,y,-z], local(l.palm,lb))) < 1e-9);
        }
    }

    #[test]
    fn bilateral_web_is_slack_at_rest_and_uses_the_energy_gradient() {
        let md = ana();
        let mut q = [0.; NJ];
        let mut right = None;
        for h in HANDS {
            for (j, angle) in h.all().into_iter().zip(EASY) {
                q[j] = angle.to_radians();
            }
            assert_eq!(web(&md, &h, &q).0, 0.);
            let axes = [h.cmc[0], h.cmc[1], h.tmp];
            for (j, angle) in axes.into_iter().zip([-12_f64, 14., -4.]) {
                q[j] = angle.to_radians();
            }
            let (x, grad) = web(&md, &h, &q);
            assert!(x > 0.);
            if let Some(r) = right {
                assert_eq!((x, grad), r);
            }
            right = Some((x, grad));
            for (j, g) in axes.into_iter().zip(grad) {
                let energy = |shift| {
                    let mut p = q;
                    p[j] += shift;
                    0.5 * WEB_K * web(&md, &h, &p).0.powi(2)
                };
                let numeric = (energy(1e-6) - energy(-1e-6)) / 2e-6;
                assert!((numeric - WEB_K * x * g).abs() < 1e-8);
            }
        }
    }
}
