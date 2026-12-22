//! Planar (sagittal) muscle-driven arm, a bin and loose objects. SI units, x forward, y up, angles anticlockwise.
//! Solver: augmented vertex block descent for rigid bodies (Giles, Diaz & Yuksel 2025): per body a 3x3 primal solve, then a
//! dual update of each row. Joints and contacts are hard rows; muscle torques enter as an implicit linearised actuator.
//! There is no position command, no attachment of an object to the hand, and no force on an object except contact and gravity.
use libm::{cos, sin, exp, sqrt};

pub const DT: f64 = 1.0 / 240.0;
pub const ITERS: usize = 10;
pub const SUB: usize = 8; // physics steps for each policy step (30 Hz)
pub const NJ: usize = 6;
pub const NM: usize = 12;
pub const G: f64 = -9.81;
pub const PELVIS: (f64, f64) = (0.0, 0.95);
pub const ARM: usize = 6; // bodies 0..6: trunk, upper arm, forearm, palm, finger, thumb
pub const CORE: usize = 6; // body index of the apple core
const PI: f64 = std::f64::consts::PI;
pub const TL: f64 = 0.50;
pub const UL: f64 = 0.30;
pub const FL: f64 = 0.26;
pub const PL: f64 = 0.09;

#[derive(Clone, Copy, Default, Debug)]
pub struct Shape { pub a: (f64, f64), pub b: (f64, f64), pub r: f64 }
#[derive(Clone, Default, Debug)]
pub struct Body {
    pub p: [f64; 3], pub v: [f64; 3], pub m: f64, pub i: f64, pub shapes: Vec<Shape>,
    p0: [f64; 3], inertial: [f64; 3], pv: [f64; 3],
}
#[derive(Clone, Copy, Debug)]
pub struct Joint { pub a: usize, pub b: usize, pub la: (f64, f64), pub lb: (f64, f64), lam: [f64; 2], k: [f64; 2], c0: [f64; 2] }
/// One antagonist pair per joint. Positive torque raises the relative angle.
#[derive(Clone, Copy, Debug)]
pub struct Pair { pub lo: f64, pub hi: f64, pub peak: [f64; 2], pub vmax: f64, pub stop: f64, pub passive: f64 }
#[derive(Clone, Copy, Default, Debug)]
pub struct Contact {
    key: u32, pub a: usize, pub b: usize, // b >= STATIC means the fixed world
    pub sa: usize, pub sb: usize,
    pub pt: (f64, f64), pub n: (f64, f64), // n points from b to a
    ra: (f64, f64), rb: (f64, f64), gap0: f64, mu: f64,
    pub lam: [f64; 2], k: [f64; 2],
}
pub const STATIC: usize = 1000;

#[derive(Clone, Copy, Debug)]
pub struct Case { pub rim: f64, pub near: f64, pub width: f64, pub depth: f64, pub core_u: f64, pub core_th: f64, pub strength: f64, pub mu: f64, pub junk: usize, pub seed: u64 }

#[derive(Clone)]
pub struct Rng(pub u64);
impl Rng {
    pub fn next(&mut self) -> u64 { self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15); let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9); z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB); z ^ (z >> 31) }
    pub fn u(&mut self) -> f64 { (self.next() >> 11) as f64 / (1u64 << 53) as f64 }
    pub fn range(&mut self, a: f64, b: f64) -> f64 { a + (b - a) * self.u() }
    pub fn normal(&mut self) -> f64 { let a = self.u().max(1e-300); let b = self.u(); sqrt(-2.0 * libm::log(a)) * cos(2.0 * PI * b) }
}

#[derive(Clone)]
pub struct Sim {
    pub case: Case, pub bodies: Vec<Body>, pub fixed: Vec<Shape>, pub joints: Vec<Joint>, pub pairs: [Pair; NJ],
    pub act: [f64; NM], pub force: [f64; NM], pub contacts: Vec<Contact>, old: Vec<Contact>, pub steps: usize,
    pub iters: usize, pub cap: f64, pub grow: f64,
    tau0: [f64; NJ], kd: [f64; NJ], // torque at the start of the step, and minus its slope per radian of joint motion
}

fn rot(t: f64, p: (f64, f64)) -> (f64, f64) { let (s, c) = (sin(t), cos(t)); (c * p.0 - s * p.1, s * p.0 + c * p.1) }
fn sub(a: (f64, f64), b: (f64, f64)) -> (f64, f64) { (a.0 - b.0, a.1 - b.1) }
fn dot(a: (f64, f64), b: (f64, f64)) -> f64 { a.0 * b.0 + a.1 * b.1 }
fn closest(p: (f64, f64), a: (f64, f64), b: (f64, f64)) -> (f64, f64) {
    let d = sub(b, a); let l = dot(d, d); let t = if l > 1e-14 { (dot(sub(p, a), d) / l).clamp(0.0, 1.0) } else { 0.0 };
    (a.0 + t * d.0, a.1 + t * d.1)
}
fn rad(d: f64) -> f64 { d * PI / 180.0 }

pub fn pairs(strength: f64) -> [Pair; NJ] {
    let p = |lo: f64, hi: f64, plus: f64, minus: f64, vmax: f64, stop: f64, passive: f64| Pair { lo: rad(lo), hi: rad(hi), peak: [plus * strength, minus * strength], vmax, stop, passive };
    [p(-5.0, 97.0, 300.0, 130.0, 10.0, 900.0, 3.0),    // trunk on the pelvis: + extends
     p(-215.0, -10.0, 75.0, 65.0, 20.0, 150.0, 0.35),  // shoulder: + raises the arm forward
     p(2.0, 145.0, 62.0, 48.0, 25.0, 120.0, 0.25),     // elbow: + flexes
     p(-75.0, 75.0, 10.0, 9.0, 28.0, 30.0, 0.05),      // wrist
     p(-70.0, 60.0, 1.4, 3.6, 30.0, 8.0, 0.008),       // finger: - closes
     p(-60.0, 70.0, 3.6, 1.4, 30.0, 8.0, 0.008)]       // thumb: + closes
}

impl Sim {
    /// `hand`: optional start point of the grip centre (metres, world). None starts from a standing rest pose.
    pub fn new(case: Case, hand: Option<(f64, f64, f64)>) -> Sim {
        let mut rng = Rng(case.seed ^ 0xA11CE);
        let q = match hand { None => [rad(82.0), rad(-160.0), rad(75.0), 0.0, rad(10.0), rad(-10.0)], Some((x, y, open)) => pose_for(x, y, open) };
        let link = |m: f64, i: f64, shapes: Vec<Shape>| Body { m, i, shapes, ..Default::default() };
        let rod = |l: f64, r: f64| vec![Shape { a: (-l / 2.0, 0.0), b: (l / 2.0, 0.0), r }];
        let digit = |s: f64| { // hinge at (-.035, 0); the tip turns inward, towards s
            let k = (0.012, 0.0); let e = (0.012 + 0.036 * cos(rad(38.0)), s * 0.036 * sin(rad(38.0)));
            vec![Shape { a: (-0.030, 0.0), b: k, r: 0.0085 }, Shape { a: k, b: e, r: 0.0085 }] };
        let mut bodies = vec![
            link(38.0, 38.0 * 0.021, vec![Shape { a: (-0.25, 0.0), b: (0.15, 0.0), r: 0.09 }]),
            link(2.2, 2.2 * 0.0085, rod(UL, 0.045)), link(1.3, 1.3 * 0.0062, rod(FL, 0.035)),
            link(0.36, 0.36 * 0.0011, vec![Shape { a: (-0.03, 0.0), b: (0.028, 0.0), r: 0.016 }]),
            link(0.08, 6.0e-5, digit(-1.0)), link(0.08, 6.0e-5, digit(1.0))];
        // Forward kinematics from the joint angles.
        let la = [(0.0, 0.0), (TL / 2.0, 0.0), (UL / 2.0, 0.0), (FL / 2.0, 0.0), (PL / 2.0, 0.017), (PL / 2.0, -0.017)];
        let lb = [(-TL / 2.0, 0.0), (-UL / 2.0, 0.0), (-FL / 2.0, 0.0), (-PL / 2.0, 0.0), (-0.035, 0.0), (-0.035, 0.0)];
        let parent = [STATIC, 0, 1, 2, 3, 3];
        let mut joints = vec![];
        for j in 0..NJ {
            let (base, th) = if j == 0 { (PELVIS, 0.0) } else { let b = &bodies[parent[j]]; let r = rot(b.p[2], la[j]); ((b.p[0] + r.0, b.p[1] + r.1), b.p[2]) };
            let t = th + q[j]; let r = rot(t, lb[j]); bodies[j].p = [base.0 - r.0, base.1 - r.1, t];
            joints.push(Joint { a: parent[j], b: j, la: if j == 0 { PELVIS } else { la[j] }, lb: lb[j], lam: [0.0; 2], k: [1e5; 2], c0: [0.0; 2] });
        }
        let (n, w, rim, fl) = (case.near, case.width, case.rim, case.rim - case.depth);
        let t = 0.008;
        let fixed = vec![Shape { a: (n, fl), b: (n, rim), r: t }, Shape { a: (n + w, fl), b: (n + w, rim), r: t },
            Shape { a: (n, fl), b: (n + w, fl), r: t }, Shape { a: (-3.0, -0.05), b: (4.0, -0.05), r: 0.05 }];
        let cx = n + 0.055 + case.core_u * (w - 0.11);
        let core = vec![Shape { a: (-0.02, 0.0), b: (0.02, 0.0), r: 0.008 }, Shape { a: (-0.021, -0.003), b: (-0.021, 0.003), r: 0.014 }, Shape { a: (0.021, -0.003), b: (0.021, 0.003), r: 0.014 }];
        let mut c = link(0.045, 0.045 * 5.2e-4, core); c.p = [cx, fl + 0.03 + 0.012 * sin(case.core_th).abs(), case.core_th]; bodies.push(c);
        // Loose rubbish: empty cans (seen end on) and crumpled paper, dropped beside or on the core.
        for k in 0..case.junk {
            let (r, m) = if rng.u() < 0.5 { (0.033, 0.03) } else { (rng.range(0.018, 0.028), 0.012) };
            let x = rng.range(n + r + 0.02, n + w - r - 0.02);
            let mut b = link(m, 0.6 * m * r * r, vec![Shape { a: (-0.001, 0.0), b: (0.001, 0.0), r }]);
            b.p = [x, fl + 0.075 + 0.07 * k as f64, 0.0]; bodies.push(b);
        }
        let mut s = Sim { case, bodies, fixed, joints, pairs: pairs(case.strength), act: [0.02; NM], force: [0.0; NM], contacts: vec![], old: vec![], steps: 0, iters: ITERS, cap: 1e5, grow: 1e7, tau0: [0.0; NJ], kd: [0.0; NJ] };
        // Let the rubbish settle with the arm frozen, then set the muscles to carry the arm.
        let keep: Vec<_> = s.bodies[..ARM].iter().map(|b| b.p).collect();
        let far: Vec<_> = keep.iter().map(|p| [p[0], p[1] + 5.0, p[2]]).collect();
        for _ in 0..170 { for j in 0..ARM { s.bodies[j].p = far[j]; s.bodies[j].v = [0.0; 3]; } s.solve(true); }
        for j in 0..ARM { s.bodies[j].p = keep[j]; s.bodies[j].v = [0.0; 3]; s.bodies[j].pv = [0.0; 3]; }
        for b in s.bodies[ARM..].iter_mut() { b.v = [0.0; 3]; }
        s.contacts.clear(); s.steps = 0;
        let hold = s.gravity_hold(); s.act = s.excite_for(&hold, 0.02);
        s
    }
    pub fn q(&self) -> [f64; NJ] { let b = &self.bodies; [b[0].p[2], b[1].p[2] - b[0].p[2], b[2].p[2] - b[1].p[2], b[3].p[2] - b[2].p[2], b[4].p[2] - b[3].p[2], b[5].p[2] - b[3].p[2]] }
    pub fn qd(&self) -> [f64; NJ] { let b = &self.bodies; [b[0].v[2], b[1].v[2] - b[0].v[2], b[2].v[2] - b[1].v[2], b[3].v[2] - b[2].v[2], b[4].v[2] - b[3].v[2], b[5].v[2] - b[3].v[2]] }
    pub fn world(&self, i: usize, p: (f64, f64)) -> (f64, f64) { let b = &self.bodies[i]; let r = rot(b.p[2], p); (b.p[0] + r.0, b.p[1] + r.1) }
    /// Point between the digits, 55 mm past the palm joint.
    pub fn grip(&self) -> (f64, f64) { self.world(3, (PL / 2.0 + 0.055, 0.0)) }
    /// Joint torques that carry the weight of the arm alone in this pose. It uses the body, not the objects.
    pub fn gravity_hold(&self) -> [f64; NJ] {
        let mut t = [0.0; NJ]; let kids: [&[usize]; NJ] = [&[0, 1, 2, 3, 4, 5], &[1, 2, 3, 4, 5], &[2, 3, 4, 5], &[3, 4, 5], &[4], &[5]];
        for j in 0..NJ { let b = &self.bodies[j]; let r = rot(b.p[2], self.joints[j].lb); let x = b.p[0] + r.0;
            for &k in kids[j] { t[j] -= self.bodies[k].m * G * (self.bodies[k].p[0] - x); } }
        t
    }
    /// Force factors at a joint: (length factor of each muscle). Fibre length runs from 0.62 to 1.38 of optimum over the range.
    fn fl(&self, j: usize, q: f64) -> [f64; 2] {
        let p = &self.pairs[j]; let s = ((q - p.lo) / (p.hi - p.lo)).clamp(-0.2, 1.2);
        let f = |l: f64| { let z = (l - 1.0) / 0.55; exp(-z * z) };
        [f(1.38 - 0.76 * s), f(0.62 + 0.76 * s)] // the muscle that raises q shortens as q rises
    }
    /// Excitations that give the wanted torque at zero speed for a body of nominal strength, with a common co-contraction.
    pub fn excite_for(&self, tau: &[f64; NJ], co: f64) -> [f64; NM] {
        let q = self.q(); let nominal = pairs(1.0); let mut u = [0.0; NM];
        for j in 0..NJ { let f = self.fl(j, q[j]); let (a, b) = (f[0] * nominal[j].peak[0], f[1] * nominal[j].peak[1]);
            let t = tau[j]; u[2 * j] = (co + t.max(0.0) / a).min(1.0); u[2 * j + 1] = (co + (-t).max(0.0) / b).min(1.0); }
        u
    }
    fn muscles(&mut self, exc: &[f64; NM]) {
        let (q, qd) = (self.q(), self.qd());
        for j in 0..NJ {
            let p = self.pairs[j]; let f = self.fl(j, q[j]); let (mut t, mut kd) = (0.0, 0.0);
            for s in 0..2 {
                let m = 2 * j + s; let u = exc[m].clamp(0.0, 1.0);
                let tc = if u > self.act[m] { 0.025 } else { 0.05 }; self.act[m] += (u - self.act[m]) * DT / (tc + DT);
                let sign = if s == 0 { 1.0 } else { -1.0 };
                let v = (sign * qd[j] / p.vmax).clamp(-1.0, 1.0); // positive = shortening, relative to the greatest speed
                let (fv, dfv) = if v >= 0.0 { let d = 1.0 + 4.0 * v; ((1.0 - v) / d, -5.0 / (d * d)) } else { let d = 1.0 - 7.56 * v; (1.4 - 0.4 * (1.0 + v) / d, -0.4 * 8.56 / (d * d)) };
                let g = p.peak[s] * f[s] * self.act[m]; self.force[m] = g * fv / p.peak[s];
                t += sign * g * fv; kd += -g * dfv / p.vmax / DT;
            }
            let b = p.passive / DT; kd += b; t -= p.passive * qd[j]; // tissue damping
            if q[j] < p.lo { t += p.stop * (p.lo - q[j]); kd += p.stop + 0.02 * p.stop / DT; t -= 0.02 * p.stop * qd[j]; }
            if q[j] > p.hi { t -= p.stop * (q[j] - p.hi); kd += p.stop + 0.02 * p.stop / DT; t -= 0.02 * p.stop * qd[j]; }
            // The linearisation is about the present speed: t(dq) = t0 - kd (dq - qd DT).
            self.tau0[j] = t; self.kd[j] = kd;
        }
    }
    fn collide(&mut self) {
        std::mem::swap(&mut self.contacts, &mut self.old); self.contacts.clear();
        let nb = self.bodies.len();
        let mut ws: Vec<(usize, usize, Shape)> = Vec::with_capacity(24);
        for (i, b) in self.bodies.iter().enumerate() { let (s, c) = (sin(b.p[2]), cos(b.p[2])); for (k, h) in b.shapes.iter().enumerate() {
            let t = |p: (f64, f64)| (b.p[0] + c * p.0 - s * p.1, b.p[1] + s * p.0 + c * p.1); ws.push((i, k, Shape { a: t(h.a), b: t(h.b), r: h.r })); } }
        for x in 0..ws.len() {
            let (i, k, a) = ws[x];
            for (f, s) in self.fixed.clone().iter().enumerate() { if (i < ARM) && f == 3 { continue; } self.pair(i, k, &a, STATIC, f, s); }
            for y in x + 1..ws.len() { let (j, l, b) = ws[y];
                if i == j || (j < ARM && !(i == 4 && j == 5)) || (i == 0) { continue; }
                self.pair(i, k, &a, j, l, &b); }
        }
        let _ = nb;
    }
    fn pair(&mut self, i: usize, k: usize, a: &Shape, j: usize, l: usize, b: &Shape) {
        const MARGIN: f64 = 0.02; let rr = a.r + b.r; let m = rr + MARGIN;
        if a.a.0.min(a.b.0) > b.a.0.max(b.b.0) + m || b.a.0.min(b.b.0) > a.a.0.max(a.b.0) + m || a.a.1.min(a.b.1) > b.a.1.max(b.b.1) + m || b.a.1.min(b.b.1) > a.a.1.max(a.b.1) + m { return; }
        let c = [(a.a, closest(a.a, b.a, b.b)), (a.b, closest(a.b, b.a, b.b)), (closest(b.a, a.a, a.b), b.a), (closest(b.b, a.a, a.b), b.b)];
        let d: Vec<f64> = c.iter().map(|(p, q)| { let e = sub(*p, *q); sqrt(dot(e, e)) }).collect();
        let mut one = 0; for n in 1..4 { if d[n] < d[one] - 1e-12 { one = n; } }
        if d[one] > m { return; }
        let mut two = None; let mut best = 0.012; // a second support point, for flat contact
        for n in 0..4 { if n != one && d[n] < rr + 0.004 { let e = sub(c[n].0, c[one].0); let s = sqrt(dot(e, e)); if s > best { best = s; two = Some(n); } } }
        for n in [Some(one), two].into_iter().flatten() {
            let (p, q) = c[n]; if d[n] < 1e-9 { continue; }
            let nrm = ((p.0 - q.0) / d[n], (p.1 - q.1) / d[n]);
            let pt = (q.0 + nrm.0 * (b.r + (d[n] - rr) * 0.5), q.1 + nrm.1 * (b.r + (d[n] - rr) * 0.5));
            let key = ((i as u32) << 20) | ((k as u32) << 16) | (((j % 16 + if j >= STATIC { 16 } else { 0 }) as u32) << 8) | ((l as u32) << 4) | n as u32;
            let pa = &self.bodies[i].p; let ra = (pt.0 - pa[0], pt.1 - pa[1]);
            let rb = if j < STATIC { let pb = &self.bodies[j].p; (pt.0 - pb[0], pt.1 - pb[1]) } else { (0.0, 0.0) };
            let skin = |i: usize| i < ARM; let mu = if skin(i) || (j < STATIC && skin(j)) { self.case.mu } else { 0.45 };
            let mut ct = Contact { key, a: i, b: j, sa: k, sb: l, pt, n: nrm, ra, rb, gap0: d[n] - rr, mu, lam: [0.0; 2], k: [2e3; 2] };
            if let Some(o) = self.old.iter().find(|o| o.key == key) { for r in 0..2 { ct.lam[r] = o.lam[r] * 0.98; ct.k[r] = (o.k[r] * 0.98).clamp(2e3, self.cap); } }
            self.contacts.push(ct);
        }
    }
    fn solve(&mut self, frozen: bool) {
        self.collide();
        let first = if frozen { ARM } else { 0 };
        for b in self.bodies.iter_mut() {
            b.p0 = b.p; let ay = ((b.v[1] - b.pv[1]) / DT / G).clamp(0.0, 1.0);
            b.inertial = [b.p[0] + b.v[0] * DT, b.p[1] + b.v[1] * DT + G * DT * DT, b.p[2] + b.v[2] * DT];
            b.pv = b.v; b.p = [b.p[0] + b.v[0] * DT, b.p[1] + b.v[1] * DT + G * DT * DT * ay, b.p[2] + b.v[2] * DT];
        }
        if frozen { for b in self.bodies[..ARM].iter_mut() { b.p = b.p0; } }
        for n in 0..self.joints.len() { let j = self.joints[n]; let c = self.joint_c(&j, true); let j = &mut self.joints[n];
            for r in 0..2 { j.c0[r] = c.0[r] * 0.95; j.lam[r] *= 0.99; j.k[r] = (j.k[r] * 0.99).clamp(1e4, 1e10); } }
        let (cap, grow) = (self.cap, self.grow); let nb = self.bodies.len(); let h2 = 1.0 / (DT * DT);
        for _ in 0..self.iters {
            for i in first..nb {
                let b = &self.bodies[i]; let (mm, ii) = (b.m * h2, b.i * h2);
                let mut h = [mm, 0.0, 0.0, mm, 0.0, ii]; // xx xy xt yy yt tt
                let mut g = [mm * (b.p[0] - b.inertial[0]), mm * (b.p[1] - b.inertial[1]), ii * (b.p[2] - b.inertial[2])];
                if i < ARM { for (n, j) in self.joints.iter().enumerate() {
                    if j.a != i && j.b != i { continue; }
                    let (c, ra, rb) = self.joint_c(j, false); let (s, r) = if j.b == i { (1.0, rb) } else { (-1.0, ra) };
                    for ax in 0..2 {
                        let f = j.k[ax] * (c[ax] - j.c0[ax]) + j.lam[ax]; let jt = if ax == 0 { -s * r.1 } else { s * r.0 };
                        g[ax] += s * f; g[2] += jt * f; let k = j.k[ax];
                        if ax == 0 { h[0] += k; h[2] += k * s * jt; } else { h[3] += k; h[4] += k * s * jt; }
                        h[5] += k * jt * jt + (f * if ax == 0 { r.0 } else { r.1 }).abs();
                    }
                    let rel = self.rel(n) ; let t = self.tau0[n] - self.kd[n] * rel;
                    g[2] -= s * t; h[5] += self.kd[n];
                } }
                for c in self.contacts.iter() {
                    if c.a != i && c.b != i { continue; }
                    let (s, r) = if c.a == i { (1.0, c.ra) } else { (-1.0, c.rb) };
                    let v = self.contact_c(c); let f = contact_f(c, v);
                    if c.lam[0] == 0.0 && f[0] == 0.0 { continue; }
                    for (ax, d) in [c.n, (-c.n.1, c.n.0)].into_iter().enumerate() {
                        let (jx, jy) = (s * d.0, s * d.1); let jt = s * (r.0 * d.1 - r.1 * d.0); let k = c.k[ax];
                        g[0] += jx * f[ax]; g[1] += jy * f[ax]; g[2] += jt * f[ax];
                        h[0] += k * jx * jx; h[1] += k * jx * jy; h[2] += k * jx * jt; h[3] += k * jy * jy; h[4] += k * jy * jt; h[5] += k * jt * jt;
                    }
                }
                let d = ldl(&h, &g); let b = &mut self.bodies[i]; for a in 0..3 { b.p[a] -= d[a]; }
            }
            if !frozen { for n in 0..self.joints.len() { let j = self.joints[n]; let c = self.joint_c(&j, false).0; let j = &mut self.joints[n];
                for r in 0..2 { let e = c[r] - j.c0[r]; j.lam[r] += j.k[r] * e; j.k[r] = (j.k[r] + 3e8 * e.abs()).min(1e10); } } }
            for n in 0..self.contacts.len() { let c = self.contacts[n]; let v = self.contact_c(&c); let f = contact_f(&c, v); let c = &mut self.contacts[n];
                if f[0] < 0.0 { c.k[0] = (c.k[0] + grow * v[0].abs()).min(cap); }
                if f[1].abs() < c.mu * f[0].abs() { c.k[1] = (c.k[1] + grow * v[1].abs()).min(cap); }
                c.lam = f; }
        }
        for b in self.bodies.iter_mut() { for a in 0..3 { b.v[a] = (b.p[a] - b.p0[a]) / DT; } }
        self.steps += 1;
    }
    fn rel(&self, n: usize) -> f64 { // joint motion beyond the constant-speed prediction
        let j = &self.joints[n]; let b = &self.bodies[j.b]; let mut d = b.p[2] - b.p0[2] - b.pv[2] * DT;
        if j.a < STATIC { let a = &self.bodies[j.a]; d -= a.p[2] - a.p0[2] - a.pv[2] * DT; } d
    }
    fn joint_c(&self, j: &Joint, start: bool) -> ([f64; 2], (f64, f64), (f64, f64)) {
        let at = |i: usize| if start { self.bodies[i].p0 } else { self.bodies[i].p };
        let b = at(j.b); let rb = rot(b[2], j.lb);
        let (ra, a) = if j.a < STATIC { let a = at(j.a); (rot(a[2], j.la), (a[0], a[1])) } else { ((0.0, 0.0), j.la) };
        ([b[0] + rb.0 - a.0 - ra.0, b[1] + rb.1 - a.1 - ra.1], ra, rb)
    }
    fn contact_c(&self, c: &Contact) -> [f64; 2] {
        let mv = |i: usize, r: (f64, f64)| { let b = &self.bodies[i]; let t = b.p[2] - b.p0[2]; (b.p[0] - b.p0[0] - t * r.1, b.p[1] - b.p0[1] + t * r.0) };
        let mut d = mv(c.a, c.ra); if c.b < STATIC { d = sub(d, mv(c.b, c.rb)); }
        let g = if c.gap0 < 0.0 { 0.1 * c.gap0 } else { c.gap0 }; // remove 10% of an old penetration in each step
        [g + dot(d, c.n), dot(d, (-c.n.1, c.n.0))]
    }
    pub fn step(&mut self, exc: &[f64; NM]) { self.muscles(exc); self.solve(false); }
    pub fn joint_error(&self) -> f64 { self.joints.iter().map(|j| { let c = self.joint_c(j, false).0; sqrt(c[0] * c[0] + c[1] * c[1]) }).fold(0.0, f64::max) }
    pub fn worst_gap(&self) -> f64 { self.contacts.iter().map(|c| c.gap0).fold(0.0, f64::min) }
    pub fn finite(&self) -> bool { self.bodies.iter().all(|b| b.p.iter().chain(b.v.iter()).all(|x| x.is_finite() && x.abs() < 500.0)) }
    /// Normal force (N) of contacts between body a and body b (or the world).
    pub fn push(&self, a: usize, b: usize) -> f64 { self.contacts.iter().filter(|c| (c.a == a && c.b == b) || (c.a == b && c.b == a)).map(|c| -c.lam[0]).sum() }
}
fn contact_f(c: &Contact, v: [f64; 2]) -> [f64; 2] {
    let n = (c.k[0] * v[0] + c.lam[0]).min(0.0); let b = c.mu * n.abs(); [n, (c.k[1] * v[1] + c.lam[1]).clamp(-b, b)]
}
fn ldl(h: &[f64; 6], g: &[f64; 3]) -> [f64; 3] {
    let d0 = h[0]; let l1 = h[1] / d0; let l2 = h[2] / d0; let d1 = h[3] - l1 * h[1]; let m = h[4] - l2 * h[1]; let l3 = m / d1; let d2 = h[5] - l2 * h[2] - l3 * m;
    let y1 = g[1] - l1 * g[0]; let y2 = g[2] - l2 * g[0] - l3 * y1; let z = y2 / d2; let y = y1 / d1 - l3 * z; [g[0] / d0 - l1 * y - l2 * z, y, z]
}
/// Joint angles that put the grip centre at (x, y) with the hand pointing down, as near as the ranges permit.
pub fn pose_for(x: f64, y: f64, open: f64) -> [f64; NJ] {
    let mut best = (1e9, [0.0; NJ]);
    for k in 0..48 { for tilt in [-90.0, -75.0, -105.0, -60.0] {
        let t = rad(92.0 - 2.0 * k as f64); let h = rad(tilt); let (sx, sy) = (PELVIS.0 + TL * cos(t), PELVIS.1 + TL * sin(t));
        let (wx, wy) = (x - (PL + 0.055) * cos(h), y - (PL + 0.055) * sin(h)); let (dx, dy) = (wx - sx, wy - sy); let d = sqrt(dx * dx + dy * dy);
        let reach = d.clamp(0.12, UL + FL - 0.004); let ce = (reach * reach - UL * UL - FL * FL) / (2.0 * UL * FL); let e = libm::acos(ce.clamp(-1.0, 1.0));
        let u = libm::atan2(dy, dx) - libm::atan2(FL * sin(e), UL + FL * cos(e)); let q = [t, u - t, e, h - u - e, rad(open), rad(-open)];
        let p = pairs(1.0); let mut cost = 40.0 * (d - reach).abs() + 0.25 * (rad(80.0) - t).max(0.0) + 0.15 * (h - rad(-90.0)).abs() + 0.12 * q[3].abs();
        for j in 0..4 { cost += 20.0 * ((p[j].lo + 0.05 - q[j]).max(0.0) + (q[j] - p[j].hi + 0.05).max(0.0)); }
        if cost < best.0 { best = (cost, q); } } }
    best.1
}
