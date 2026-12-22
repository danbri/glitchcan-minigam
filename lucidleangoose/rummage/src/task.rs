//! The task: cases, senses, the training judge, and the scripted opponent.
use crate::sim::*;
use libm::{exp, sqrt};
pub const NT: usize = 9;                          // touch signals
pub const NOBS: usize = NJ * 2 + NM + NT * 3 + 6; // what the policy senses
pub const NPRIV: usize = NOBS + 24;               // the critic (training only) also sees the true state
pub const LIMIT: usize = 300;                     // 10 s
pub const HOLD: usize = 10;                       // 1/3 s

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Set { Practice, Height, Place, Strength, All }
pub fn draw(set: Set, rng: &mut Rng) -> Case {
    let outside = |rng: &mut Rng, a: f64, b: f64, c: f64, d: f64| if rng.u() < 0.5 { rng.range(a, b) } else { rng.range(c, d) };
    let rim = if matches!(set, Set::Height | Set::All) { outside(rng, 0.54, 0.60, 0.72, 0.78) } else { rng.range(0.61, 0.71) };
    let core_u = if matches!(set, Set::Place | Set::All) { outside(rng, 0.0, 0.15, 0.85, 1.0) } else { rng.range(0.2, 0.8) };
    let strength = if matches!(set, Set::Strength | Set::All) { outside(rng, 0.65, 0.8, 1.2, 1.4) } else { rng.range(0.85, 1.15) };
    Case { rim, core_u, strength, near: rng.range(0.29, 0.35), width: rng.range(0.32, 0.40), depth: rng.range(0.22, 0.28), core_th: rng.range(-3.1, 3.1), mu: rng.range(0.6, 1.0), junk: (rng.u() * 4.0) as usize, seed: rng.next() }
}
#[derive(Clone)]
pub struct Env { pub sim: Sim, pub t: usize, pub held: usize, pub touch: [f64; NT], fast: [f64; NT], slow: [f64; NT], last: [f64; 5], core0: f64, phi: f64, pub done: bool, pub won: bool, pub effort: f64, pub touched: bool, pub had: bool, pub top: f64, pub overlap: f64 }
impl Env {
    pub fn new(case: Case, hand: Option<(f64, f64, f64)>) -> Env {
        let sim = Sim::new(case, hand); let core0 = sim.bodies[CORE].p[1];
        let mut e = Env { sim, t: 0, held: 0, touch: [0.0; NT], fast: [0.0; NT], slow: [0.0; NT], last: [0.0; 5], core0, phi: 0.0, done: false, won: false, effort: 0.0, touched: false, had: false, top: 0.0, overlap: 0.0 }; e.phi = e.potential(); e
    }
    /// Practice also starts part-way through the task. Tests always start from the standing rest pose.
    pub fn practice(rng: &mut Rng) -> Env {
        let c = draw(Set::Practice, rng); let z = rng.u(); if z < 0.3 { return Env::new(c, None); }
        let fl = c.rim - c.depth; let cx = c.near + 0.055 + c.core_u * (c.width - 0.11); let (lo, hi) = (c.near + 0.075, c.near + c.width - 0.075);
        if z < 0.55 { for _ in 0..4 { // the open hand is already around the core
            let mut e = Env::new(c, Some(((cx + 0.012 * rng.normal()).clamp(lo, hi), fl + rng.range(0.04, 0.07), rng.range(15.0, 50.0)))); let mut s = e.sim.clone(); let u = s.act; s.step(&u);
            if s.worst_gap() > -0.002 { e.t = 180; return e; } } }
        let h = if z < 0.75 { ((cx + 0.02 * rng.normal()).clamp(lo, hi), fl + rng.range(0.09, 0.16) , rng.range(20.0, 50.0)) } else { (rng.range(lo, hi), rng.range(c.rim, c.rim + 0.2), rng.range(-10.0, 50.0)) };
        let mut e = Env::new(c, Some(h)); e.t = 120; e
    }
    pub fn gripped(&self) -> bool {
        // Both digits press the core, from opposite sides.
        let mut n = [(0.0, 0.0); 2]; for c in &self.sim.contacts { for d in 0..2 { if c.a == 4 + d && c.b == CORE { n[d].0 += c.n.0 * -c.lam[0]; n[d].1 += c.n.1 * -c.lam[0]; } } }
        let l = |a: (f64, f64)| sqrt(a.0 * a.0 + a.1 * a.1); let (a, b) = (l(n[0]), l(n[1]));
        a > 0.5 && b > 0.5 && n[0].0 * n[1].0 + n[0].1 * n[1].1 < -0.3 * a * b
    }
    fn way(&self) -> f64 { // the hand's path to the core, over the rim
        let c = &self.sim.case; let g = self.sim.grip(); let k = self.sim.bodies[CORE].p; let d = |a: (f64, f64), b: (f64, f64)| sqrt((a.0 - b.0).powi(2) + (a.1 - b.1).powi(2));
        let (lo, hi) = (c.near + 0.03, c.near + c.width - 0.03); let k = (k[0], k[1]);
        if (g.0 > lo && g.0 < hi) || k.1 > c.rim { d(g, k) } else { let top = (k.0.clamp(lo + 0.03, hi - 0.03), c.rim + 0.12); d(g, top) + d(top, k) }
    }
    fn potential(&self) -> f64 {
        let k = self.sim.bodies[CORE].p; let g = self.gripped(); let goal = self.sim.case.rim + 0.10; let up = ((k[1] - self.core0) / (goal - self.core0)).clamp(0.0, 1.0);
        let d = self.way(); -2.0 * d + 0.4 * exp(-(d / 0.04) * (d / 0.04)) + if g { 0.8 + 4.0 * up } else { 0.15 * ((self.sim.push(4, CORE) > 0.2) as u8 + (self.sim.push(5, CORE) > 0.2) as u8) as f64 }
    }
    pub fn step(&mut self, exc: &[f64; NM]) -> f64 {
        let mut tc = [0.0; NT];
        for _ in 0..SUB { self.sim.step(exc); self.overlap = self.overlap.min(self.sim.worst_gap()); for c in &self.sim.contacts { let f = -c.lam[0]; if f <= 0.0 { continue; }
            for (i, k) in [(c.a, c.sa), (c.b, c.sb)] { let z = match (i, k) { (4, 0) => 0, (4, _) => 1, (5, 0) => 2, (5, _) => 3, (3, _) => 4, (2, _) => 5, (1, _) | (0, _) => 6, _ => continue };
                tc[z] += f / SUB as f64; if z == 1 { tc[7] += c.lam[1] / SUB as f64; } if z == 3 { tc[8] += c.lam[1] / SUB as f64; } } } }
        for z in 0..NT { let x: f64 = tc[z]; self.touch[z] = x / (x.abs() + 6.0) * 1.5; self.fast[z] += 0.12 * (self.touch[z] - self.fast[z]); self.slow[z] += 0.02 * (self.touch[z] - self.slow[z]); }
        if self.touch[..5].iter().any(|x| *x > 0.05) { let q = self.sim.q(); self.last = [q[0] - 1.0, q[1] + 2.0, q[2] - 1.3, q[3], 1.0]; }
        self.t += 1; let work: f64 = exc.iter().map(|x| x * x).sum(); self.effort += work;
        let phi = self.potential(); let mut r = 0.99 * phi - self.phi - 0.004 * work - 0.01; self.phi = phi;
        let c = self.sim.case; let k = self.sim.bodies[CORE].p;
        let grip = self.gripped(); self.had |= grip; self.touched |= self.sim.push(4, CORE) + self.sim.push(5, CORE) > 0.2; if grip { self.top = self.top.max(k[1] - self.core0); }
        if grip && k[1] > c.rim + 0.06 { self.held += 1; r += 0.15; } else { self.held = 0; }
        if self.held >= HOLD { self.won = true; self.done = true; r += 5.0; }
        if !self.sim.finite() { self.done = true; r = -5.0; }
        if k[1] < c.rim - c.depth - 0.03 { self.done = true; r -= 2.0; } // the core is on the ground outside
        if self.t >= LIMIT { self.done = true; }
        r
    }
    pub fn sense(&self, o: &mut [f32]) {
        let (q, qd) = (self.sim.q(), self.sim.qd()); let mut n = 0; let mut put = |x: f64| { o[n] = x.clamp(-4.0, 4.0) as f32; n += 1; };
        for j in 0..NJ { let p = &self.sim.pairs[j]; put((2.0 * (q[j] - p.lo) / (p.hi - p.lo) - 1.0) * 1.5); }
        for j in 0..NJ { put(qd[j] * if j < 4 { 0.4 } else { 0.15 }); }
        for m in 0..NM { put(2.0 * self.sim.force[m]); }
        for z in 0..NT { put(self.touch[z]); } for z in 0..NT { put(2.0 * self.fast[z]); } for z in 0..NT { put(4.0 * self.slow[z]); }
        for x in self.last { put(x); } put(self.t as f64 / 150.0 - 1.0);
    }
    pub fn judge(&self, o: &mut [f32]) {
        self.sense(o); let s = &self.sim; let c = &s.case; let g = s.grip(); let k = &s.bodies[CORE]; let mut n = NOBS; let mut put = |x: f64| { o[n] = x.clamp(-4.0, 4.0) as f32; n += 1; };
        for x in [(k.p[0] - g.0) * 5.0, (k.p[1] - g.1) * 5.0, sin(k.p[2]), cos(k.p[2]), k.v[0], k.v[1], (c.rim - g.1) * 4.0, (c.near - g.0) * 4.0, (c.width - 0.36) * 20.0, (c.depth - 0.25) * 30.0, (c.strength - 1.0) * 5.0, (c.mu - 0.8) * 5.0,
            self.way() * 3.0, self.gripped() as u8 as f64, self.held as f64 / 5.0, (k.p[1] - c.rim) * 5.0, self.phi, 1.0] { put(x); }
        for b in 0..3 { if let Some(b) = s.bodies.get(CORE + 1 + b) { put((b.p[0] - g.0) * 5.0); put((b.p[1] - g.1) * 5.0); } else { put(3.0); put(-3.0); } }
    }
}
use libm::{cos, sin};

/// The scripted opponent. Same senses, same muscles. It uses weight compensation and position feedback for a body of nominal
/// strength, feels for a contact, closes, judges the width of what it holds, and lifts or tries another place.
#[derive(Clone, Debug)]
pub struct Script { pub p: [f64; 14], phase: u8, t: f64, x: f64, y: f64, tries: usize, goal: (f64, f64) }
/// x of the first try, step to the next, second step, height over the bin, speed down, contact level, close time, squeeze, narrowest, widest, lift speed, stiffness, damping, opening
pub const P0: [f64; 14] = [0.50, 0.08, -0.08, 0.90, 0.35, 0.25, 0.35, 1.5, -0.45, 0.45, 0.45, 1.0, 0.12, 40.0];
impl Script {
    pub fn new(p: [f64; 14]) -> Script { Script { p, phase: 0, t: 0.0, x: p[0], y: p[3], tries: 0, goal: (0.25, 0.9) } }
    pub fn act(&mut self, e: &Env) -> [f64; NM] {
        let p = self.p; let dt = SUB as f64 * DT; self.t += dt; let q = e.sim.q(); let qd = e.sim.qd(); let hand = e.touch[..5].iter().cloned().fold(0.0, f64::max); let mut squeeze = -0.4;
        match self.phase {
            0 => { let v = 0.9 * dt; let d = (self.x - self.goal.0, p[3] - self.goal.1); let l = sqrt(d.0 * d.0 + d.1 * d.1); if l > v { self.goal.0 += d.0 / l * v; self.goal.1 += d.1 / l * v; } else { self.goal = (self.x, p[3]); if self.t > 0.9 { self.phase = 1; self.t = 0.0; } } }
            1 => { self.goal.1 -= p[4] * dt; let g = e.sim.grip(); if (hand > p[5] && g.1 < 0.70) || self.goal.1 < 0.27 { self.phase = 2; self.t = 0.0; self.goal.1 = g.1.max(0.27); } }
            2 => { squeeze = p[7]; if self.t > p[6] { let w = q[4] - q[5]; let ok = w > p[8] && w < p[9] && e.touch[..4].iter().sum::<f64>() > 0.2; self.t = 0.0; self.phase = if ok { 3 } else { 4 }; } }
            3 => { squeeze = p[7]; self.goal.1 = (self.goal.1 + p[10] * dt).min(p[3] + 0.08); if q[4] - q[5] < p[8] - 0.1 { self.phase = 4; self.t = 0.0; } }
            _ => { self.goal.1 += 0.6 * dt; if self.t > 0.35 { self.tries += 1; self.x = p[0] + match self.tries % 3 { 1 => p[1], 2 => p[2], _ => 0.0 }; self.phase = 1; self.goal.0 = self.x; self.t = 0.0; } }
        }
        let want = pose_for(self.goal.0, self.goal.1, p[13]); let mut tau = e.sim.gravity_hold(); let kp = [900.0, 250.0, 150.0, 25.0];
        for j in 0..4 { tau[j] += p[11] * kp[j] * (want[j] - q[j]) - p[12] * kp[j] * qd[j]; }
        if squeeze < 0.0 { tau[4] = 2.0 * (want[4] - q[4]) - 0.02 * qd[4]; tau[5] = 2.0 * (want[5] - q[5]) - 0.02 * qd[5]; } else { tau[4] = -squeeze; tau[5] = squeeze; }
        e.sim.excite_for(&tau, 0.03)
    }
}

/// Muscle excitation = posture reflex + the policy's own drive to each muscle. The reflex senses only joint angle and speed: it
/// carries the weight of a nominal body and damps motion. The scripted opponent has the same reflex. It knows nothing of the task.
pub fn excitation(e: &Env, a: &[f32]) -> [f64; NM] {
    const GAIN: [f64; NJ] = [0.07, 0.10, 0.10, 0.14, 0.30, 0.30]; const DAMP: [f64; NJ] = [90.0, 22.0, 13.0, 1.2, 0.012, 0.012];
    let qd = e.sim.qd(); let mut t = e.sim.gravity_hold(); for j in 0..NJ { t[j] -= DAMP[j] * qd[j]; }
    let mut u = e.sim.excite_for(&t, 0.03); for m in 0..NM { u[m] = (u[m] + GAIN[m / 2] * a[m] as f64).clamp(0.0, 1.0); } u
}
/// The script after tuning on practice cases (src/bin/script.rs).
pub const BEST: [f64; 14] = [0.4502, 0.0260, -0.0143, 0.8474, 0.4842, 0.1859, 0.2866, 1.9290, -0.0855, 1.4303, 0.5395, 0.7764, 0.1504, 64.6881];
