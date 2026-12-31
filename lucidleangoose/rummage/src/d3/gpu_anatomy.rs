//! Per-actor physical constants and the minimal moving state for WebGPU.
//! The serial motor_frame calculation remains an independent numerical oracle.
use super::{
    body::*,
    math::{EYE,sub,mv,len},
    hand::Course,
    motor_frame::*,
    paths::{route_table, N},
    world::*,
};
const ACT: usize = 32 + NJ * 2;
const TERRAIN: usize = ACT + MUSCLES;
const _: () = assert!(1504 + 3*MUSCLES <= 1969);
const ORDER: usize = 106;
const LINK: usize = 16384;
const DIGITS: usize = 15000;
const _: () = assert!(10000 + 6*768 <= DIGITS && DIGITS + 3 + NB <= LINK);
const _: () = assert!(ORDER + NB <= JOINT && TERRAIN + 64 + 18 * NB <= 1504);
const JOINT: usize = 168;
const ROUTE: usize = JOINT + NJ * 12;
const TENDON: usize = ROUTE + N * 32;
pub const MODEL_WORDS: usize = LINK + NB * 24;
pub const POSE_WORDS: usize = TERRAIN + 100;
const _: () = assert!(TERRAIN + 100 <= POSE_WORDS);
const _: () = assert!(TENDON + (MUSCLES - N) * 48 <= 7808);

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
        for (index, b) in link_order().enumerate() {
            data[ORDER + index] = b as f32;
            let l = &m.links[b];
            let d = LINK + b * 24;
            if b > 0 {
                assert!(l.parent == 0 || depth[l.parent] > 0);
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
        assert!(*depth.iter().max().unwrap() <= 14);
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
                // Final derivative slot for the shared wrist excursion.
                // A negative joint ID encodes a copy of a previous arm.
                if n > t.path.len() {
                    let source = t.path.iter().position(|p| p.0 == t.bow.0).unwrap();
                    let o = d + 8 + 3*(n-1);
                    data[o] = -(1. + source as f32);
                    data[o+1] = arms[n-1].0 as f32;
                }
                for (k, &(a, b, c)) in t.mix.iter().enumerate() {
                    data[d + 32 + 3 * k..d + 35 + 3 * k]
                        .copy_from_slice(&[a as f32, b as f32, c as f32]);
                }
                if let Some(span) = &t.span {
                    assert!(t.mix.is_empty() && t.bow.1 == 0.);
                    if let Course::Saddle(ref base) = span.course {
                        assert_eq!(n,2);
                        let anchor = sub(span.origin,base.pivot);
                        let parent = m.links[base.hinges[0].body].parent;
                        let child = base.hinges[1].body;
                        data[d+7] = -3.;
                        data[d+32..d+35].copy_from_slice(&anchor.map(|x|x as f32));
                        data[d+35..d+38].copy_from_slice(&span.insertion.map(|x|x as f32));
                        data[d+38] = len(sub(anchor,mv(&base.tilt,span.insertion))) as f32;
                        data[d+39] = parent as f32;
                        data[d+40] = child as f32;
                    } else if let Course::Girdle(anchor,offset) = span.course {
                        assert_eq!(n,2);
                        data[d+7] = -2.;
                        for (i,p) in [anchor,offset,span.insertion].iter().enumerate() {
                            data[d+32+3*i..d+35+3*i].copy_from_slice(&p.map(|x|x as f32));
                        }
                    } else if let Course::Hinge(abc) = span.course {
                        assert_eq!(n,1);
                        data[d+7] = -1.;
                        data[d+32..d+35].copy_from_slice(&abc.map(|x|x as f32));
                    }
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
        self.pack_mechanics(&mut data);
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
            p[ACT + i] = a as f32;
        }
        if let Some(h) = &self.terrain {
            p[TERRAIN..TERRAIN + 100].copy_from_slice(&h.0.map(|v| v as f32));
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
            assert_eq!(m.len(), MODEL_WORDS);
            assert!(m.iter().all(|v| v.is_finite()));
            let pose = s.gpu_pose();
            assert!(pose.input[..POSE_WORDS].iter().all(|v| v.is_finite()));
        }
    }
}

impl Sim {
    // Solver model. The block after the muscle data is immutable for a trial.
    fn pack_mechanics(&self, data: &mut [f32]) {
        use super::hand::*;
        let m = &self.model;
        data[7808..7820].copy_from_slice(
            &[
                m.tissue[0],
                m.tissue[1],
                m.tissue[2],
                m.arm_stop[0],
                m.arm_stop[1],
                m.soft,
                self.case.mu,
                self.iters as f64,
                m.firm() as u8 as f64,
                m.ties.len() as f64,
                m.soft() as u8 as f64,
                0.,
            ]
            .map(|v| v as f32),
        );
        for d in 0..ND {
            data[7820 + d] = if m.parent[d] == NONE {
                ND as f32
            } else {
                m.parent[d] as f32
            };
        }
        // Between the parent indices and passive joints. Two supporting
        // planes per side, in the same order as world.rs and contacts-gpu.
        const _: () = assert!(7820 + ND <= 7912);
        for (row, &[slope, intercept]) in super::paths::SCAPULAR_CONTACT.iter().flatten().enumerate() {
            let at = 7912 + 2 * row;
            data[at..at+2].copy_from_slice(&[slope as f32, intercept as f32]);
        }
        for j in 0..NJ {
            let o = 7920 + j * 6;
            data[o] = m.pairs[j].damp as f32;
            data[o + 1] = m.pairs[j].stop as f32;
            data[o + 5] = m.hinges[j].skew as f32;
            let [k,band,rest] = super::passive::profile(j);
            data[o + 3] = k as f32;
            data[o + 4] = rest.to_radians() as f32;
            data[super::passive::BAND+j] = band as f32;
            if j < BJ {
                data[o + 2] = (super::comfort::REST[j] / 57.29578) as f32;
            }
        }
        for (i, h) in HANDS.iter().enumerate() {
            for (k, j) in h.all().iter().copied().enumerate().chain([(1,h.midcarpal)]) {
                data[7920 + 6 * j + 3] = (m.soft * soft(k)) as f32;
                data[7920 + 6 * j + 4] = HOME[k].to_radians() as f32;
            }
            for (j, stiffness) in h.cup.into_iter().zip(super::hand::CUP_K) {
                data[7920 + 6*j + 3] = (m.soft * stiffness) as f32;
            }
            let o = 8660 + 8 * i;
            data[o..o + 7].copy_from_slice(
                &[
                    h.cmc[0],
                    h.cmc[1],
                    h.tmp,
                    m.hinges[h.cmc[0]].body,
                    m.hinges[h.mcp[0]].body,
                    h.tprox,
                    h.tend,
                ]
                .map(|v| v as f32),
            );
        }
        let s = &m.shoulder;
        assert!(s.edge.len() <= 12 && s.turn.len() <= 16);
        for (k, v) in [s.mid, s.e1, s.e2].iter().enumerate() {
            data[8500 + 3 * k..8503 + 3 * k].copy_from_slice(&v.map(|v| v as f32));
        }
        data[8509] = s.edge.len() as f32;
        data[8510] = s.turn.len() as f32;
        for (i, &(a, b)) in s.edge.iter().enumerate() {
            data[8512 + i * 2..8514 + i * 2].copy_from_slice(&[a as f32, b as f32]);
        }
        for (i, &(v, l, h)) in s.turn.iter().enumerate() {
            data[8540 + i * 5..8545 + i * 5]
                .copy_from_slice(&[v[0], v[1], v[2], l, h].map(|v| v as f32));
        }
        assert!(m.ties.len() <= 60);
        for (i, t) in m.ties.iter().enumerate() {
            data[8700 + i * 5..8705 + i * 5]
                .copy_from_slice(&[t.a as f64, t.b as f64, t.share, t.free, t.k].map(|v| v as f32));
        }
        let caps = m.caps.len();
        assert!(caps + m.parts.len() <= 100);
        for (i, c) in m.caps.iter().chain(&m.parts).enumerate() {
            let o = 9000 + i * 10;
            data[o..o + 3].copy_from_slice(&c.a.map(|v| v as f32));
            data[o + 3..o + 6].copy_from_slice(&c.b.map(|v| v as f32));
            data[o + 6] = c.r as f32;
            data[o + 7] = c.body as f32;
            data[o + 8] = c.zone as f32;
            data[o + 9] = if skin(c.zone) {
                wide(c.zone) as f32
            } else {
                0.
            };
        }
        // Ordered candidate rows. Each descriptor is a sole, a capsule
        // endpoint against terrain, or a pair of self-contact capsules.
        let mut count = 0;
        let mut add = |v: [f32; 6]| {
            assert!(count < 768);
            data[10000 + count * 6..10006 + count * 6].copy_from_slice(&v);
            count += 1;
        };
        for k in 0..8 {
            add([
                0.,
                if k < 4 { 12. } else { 15. },
                SOLE[k % 4 / 2] as f32,
                -FLOOR as f32,
                (if (k % 2 == 0) == (k < 4) {
                    -SOLE_HALF
                } else {
                    SOLE_HALF
                }) as f32,
                0.,
            ]);
        }
        for (i, c) in m.caps.iter().chain(&m.parts).enumerate() {
            if i >= caps && c.body != RFOOT && c.body != LFOOT {
                continue;
            }
            for e in 0..if c.a == c.b { 1 } else { 2 } {
                add([1., i as f32, e as f32, 0., 0., 0.]);
            }
        }
        for &(i, j, k) in &m.within {
            add([
                2.,
                i as f32,
                j as f32,
                if k == 1 { -m.caps[i].r as f32 / 3. } else { 0. },
                if k == 1 { 0.2 } else { self.case.mu as f32 },
                if k == 1 { 0.00375 } else { 0.015 },
            ]);
        }
        for &(i, j, r) in &m.own {
            add([
                3.,
                (caps + i) as f32,
                (caps + j) as f32,
                r as f32,
                0.4,
                0.015,
            ]);
        }
        data[7819] = count as f32;
        data[DIGITS] = (HAND_LENGTH * m.dim.hand / 190.) as f32;
        data[DIGITS+1] = DORSAL_MM as f32;
        data[DIGITS+2] = PAD_HALF_N as f32;
        for b in 0..NB { data[DIGITS+3+b] = digit_depth(b) as f32; }
        for b in 0..NB {
            data[LINK + b * 24 + 23] = (m.first[b] + m.count[b] - 1) as f32;
        }
    }

    /// Populate the presentation mirror from a completed GPU snapshot.
    /// No simulation, forward kinematics, joint correction or control here.
    pub fn present_gpu(&mut self, r: &[f32]) {
        let vec = |i: usize| [r[i] as f64, r[i + 1] as f64, r[i + 2] as f64];
        self.x = vec(0);
        self.steps = r[3] as usize;
        self.motor.tick = self.steps;
        self.quat = std::array::from_fn(|i| r[4 + i] as f64);
        self.qd[..3].copy_from_slice(&vec(8));
        self.qd[3..6].copy_from_slice(&vec(12));
        for j in 0..NJ {
            self.q[j] = r[32 + 2 * j] as f64;
            self.qd[6 + j] = r[33 + 2 * j] as f64;
        }
        for b in 0..NB {
            let d = TERRAIN + 64 + b * 18;
            self.kin.p[b] = vec(d);
            self.kin.r[b] = [vec(d + 3), vec(d + 6), vec(d + 9)];
            self.kin.vel[b].w = vec(d + 12);
            self.kin.vel[b].v = vec(d + 15);
        }
        self.kin.com = vec(1991);
        self.kin.vcom = vec(1994);
        self.kin.contact_impulse = vec(1997);
        for i in 0..MUSCLES {
            let d = 1504 + 3 * i;
            let a = r[ACT + i] as f64;
            if i < N {
                self.paths.activation[i] = a;
                self.paths.force[i] = r[d] as f64;
                self.paths.length[i] = r[d + 1] as f64;
                self.paths.speed[i] = r[d + 2] as f64;
            } else {
                self.tendon.act[i - N] = a;
                self.tendon.force[i - N] = r[d] as f64;
                self.tendon.len[i - N] = r[d + 1] as f64;
                self.tendon.speed[i - N] = r[d + 2] as f64;
            }
        }
        for i in 0..BM {
            self.act[i] = r[4016 + i] as f64;
        }
        self.contacts.clear();
        for i in 0..r[1969] as usize {
            let d = 2000 + i * 16;
            self.contacts.push(Contact {
                key: r[d] as u64,
                a: r[d + 1] as usize,
                b: r[d + 2] as usize,
                zone: r[d + 3] as usize,
                zone_b: r[d + 4] as usize,
                pt: vec(d + 5),
                n: vec(d + 8),
                lam: vec(d + 11),
                gap: r[d + 14] as f64,
                mu: r[d + 15] as f64,
                t: [[0.; 3]; 2],
                k: 0.,
                d: 0.,
                press: 0.,
            });
        }
    }
}
