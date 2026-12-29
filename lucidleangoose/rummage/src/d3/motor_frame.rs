//! Immutable proprioception for a GPU tick. No targets, policy decisions,
//! reflexes, or command allocation on the host. Units are those of Sim.
use super::{body::*, human::range, math::*, paths::N, world::*};
pub const WORDS: usize = 5632;
pub const MUSCLES: usize = N + 68;
pub struct Frame {
    pub input: [f32; WORDS],
    pub output: [f32; MUSCLES],
}
impl Sim {
    pub fn motor_frame(&self) -> Frame {
        let mut input = [0f32; WORDS];
        let k = &self.kin;
        let m = &self.model;
        let mut vec = |i: usize, v: V3| input[i..i + 3].copy_from_slice(&v.map(|x| x as f32));
        vec(0, self.x);
        vec(4, k.com);
        vec(8, k.vcom);
        vec(12, k.vel[0].w);
        vec(16, [k.r[0][0][1], k.r[0][1][1], k.r[0][2][1]]);
        vec(20, [k.r[CHEST][0][1], k.r[CHEST][1][1], k.r[CHEST][2][1]]);
        vec(24, k.r[CHEST][1]);
        vec(28, [self.qd[0], self.qd[1], self.qd[2]]);
        for (i, b) in [RFOOT, LFOOT].into_iter().enumerate() {
            let pos = 32 + 20 * i;
            vec(pos, k.p[b]);
            vec(pos + 4, self.speed_at(b, k.p[b]));
            vec(pos + 8, k.vel[b].w);
            vec(pos + 12, [k.r[b][0][1], k.r[b][1][1], k.r[b][2][1]]);
            vec(pos + 16, k.p[b - 2]);
        }
        input[3] = self.steps as f32;
        input[7] = self.case.strength as f32;
        input[11] = (m.dim.slow / m.dim.time()) as f32;
        input[15] = libm::atan2(-k.r[0][2][0], k.r[0][0][0]) as f32;
        input[19] = libm::atan2(-k.r[CHEST][2][0], k.r[CHEST][0][0]) as f32;
        input[23] = self.surface(self.x[0]).0 as f32;
        input[27] = self
            .contacts
            .iter()
            .filter(|c| c.b == GROUND && c.a != RFOOT && c.a != LFOOT)
            .map(|c| c.lam[0] / DT)
            .sum::<f64>() as f32;
        input[31] = m.links.iter().map(|l| l.m).sum::<f64>() as f32;
        for (i, b) in [RFOOT, LFOOT].into_iter().enumerate() {
            input[35 + 20 * i] = self.push(b, GROUND) as f32;
            input[39 + 20 * i] = libm::atan2(-k.r[b][2][0], k.r[b][0][0]) as f32;
        }
        for j in 0..NJ {
            let (lo, hi) = range(m, &self.q, j);
            let d = 128 + 16 * j;
            let axis = k.s[j + 6];
            let c = k.comp[m.hinges[j].body];
            let gravity = axis.dot(Sf {
                n: cross(c.c, [0., -G, 0.]),
                f: [0., -G * c.m, 0.],
            });
            input[d..d + 6].copy_from_slice(
                &[self.q[j], self.qd[j + 6], lo, hi, gravity, m.even[j]].map(|v| v as f32),
            );
            input[d + 6..d + 9].copy_from_slice(&axis.w.map(|v| v as f32));
            input[d + 9..d + 12].copy_from_slice(&axis.v.map(|v| v as f32));
        }
        for i in 0..MUSCLES {
            let d = 1264 + 20 * i;
            let mut arms = [(0, 0.); 8];
            let (count, peak, act) = if i < N {
                let (a, n, f) = self.route_geometry(i);
                arms[..n].copy_from_slice(&a[..n]);
                (n, f, self.paths.activation[i])
            } else {
                let t = &m.tendons[i - N];
                let (e, n) = t.at(&self.q, &mut arms);
                let z = (e - t.best) / t.fibre / 0.62;
                (n, t.peak * (1. - z * z).max(0.05), self.tendon.act[i - N])
            };
            input[d] = act as f32;
            input[d + 1] = (peak * self.case.strength) as f32;
            input[d + 2] = count as f32;
            for (a, &(j, r)) in arms[..count].iter().enumerate() {
                input[d + 4 + a * 2] = j as f32;
                input[d + 5 + a * 2] = r as f32;
            }
        }
        if let Some(h) = &self.terrain {
            input[4064..4164].copy_from_slice(&h.0.map(|v| v as f32));
        }
        input[4164..4209].copy_from_slice(&super::rise::BACK.map(|x| x as f32));
        input[4209..4254].copy_from_slice(&super::rise::FRONT.map(|x| x as f32));
        let ledger = self.mass_motion();
        input[4254..4269].copy_from_slice(&self.momentum(&ledger).map(|v| v as f32));
        for (i, row) in ledger.iter().enumerate() {
            let offset = 4352 + 24 * i;
            input[offset..offset + 24].copy_from_slice(&row.map(|v| v as f32));
        }
        Frame {
            input,
            output: [f32::NAN; MUSCLES],
        }
    }
}
