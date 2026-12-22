//! Poses of the real hands on the bench, for the page docs/studies/hands and for `hand3 hold`. Every pose is a wish for joint angles or a push of the finger pads;
//! the tendons do the work. A ball or a cup is kept still for a moment while the fingers close. Then only contact and friction hold it.
use super::{bench::*, body::*, felt, hand::*, math::*, world::*}; use std::sync::Arc;
pub const RELAX: usize = 0; pub const FIST: usize = 1; pub const POINT: usize = 2; pub const PINCHED: usize = 3; pub const SPREAD: usize = 4; pub const BALL: usize = 5; pub const CUP: usize = 6; pub const OPEN: usize = 7;
const N: f64 = f64::NAN;
/// Radius of the ball, radius of the cup and half the length of the straight part of the cup (m), masses (kg).
pub const BALL_R: f64 = 0.033; pub const CUP_R: f64 = 0.029; pub const CUP_L: f64 = 0.036; const BALL_M: f64 = 0.06; const CUP_M: f64 = 0.25; const CLOSE: f64 = 0.9; /// Activation of the finger flexors on the cup.
const GRIP: f64 = 0.17;
pub struct Play { pub bench: Bench, pub pose: [usize; 2], pub since: [f64; 2], /// Wish for the wrist: turn, bend, to the thumb side (deg). NAN: relaxed.
    pub wrist: [[f64; 3]; 2], /// Which object a hand has.
    pub has: [Option<usize>; 2], /// Muscles get tired this many times faster than in a person; 0: they do not tire.
    pub tire: f64, /// Extra activation of each tendon from the controls of the page.
    pub user: Vec<f64> }
fn aim(mcp: [f64; 4], spread: [f64; 4], pip: [f64; 4], dip: [f64; 4], thumb: [f64; 4]) -> Aim { let mut a = [N; 23]; for f in 0..4 { a[3 + 4 * f] = mcp[f]; a[4 + 4 * f] = spread[f]; a[5 + 4 * f] = pip[f]; a[6 + 4 * f] = dip[f]; } a[19..].copy_from_slice(&thumb); a }
impl Play {
    pub fn new(md: Arc<Model>) -> Play { let mut b = Bench::new(md); b.arms([[42.0, 8.0, 26.0, 82.0]; 2]); let n = b.drive.len(); Play { bench: b, pose: [RELAX; 2], since: [9.0; 2], wrist: [[20.0, N, N]; 2], has: [None; 2], tire: 0.0, user: vec![0.0; n] } }
    fn drop(&mut self, h: usize) { if let Some(i) = self.has[h].take() { self.bench.sim.objs.remove(i); for x in self.has.iter_mut().flatten() { if *x > i { *x -= 1; } } } }
    /// Choose a pose for a hand (0 right, 1 left). A pose that needs the wrist in one place sets it.
    pub fn choose(&mut self, h: usize, p: usize) { self.drop(h); self.pose[h] = p; self.since[h] = 0.0; self.wrist[h] = match p { RELAX => [20.0, N, N], BALL => [65.0, -20.0, 0.0], CUP => [0.0, -20.0, 0.0], SPREAD | OPEN => [20.0, -5.0, 0.0], _ => [20.0, -20.0, 0.0] }; }
    pub fn tick(&mut self) {
        let b = &mut self.bench; b.hold.clear(); b.squeeze.clear(); b.drive.copy_from_slice(&self.user); let u = 1.0 / b.sim.model.dim.len; let mut fixed = false; let time = DT * b.sim.model.dim.time();
        for h in 0..2 { let t = self.since[h]; let early = t < 0.35; let (come, go) = if self.pose[h] == CUP { (0.5, 1.5) } else { (0.15, CLOSE) }; let up = [-8.0, 24.0, 4.0, 0.0];
            let (mut a, e) = match self.pose[h] { RELAX => ([N; 23], 1.0),
                FIST => (aim([74.0, 76.0, 78.0, 82.0], [0.0; 4], [98.0; 4], [56.0; 4], if early { up } else { [24.0, 16.0, 30.0, 40.0] }), 1.6),
                POINT => (aim([2.0, 76.0, 78.0, 82.0], [0.0; 4], [4.0, 98.0, 98.0, 98.0], [2.0, 56.0, 56.0, 56.0], if early { up } else { [24.0, 16.0, 26.0, 34.0] }), 4.0),
                PINCHED => (aim([49.0, 28.0, 22.0, 18.0], [2.0, 0.0, 0.0, 0.0], [34.0, 26.0, 22.0, 20.0], [10.0, 10.0, 10.0, 10.0], [17.0, 12.0, 9.0, -4.0]), 2.0),
                SPREAD => (aim([-4.0; 4], [16.0, 2.0, -12.0, -22.0], [3.0; 4], [2.0; 4], [-24.0, 6.0, 0.0, -4.0]), 4.0),
                OPEN => (aim([0.0; 4], [0.0; 4], [3.0; 4], [2.0; 4], [-14.0, 6.0, 2.0, 0.0]), 4.0),
                BALL => (aim([34.0, 32.0, 34.0, 40.0], [6.0, 2.0, -3.0, -8.0], [44.0, 48.0, 46.0, 44.0], [22.0; 4], if early { up } else { [14.0, 14.0, 22.0, 26.0] }), 0.5),
_ => { let open = [-10.0, 26.0, 0.0, 0.0]; let (mut a, mut e) = (aim([0.0; 4], [0.0; 4], [8.0; 4], [4.0; 4], open), 4.0); // the long flexors close round the cup, then the thumb
                    if t > 0.62 { for x in a[3..19].iter_mut() { *x = N; } let g = GRIP * ((t - 0.62) / 0.3).min(1.0); let up = if t < 1.0 { 0.0 } else { g }; if t > 1.0 { for x in a[19..].iter_mut() { *x = N; } } else { e = 2.0; }
                        for (i, c) in b.sim.model.tendons.iter().enumerate() { if c.hand == h { let n = c.name; b.drive[i] += if n.starts_with("deep") || n.starts_with("superf") || n.starts_with("inter") { g } else if n == "opponens" || n.ends_with("thumb flexor") || n == "short thumb abductor" { up * 1.4 } else { 0.0 }; } } }
                    (a, e) } };
            a[..3].copy_from_slice(&self.wrist[h]); b.aim[h] = Some(a); b.effort[h] = e * (t / 0.3).clamp(0.05, 1.0);
            if self.pose[h] == PINCHED && t > 0.4 { b.squeeze.push((h, 0, 4, 8.0 / b.sim.model.dim.mass)); }
            if self.pose[h] == BALL || self.pose[h] == CUP { let ball = self.pose[h] == BALL; let l = HAND_LENGTH * b.sim.model.dim.hand;
                if self.has[h].is_none() && t > come { let r = if ball { BALL_R } else { CUP_R } * u; let x = b.at_palm(h, if ball { [0.02, -0.52, -(r + 0.0135 * l / 0.19) / l] } else { [-0.03, -0.44, -(r + 0.0125 * l / 0.19) / l] });
                    let s = b.sim.kin.r[HANDS[h].palm]; let m = if ball { BALL_M } else { CUP_M } / b.sim.model.dim.mass; let (r2, h2) = (0.4 * r * r, (2.0 * CUP_L * u).powi(2) / 12.0);
                    // The cup stands along the line across the palm, with its top to the thumb side.
                    let q = quat(&if ball { s } else { turn(&s, 2, -0.08) }); let (i, cap) = if ball { ([m * r2; 3], ([0.0; 3], [0.0; 3], r)) } else { ([m * r2, m * (r2 + h2), m * (r2 + h2)], ([-CUP_L * u, 0.0, 0.0], [CUP_L * u, 0.0, 0.0], r)) };
                    b.put(x, q, m, i, vec![cap], if ball { [0.9, 0.35, 0.2] } else { [0.85, 0.88, 0.92] }); self.has[h] = Some(b.sim.objs.len() - 1); }
                if let Some(o) = self.has[h] { if t < go { fixed = true; } let f = 1.3 / b.sim.model.dim.mass; if ball && t > 0.4 { let s = ((t - 0.4) / 0.3).min(1.0); for d in 0..5 { b.hold.push((h, d, o, f * s * if d == 4 { 2.4 } else { 1.0 })); } } } }
            self.since[h] += time; }
        b.fixed = fixed as u8; b.sim.case.weary = if self.tire > 0.0 { 0.0 } else { -1.0 }; b.step();
        if self.tire > 0.0 { let p = &mut b.sim.tendon; for i in 0..p.act.len() { p.tired[i] = felt::fatigue(p.tired[i], p.act[i], felt::rates(ARM + 4), time * (self.tire - 1.0)); } } else { b.sim.tendon.tired.iter_mut().for_each(|x| *x = 0.0); }
    }
    /// How far the object of a hand is from the middle of the palm (m), for the test.
    pub fn away(&self, h: usize) -> Option<V3> { self.has[h].map(|o| { let p = HANDS[h].palm; tmv(&self.bench.sim.kin.r[p], sub(self.bench.sim.objs[o].x, self.bench.sim.kin.p[p])) }) }
}
/// A line for the picture along each tendon: from its muscle over each joint, at the distance of its moment arm, to its end. In the world.
pub fn lines(s: &Sim) -> Vec<Vec<V3>> { s.model.tendons.iter().map(|t| { let h = &HANDS[t.hand]; let sg = if t.hand == 0 { 1.0 } else { -1.0 }; let l = HAND_LENGTH * s.model.dim.hand; let k = l / 0.19; let arm = |j: usize| t.path.iter().find(|p| p.0 == j).map(|p| p.1); let mut v = vec![];
        let at = |b: usize, x: f64, y: f64, z: f64| s.place(b, [x, y, z * sg]); let lower = -s.model.links[h.palm].at[1]; let (w, d) = (arm(h.bend), arm(h.side));
        if t.name.starts_with("pron") { return vec![at(h.fore, -0.018 * k, -0.62 * lower, -0.012 * k), at(h.fore, 0.014 * k, -0.80 * lower, -0.012 * k)]; } if t.name.starts_with("supi") { return vec![at(h.fore, -0.016 * k, -0.12 * lower, 0.012 * k), at(h.fore, 0.014 * k, -0.34 * lower, 0.0)]; }
        if w.is_some() || d.is_some() { let (w, d) = (w.unwrap_or(0.0), d.unwrap_or(0.0)); let side = if w >= 0.0 { -1.0 } else { 1.0 }; let x = d.clamp(-0.022 * k, 0.022 * k); let q = if t.digit < 4 { [0.010, 0.003, -0.004, -0.011][t.digit] * k } else { x * 0.6 };
            v.push(at(h.fore, q, -0.30 * lower, side * 0.014 * k)); v.push(at(h.fore, q, -0.62 * lower, side * 0.016 * k)); v.push(at(h.palm, if t.digit < 4 { q } else { x }, 0.004 * k, -w)); if t.digit == 5 { v.push(at(h.palm, x, -0.030 * k, -0.6 * w)); } }
        else { let f = t.digit.min(3); let b = if t.digit < 4 { h.prox[f] } else { h.prox[1] }; let a = s.model.links[b].at; let a = if b == h.prox[f] && a == [0.0; 3] { s.model.links[s.model.links[b].parent].at } else { a }; if t.digit < 4 { let x = arm(h.spread[f]).unwrap_or(0.0); v.push(at(h.palm, a[0] + x, 0.42 * a[1], -0.002 * k)); } else { let add = t.name == "thumb adductor"; v.push(at(h.palm, 0.0, if add { -0.055 } else { -0.022 } * k, -0.010 * k)); } }
        let chain: [(usize, usize); 3] = if t.digit < 4 { let f = t.digit; [(h.mcp[f], h.prox[f]), (h.pip[f], h.mid[f]), (h.dip[f], h.end[f])] } else { [(h.cmc[0], h.meta), (h.tmp, h.tprox), (h.tip, h.tend)] }; let last = if t.digit < 5 { chain.iter().rposition(|c| arm(c.0).is_some()) } else { None };
        let long = |n: usize| if t.digit < 4 { BONES[t.digit][n + 1] } else { THUMB_BONES[n] } * l;
        if let Some(last) = last { for n in 0..=last { let (j, b) = chain[n]; let r = arm(j).unwrap_or(0.0).clamp(-0.014 * k, 0.014 * k); let x = if n == 0 { arm(if t.digit < 4 { h.spread[t.digit] } else { h.cmc[1] }).unwrap_or(0.0).clamp(-0.012 * k, 0.012 * k) } else { 0.0 }; v.push(at(b, x, 0.0, -r)); v.push(at(b, 0.5 * x, -if n == last { 0.35 } else { 0.5 } * long(n), -0.8 * r.signum() * r.abs().max(0.004 * k))); } } v }).collect() }
