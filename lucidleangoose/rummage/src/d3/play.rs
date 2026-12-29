//! Poses of the real hands on the bench, for the page docs/studies/hands and for `hand3 hold`. Every pose is a wish for joint angles or a push of the finger pads;
//! the tendons do the work. A ball or a cup is kept still for a moment while the fingers close. Then only contact and friction hold it.
use super::{bench::*, body::*, felt, hand::*, math::*, world::*}; use std::sync::Arc;
pub const RELAX: usize = 0; pub const FIST: usize = 1; pub const POINT: usize = 2; pub const PINCHED: usize = 3; pub const SPREAD: usize = 4; pub const BALL: usize = 5; pub const CUP: usize = 6; pub const OPEN: usize = 7;
const N: f64 = f64::NAN;
/// Radius of the ball, radius of the cup and half the length of the straight part of the cup (m), masses (kg).
pub const BALL_R: f64 = 0.033; pub const CUP_R: f64 = 0.029; pub const CUP_L: f64 = 0.036; const BALL_M: f64 = 0.06; const CUP_M: f64 = 0.25; const CLOSE: f64 = 0.9;
pub struct Play { pub bench: Bench, pub pose: [usize; 2], pub since: [f64; 2], /// Wish for the wrist: turn, bend, to the thumb side (deg). NAN: relaxed.
    pub wrist: [[f64; 3]; 2], /// Which object a hand has.
    pub has: [Option<usize>; 2], /// Muscles get tired this many times faster than in a person; 0: they do not tire.
    pub tire: f64, /// Extra activation of each tendon from the controls of the page.
    pub user: Vec<f64> }
fn aim(mcp: [f64; 4], spread: [f64; 4], pip: [f64; 4], dip: [f64; 4], thumb: [f64; 4]) -> Aim { let mut a = [N; 23]; for f in 0..4 { a[3 + 4 * f] = mcp[f]; a[4 + 4 * f] = spread[f]; a[5 + 4 * f] = pip[f]; a[6 + 4 * f] = dip[f]; } a[19..].copy_from_slice(&thumb); a }
// Thumb comes across after the fingers curl. Used for the bench and the boxing guard.
pub(super) fn fist(early: bool) -> Aim {
    aim([74.0, 76.0, 78.0, 82.0], [0.0; 4], [98.0; 4], [56.0; 4], if early { [-8.0, 24.0, 4.0, 0.0] } else { [24.0, 16.0, 30.0, 40.0] })
}

impl Play {
    pub fn new(md: Arc<Model>) -> Play { let mut b = Bench::new(md); b.arms([[20.0, 3.0, 22.0, 76.0]; 2]); let n = b.drive.len(); Play { bench: b, pose: [RELAX; 2], since: [9.0; 2], wrist: [[20.0, N, N]; 2], has: [None; 2], tire: 0.0, user: vec![0.0; n] } }
    fn drop(&mut self, h: usize) { if let Some(i) = self.has[h].take() { self.bench.sim.objs.remove(i); for x in self.has.iter_mut().flatten() { if *x > i { *x -= 1; } } } }
    /// Choose a pose for a hand (0 right, 1 left). A pose that needs the wrist in one place sets it.
    pub fn choose(&mut self, h: usize, p: usize) { self.drop(h); self.pose[h] = p;
        self.wrist[h] = match p { RELAX => [20.0, N, N], BALL => [65.0, -20.0, 0.0], CUP => [0.0, -20.0, 0.0], SPREAD | OPEN => [20.0, -5.0, 0.0], _ => [20.0, -20.0, 0.0] }; }
    pub fn tick(&mut self) {
        let b = &mut self.bench; b.hold.clear(); b.squeeze.clear(); b.drive.copy_from_slice(&self.user); let u = 1.0 / b.sim.model.dim.len; let mut fixed = false; let time = DT * b.sim.model.dim.time();
        for h in 0..2 { let t = self.since[h]; let early = t < 0.35; let go = CLOSE; let up = [-8.0, 24.0, 4.0, 0.0];
            let empty = matches!(self.pose[h], BALL | CUP) && self.has[h].is_none(); // the hand opens; the object comes when its place is free
            let (mut a, e) = match if empty { OPEN } else { self.pose[h] } {
                // Light extensor tone while the forearm is held out. Leave
                // distal joints free to follow tendon coupling and gravity.
                RELAX => (aim([10., 16., 22., 28.], [5., 0., -3., -7.],
                              [14., 18., 22., 26.], [N; 4], [-5., 2., N, N]), 0.36),
                FIST => (fist(early), 1.6),
                POINT => (aim([2.0, 76.0, 78.0, 82.0], [0.0; 4], [4.0, 98.0, 98.0, 98.0], [2.0, 56.0, 56.0, 56.0], if early { up } else { [24.0, 16.0, 26.0, 34.0] }), 4.0),
                PINCHED => (aim([49.0, 28.0, 22.0, 18.0], [2.0, 0.0, 0.0, 0.0], [34.0, 26.0, 22.0, 20.0], [10.0, 10.0, 10.0, 10.0], if early { up } else { [17.0, 12.0, 9.0, -4.0] }), 2.0),
                SPREAD => (aim([-4.0; 4], [16.0, 2.0, -12.0, -22.0], [3.0; 4], [2.0; 4], [-24.0, 6.0, 0.0, -4.0]), 2.0),
                OPEN => (aim([0.0; 4], [0.0; 4], [3.0; 4], [2.0; 4], [-14.0, 6.0, 2.0, 0.0]), 2.0),
                BALL => (aim([34.0, 32.0, 34.0, 40.0], [6.0, 2.0, -3.0, -8.0], [44.0, 48.0, 46.0, 44.0], [22.0; 4], if early { up } else { [14.0, 14.0, 22.0, 26.0] }), 0.5),
                // The fingers go round the cup, and the thumb comes from the other side.
                _ => (aim([16.3, 16.3, 18.3, 21.3], [3.0, 1.0, -2.0, -5.0], [7.2; 4], [59.2; 4], if early { [-14.0, 26.0, 0.0, 0.0] } else { [17.8, -14.8, 22.8, -10.2] }), 1.06) };
            if empty { if self.pose[h] == CUP { for f in 0..4 { a[3 + 4 * f] = -12.0; a[5 + 4 * f] = -2.0; } } a[19..].copy_from_slice(&if self.pose[h] == BALL { up } else { [-14.0, 26.0, 0.0, 0.0] }); }
            a[..3].copy_from_slice(&self.wrist[h]); b.aim[h] = Some(a); b.effort[h] = e * if !empty { (t / if matches!(self.pose[h], BALL | CUP) { 0.8 } else { 0.3 }).clamp(0.05, 1.0) } else { 1.2 };
            if self.pose[h] == PINCHED && t > 0.4 { b.squeeze.push((h, 0, 4, 8.0 / b.sim.model.dim.mass)); }
            if self.pose[h] == BALL || self.pose[h] == CUP { let ball = self.pose[h] == BALL; let l = HAND_LENGTH * b.sim.model.dim.hand;
                if empty { let r = if ball { BALL_R } else { CUP_R } * u; let x = b.at_palm(h, if ball { [0.02, -0.52, -(r + 0.0135 * l / 0.19) / l] } else { [0.153, -0.602, -(r + 0.0129 * l / 0.19) / l] });
                    let s = b.sim.kin.r[HANDS[h].palm]; let m = if ball { BALL_M } else { CUP_M } / b.sim.model.dim.mass; let (r2, h2) = (0.4 * r * r, (2.0 * CUP_L * u).powi(2) / 12.0);
                    // The cup stands along the line across the palm, with its top to the thumb side.
                    let q = quat(&if ball { s } else { turn(&s, 2, -0.026) }); let (i, cap) = if ball { ([m * r2; 3], ([0.0; 3], [0.0; 3], r)) } else { ([m * r2, m * (r2 + h2), m * (r2 + h2)], ([-CUP_L * u, 0.0, 0.0], [CUP_L * u, 0.0, 0.0], r)) };
                    // Not while the hand still turns or opens. The place moves away from the palm by up to 8 mm until it is free.
                    let still = HANDS[h].all().iter().all(|j| b.sim.qd[j + 6].abs() < 0.6 * b.sim.model.dim.time()) && b.sim.q[HANDS[h].cmc[1]].to_degrees() > 11.0; let out = mv(&b.sim.kin.r[HANDS[h].palm], [0.0, 0.0, if h == 0 { -0.001 * u } else { 0.001 * u }]);
                    let free = |x: V3| { let o = Obj::new(x, q, m, i, vec![cap], [0.0; 3]); let (p, e) = (o.place(cap.0), o.place(cap.1)); b.sim.model.caps.iter().filter(|c| skin(c.zone) && (c.zone > 6) == (h == 1)).all(|c| { let (y, z) = seg_seg(p, e, b.sim.place(c.body, c.a), b.sim.place(c.body, c.b)); len(sub(y, z)) > r + c.r - 0.002 * u }) };
                    let at = if still { (0..9).map(|n| add(x, mul(out, n as f64))).find(|x| free(*x)) } else { None };
                    if let Some(x) = at { b.put(x, q, m, i, vec![cap], if ball { [0.9, 0.35, 0.2] } else { [0.85, 0.88, 0.92] }); self.has[h] = Some(b.sim.objs.len() - 1); } else { self.since[h] = -time; } }
                if let Some(o) = self.has[h] { if t < go { fixed = true; } let f = if ball { 1.3 } else { 0.905 } / b.sim.model.dim.mass; if t > 0.4 { let s = ((t - 0.4) / 0.3).min(1.0); for d in 0..5 { b.hold.push((h, d, o, f * s * if d == 4 { 2.4 } else { 1.0 })); } } } }
            self.since[h] += time; }
        b.fixed = fixed as u8; b.sim.tendon.tires = self.tire > 0.0; b.step();
        if self.tire > 0.0 { let p = &mut b.sim.tendon; for i in 0..p.act.len() { p.tired[i] = felt::fatigue(p.tired[i], p.act[i], felt::rates(ARM + 4), time * (self.tire - 1.0)); } } else { b.sim.tendon.tired.iter_mut().for_each(|x| *x = 0.0); }
    }
    /// How far the object of a hand is from the middle of the palm (m), for the test.
    pub fn away(&self, h: usize) -> Option<V3> { self.has[h].map(|o| { let p = HANDS[h].palm; tmv(&self.bench.sim.kin.r[p], sub(self.bench.sim.objs[o].x, self.bench.sim.kin.p[p])) }) }
}
/// A line for the picture along each tendon: from its muscle over each joint, at the distance of its moment arm, to its end. In the world.
pub fn lines(s: &Sim) -> Vec<Vec<V3>> { s.model.tendons.iter().map(|t| { let h = &HANDS[t.hand]; let sg = if t.hand == 0 { 1.0 } else { -1.0 }; let l = HAND_LENGTH * s.model.dim.hand; let k = l / 0.19; let arm = |j: usize| t.path.iter().find(|p| p.0 == j).map(|p| p.1); let mut v = vec![];
        let at = |b: usize, x: f64, y: f64, z: f64| s.place(b, [x, y, z * sg]); let lower = -s.model.links[h.carpus].at[1]; let (w, d) = (arm(h.bend), arm(h.side));
        if let Some(span) = &t.span {
            let b=s.model.hinges[t.path[0].0].body;
            return vec![s.place(s.model.links[b].parent,span.origin), s.place(s.model.hinges[t.path.last().unwrap().0].body,span.insertion)];
        }
        if t.name.starts_with("pron") { return vec![at(h.fore, -0.018 * k, -0.62 * lower, -0.012 * k), at(h.fore, 0.014 * k, -0.80 * lower, -0.012 * k)]; } if t.name.starts_with("supi") { return vec![at(h.fore, -0.016 * k, -0.12 * lower, 0.012 * k), at(h.fore, 0.014 * k, -0.34 * lower, 0.0)]; }
        if w.is_some() || d.is_some() { let (w, d) = (w.unwrap_or(0.0), d.unwrap_or(0.0)); let side = if w >= 0.0 { -1.0 } else { 1.0 }; let x = d.clamp(-0.022 * k, 0.022 * k); let q = if t.digit < 4 { [0.010, 0.003, -0.004, -0.011][t.digit] * k } else { x * 0.6 };
            v.push(at(h.fore, q, -0.30 * lower, side * 0.014 * k)); v.push(at(h.fore, q, -0.62 * lower, side * 0.016 * k)); let u = if t.digit < 4 { q } else { x };
            v.push(at(h.carpus, u, 0., -w));
            v.push(at(h.palm, u, 0., -w)); if t.digit == 5 { v.push(at(h.palm, x, -0.030 * k, -0.6 * w)); } }
        else { let f = t.digit.min(3); let b = if t.digit < 4 { h.prox[f] } else { h.prox[1] }; let a = s.model.links[b].at; let a = if b == h.prox[f] && a == [0.0; 3] { s.model.links[s.model.links[b].parent].at } else { a }; if t.digit < 4 { let x = arm(h.spread[f]).unwrap_or(0.0); v.push(at(if f >= 2 { h.ray[f-2] } else { h.palm }, a[0] + x, 0.42 * a[1], -0.002 * k)); } else { let add = t.name == "thumb adductor"; v.push(at(h.palm, 0.0, if add { -0.055 } else { -0.022 } * k, -0.010 * k)); } }
        for (j,b) in h.cup.into_iter().zip(h.ray) {
            if let Some(r) = arm(j) { v.push(at(b, 0., 0., -r)); }
        }
        let chain: [(usize, usize); 3] = if t.digit < 4 { let f = t.digit; [(h.mcp[f], h.prox[f]), (h.pip[f], h.mid[f]), (h.dip[f], h.end[f])] } else { [(h.cmc[0], h.meta), (h.tmp, h.tprox), (h.tip, h.tend)] }; let last = if t.digit < 5 { chain.iter().rposition(|c| arm(c.0).is_some()) } else { None };
        let long = |n: usize| if t.digit < 4 { BONES[t.digit][n + 1] } else { THUMB_BONES[n] } * l;
        if let Some(last) = last { for n in 0..=last { let (j, b) = chain[n]; let r = arm(j).unwrap_or(0.0).clamp(-0.014 * k, 0.014 * k); let x = if n == 0 { arm(if t.digit < 4 { h.spread[t.digit] } else { h.cmc[1] }).unwrap_or(0.0).clamp(-0.012 * k, 0.012 * k) } else { 0.0 }; v.push(at(b, x, 0.0, -r)); v.push(at(b, 0.5 * x, -if n == last { 0.35 } else { 0.5 } * long(n), -0.8 * r.signum() * r.abs().max(0.004 * k))); } } v }).collect() }

/// Append the Hands inspector layout after the normal task snapshot. Task objects
/// and contacts stay in their original slots. Ranges belong to this solver tick.
pub fn append_hands(s: &Sim, out: &mut Vec<f32>) {
    let start = out.len();
    let mut put = |x: f64| out.push(x as f32);
    for b in 0..SKIN_FRAMES {
        for x in s.kin.p[b] { put(x); }
        for row in s.kin.r[b] { for x in row { put(x); } }
    }
    for h in 0..2 {
        for t in s.touch_map(h) { for x in t { put(x); } }
    }
    // Keep the 34 original readouts per side at their historical offsets.
    for i in 0..s.tendon.act.len() {
        if s.model.tendons[i].span.is_some() { continue; }
        put(s.tendon.act[i]);
        put(s.tendon.force[i] * s.model.dim.mass);
        put(s.tendon.tired[i]);
        put(s.tendon.len[i]);
    }
    for h in HANDS { for j in h.all() { put(s.q[j].to_degrees()); } }
    // Additional mechanical frames fit in the unused part of the inspector
    // snapshot, preserving the touch, muscle and joint offsets.
    debug_assert_eq!(out.len() - start, 1002);
    for b in SKIN_FRAMES..54 {
        out.extend(s.kin.p[b].map(|x| x as f32));
        for row in s.kin.r[b] { out.extend(row.map(|x| x as f32)); }
    }
    // Sentinel and the four CMC flexion angles follow the internal frames.
    debug_assert_eq!(out.len() - start, 1062);
    out.push(NJ as f32);
    for h in HANDS { for j in h.cup { out.push(s.q[j] as f32); } }
    // Extension after the four CMC angles. Additional lines stay in
    // the reserved region, keeping all existing line and range offsets.
    let paths = lines(s);
    out.push(TENDONS_PER_HAND as f32);
    for i in [TENDONS_PER_HAND-1,2*TENDONS_PER_HAND-1] {
        out.extend([s.tendon.act[i],s.tendon.force[i]*s.model.dim.mass,
                    s.tendon.tired[i],s.tendon.len[i]].map(|x|x as f32));
        assert_eq!(paths[i].len(),2);
        for p in &paths[i] { out.extend(p.map(|x| x as f32)); }
    }
    debug_assert_eq!(out.len()-start,1088);
    for h in HANDS {
        out.extend(s.kin.p[h.carpus].map(|x|x as f32));
        for row in s.kin.r[h.carpus] { out.extend(row.map(|x|x as f32)); }
    }
    for h in HANDS { out.push(s.q[h.midcarpal] as f32); }
    debug_assert_eq!(out.len()-start,1114);
    for side in 0..2 {
        let b=GIRDLE+side;
        out.extend(s.kin.p[b].map(|x|x as f32));
        for row in s.kin.r[b] { out.extend(row.map(|x|x as f32)); }
    }
    for side in 0..2 {out.push(s.q[ELEVATE+side] as f32);}
    for side in 0..2 {
        let b=SCAPULA+side;
        out.extend(s.kin.p[b].map(|x|x as f32));
        for row in s.kin.r[b] { out.extend(row.map(|x|x as f32)); }
    }
    for side in 0..2 {out.push(s.q[UPWARD+side] as f32);}
    debug_assert_eq!(out.len()-start,1166);
    for i in 2*TENDONS_PER_HAND..s.model.tendons.len() {
        let mass=s.model.dim.mass;
        out.extend([s.tendon.act[i],s.tendon.force[i]*mass,s.model.tendons[i].peak*mass,s.tendon.len[i]].map(|x|x as f32));
        for p in &paths[i] { out.extend(p.map(|x| x as f32)); }
    }
    debug_assert_eq!(out.len()-start,1246);
    out.resize(start + 1264, 0.);
    for (i,line) in paths.into_iter().enumerate() {
        if s.model.tendons[i].span.is_some() { continue; }
        let end = out.len() + 37;
        out.push(line.len().min(12) as f32);
        for pt in line.iter().take(12) { out.extend(pt.map(|x| x as f32)); }
        out.resize(end, 0.);
    }
    for h in HANDS {
        for j in h.all() {
            let (lo,hi) = super::human::range(&s.model, &s.q, j);
            out.extend([lo.to_degrees() as f32, hi.to_degrees() as f32]);
        }
    }
}
