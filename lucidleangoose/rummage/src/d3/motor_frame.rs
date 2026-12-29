//! Immutable proprioception for a GPU tick. No targets, policy decisions,
//! reflexes, or command allocation on the host. Units are those of Sim.
use super::{body::*, human::range, math::*, paths::N, world::*};
// Compact ABI. Only send quantities consumed by the controller. Full
// per-link SI motion remains available via mass_motion for inspection.
pub const FIBRES: usize = 128 + 12 * NJ;
pub const EDGES: usize = FIBRES + 5 * MUSCLES;
pub const HILL: usize = EDGES + 2 * 576;
pub const WORDS: usize = HILL + 192;
pub const LANES: usize = 8;
/// Separate chains may be solved concurrently. Never split a coupled
/// tendon or biarticular path. Preserve the original order within a chain.
pub(super) fn chain(j: usize) -> usize {
    match j {
        0..=2 => 0,
        // Biceps crosses both elbow and radioulnar axes. Solve the
        // entire ipsilateral arm together to avoid a shared residual.
        3..=12 | 32..=50 | 77 | 78 | 80 => 1,
        13..=16 | 51..=76 | 79 | 81 => 3,
        17..=22 => 4,
        23..=28 => 5,
        29..=31 => 6,
        _ => unreachable!(),
    }
}
pub const MUSCLES: usize = N + 2 * super::hand::TENDONS_PER_HAND + 8;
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
        // Independent audit of thumb direction in each moving palm frame.
        // Differentiate the actual line between the two joints, including
        // moving origins, rather than reusing the shader's angular formula.
        for (side, h) in super::hand::HANDS.iter().enumerate() {
            let root = k.p[h.meta];
            let end = k.p[h.tprox];
            let ray = unit(sub(end, root));
            let local = |v| {
                let [x, y, z] = tmv(&k.r[h.palm], v);
                [x, y, if side == 0 { z } else { -z }]
            };
            let a = 104 + 12 * side;
            let velocity = sub(self.speed_at(h.tprox, end), self.speed_at(h.meta, root));
            let length = len(sub(end, root));
            vec(a, local(ray));
            vec(a + 3, local(sub(mul(velocity, 1. / length), cross(k.vel[h.palm].w, ray))));
            for (d, j) in h.cmc.iter().enumerate() {
                vec(a + 6 + 3 * d, local(cross(k.s[*j + 6].w, ray)));
            }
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
            let load = self.push(b, GROUND);
            input[35 + 20 * i] = load as f32;
            // Independent CPU audit of the previous normal-force centroid
            // and the current point velocity. The live actor uses WGSL.
            if self.steps > 0 && load > 0. {
                let mut centre = [0.; 3];
                for c in self.contacts.iter().filter(|c| c.a == b && c.b == GROUND) {
                    centre = add(centre, mul(c.pt, c.lam[0] / DT));
                }
                let at = 92 + 6 * i;
                let point = mul(centre, 1. / load.max(1e-12));
                input[at..at + 3].copy_from_slice(&point.map(|x| x as f32));
                let velocity = self.speed_at(b, point);
                input[at + 3..at + 6].copy_from_slice(&velocity.map(|x| x as f32));
            }
            input[39 + 20 * i] = libm::atan2(-k.r[b][2][0], k.r[b][0][0]) as f32;
        }
        for j in 0..NJ {
            let (lo, hi) = range(m, &self.q, j);
            let d = 128 + 12 * j;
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
        let h = self.centroidal_momentum().n;
        input[88..91].copy_from_slice(&h.map(|v| v as f32));
        let mut edge = EDGES;
        // Unused lanes terminate immediately, just as in the GPU model.
        input[80..80 + LANES].fill(MUSCLES as f32);
        let mut tail = std::array::from_fn::<_, LANES, _>(|i| 80 + i);
        for i in 0..MUSCLES {
            let d = FIBRES + 5 * i;
            let mut arms = [(0, 0.); 8];
            let (count, peak, act) = if i < N {
                let (a, n, f) = self.route_geometry(i);
                arms[..n].copy_from_slice(&a[..n]);
                (n, f, self.paths.activation[i])
            } else {
                let t = &m.tendons[i - N];
                let (e, n) = t.at(&self.q, &mut arms);
                let z = (e - t.best) / t.fibre / 0.62;
                // Same signed excursion rate and force-velocity law as Sim::pull.
                let rate = arms[..n]
                    .iter()
                    .map(|&(j, r)| r * self.qd[j + 6])
                    .sum::<f64>()
                    / t.fibre;
                let fv = super::hand::force_velocity(rate / (10. * m.dim.time())).0;
                (
                    n,
                    t.peak * (1. - z * z).max(0.05) * fv,
                    self.tendon.act[i - N],
                )
            };
            input[d] = act as f32;
            input[d + 1] = (peak * self.case.strength) as f32;
            input[d + 2] = count as f32;
            let lane = chain(arms[0].0);
            input[d + 3] = edge as f32;
            input[tail[lane]] = i as f32;
            tail[lane] = d + 4;
            input[d + 4] = MUSCLES as f32;
            assert!(count > 0 && edge + 2 * count <= HILL);
            for &(j, r) in &arms[..count] {
                assert_eq!(
                    chain(j),
                    lane,
                    "cross-chain leverage requires merging lanes"
                );
                input[edge] = j as f32;
                input[edge + 1] = r as f32;
                edge += 2;
            }
        }
        if let Some(h) = &self.terrain {
            input[HILL..HILL + 100].copy_from_slice(&h.0.map(|v| v as f32));
        }
        input[HILL + 100..HILL + 145].copy_from_slice(&super::rise::BACK.map(|x| x as f32));
        input[HILL + 145..HILL + 190].copy_from_slice(&super::rise::FRONT.map(|x| x as f32));
        Frame {
            input,
            output: [f32::NAN; MUSCLES],
        }
    }
}

#[cfg(test)]
mod tests {
    use super::super::{people::*, step::standing};
    use super::*;

    #[test]
    fn thumb_rays_are_relative_to_the_palm_and_differentiate_on_both_sides() {
        use super::super::hand::HANDS;
        for who in CAST {
            let mut s = standing(person(&who).into(), 1.);
            for (side, h) in HANDS.iter().enumerate() {
                // Give the wrists different movements under identical thumb effort.
                s.q[h.turn] = 0.4 - side as f64;
                s.qd[6 + h.bend] = 1.3 * (1. - 2. * side as f64);
                for (i, &j) in h.cmc.iter().enumerate() {
                    s.q[j] = [0.21, -0.17][i];
                    s.qd[j + 6] = [0.35, -0.7][i];
                }
            }
            s.kin();
            let f = s.motor_frame().input;
            for k in 0..12 {
                assert!((f[104+k] - f[116+k]).abs() < 1e-6);
            }
            for (side, h) in HANDS.iter().enumerate() {
                let a = 104 + 12 * side;
                let read = |i| [0,1,2].map(|k| f[a+i+k] as f64);
                assert!((len(read(0)) - 1.).abs() < 1e-6);
                assert!(dot(read(0), read(3)).abs() < 1e-6);
                let mut rate = [0.; 3];
                for (i, &j) in h.cmc.iter().enumerate() {
                    let ray = |delta| {
                        let mut t = s.clone();
                        t.q[j] += delta;
                        t.kin();
                        let g = t.motor_frame().input;
                        [0,1,2].map(|k| g[a+k] as f64)
                    };
                    let numeric = mul(sub(ray(0.001), ray(-0.001)), 500.);
                    let gradient = read(6 + 3*i);
                    assert!(len(sub(numeric, gradient)) < 0.0001);
                    rate = add(rate, mul(gradient, s.qd[j+6]));
                }
                assert!(len(sub(rate, read(3))) < 1e-6);
            }
        }
    }

    #[test]
    fn pressure_centre_tracks_weight_and_ankle_rotation() {
        let mut s = standing(person(&CAST[0]).into(), 1.);
        assert_eq!(&s.motor_frame().input[92..104], &[0.; 12]);
        s.integrate_fibres(&[0.; MUSCLES]);
        let mut ends = [[0.; 3]; 2];
        for c in &mut s.contacts {
            c.lam = [0.; 3];
            if c.b == GROUND && c.a == RFOOT && matches!(c.zone, 30 | 32) {
                let i = (c.zone - 30) / 2;
                ends[i] = c.pt;
                c.lam[0] = [1., 3.][i];
            }
        }
        assert!(ends[1][0] - ends[0][0] > 0.1);
        s.qd[6 + 21] = 2.;
        s.kin();
        let at = add(mul(ends[0], 0.25), mul(ends[1], 0.75));
        let ankle = s.kin.p[RFOOT];
        let v = add(s.speed_at(RFOOT, ankle), cross(s.kin.vel[RFOOT].w, sub(at, ankle)));
        let frame = s.motor_frame();
        assert_eq!(frame.input[35], (4. / DT) as f32);
        assert_eq!(&frame.input[98..104], &[0.; 6]);
        for k in 0..3 {
            assert!((frame.input[92+k] as f64 - at[k]).abs() < 1e-6);
            assert!((frame.input[95+k] as f64 - v[k]).abs() < 1e-6);
        }
    }

    #[test]
    fn moving_hand_capacity_matches_the_tendon_solver() {
        // Reverse the same motion so each tendon is tested in stretch,
        // where passive tension cannot be clipped by the unilateral limit.
        for who in CAST {
            let mut checked = [false; MUSCLES - N];
            for direction in [-1., 1.] {
                let mut s = standing(person(&who).into(), 1.);
                for i in 6..ND {
                    s.qd[i] = direction * (i as f64).sin() * 0.7;
                }
                s.kin();
                let frame = s.motor_frame();
                let mut passive = s.clone();
                passive.integrate_fibres(&[0.; MUSCLES]);
                s.integrate_fibres(&[1.; MUSCLES]);
                for (i, seen) in checked.iter_mut().enumerate() {
                    if s.tendon.speed[i] <= 0. {
                        continue;
                    }
                    let predicted = frame.input[FIBRES + 5 * (N + i) + 1] as f64
                        * s.tendon.act[i];
                    let measured = s.tendon.force[i] - passive.tendon.force[i];
                    assert!(measured > 0. && (predicted - measured).abs() < 1e-6 * measured,
                        "{} tendon {i}: {predicted} vs {measured}", who.name);
                    *seen = true;
                }
            }
            assert!(checked.iter().all(|&ok| ok));
        }
    }
}
