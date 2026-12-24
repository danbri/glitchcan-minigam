//! What a typical adult body can do: joint ranges, the range of the shoulder (reach cone and arm turn), and how deep her parts are in each other.
//! Body 2 takes its limits from here; `human3` measures any body against the same table.
//! Sources. S: Soucie et al. 2011, passive ranges, females 20 to 44 (hip extension 18.1, hip flexion 133.8, knee flexion 141.9 deg),
//! doi 10.1111/j.1365-2516.2010.02399.x. D: average ranges of joint movements, Table 3.5.1, Department of Veterans' Affairs, Australia (seen through a
//! search result only). T: usual clinical values from AAOS, as I know them; I could not open the book (Greene and Heckman 1994). W: Wang et al.
//! 1998, doi 10.1016/s0021-9290(98)00098-0: the turn of the upper arm about its axis has a range of 94 to 157 deg, and it depends strongly on the
//! direction of the arm. The shape between my anchor directions is my choice (*), kept inside those two numbers.
use super::{body::*, math::*, world::*};
use libm::{acos, asin, atan2, cos, exp, sin};
/// Lowest and highest angle (deg) of each hinge. The three shoulder hinges are limited by `shoulder` and have only a wide range here.
pub const RANGE: [(f64, f64, &str); BJ] = [(-25.0, 75.0, "T"), (-32.0, 32.0, "T"), (-35.0, 35.0, "D T"), (-60.0, 175.0, "W *"), (-50.0, 130.0, "W *"), (-130.0, 130.0, "W *"), (0.0, 145.0, "T"), (-85.0, 80.0, "T"), (-65.0, 75.0, "D T"), (-30.0, 20.0, "D T"), (-50.0, 60.0, "*"), (-50.0, 60.0, "*"), (-50.0, 60.0, "*"),
    (-60.0, 175.0, "W *"), (-50.0, 130.0, "W *"), (-130.0, 130.0, "W *"), (0.0, 145.0, "T"), (-20.0, 125.0, "S"), (-28.0, 45.0, "T"), (-45.0, 40.0, "D T"), (-3.0, 142.0, "S"), (-50.0, 30.0, "T *"), (-18.0, 30.0, "D"), (-20.0, 125.0, "S"), (-28.0, 45.0, "T"), (-45.0, 40.0, "D T"), (-3.0, 142.0, "S"), (-50.0, 30.0, "T *"), (-18.0, 30.0, "D"), (-45.0, 55.0, "T"), (-65.0, 65.0, "T")];
const D: f64 = 57.29577951308232;
/// Direction of the upper arm in the chest frame of a right arm (x forward, y up, z out). The left arm is the mirror image with the same angles.
pub fn arm_dir(f: f64, a: f64) -> V3 { [cos(a) * sin(f), -cos(a) * cos(f), sin(a)] }
/// Middle of the reach cone, and its edge: arm directions that a person can just reach.
const MID: (f64, f64) = (50.0, 30.0);
const EDGE: [V3; 9] = [[0.17, 0.95, 0.25], [-0.15, 0.62, 0.77], [-0.45, 0.05, 0.89], [-0.62, -0.62, 0.35], [-0.45, -0.88, -0.05], [0.0, -0.98, -0.21], [0.52, -0.60, -0.61], [0.71, 0.0, -0.70], [0.65, 0.65, -0.39]];
/// Arm direction (flexion, abduction) and the turn there: greatest out, greatest in (deg).
const TURN: [(f64, f64, f64, f64); 11] = [(0.0, 5.0, -65.0, 75.0), (0.0, 45.0, -78.0, 72.0), (0.0, 88.0, -88.0, 65.0), (45.0, 0.0, -58.0, 75.0), (90.0, 0.0, -45.0, 70.0), (90.0, -35.0, -36.0, 60.0), (90.0, 45.0, -65.0, 65.0), (120.0, 25.0, -55.0, 55.0), (165.0, 0.0, -46.0, 49.0), (-45.0, 10.0, -45.0, 78.0), (0.0, 120.0, -88.0, 40.0)];
#[derive(Clone, Debug)] pub struct Shoulder { mid: V3, e1: V3, e2: V3, edge: Vec<(f64, f64)>, turn: Vec<(V3, f64, f64)> }
fn swing(a: V3, b: V3) -> M3 { let v = cross(a, b); let c = dot(a, b); let k = 1.0 / (1.0 + c).max(1e-6); let mut m = [[0.0; 3]; 3]; let s = [[0.0, -v[2], v[1]], [v[2], 0.0, -v[0]], [-v[1], v[0], 0.0]]; for i in 0..3 { for j in 0..3 { m[i][j] = (i == j) as u8 as f64 + s[i][j] + k * (v[i] * v[j] - (i == j) as u8 as f64 * dot(v, v)); } } m }
fn wrap(x: f64) -> f64 { let p = std::f64::consts::PI; let mut x = x; while x > p { x -= 2.0 * p; } while x < -p { x += 2.0 * p; } x }
impl Shoulder {
    /// Lower the upper edge of the reach by `cut` (rad), all of it where the arm points up and nothing where it points down. For age (people.rs).
    pub fn lower(&mut self, cut: f64) { let (e1, m) = (self.e1, self.mid); for e in &mut self.edge { let d = add(mul(m, cos(e.1)), mul(add(mul(e1, cos(e.0)), mul(self.e2, sin(e.0))), sin(e.1))); e.1 -= cut * d[1].clamp(0.0, 1.0).sqrt(); } }
}
impl Default for Shoulder { fn default() -> Self { Shoulder::new() } }
impl Shoulder {
    pub fn new() -> Shoulder { let mid = arm_dir(MID.0 / D, MID.1 / D); let e1 = unit(sub([0.0, 1.0, 0.0], mul(mid, mid[1]))); let e2 = cross(mid, e1); let mut s = Shoulder { mid, e1, e2, edge: vec![], turn: vec![] };
        s.edge = EDGE.iter().map(|d| s.polar(unit(*d))).collect(); s.edge.sort_by(|a, b| a.0.total_cmp(&b.0));
        s.turn = TURN.iter().map(|t| { let (f, a) = (t.0 / D, t.1 / D); let z = s.twist(f, a, 0.0); (arm_dir(f, a), z + t.2 / D, z + t.3 / D) }).collect(); s }
    fn polar(&self, d: V3) -> (f64, f64) { (atan2(dot(d, self.e2), dot(d, self.e1)), acos(dot(d, self.mid).clamp(-1.0, 1.0))) }
    /// Turn of the arm about its own axis, against the shortest swing from the middle of the cone. This has no gimbal lock inside the reach.
    fn twist(&self, f: f64, a: f64, r: f64) -> f64 { let m = turn(&turn(&turn(&EYE, 2, f), 0, -a), 1, r); let d = [-m[0][1], -m[1][1], -m[2][1]]; let w = swing(self.mid, d); let e = mv(&w, self.e1); let x = [m[0][0], m[1][0], m[2][0]]; let up = mul(d, -1.0); atan2(dot(cross(e, x), up), dot(e, x)) }
    /// How far (rad) the pose is past the edge of the cone, past the turn out, and past the turn in. Negative is inside.
    pub fn past(&self, q: [f64; 3]) -> [f64; 3] {
        let d = arm_dir(q[0], q[1]); let (z, r) = self.polar(d); let n = self.edge.len(); let i = self.edge.iter().position(|e| e.0 > z).unwrap_or(0); let (p, q1) = (self.edge[(i + n - 1) % n], self.edge[i]); let w = 2.0 * std::f64::consts::PI; let u = ((z - p.0).rem_euclid(w) / (q1.0 - p.0).rem_euclid(w)).clamp(0.0, 1.0); let edge = p.1 + u * (q1.1 - p.1);
        let (mut s, mut lo, mut hi) = (1e-12, 0.0, 0.0); let base = self.turn[0].1; for t in &self.turn { let k = exp((dot(d, t.0) - 1.0) / 0.10); s += k; lo += k * wrap(t.1 - base); hi += k * (wrap(t.1 - base) + t.2 - t.1); } let (lo, hi) = (lo / s, hi / s); let t = wrap(self.twist(q[0], q[1], q[2]) - base - 0.5 * (lo + hi)); let h = 0.5 * (hi - lo);
        [r - edge, -h - t, t - h] }
}
/// Parts for the overlap measure: name, body, ends, radius.
pub const PARTS: [(&str, usize, V3, V3, f64); 18] = [("right upper arm", UPPER, [-0.006, -0.16, 0.025], [-0.012, -0.2785, 0.041], 0.040), ("right forearm", FORE, [0.0, -0.03, 0.0], [0.003, -0.216, 0.008], 0.031), ("right hand", PALM, [-0.008, -0.03, 0.004], [-0.010, -0.074, 0.004], 0.016), ("right hand", FINGER, [0.0, 0.0, 0.0], [0.0, -0.065, -0.01], 0.0085), ("right hand", FINGER2, [0.0, 0.0, 0.0], [0.0, -0.065, -0.01], 0.0085),
    ("left upper arm", LUPPER, [-0.006, -0.16, -0.025], [-0.012, -0.2785, -0.041], 0.040), ("left forearm", LUPPER + 1, [0.0, -0.03, 0.0], [0.003, -0.216, -0.008], 0.031), ("left hand", LUPPER + 1, [-0.005, -0.265, -0.010], [-0.005, -0.385, -0.004], 0.016),
    ("trunk", CHEST, [0.0, 0.03, -0.06], [0.0, 0.03, 0.06], 0.105), ("trunk", CHEST, [0.01, 0.25, -0.09], [0.01, 0.25, 0.09], 0.10), ("trunk", PELVIS, [0.0, 0.02, -0.07], [0.0, 0.02, 0.07], 0.11), ("head", HEAD, [0.005, 0.09, 0.0], [0.015, 0.16, 0.0], 0.09),
    ("right thigh", 10, [0.0, -0.10, 0.0], [-0.00554, -0.45278, 0.0], 0.066), ("right shank", 11, [0.0, -0.03, 0.0], [0.00554, -0.36, 0.0], 0.048), ("right foot", RFOOT, [-0.02, -0.045, 0.0], [0.12, -0.055, 0.0], 0.03), ("left thigh", 13, [0.0, -0.10, 0.0], [-0.00554, -0.45278, 0.0], 0.066), ("left shank", 14, [0.0, -0.03, 0.0], [0.00554, -0.36, 0.0], 0.048), ("left foot", LFOOT, [-0.02, -0.045, 0.0], [0.12, -0.055, 0.0], 0.03)];
/// Pairs that can meet, with the overlap that they already have at rest (soft tissue), as a gap in m, zero or negative.
pub fn pairs(parts: &[Cap], links: &[Link]) -> Vec<(usize, usize, f64)> { let mut v = vec![]; for i in 0..parts.len() { for j in i + 1..parts.len() { let (a, b) = (PARTS[i].0, PARTS[j].0); let kind = |n: &str| if n.contains("upper") { 1 } else if n.contains("fore") { 2 } else if n.contains("hand") { 3 } else if n == "trunk" { 4 } else if n == "head" { 5 } else if n.contains("thigh") { 6 } else if n.contains("shank") { 7 } else { 8 }; let same = a.starts_with("right") == b.starts_with("right") && (a.starts_with("right") || a.starts_with("left")); let (x, y) = (kind(a), kind(b));
        let skip = a == b || same && x <= 3 && y <= 3 && !(x == 1 && y == 3) || x == 4 && y == 5 || x == 4 && y == 6 || same && x >= 6 && y >= 6 && !(x == 6 && y == 8); if !skip { let at = |c: &Cap| (add(links[c.body].rest, c.a), add(links[c.body].rest, c.b)); let (p, q) = (at(&parts[i]), at(&parts[j])); let (x, y) = seg_seg(p.0, p.1, q.0, q.1); v.push((i, j, (len(sub(x, y)) - parts[i].r - parts[j].r - 0.004).min(0.0))); } } } v }
/// Deepest overlap now (m, positive) and the pair.
pub fn inside(s: &Sim) -> (f64, usize) { let m = &s.model; let mut w = (0.0, 0); let e: Vec<_> = m.parts.iter().map(|c| (s.place(c.body, c.a), s.place(c.body, c.b))).collect(); for (n, (i, j, z)) in m.own.iter().enumerate() { let (x, y) = seg_seg(e[*i].0, e[*i].1, e[*j].0, e[*j].1); let g = z - (len(sub(x, y)) - m.parts[*i].r - m.parts[*j].r); if g > w.0 { w = (g, n); } } w }
/// Range of joint j now: a neighbour near its limit makes it smaller.
pub fn range(m: &Model, q: &[f64; NJ], j: usize) -> (f64, f64) { let [lo, hi] = m.pairs[j].lim; let mut k = 1.0; for (a, b, s) in &m.couple { if *a == j { let l = m.pairs[*b].lim; let x = (q[*b] / if q[*b] < 0.0 { l[0] } else { l[1] }).min(1.0); k *= 1.0 - s * x * x; } }
    // Body version FLESH: the muscles at the back of the thigh stop the hip earlier when the knee is straight.
    let hi = if m.flesh() && (j == RLEG || j == LLEG) { hi.min((STRAIGHT + 0.5 * (q[j + 3] * D).max(0.0)) / D) } else { hi }; (lo * k, hi * k) }
/// Hip flexion (deg) at a straight knee; it grows by half a degree for each degree of the knee. The coupling: Riener and Edrich 1999, doi 10.1016/s0021-9290(99)00009-3. The two numbers are my choice, near
/// the ranges of women in Youdas and others 2005, doi 10.2519/jospt.2005.35.4.246, as I remember its table (I could read only the abstract).
const STRAIGHT: f64 = 78.0;
/// The joints that change the range of joint j.
pub fn neighbours(m: &Model, j: usize) -> impl Iterator<Item = usize> + '_ { m.couple.iter().filter(move |c| c.0 == j).map(|c| c.1).chain((m.flesh() && (j == RLEG || j == LLEG)).then_some(j + 3)) }
/// Flesh between skin and bone (m) of each link: my choice, thickest at the seat and the thighs.
pub fn flesh(b: usize) -> f64 { match b { PELVIS => 0.045, CHEST => 0.018, HEAD => 0.006, UPPER | LUPPER => 0.012, RTHIGH | 13 => 0.030, 11 | 14 => 0.010, RFOOT | LFOOT => 0.006, _ => 0.008 } }
/// Force (N) and stiffness (N/m) of flesh of thickness `h` pressed in by `x` (m): nearly straight at first, then hard; flat at 1.1 h. Straight above 300 N, and 1,004 N at 26 mm for the seat: Laing and Robinovitch 2010,
/// doi 10.1016/j.jbiomech.2010.03.025 (women who fell on the hip from 5 cm). The hard end is my choice.
pub fn press(x: f64, h: f64) -> (f64, f64) { const K: f64 = 3.57e4; let u = (x / (1.1 * h)).clamp(0.0, FLAT); let p = u * u * u * u; let e = 1.0 - p; (K * 1.1 * h * u / e, K * (1.0 + 3.0 * p) / (e * e)) }
/// Beyond this share of 1.1 h the flesh is flat and the stiffness stays the same.
pub const FLAT: f64 = 0.97;
/// Direction to flexion and abduction.
pub fn abduct(d: V3) -> (f64, f64) { (atan2(d[0], -d[1]), asin(d[2].clamp(-1.0, 1.0))) }
