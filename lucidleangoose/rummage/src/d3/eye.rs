//! Crude sight: two small images from one point between her eyes, a wide one and a narrow one. A ray meets the real collision shapes,
//! so her arm, her hand and the bin wall hide what is behind them. A pixel holds brightness and redness with noise, and no distance.
//! The eyes turn in the head toward the place where she believes the core is, inside the range of real eyes. So the gaze follows her
//! belief, not the truth. The neck pairs turn the head.
use super::{body::*, math::*, world::*}; use crate::sim::Rng; use libm::{cos, sin, sqrt};
/// Wide field and narrow field: columns, rows, half width (rad).
pub const FIELDS: [(usize, usize, f64); 2] = [(8, 6, 0.80), (16, 12, 0.27)];
pub const WIDE: usize = 48; pub const SUBRAY: usize = 4; pub const NPIX: usize = WIDE + 192; pub const NIMG: usize = 2 * NPIX;
/// Directions of the rays in the eye frame (x along the gaze, z to her right), four for each pixel.
pub fn rays() -> Vec<V3> { let mut v = vec![]; for (w, h, half) in FIELDS { for y in 0..h { for x in 0..w { for q in 0..SUBRAY { let (sx, sy) = ((q % 2) as f64 * 0.5 + 0.25, (q / 2) as f64 * 0.5 + 0.25); let a = libm::tan(half) * ((x as f64 + sx) / w as f64 * 2.0 - 1.0); let b = libm::tan(half) * h as f64 / w as f64 * (1.0 - (y as f64 + sy) / h as f64 * 2.0); v.push(unit([1.0, b, a])); } } } } v }
/// Where the eyes were for one image: their place, the turn of the eye frame, and the point that she looks at.
#[derive(Clone, Copy, Debug)] pub struct Gaze { pub o: V3, pub r: M3, pub at: V3 }
/// Turn the eyes toward a point. The eyes turn 38 degrees to each side, 25 up and 55 down in the head at most.
pub fn gaze(s: &Sim, to: V3) -> Gaze { let o = s.place(HEAD, EYES); let d = sub(to, o); let l = len(d); let e = tmv(&s.kin.r[HEAD], d); let yaw = libm::atan2(e[2], e[0].max(1e-6)).clamp(-0.66, 0.66); let down = libm::atan2(-e[1], sqrt(e[0] * e[0] + e[2] * e[2])).clamp(-0.44, 0.96);
    let f = [cos(down) * cos(yaw), -sin(down), cos(down) * sin(yaw)]; let side = [-sin(yaw), 0.0, cos(yaw)]; let up = cross(side, f); let h = &s.kin.r[HEAD]; let (f, up, side) = (mv(h, f), mv(h, up), mv(h, side)); Gaze { o, r: [[f[0], up[0], side[0]], [f[1], up[1], side[1]], [f[2], up[2], side[2]]], at: add(o, mul(f, l)) } }
fn capsule(o: V3, d: V3, a: V3, b: V3, r: f64) -> Option<(f64, V3)> {
    let ba = sub(b, a); let oa = sub(o, a); let bb = dot(ba, ba); let (bd, bo) = (dot(ba, d), dot(ba, oa));
    if bb > 1e-10 { let k = bb - bd * bd; let c1 = bb * dot(d, oa) - bo * bd; let c = bb * dot(oa, oa) - bo * bo - r * r * bb; let h = c1 * c1 - k * c; if h < 0.0 { return None; } if k > 1e-12 { let t = (-c1 - sqrt(h)) / k; let y = bo + t * bd; if y > 0.0 && y < bb { if t < 0.0 { return None; } let p = add(oa, mul(d, t)); return Some((t, mul(sub(p, mul(ba, y / bb)), 1.0 / r))); } } }
    let mut best: Option<(f64, V3)> = None; for c in [a, b] { let oc = sub(o, c); let m = dot(d, oc); let h = m * m - dot(oc, oc) + r * r; if h > 0.0 { let t = -m - sqrt(h); if t > 0.0 && best.map_or(true, |b| t < b.0) { best = Some((t, mul(add(oc, mul(d, t)), 1.0 / r))); } } } best
}
/// The shapes that light can meet, for one image. `own`: also her trunk, which the wide field sees when she looks down.
struct Scene<'a> { s: &'a Sim, caps: Vec<(V3, V3, f64, V3)>, lo: V3, hi: V3, o: V3 }
impl Scene<'_> {
    fn new(s: &Sim, o: V3, own: bool) -> Scene<'_> { let mut caps: Vec<(V3, V3, f64, V3)> = Vec::with_capacity(32);
        for c in &s.model.caps { if c.body == HEAD || (c.body == PELVIS || c.body == CHEST) && !own { continue; } let col = match c.zone { 0..=6 => [0.80, 0.58, 0.47], 7 | 8 => [0.70, 0.42, 0.20], _ => [0.35, 0.25, 0.16] }; caps.push((s.place(c.body, c.a), s.place(c.body, c.b), c.r, col)); }
        for (n, b) in s.objs.iter().enumerate() { for (k, c) in b.caps.iter().enumerate() { let col = if n == 0 { if k == 0 { [0.88, 0.80, 0.58] } else { [0.72, 0.16, 0.12] } } else { b.colour }; caps.push((b.place(c.0), b.place(c.1), c.2, col)); } }
        let c = &s.case; Scene { s, caps, lo: [c.near - WALL, c.rim - c.depth - WALL, c.side - c.span / 2.0 - WALL], hi: [c.near + c.width + WALL, c.rim + WALL, c.side + c.span / 2.0 + WALL], o } }
    fn slab(&self, d: V3, lo: V3, hi: V3) -> Option<(f64, V3)> { let o = self.o; let (mut t0, mut t1, mut ax) = (0.0f64, 1e9f64, 9); for a in 0..3 { let i = 1.0 / d[a]; let (mut p, mut q) = ((lo[a] - o[a]) * i, (hi[a] - o[a]) * i); if p > q { std::mem::swap(&mut p, &mut q); } if p > t0 { t0 = p; ax = a; } t1 = t1.min(q); if t0 > t1 { return None; } } if ax == 9 { return None; } let mut n = [0.0; 3]; n[ax] = -d[ax].signum(); Some((t0, n)) }
    /// Colour of one ray. Only the capsules of `list` are tried.
    #[inline] fn ray(&self, d: V3, list: impl Iterator<Item = usize>) -> V3 { let o = self.o; let mut hit = (1e9, [0.0, 1.0, 0.0], [0.50, 0.55, 0.60]);
        if d[1] < -1e-6 { hit = (-o[1] / d[1], [0.0, 1.0, 0.0], [0.42, 0.40, 0.37]); }
        if self.slab(d, self.lo, self.hi).is_some() { for w in &self.s.walls { if let Some((t, m)) = self.slab(d, sub(w.lo, [WALL; 3]), add(w.hi, [WALL; 3])) { if t < hit.0 { hit = (t, m, [0.16, 0.30, 0.27]); } } } }
        for n in list { let c = &self.caps[n]; if let Some((t, m)) = capsule(o, d, c.0, c.1, c.2) { if t < hit.0 { hit = (t, m, c.3); } } }
        mul(hit.2, 1.0 / SUBRAY as f64 * (0.6 + 0.4 * hit.1[1] + 0.12 * hit.1[0]) * self.s.case.light) }
}
/// Colour of each ray, before noise.
pub fn look(s: &Sim, g: &Gaze, rays: &[V3], out: &mut [V3]) { let z = Scene::new(s, g.o, false); out.fill([0.0; 3]); for (n, d) in rays.iter().enumerate() { let q = n / SUBRAY; out[q] = add(out[q], z.ray(mv(&g.r, *d), 0..z.caps.len())); } }
/// What the nerve carries: brightness and redness, with noise.
pub fn nerve(col: &[V3], rng: &mut Rng, out: &mut [f32]) { for (n, c) in col.iter().enumerate() { let l = 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]; out[2 * n] = (3.0 * (l - 0.33) + 0.1 * rng.normal()) as f32; out[2 * n + 1] = (4.0 * (c[0] - c[1]) - 0.4 + 0.1 * rng.normal()) as f32; } }

// ---------------------------------------------------------------------------------------------------------------------------------------
// The human-like retina: one image for the entire field, 200 degrees wide, 60 up and 75 down, on rings that grow with the distance from the
// gaze. A pixel is 0.2 to 0.4 degrees at the centre, 1.6 at 6 degrees and 13 at 50. It works for any body: the head comes from the model.
// Record: docs/people-body/ana-eyes.md
/// Rings from the centre of gaze outward, and sectors. A pixel carries brightness, redness and "pop".
pub const RINGS: usize = 20; pub const SECT: usize = 24; pub const NRET: usize = RINGS * SECT; pub const CHAN: usize = 3; pub const NSEEN: usize = NRET * CHAN;
/// Patches for attention: 4 rings by 3 sectors, 12 pixels.
pub const PR: usize = 4; pub const PS: usize = 3; pub const NPATCH: usize = (RINGS / PR) * (SECT / PS); pub const PPIX: usize = PR * PS;
/// Where a patch looks: the point where its middle ray meets the plane of the believed core (x, z, against the belief), is there such a point, how far
/// from the gaze, which side (cos, sin), how far down.
pub const NGEO: usize = 7; pub const NFOV: usize = NSEEN + NPATCH * NGEO;
const E0: f64 = 0.0061; const E1: f64 = 1.7453;
pub fn edge(k: usize) -> f64 { E0 * libm::pow(E1 / E0, k as f64 / RINGS as f64) }
/// Half width of the field in a direction (0 = to her right, a quarter turn = up).
pub fn field(a: f64) -> f64 { let (c, s) = (cos(a) / 1.7453, sin(a) / if sin(a) > 0.0 { 1.0472 } else { 1.3090 }); 1.0 / sqrt(c * c + s * s) }
fn at(e: f64, a: f64) -> V3 { [cos(e), sin(e) * sin(a), sin(e) * cos(a)] }
pub struct Retina { pub rays: Vec<V3>, pub live: Vec<bool>, pub mid: Vec<V3>, pub ecc: Vec<f64>, pub patch: Vec<Vec<usize>>, pub axis: Vec<V3>, cone: Vec<(f64, f64)>, pub place: Vec<[f64; 3]>, around: Vec<Vec<usize>> }
pub fn retina() -> &'static Retina { static R: std::sync::OnceLock<Retina> = std::sync::OnceLock::new(); R.get_or_init(|| {
    let turn = std::f64::consts::TAU / SECT as f64; let mut z = Retina { rays: vec![], live: vec![], mid: vec![], ecc: vec![], patch: vec![], axis: vec![], cone: vec![], place: vec![], around: vec![] };
    for k in 0..RINGS { let (a, b) = (if k == 0 { 0.0 } else { edge(k) }, edge(k + 1)); for s in 0..SECT { let m = (s as f64 + 0.5) * turn; for q in 0..SUBRAY { z.rays.push(at(a + (b - a) * ((q / 2) as f64 * 0.5 + 0.25), (s as f64 + (q % 2) as f64 * 0.5 + 0.25) * turn)); } let e = 0.5 * (a + b); z.live.push(e < field(m)); z.mid.push(at(e, m)); z.ecc.push(e); } }
    for b in 0..RINGS / PR { for c in 0..SECT / PS { let v: Vec<usize> = (0..PPIX).map(|i| (b * PR + i / PS) * SECT + c * PS + i % PS).collect(); let m = (c as f64 + 0.5) * PS as f64 * turn; let e = 0.5 * (if b == 0 { 0.0 } else { edge(b * PR) } + edge((b + 1) * PR)); let x = at(e, m); let h = v.iter().flat_map(|n| &z.rays[4 * n..4 * n + 4]).map(|d| libm::acos(dot(*d, x).clamp(-1.0, 1.0))).fold(0.0, f64::max) + 0.002; z.axis.push(x); z.cone.push((cos(h), sin(h))); z.patch.push(v); z.place.push([(libm::log(e / E0) / libm::log(E1 / E0)) * 2.0 - 1.0, cos(m), sin(m)]); } }
    for k in 0..RINGS as i32 { for s in 0..SECT as i32 { let mut v = vec![]; for a in -2i32..=2 { for b in -2i32..=2 { let r = k + a; if a.abs().max(b.abs()) == 2 && r >= 0 && r < RINGS as i32 { let n = r as usize * SECT + (s + b).rem_euclid(SECT as i32) as usize; if z.live[n] { v.push(n); } } } } z.around.push(v); } } z }) }
/// The whole field, before noise. A blind pixel stays black.
pub fn look_wide(s: &Sim, g: &Gaze, out: &mut [V3]) { let e = retina(); let z = Scene::new(s, g.o, true); out.fill([0.0; 3]); let mut list: Vec<usize> = Vec::with_capacity(32);
    // A ball round each capsule: its direction, and the sine and cosine of its half angle.
    let ball: Vec<(V3, f64, f64, bool)> = z.caps.iter().map(|c| { let m = sub(mul(add(c.0, c.1), 0.5), g.o); let r = 0.5 * len(sub(c.0, c.1)) + c.2; let l = len(m); let q = (r / l.max(1e-9)).min(1.0); (tmv(&g.r, mul(m, 1.0 / l.max(1e-9))), sqrt(1.0 - q * q), q, l <= r) }).collect();
    for (p, px) in e.patch.iter().enumerate() { let (ch, sh) = e.cone[p]; list.clear(); for (n, b) in ball.iter().enumerate() { if b.3 || ch < 0.0 || b.1 * ch - b.2 * sh < dot(b.0, e.axis[p]) { list.push(n); } }
        for &n in px { if e.live[n] { for d in &e.rays[SUBRAY * n..SUBRAY * (n + 1)] { out[n] = add(out[n], z.ray(mv(&g.r, *d), list.iter().copied())); } } } } }
/// What the nerve of this retina carries. Pop: how much redder a pixel is than the ring of pixels two steps away (red against green, centre against
/// surround). It is worked out from the noisy signal and knows no objects.
pub fn nerve_wide(col: &[V3], rng: &mut Rng, out: &mut [f32]) { let e = retina(); out.fill(0.0);
    for (n, c) in col.iter().enumerate() { let (a, b) = (rng.normal(), rng.normal()); if e.live[n] { let l = 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]; out[CHAN * n] = (3.0 * (l - 0.33) + 0.1 * a) as f32; out[CHAN * n + 1] = (4.0 * (c[0] - c[1]) - 0.4 + 0.1 * b) as f32; } }
    let mut red = [0f32; NRET]; for n in 0..NRET { if e.live[n] { red[n] = 0.25 * (out[CHAN * n + 1] + 0.4) / (out[CHAN * n] / 3.0 + 0.33).max(0.30); } } // against its brightness, so skin is weak and blood is strong
    for n in 0..NRET { if e.live[n] { let v = &e.around[n]; out[CHAN * n + 2] = (red[n] - v.iter().map(|i| red[*i]).sum::<f32>() / v.len() as f32 - 0.25).clamp(0.0, 3.0); } } }
/// The eyes in the head, and what they turn to. They turn at up to 500 degrees each second, inside the range of real eyes. By default they turn to the
/// goal (where she believes the core is, moved by the policy). A strong red pop pulls them for 0.3 s; then this place has no pull for 4 s. She knows
/// where her own arms are, so their colour does not pull.
/// The policy can hold the reflex back (`calm`, 0 to 1).
#[derive(Clone, Debug)] pub struct Eyes { pub yaw: f64, pub down: f64, pub to: V3, pub red: f64, pub calm: f64, held: f64, tags: [(V3, f64); 4] }
pub const PULL: f64 = 0.15;
impl Eyes {
    pub fn new(h: &M3, d: V3) -> Eyes { let mut e = Eyes { yaw: 0.0, down: 0.5, to: d, red: 0.0, calm: 0.0, held: 0.0, tags: [([0.0, 1.0, 0.0], 0.0); 4] }; e.turn(h, 10.0); e }
    pub fn frame(&self, h: &M3) -> M3 { let (y, d) = (self.yaw, self.down); let f = [cos(d) * cos(y), -sin(d), cos(d) * sin(y)]; let side = [-sin(y), 0.0, cos(y)]; let (f, up, side) = (mv(h, f), mv(h, cross(side, f)), mv(h, side)); [[f[0], up[0], side[0]], [f[1], up[1], side[1]], [f[2], up[2], side[2]]] }
    /// Turn toward the target for `dt`. The target is a direction in the room, so the eyes stay on it while the head moves.
    pub fn turn(&mut self, h: &M3, dt: f64) { let e = tmv(h, self.to); let y = libm::atan2(e[2], e[0].max(1e-6)).clamp(-0.66, 0.66) - self.yaw; let d = libm::atan2(-e[1], sqrt(e[0] * e[0] + e[2] * e[2])).clamp(-0.44, 0.96) - self.down; let l = sqrt(y * y + d * d); let k = if l > 8.73 * dt { 8.73 * dt / l } else { 1.0 }; self.yaw += k * y; self.down += k * d; }
    /// Choose the target when an image arrives. `img` was taken with the eye frame `r`; `goal` is a direction in the room; `dt` is the time since the last image.
    /// `own`: directions of her own arms with the cosine of their half width.
    pub fn choose(&mut self, img: &[f32], r: &M3, goal: V3, calm: f64, dt: f64, own: &[(V3, f64)]) { self.calm = calm; for t in self.tags.iter_mut() { t.1 -= dt; }
        if self.held > 0.0 { self.held -= dt; if self.held > 1e-9 { return; } self.tags.rotate_right(1); self.tags[0] = (self.to, 4.0); self.red = 0.0; }
        let e = retina(); let (mut best, mut to) = (PULL, None); let near = |d: V3, x: V3, c: f64| dot(d, x) > c;
        for n in 0..NRET { let p = img[CHAN * n + 2] as f64 * (1.0 - calm); if p > best { let d = mv(r, e.mid[n]); // not where she looks already, and not where she looked just now
            if near(d, goal, 0.9962) || self.tags.iter().any(|t| t.1 > 0.0 && near(d, t.0, 0.985)) || own.iter().any(|w| near(d, w.0, w.1 - 0.35 * e.ecc[n] * (1.0 - w.1 * w.1).sqrt())) { continue; } best = p; to = Some(d); } }
        if let Some(d) = to { self.to = d; self.red = best; self.held = 0.3; } else { self.to = goal; } }
}
