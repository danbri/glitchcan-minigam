//! Features of a dance: which places in a small set of cells the body has touched lately. The same code gives the points in practice, the numbers of the exam and the
//! numbers on the page. Directions are seen from above, in the room, in sectors of 30 degrees. A cell counts only on a beat or a half beat, with a controlled speed and with the joints inside 70 % of
//! their range. Each cell keeps a trace that goes from 1 to 0.37 in 6 s: no window has a fixed start. The exam uses slices with a random start and length (`Log`). Record: docs/people-body/dance.md
use libm::{exp, floor};
/// What a viewer can see now (rad, m of a nominal body). Angles in the room: 0 is the first direction, positive to her left.
#[derive(Clone, Copy, Debug, Default)] pub struct Look { /** axis of the chest from the vertical: to her right, forward */ pub side: f64, pub fwd: f64, /** head to her right */ pub roll: f64, pub head: f64, /** up is positive */ pub gaze: f64, pub hips: f64, /** pelvis from the middle of the feet, in the room */ pub off: [f64; 2],
    /** share of the load on the right foot */ pub share: f64, /** height band of each wrist, 0 below the hip to 5 above the head: right, left */ pub band: [usize; 2], /** pelvis below its tallest height */ pub drop: f64, pub elbow: [f64; 2], pub twist: f64, /** height speed of the hands */ pub rise: [f64; 2],
    /** speed and joints allow a point: head, right arm, left arm */ pub ok: [bool; 3], /** heading of the feet */ pub heading: f64 }
/// A finished step: foot (0 right), cell (0 out, 1 in, 2 forward, 3 back, 4 turn to her left, 5 turn to her right), length (m), turn (rad), highest place of the ankle over its height in stance (m).
#[derive(Clone, Copy, Debug)] pub struct Stride { pub foot: usize, pub cell: usize, pub way: f64, pub turn: f64, pub lift: f64 }
pub const CLEAR: f64 = 0.03; // a step must lift the foot this far (m)
pub const NCELL: usize = 12; pub const CELLS: [(&str, usize, f64); NCELL] = [("head", 12, 4.0), ("gaze", 12, 4.0), ("hips", 12, 3.0), ("hip circle", 12, 4.0), ("right wrist", 6, 2.5), ("left wrist", 6, 2.5), ("weight", 2, 1.5), ("steps", 12, 3.5), ("pelvis height", 4, 2.0), ("elbows", 8, 3.5),
    /* the last two are never paid and she does not feel them: only for the exam */ ("arms alike or opposite", 2, 1.5), ("chest against hips", 5, 2.5)];
/// Names, number of cells, and the sum of the traces that gives all points (more gives nothing).
pub const PAID: usize = 10; pub const fn first(f: usize) -> usize { let mut n = 0; let mut i = 0; while i < f { n += CELLS[i].1; i += 1; } n } pub const NC_ALL: usize = first(NCELL); pub const NC_PAID: usize = first(PAID); pub const TRACE: f64 = 6.0;
/// What she feels of it: the traces (directions against her own heading), the mean bend and the balance of the load.
pub const NTRACE: usize = NC_PAID + 8;
fn sector(a: f64, n: usize) -> usize { let x = a / std::f64::consts::TAU + 0.5 / n as f64; ((x - floor(x)) * n as f64) as usize % n }
#[derive(Clone)] pub struct Cells { pub m: [f32; NC_ALL], /** mean over about 1, 2 and 4 s: side, forward, roll */ pub mean: [[f64; 3]; 3], /** load on the right foot against one half, over about 4 s */ pub bal: f64, corr: [f64; 3], pub heading: f64 }
impl Default for Cells { fn default() -> Self { Cells { m: [0.0; NC_ALL], mean: [[0.0; 3]; 3], bal: 0.0, corr: [0.0; 3], heading: 0.0 } } }
/// Is this moment on a beat or a half beat (22 % of the time)?
pub fn on_beat(beat: f64) -> bool { let x = 2.0 * beat; (x - libm::round(x)).abs() < 0.11 }
impl Cells {
    /// The cells that this moment touches. `beat`: beats so far; none when there is no beat.
    pub fn touch(&mut self, l: &Look, beat: Option<f64>, strides: &[Stride], dt: f64) -> Vec<usize> { let k = exp(-dt / TRACE) as f32; for m in &mut self.m { *m *= k; } self.heading = l.heading; for (i, t) in [1.0, 2.0, 4.0].into_iter().enumerate() { for (m, x) in self.mean[i].iter_mut().zip([l.side, l.fwd, l.roll]) { *m += (x - *m) * dt / t; } } self.bal += (l.share - 0.5 - self.bal) * dt / 4.0;
        let g = dt / 0.5; for (c, x) in self.corr.iter_mut().zip([l.rise[0] * l.rise[1], l.rise[0].powi(2), l.rise[1].powi(2)]) { *c += (x - *c) * g; } let mut v = vec![]; let Some(b) = beat else { return v };
        if on_beat(b) { let mut put = |f: usize, i: usize| v.push(first(f) + i.min(CELLS[f].1 - 1)); if l.ok[0] { put(0, sector(l.head, 12)); put(1, 4 * (if l.gaze < -0.25 { 0 } else if l.gaze < 0.12 { 1 } else { 2 }) + sector(l.head, 4)); } put(2, sector(l.hips, 12)); if l.off[0].hypot(l.off[1]) > 0.03 { put(3, sector(libm::atan2(-l.off[1], l.off[0]), 12)); }
            for a in 0..2 { if l.ok[1 + a] { put(4 + a, l.band[a]); let e = l.elbow[a].to_degrees(); put(9, 4 * a + if e < 25.0 { 0 } else if e < 55.0 { 1 } else if e < 90.0 { 2 } else { 3 }); } } if l.share > 0.85 { put(6, 0); } if l.share < 0.15 { put(6, 1); } put(8, (l.drop / 0.025) as usize);
            let c = self.corr[0] / libm::sqrt(self.corr[1] * self.corr[2]).max(0.01); if c > 0.4 { put(10, 0); } if c < -0.4 { put(10, 1); } put(11, (2.5 + l.twist.to_degrees() / 10.0).clamp(0.0, 4.9) as usize); }
        for s in strides { if s.lift >= CLEAR { v.push(first(7) + 6 * s.foot + s.cell); } } for i in &v { self.m[*i] = 1.0; } v }
    /// Points of each paid feature, 0 to 1. The two wrists count together, and the two feet: the lazy one limits both.
    pub fn level(&self) -> [f64; PAID] { let mut o = [0.0; PAID]; let sum = |a: usize, n: usize| self.m[a..a + n].iter().sum::<f32>() as f64; for f in 0..PAID { o[f] = (sum(first(f), CELLS[f].1) / CELLS[f].2).min(1.0); } let both = |a: f64, b: f64| (2.0 * a.min(b) + 0.1) / (a + b + 0.1); let k = both(o[4], o[5]); o[4] *= k; o[5] *= k; let s = first(7); o[7] *= 0.3 + 0.7 * both(sum(s, 6), sum(s + 6, 6)); let w = self.m[first(6)].min(self.m[first(6) + 1]) as f64; o[6] = (w / 0.8).min(1.0); o }
    pub fn feel(&self, o: &mut [f32]) { let mut n = 0; for f in 0..PAID { let (a, k) = (first(f), CELLS[f].1); let m = &self.m[a..a + k]; if f < 4 { let s = if f == 1 { 4 } else { 12 }; let h = self.heading / std::f64::consts::TAU * s as f64; let w = floor(h); let r = (h - w) as f32; for q in 0..k / s { for i in 0..s { let j = (i as i64 + w as i64).rem_euclid(s as i64) as usize; o[n] = 2.0 * (m[q * s + j] * (1.0 - r) + m[q * s + (j + 1) % s] * r) - 1.0; n += 1; } } } else { for x in m { o[n] = 2.0 * x - 1.0; n += 1; } } }
        for i in 0..3 { o[n] = (6.0 * self.mean[i][0]) as f32; o[n + 1] = (6.0 * self.mean[i][2]) as f32; n += 2; } o[n] = (6.0 * self.mean[2][1]) as f32; o[n + 1] = (4.0 * self.bal) as f32; debug_assert_eq!(n + 2, NTRACE); }
    /// Cost of a spine and a head that are not upright ON AVERAGE (free to 2 degrees to a side). A bend that the other side answers is free.
    pub fn arc(&self) -> f64 { let over = |x: f64, lim: f64| ((x.abs() - lim) / 0.105).clamp(0.0, 2.0); self.mean.iter().map(|m| over(m[0], 0.035) + 0.5 * over(m[2], 0.07) + 0.5 * over(m[1], 0.09)).sum::<f64>() / 3.0 }
}
/// All that the exam needs of one dance: for each control step the look and the touched cells.
#[derive(Clone, Default)] pub struct Log { pub t: Vec<f64>, pub look: Vec<Look>, pub hits: Vec<Vec<usize>>, pub strides: Vec<(f64, Stride)> }
/// Means over slices: share of the cells touched; |mean side bend| (degrees) and its largest value; |mean load share - 1/2|; full transfers of the weight for each second.
#[derive(Clone, Copy, Debug, Default)] pub struct Slice { pub touched: [f64; NCELL], pub side: f64, pub worst: f64, pub load: f64, pub transfers: f64 }
impl Log { pub fn put(&mut self, t: f64, l: Look, hits: Vec<usize>, s: &[Stride]) { self.t.push(t); self.look.push(l); self.hits.push(hits); for x in s { self.strides.push((t, *x)); } }
    /// `n` slices of `secs` seconds with random starts.
    pub fn slices(&self, secs: f64, n: usize, r: &mut crate::sim::Rng) -> Slice { let mut o = Slice::default(); let (a, z) = (self.t[0], self.t[self.t.len() - 1]); if z - a < secs { return o; } for _ in 0..n { let s = a + r.u() * (z - a - secs); let (i, j) = (self.t.partition_point(|x| *x < s), self.t.partition_point(|x| *x < s + secs)); let mut seen = [false; NC_ALL]; for h in &self.hits[i..j] { for c in h { seen[*c] = true; } } for f in 0..NCELL { o.touched[f] += seen[first(f)..first(f) + CELLS[f].1].iter().filter(|x| **x).count() as f64 / CELLS[f].1 as f64; }
        let q = &self.look[i..j]; let k = q.len() as f64; let m = (q.iter().map(|l| l.side).sum::<f64>() / k).abs().to_degrees(); o.side += m; o.worst = o.worst.max(m); o.load += (q.iter().map(|l| l.share).sum::<f64>() / k - 0.5).abs(); let mut on = 0; for l in q { let now = if l.share > 0.85 { 1 } else if l.share < 0.15 { -1 } else { 0 }; if now != 0 && now != on { if on != 0 { o.transfers += 1.0 / secs; } on = now; } } }
        let n = n as f64; for x in &mut o.touched { *x /= n; } o.side /= n; o.load /= n; o.transfers /= n; o } }
#[cfg(test)] mod tests { use super::*;
    fn run(f: impl Fn(f64) -> Look, secs: f64) -> (Cells, Log) { let mut c = Cells::default(); let mut g = Log::default(); for i in 0..(secs * 30.0) as usize { let t = i as f64 / 30.0; let l = f(t); let h = c.touch(&l, Some(2.0 * t), &[], 1.0 / 30.0); g.put(t, l, h, &[]); } (c, g) }
    #[test] fn a_still_body_touches_one_cell_of_each() { let (c, g) = run(|_| Look { ok: [true; 3], share: 0.5, ..Look::default() }, 20.0); let l = c.level(); assert!(l[0] <= 0.26 && l[6] == 0.0 && l[7] == 0.0 && l[3] == 0.0); let s = g.slices(8.0, 50, &mut crate::sim::Rng(1)); assert!((s.touched[0] - 1.0 / 12.0).abs() < 1e-9); }
    #[test] fn a_full_turn_touches_all_directions() { let (_, g) = run(|t| Look { head: t, hips: t, ok: [true; 3], ..Look::default() }, 20.0); let s = g.slices(8.0, 50, &mut crate::sim::Rng(1)); assert!(s.touched[0] > 0.95 && s.touched[2] > 0.95); }
    #[test] fn a_fast_head_gets_nothing() { let (c, _) = run(|t| Look { head: 9.0 * t, ok: [false; 3], ..Look::default() }, 9.0); assert_eq!(c.level()[0], 0.0); }
    #[test] fn a_held_bend_costs_and_a_swing_does_not() { let (a, g) = run(|_| Look { side: 0.25, ..Look::default() }, 9.0); let (b, _) = run(|t| Look { side: 0.25 * (6.283 * t).sin(), ..Look::default() }, 9.0); assert!(a.arc() > 1.0 && b.arc() < 0.05); assert!((g.slices(4.0, 9, &mut crate::sim::Rng(1)).side - 14.3).abs() < 0.1); }
    #[test] fn one_leg_alone_gets_no_points_for_weight() { let (c, _) = run(|_| Look { share: 0.95, ..Look::default() }, 9.0); assert_eq!(c.level()[6], 0.0); let (c, g) = run(|t| Look { share: if (t as usize) % 2 == 0 { 0.95 } else { 0.05 }, ..Look::default() }, 9.0); assert!(c.level()[6] > 0.9); assert!(g.slices(4.0, 9, &mut crate::sim::Rng(1)).transfers > 0.7); }
    #[test] fn no_beat_no_points() { let mut c = Cells::default(); assert!(c.touch(&Look { ok: [true; 3], ..Look::default() }, None, &[], 0.03).is_empty()); assert_eq!(c.level()[0], 0.0); }
}
