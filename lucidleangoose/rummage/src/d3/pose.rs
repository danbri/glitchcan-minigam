//! A balanced pose with the hand at a wanted place. Used only to start practice part-way. Least squares over the whole body.
use super::{body::*, hand, math::*, world::*};
impl Sim {
    /// Hand grip point at `goal`, hand down, both soles flat, mass centre over the feet. Returns the error of the grip point.
    pub fn reach_pose(&mut self, goal: V3, open: f64, yaw: f64) -> f64 { self.reach_with(goal, open, [0.0, 1.0, 0.0], [libm::cos(yaw), 0.0, -libm::sin(yaw)]) }
    /// The same with any direction of the hand. `back`: from the fingers to the wrist. `front`: the x direction of the palm.
    pub fn reach_with(&mut self, goal: V3, open: f64, back: V3, front: V3) -> f64 {
        let feet = [self.place(RFOOT, [0.0; 3]), self.place(LFOOT, [0.0; 3])]; for d in 0..ND { self.qd[d] = 0.0; } let md = self.model.clone();
        for (i, a) in [(SPINE, 0.45), (ARM, 0.9), (ARM + 3, 0.6), (RLEG, 0.7), (LLEG, 0.7), (RLEG + 3, 0.35), (LLEG + 3, 0.35)] { self.q[i] = a; }
        let digits = hand::opened(&self.q, open); for (j, a) in digits.iter().enumerate() { if let Some(a) = a { self.q[j] = *a; } }
        for it in 0..14 { self.kin(); let mut h = [[0.0; ND]; ND]; let mut g = [0.0; ND]; let o = self.x;
            let mut add_row = |b: usize, w: V3, v: V3, err: f64, k: f64| { let mut j = [0.0; ND]; let mut m = md.mask[b]; while m != 0 { let d = m.trailing_zeros() as usize; m &= m - 1; j[d] = dot(self.kin.s[d].w, w) + dot(self.kin.s[d].v, v); } for a in 0..ND { if j[a] == 0.0 { continue; } g[a] += k * j[a] * err; for c in 0..=a { h[a][c] += k * j[a] * j[c]; } } };
            let e3 = |n: usize| { let mut e = [0.0; 3]; e[n] = 1.0; e };
            for (n, b) in [RFOOT, LFOOT].into_iter().enumerate() { let p = self.kin.p[b]; let r = &self.kin.r[b]; let up = [r[0][1], r[1][1], r[2][1]]; let fw = [r[0][0], r[1][0], r[2][0]]; let tilt = add(cross(up, [0.0, 1.0, 0.0]), cross(fw, [1.0, 0.0, 0.0])); for a in 0..3 { add_row(b, cross(sub(p, o), e3(a)), e3(a), feet[n][a] - p[a], 300.0); add_row(b, e3(a), [0.0; 3], 0.5 * tilt[a], 30.0); } }
            let p = self.meet(); for a in 0..3 { add_row(PALM, cross(sub(p, o), e3(a)), e3(a), goal[a] - p[a], 200.0); }
            let r = &hand::palm_view(&self.kin.r[PALM]); let up = [r[0][1], r[1][1], r[2][1]]; let fw = [r[0][0], r[1][0], r[2][0]]; let t = add(cross(up, back), mul(cross(fw, front), 0.5)); for a in 0..3 { add_row(PALM, e3(a), [0.0; 3], t[a], 0.6); }
            // Mass centre: rows from the mass matrix.
            let mid = self.mid_feet(); for a in [0usize, 2] { let mut j = [0.0; ND]; for d in 0..ND { let b = if d < 6 { 0 } else { md.hinges[d - 6].body }; j[d] = self.kin.comp[b].on(self.kin.s[d]).f[a] / MASS; } let err = mid[a] - self.kin.com[a]; for x in 0..ND { g[x] += 100.0 * j[x] * err; for y in 0..=x { h[x][y] += 100.0 * j[x] * j[y]; } } }
            let look = self.neck_aim(); for j in 0..NJ { let d = j + 6; let p = &md.pairs[j]; let c = match j { 0 => 0.5, NECK..BJ => look[j - NECK], _ if j == RLEG + 3 || j == LLEG + 3 => 0.35, _ if j == ARM + 3 => 0.5, 13 => 0.0, _ if j >= RLEG && j < NECK => self.q[j], _ => 0.0 }; let k = if digits[j].is_some() { 1e3 } else { 0.03 }; let want = digits[j].unwrap_or(c); g[d] += k * (want - self.q[j]); h[d][d] += k; let (lo, hi) = (p.lim[0] + 0.06, p.lim[1] - 0.06); let e = if self.q[j] < lo { lo - self.q[j] } else if self.q[j] > hi { hi - self.q[j] } else { 0.0 }; if e != 0.0 { g[d] += 20.0 * e; h[d][d] += 20.0; } }
            for d in 0..ND { h[d][d] += 0.02; }
            for i in 0..ND { for j in 0..=i { let mut s = h[i][j]; for k in 0..j { s -= h[i][k] * h[j][k]; } if i == j { h[i][i] = libm::sqrt(s.max(1e-9)); } else { h[i][j] = s / h[j][j]; } } let mut s = g[i]; for k in 0..i { s -= h[i][k] * g[k]; } g[i] = s / h[i][i]; }
            for i in (0..ND).rev() { let mut s = g[i]; for k in i + 1..ND { s -= h[k][i] * g[k]; } g[i] = s / h[i][i]; }
            let big = g.iter().fold(0f64, |a, b| a.max(b.abs())); let f = (0.5 / big).min(1.0); self.x = add(self.x, mul([g[0], g[1], g[2]], f)); self.quat = qturn(self.quat, mul([g[3], g[4], g[5]], f)); for j in 0..NJ { self.q[j] += f * g[j + 6]; } let _ = it; }
        self.kin(); let y = (0..8).map(|k| self.sole(k).1[1]).fold(f64::INFINITY, f64::min); self.x[1] -= y; self.kin(); self.brace(); len(sub(self.meet(), goal))
    }
}
