//! The eye of the push page: two fields of 12 by 9 with the gaze fixed in the head. The bin practice now uses eyes that turn (rummage/src/d3/eye.rs).
//! Crude sight: two small images from one point between her eyes, a wide one and a narrow one. A ray meets the real collision shapes,
//! so her arm, her hand and the bin wall hide what is behind them. A pixel holds brightness and redness with noise, and no distance.
//! The gaze is fixed in the head (46 degrees down); the neck pairs turn the head.
use rummage::{d3::{body::*, math::*, world::*}, sim::Rng}; mod libm { pub fn cos(x: f64) -> f64 { x.cos() } pub fn sin(x: f64) -> f64 { x.sin() } pub fn tan(x: f64) -> f64 { x.tan() } pub fn sqrt(x: f64) -> f64 { x.sqrt() } } use libm::{cos, sin, sqrt};
pub const W: usize = 12; pub const H: usize = 9; pub const FIELDS: [f64; 2] = [0.75, 0.32]; // half width of each field (rad)
pub const SUBRAY: usize = 4; pub const NPIX: usize = 2 * W * H; pub const NIMG: usize = 2 * NPIX; pub const GAZE: f64 = 0.80;
/// Directions of the rays in the head frame, four for each pixel.
pub fn rays() -> Vec<V3> { let mut v = vec![]; let f = [cos(GAZE), -sin(GAZE), 0.0]; let up = [sin(GAZE), cos(GAZE), 0.0]; for h in FIELDS { for y in 0..H { for x in 0..W { for q in 0..SUBRAY { let (sx, sy) = ((q % 2) as f64 * 0.5 + 0.25, (q / 2) as f64 * 0.5 + 0.25); let a = libm::tan(h) * ((x as f64 + sx) / W as f64 * 2.0 - 1.0); let b = libm::tan(h * 0.75) * (1.0 - (y as f64 + sy) / H as f64 * 2.0); v.push(unit(add(f, add(mul([0.0, 0.0, 1.0], a), mul(up, b))))); }; } } } v }
fn capsule(o: V3, d: V3, a: V3, b: V3, r: f64) -> Option<(f64, V3)> {
    let ba = sub(b, a); let oa = sub(o, a); let bb = dot(ba, ba); let (bd, bo) = (dot(ba, d), dot(ba, oa));
    if bb > 1e-10 { let k = bb - bd * bd; let c1 = bb * dot(d, oa) - bo * bd; let c = bb * dot(oa, oa) - bo * bo - r * r * bb; let h = c1 * c1 - k * c; if h < 0.0 { return None; } if k > 1e-12 { let t = (-c1 - sqrt(h)) / k; let y = bo + t * bd; if y > 0.0 && y < bb { if t < 0.0 { return None; } let p = add(oa, mul(d, t)); return Some((t, mul(sub(p, mul(ba, y / bb)), 1.0 / r))); } } }
    let mut best: Option<(f64, V3)> = None; for c in [a, b] { let oc = sub(o, c); let m = dot(d, oc); let h = m * m - dot(oc, oc) + r * r; if h > 0.0 { let t = -m - sqrt(h); if t > 0.0 && best.map_or(true, |b| t < b.0) { best = Some((t, mul(add(oc, mul(d, t)), 1.0 / r))); } } } best
}
/// Colour of each ray, before noise.
pub fn look(s: &Sim, rays: &[V3], out: &mut [V3]) {
    let r = &s.kin.r[HEAD]; let o = s.place(HEAD, EYES); let mut caps: Vec<(V3, V3, f64, V3)> = Vec::with_capacity(32);
    for c in &s.model.caps { if c.body == HEAD || c.body == PELVIS || c.body == CHEST { continue; } let col = match c.zone { 0..=6 => [0.80, 0.58, 0.47], 7 | 8 => [0.70, 0.42, 0.20], _ => [0.35, 0.25, 0.16] }; caps.push((s.place(c.body, c.a), s.place(c.body, c.b), c.r, col)); }
    for (n, b) in s.objs.iter().enumerate() { for (k, c) in b.caps.iter().enumerate() { let col = if n == 0 { if k == 0 { [0.88, 0.80, 0.58] } else { [0.72, 0.16, 0.12] } } else { b.colour }; caps.push((b.place(c.0), b.place(c.1), c.2, col)); } }
    let c = &s.case; let (lo, hi) = ([c.near - WALL, c.rim - c.depth - WALL, c.side - c.span / 2.0 - WALL], [c.near + c.width + WALL, c.rim + WALL, c.side + c.span / 2.0 + WALL]);
    let slab = |d: V3, lo: V3, hi: V3| -> Option<(f64, V3)> { let (mut t0, mut t1, mut ax) = (0.0f64, 1e9f64, 9); for a in 0..3 { let i = 1.0 / d[a]; let (mut p, mut q) = ((lo[a] - o[a]) * i, (hi[a] - o[a]) * i); if p > q { std::mem::swap(&mut p, &mut q); } if p > t0 { t0 = p; ax = a; } t1 = t1.min(q); if t0 > t1 { return None; } } if ax == 9 { return None; } let mut n = [0.0; 3]; n[ax] = -d[ax].signum(); Some((t0, n)) };
    out.fill([0.0; 3]); for (n, d) in rays.iter().enumerate() { let d = mv(r, *d); let mut hit = (1e9, [0.0, 1.0, 0.0], [0.50, 0.55, 0.60]);
        if d[1] < -1e-6 { hit = (-o[1] / d[1], [0.0, 1.0, 0.0], [0.42, 0.40, 0.37]); }
        if slab(d, lo, hi).is_some() { for w in &s.walls { if let Some((t, m)) = slab(d, sub(w.lo, [WALL; 3]), add(w.hi, [WALL; 3])) { if t < hit.0 { hit = (t, m, [0.16, 0.30, 0.27]); } } } }
        for c in &caps { if let Some((t, m)) = capsule(o, d, c.0, c.1, c.2) { if t < hit.0 { hit = (t, m, c.3); } } }
        let q = n / SUBRAY; out[q] = add(out[q], mul(hit.2, 1.0 / SUBRAY as f64 * (0.6 + 0.4 * hit.1[1] + 0.12 * hit.1[0]) * c.light)); }
}
/// What the nerve carries: brightness and redness, with noise.
pub fn nerve(col: &[V3], rng: &mut Rng, out: &mut [f32]) { for (n, c) in col.iter().enumerate() { let l = 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]; out[2 * n] = (3.0 * (l - 0.33) + 0.1 * rng.normal()) as f32; out[2 * n + 1] = (4.0 * (c[0] - c[1]) - 0.4 + 0.1 * rng.normal()) as f32; } }
