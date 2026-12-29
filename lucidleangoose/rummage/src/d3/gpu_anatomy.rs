//! Per-actor physical constants and the minimal moving state for WebGPU.
//! The serial motor_frame calculation remains an independent numerical oracle.
use super::{
    body::*,
    math::EYE,
    motor_frame::*,
    paths::{route_table, N},
    world::*,
};
const LINK: usize = 208;
const JOINT: usize = LINK + NB * 24;
const ROUTE: usize = JOINT + NJ * 12;
const TENDON: usize = ROUTE + N * 32;
pub const MODEL_WORDS: usize = TENDON + (MUSCLES - N) * 48 + 4;
pub const POSE_WORDS: usize = 416;

impl Sim {
    pub fn gpu_anatomy(&self) -> Vec<f32> {
        let m = &self.model;
        let mut data = vec![0.; MODEL_WORDS];
        let mut depth = [0; NB];
        data[..5].copy_from_slice(
            &[
                m.dim.len,
                m.dim.mass,
                m.dim.time(),
                m.dim.slow / m.dim.time(),
                G,
            ]
            .map(|v| v as f32),
        );
        data[8..16].fill(MUSCLES as f32);
        data[16..61].copy_from_slice(&super::rise::BACK.map(|v| v as f32));
        data[61..106].copy_from_slice(&super::rise::FRONT.map(|v| v as f32));
        for (b, l) in m.links.iter().enumerate() {
            let d = LINK + b * 24;
            if b > 0 {
                assert!(l.parent < b);
                depth[b] = 1 + depth[l.parent];
            }
            data[d..d + 3].copy_from_slice(&l.at.map(|v| v as f32));
            data[d + 3] = if b == 0 { 0. } else { l.parent as f32 };
            data[d + 4..d + 7].copy_from_slice(&l.c.map(|v| v as f32));
            data[d + 7] = l.m as f32;
            data[d + 8..d + 11].copy_from_slice(&l.i.map(|v| v as f32));
            data[d + 11] = depth[b] as f32;
            for (i, row) in l.tilt.unwrap_or(EYE).iter().enumerate() {
                data[d + 12 + 3 * i..d + 15 + 3 * i].copy_from_slice(&row.map(|v| v as f32));
            }
            data[d + 21] = m.first[b].saturating_sub(6) as f32;
            data[d + 22] = if b == 0 { 0. } else { m.count[b] as f32 };
        }
        assert!(*depth.iter().max().unwrap() <= 12);
        for (j, h) in m.hinges.iter().enumerate() {
            let d = JOINT + j * 12;
            let [lo, hi] = m.pairs[j].lim;
            data[d..d + 6].copy_from_slice(
                &[h.axis as f64, h.sign, h.body as f64, lo, hi, m.even[j]].map(|v| v as f32),
            );
            for (i, &(_, other, k)) in m.couple.iter().filter(|&&(a, _, _)| a == j).enumerate() {
                assert!(i < 3);
                data[d + 6 + 2 * i] = other as f32;
                data[d + 7 + 2 * i] = k as f32;
            }
        }
        let mut tail = std::array::from_fn::<_, LANES, _>(|i| 8 + i);
        let mut edge = EDGES;
        assert_eq!(N + m.tendons.len(), MUSCLES);
        for i in 0..MUSCLES {
            let mut arms = [(0, 0.); 8];
            let (d, count) = if i < N {
                let d = ROUTE + 32 * i;
                let (a, n, _) = self.route_geometry(i);
                arms[..n].copy_from_slice(&a[..n]);
                data[d + 4..d + 32].copy_from_slice(&route_table()[i].map(|v| v as f32));
                data[d + 3] = m.dim.power[a[0].0] as f32;
                (d, n)
            } else {
                let t = &m.tendons[i - N];
                let d = TENDON + 48 * (i - N);
                let (_, n) = t.at(&self.q, &mut arms);
                assert!(n <= 8 && t.mix.len() <= 5);
                data[d + 2..d + 8].copy_from_slice(
                    &[
                        t.peak,
                        t.fibre,
                        t.best,
                        t.bow.0 as f64,
                        t.bow.1,
                        t.mix.len() as f64,
                    ]
                    .map(|v| v as f32),
                );
                for (k, &(j, r, g)) in t.path.iter().enumerate() {
                    data[d + 8 + 3 * k..d + 11 + 3 * k]
                        .copy_from_slice(&[j as f32, r as f32, g as f32]);
                }
                for (k, &(a, b, c)) in t.mix.iter().enumerate() {
                    data[d + 32 + 3 * k..d + 35 + 3 * k]
                        .copy_from_slice(&[a as f32, b as f32, c as f32]);
                }
                (d, n)
            };
            let lane = chain(arms[0].0);
            assert!(count > 0 && arms[..count].iter().all(|&(j, _)| chain(j) == lane));
            data[tail[lane]] = i as f32;
            tail[lane] = d;
            data[d] = MUSCLES as f32;
            data[d + 1] = edge as f32;
            data[d + if i < N { 2 } else { 47 }] = count as f32;
            edge += count * 2;
        }
        assert!(edge <= HILL);
        data
    }

    pub fn gpu_pose(&self) -> Frame {
        let mut frame = Frame {
            input: [0.; WORDS],
            output: [f32::NAN; MUSCLES],
        };
        let p = &mut frame.input[..POSE_WORDS];
        p[..3].copy_from_slice(&self.x.map(|v| v as f32));
        p[3] = self.steps as f32;
        p[4..8].copy_from_slice(&self.quat.map(|v| v as f32));
        for i in 0..3 {
            p[8 + i] = self.qd[i] as f32;
        }
        p[11] = self.case.strength as f32;
        for i in 0..3 {
            p[12 + i] = self.qd[i + 3] as f32;
        }
        p[15] = self.surface(self.x[0]).0 as f32;
        p[23] = self.push(RFOOT, GROUND) as f32;
        p[24] = self.push(LFOOT, GROUND) as f32;
        p[25] = self
            .contacts
            .iter()
            .filter(|c| c.b == GROUND && c.a != RFOOT && c.a != LFOOT)
            .map(|c| c.lam[0] / DT)
            .sum::<f64>() as f32;
        for j in 0..NJ {
            p[32 + 2 * j] = self.q[j] as f32;
            p[33 + 2 * j] = self.qd[6 + j] as f32;
        }
        for (i, &a) in self
            .paths
            .activation
            .iter()
            .chain(self.tendon.act.iter())
            .enumerate()
        {
            p[174 + i] = a as f32;
        }
        if let Some(h) = &self.terrain {
            p[314..414].copy_from_slice(&h.0.map(|v| v as f32));
        }
        frame
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::d3::{people::*, step::standing};
    #[test]
    fn every_body_has_a_finite_anatomy_and_pose() {
        for who in CAST {
            let s = standing(person(&who).with_boot(RFOOT, 3.).into(), 1.);
            let m = s.gpu_anatomy();
            assert_eq!(m.len(), 7808);
            assert!(m.iter().all(|v| v.is_finite()));
            let pose = s.gpu_pose();
            assert!(pose.input[..POSE_WORDS].iter().all(|v| v.is_finite()));
        }
    }
}
