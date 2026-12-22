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
/// Colour of each ray, before noise.
pub fn look(s: &Sim, g: &Gaze, rays: &[V3], out: &mut [V3]) {
    let r = &g.r; let o = g.o; let mut caps: Vec<(V3, V3, f64, V3)> = Vec::with_capacity(32);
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
