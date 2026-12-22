//! Three-vectors, rotations and spatial (motion / force) vectors.
use libm::{cos, sin, sqrt};
pub type V3 = [f64; 3];
pub type M3 = [[f64; 3]; 3]; // rows
#[inline(always)] pub fn add(a: V3, b: V3) -> V3 { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
#[inline(always)] pub fn sub(a: V3, b: V3) -> V3 { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
#[inline(always)] pub fn mul(a: V3, s: f64) -> V3 { [a[0] * s, a[1] * s, a[2] * s] }
#[inline(always)] pub fn dot(a: V3, b: V3) -> f64 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
#[inline(always)] pub fn cross(a: V3, b: V3) -> V3 { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
#[inline(always)] pub fn len(a: V3) -> f64 { sqrt(dot(a, a)) }
pub fn unit(a: V3) -> V3 { let l = len(a); if l > 1e-12 { mul(a, 1.0 / l) } else { [0.0, 1.0, 0.0] } }
#[inline(always)] pub fn mv(m: &M3, v: V3) -> V3 { [dot(m[0], v), dot(m[1], v), dot(m[2], v)] }
#[inline(always)] pub fn tmv(m: &M3, v: V3) -> V3 { add(add(mul(m[0], v[0]), mul(m[1], v[1])), mul(m[2], v[2])) }
pub const EYE: M3 = [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]];
/// R after a turn `q` about its own axis `k` (0 x, 1 y, 2 z).
#[inline(always)] pub fn turn(r: &M3, k: usize, q: f64) -> M3 {
    let (s, c) = (sin(q), cos(q)); let (i, j) = ((k + 1) % 3, (k + 2) % 3); let mut o = *r;
    for n in 0..3 { o[n][i] = c * r[n][i] + s * r[n][j]; o[n][j] = c * r[n][j] - s * r[n][i]; } o
}
pub type Quat = [f64; 4]; // w x y z
pub fn qmat(q: Quat) -> M3 { let [w, x, y, z] = q; [[1.0 - 2.0 * (y * y + z * z), 2.0 * (x * y - w * z), 2.0 * (x * z + w * y)], [2.0 * (x * y + w * z), 1.0 - 2.0 * (x * x + z * z), 2.0 * (y * z - w * x)], [2.0 * (x * z - w * y), 2.0 * (y * z + w * x), 1.0 - 2.0 * (x * x + y * y)]] }
/// Turn by the world rotation vector `d`.
pub fn qturn(q: Quat, d: V3) -> Quat {
    let a = len(d); let (s, w) = if a > 1e-9 { (sin(a / 2.0) / a, cos(a / 2.0)) } else { (0.5, 1.0) }; let [x, y, z] = mul(d, s);
    let [a, b, c, e] = q; let r = [w * a - x * b - y * c - z * e, w * b + x * a + y * e - z * c, w * c - x * e + y * a + z * b, w * e + x * c - y * b + z * a];
    let l = 1.0 / sqrt(r.iter().map(|x| x * x).sum::<f64>()); [r[0] * l, r[1] * l, r[2] * l, r[3] * l]
}
/// Motion vector: angular velocity, and the velocity of the body point that is now at the reference point O.
#[derive(Clone, Copy, Default, Debug)] pub struct Sv { pub w: V3, pub v: V3 }
impl Sv {
    #[inline(always)] pub fn plus(self, o: Sv, s: f64) -> Sv { Sv { w: add(self.w, mul(o.w, s)), v: add(self.v, mul(o.v, s)) } }
    /// Rate of change of a motion vector that moves with velocity `self`.
    #[inline(always)] pub fn carry(self, s: Sv) -> Sv { Sv { w: cross(self.w, s.w), v: add(cross(self.w, s.v), cross(self.v, s.w)) } }
    /// Velocity of the body point at `r` from O.
    #[inline(always)] pub fn at(self, r: V3) -> V3 { add(self.v, cross(self.w, r)) }
    /// Power with the force vector (moment about O, force).
    #[inline(always)] pub fn dot(self, f: Sf) -> f64 { dot(self.w, f.n) + dot(self.v, f.f) }
}
#[derive(Clone, Copy, Default, Debug)] pub struct Sf { pub n: V3, pub f: V3 }
/// Mass, first moment and inertia about O in world axes (xx xy xz yy yz zz).
#[derive(Clone, Copy, Default, Debug)] pub struct Mass { pub m: f64, pub c: V3, pub i: [f64; 6] }
impl Mass {
    pub fn add(&mut self, o: &Mass) { self.m += o.m; for k in 0..3 { self.c[k] += o.c[k]; } for k in 0..6 { self.i[k] += o.i[k]; } }
    #[inline(always)] pub fn on(&self, s: Sv) -> Sf { let i = &self.i; let w = s.w;
        Sf { n: add([i[0] * w[0] + i[1] * w[1] + i[2] * w[2], i[1] * w[0] + i[3] * w[1] + i[4] * w[2], i[2] * w[0] + i[4] * w[1] + i[5] * w[2]], cross(self.c, s.v)), f: add(mul(s.v, self.m), cross(w, self.c)) } }
}
