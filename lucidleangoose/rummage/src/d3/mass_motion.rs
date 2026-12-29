//! Complete mass ledger. The centre of mass is generally displaced from the
//! joint origin. Spatial velocity is expressed about the pelvis origin.
use super::{body::*, math::*, world::Sim};
pub const WIDTH: usize = 24;
pub type Ledger = [[f64; WIDTH]; NB];
impl Sim {
    pub fn mass_motion(&self) -> Ledger {
        let k = &self.kin;
        let d = &self.model.dim;
        let base = k.vel[PELVIS];
        let local = |x| tmv(&k.r[PELVIS], x);
        let scale = d.len / d.time();
        std::array::from_fn(|i| {
            let link = &self.model.links[i];
            let p = self.place(i, link.c);
            let delta = sub(p, self.x);
            let spin = k.vel[i].w;
            let v = k.vel[i].at(delta);
            let vrel = local(sub(v, base.at(delta)));
            let wrel = local(sub(spin, base.w));
            let mut row = [0.; WIDTH];
            row[0] = link.m * d.mass;
            row[1..4].copy_from_slice(&mul(p, d.len));
            row[4..7].copy_from_slice(&mul(v, scale));
            row[7..10].copy_from_slice(&mul(spin, 1. / d.time()));
            row[10..13].copy_from_slice(&mul(local(delta), d.len));
            row[13..16].copy_from_slice(&mul(vrel, scale));
            row[16..19].copy_from_slice(&mul(wrel, 1. / d.time()));
            let inertia = mul(link.i, d.mass * d.len * d.len);
            row[19..22].copy_from_slice(&inertia);
            let omega = mul(tmv(&k.r[i], spin), 1. / d.time());
            row[22] = 0.5 * row[0] * scale * scale * dot(v, v);
            row[23] = 0.5 * dot(inertia, omega.map(|w| w * w));
            row
        })
    }
}
// A symmetric training weight centred on the foot COM. Its axes coincide
// with the principal axes of the foot. Install before constructing the Sim.
impl Model {
    pub fn with_boot(mut self, foot: usize, kg: f64) -> Self {
        assert!([RFOOT, LFOOT].contains(&foot) && kg.is_finite() && kg >= 0.);
        let d = self.dim;
        let m = kg / d.mass;
        let link = &mut self.links[foot];
        link.m += m;
        let [x, y, z] = [0.24_f64, 0.10, 0.10].map(|v| (v / d.len).powi(2));
        link.i = add(link.i, mul([y + z, x + z, x + y], m / 12.));
        self
    }
}

impl Sim {
    /// SI. About the moving COM. Rows are mass, COM, total linear momentum,
    /// total angular momentum, vertical inertia, kinetic energy, and angular
    /// impulse from contacts with the outside during the most recent step.
    pub fn momentum(&self, rows: &Ledger) -> [f64; 15] {
        let mut out = [0.; 15];
        let d = self.model.dim;
        let c = mul(self.kin.com, d.len);
        let mut linear = [0.; 3];
        let mut angular = [0.; 3];
        let impulse = self.kin.contact_impulse;
        for (i, r) in rows.iter().enumerate() {
            let p = sub([r[1], r[2], r[3]], c);
            let mv_i = mul([r[4], r[5], r[6]], r[0]);
            let rot = &self.kin.r[i];
            let inertia = |v| {
                let local = tmv(rot, v);
                mv(rot, std::array::from_fn(|k| local[k] * r[19 + k]))
            };
            out[0] += r[0];
            linear = add(linear, mv_i);
            angular = add(angular, add(cross(p, mv_i), inertia([r[7], r[8], r[9]])));
            out[10] += r[0] * (p[0] * p[0] + p[2] * p[2]) + inertia([0., 1., 0.])[1];
            out[11] += r[22] + r[23];
        }
        out[1..4].copy_from_slice(&c);
        out[4..7].copy_from_slice(&linear);
        out[7..10].copy_from_slice(&angular);
        out[12..15].copy_from_slice(&mul(impulse, d.mass * d.len * d.len / d.time()));
        out
    }
}

// Centroidal momentum integration for the floating base. All internal
// rates come from the muscle and constraint solve. During an articulated
// step the inertia and the mapping from those rates to momentum change.
// Carry P and H through that change instead of carrying old base rates.
impl Sim {
    pub(super) fn centroidal_momentum(&self) -> Sf {
        let k = &self.kin;
        let mut p = [0.; 6];
        for i in 0..6 {
            for j in 0..ND {
                p[i] += k.m[i.max(j)][i.min(j)] * self.qd[j];
            }
        }
        let linear = [p[0], p[1], p[2]];
        let h = sub([p[3], p[4], p[5]], cross(sub(k.com, self.x), linear));
        Sf { f: linear, n: h }
    }
    pub(super) fn free_momentum(&self) -> Sf {
        use super::world::{DT, G};
        let k = &self.kin;
        let Sf { f: linear, n: h } = self.centroidal_momentum();
        // world::advance adds this directly to the impulse RHS. ana_push
        // already divides the requested impulse across 24 ticks.
        let shove = self.ext;
        let lever = sub(self.place(CHEST, [0., 0.25, 0.]), k.com);
        Sf {
            n: add(h, cross(lever, shove)),
            f: add(add(linear, shove), [0., -k.comp[0].m * G * DT, 0.]),
        }
    }

    pub(super) fn transport_momentum(&mut self, mut total: Sf) {
        // Contact impulses were solved at the start geometry. A self
        // contact contributes equal and opposite impulses at one point.
        let mut impulse = [0.; 3];
        for q in &self.contacts {
            let sign = (q.a < NB) as i32 - (q.b < NB) as i32;
            if sign == 0 {
                continue;
            }
            let f = mul(
                add(
                    mul(q.n, q.lam[0]),
                    add(mul(q.t[0], q.lam[1]), mul(q.t[1], q.lam[2])),
                ),
                sign as f64,
            );
            impulse = add(impulse, cross(sub(q.pt, self.kin.com), f));
            total.f = add(total.f, f);
        }
        self.kin.contact_impulse = impulse;
        total.n = add(total.n, impulse);
        self.kin();
        let k = &self.kin;
        let h = add(total.n, cross(sub(k.com, self.x), total.f));
        let [x, y, z] = total.f;
        let mut rhs = [x, y, z, h[0], h[1], h[2]];
        // M_bb v_b = momentum about the new pelvis - M_bj qdot_j.
        // The leading 6x6 block is symmetric positive definite.
        let mut l = [[0.; 6]; 6];
        for i in 0..6 {
            for j in 6..ND {
                rhs[i] -= k.m[j][i] * self.qd[j];
            }
            for j in 0..=i {
                let mut a = k.m[i][j];
                for d in 0..j {
                    a -= l[i][d] * l[j][d];
                }
                l[i][j] = if i == j { a.sqrt() } else { a / l[j][j] };
            }
            for j in 0..i {
                rhs[i] -= l[i][j] * rhs[j];
            }
            rhs[i] /= l[i][i];
        }
        for i in (0..6).rev() {
            for j in i + 1..6 {
                rhs[i] -= l[j][i] * self.qd[j];
            }
            self.qd[i] = rhs[i] / l[i][i];
        }
        self.kin();
    }
}

#[cfg(test)]
mod tests {
    use super::super::{people::*, step::standing};
    use super::*;
    #[test]
    #[cfg(feature = "hands")]
    fn pronation_moves_only_the_radial_group_on_both_sides() {
        use super::super::hand::HANDS;
        for who in CAST {
            let mut s = standing(person(&who).into(), 1.);
            s.q.fill(0.);
            s.qd.fill(0.);
            for h in HANDS {
                s.q[h.turn] = 0.65;
                s.qd[h.turn + 6] = 3.;
            }
            s.kin();
            let ledger = s.mass_motion();
            for (u, h) in [RIGHT_ULNA, LUPPER + 1].into_iter().zip(HANDS) {
                let r = h.fore;
                assert_eq!(s.model.links[r].parent, u);
                assert_eq!(s.kin.p[u], s.kin.p[r]);
                assert_eq!(ledger[u][0], ledger[r][0]);
                assert_eq!(&ledger[u][4..10], &[0.; 6]);
                assert_eq!(&ledger[u][22..24], &[0.; 2]);
                assert!(ledger[r][22] > 0. && ledger[r][23] > 0.);
                assert!((len(s.kin.vel[r].w) - 3.).abs() < 1e-12);
                for i in [0, 19, 20, 21, 22, 23] {
                    assert!((ledger[r][i] - ledger[FORE][i]).abs() < 1e-12);
                }
            }
        }
        // Reassemble the fitted neutral forearm by the parallel-axis rule.
        let original = plain();
        let model = ana();
        let fit = &original.links[FORE];
        for axis in 0..3 {
            let mut inertia = 0.;
            let mut first_moment = 0.;
            for b in [RIGHT_ULNA, FORE] {
                let group = &model.links[b];
                let offset = sub(group.c, fit.c);
                inertia += group.i[axis] + group.m * (dot(offset, offset) - offset[axis].powi(2));
                first_moment += group.m * group.c[axis];
            }
            assert!((first_moment - fit.m * fit.c[axis]).abs() < 1e-12);
            assert!((inertia - fit.i[axis]).abs() < 1e-12);
        }
    }

    #[test]
    fn all_mass_translates_rotates_and_articulates() {
        for who in CAST {
            let mut s = standing(person(&who).into(), 1.);
            s.quat = qturn(s.quat, [0.31, -0.2, 0.4]);
            s.qd[..6].copy_from_slice(&[0.7, -0.1, 1.2, -1.4, 0.9, 0.25]);
            for articulated in [false, true] {
                if articulated {
                    for i in 6..ND {
                        s.qd[i] = 0.6 * (i as f64).sin();
                    }
                }
                s.kin();
                let ledger = s.mass_motion();
                let mass = ledger.iter().map(|r| r[0]).sum::<f64>();
                assert!((mass - who.mass).abs() < 1e-8, "{} {mass}", who.name);
                let mut momentum = [0.; 3];
                for (i, r) in ledger.iter().enumerate() {
                    assert!(r[0] > 0. && r.iter().all(|v| v.is_finite()));
                    let p = [r[10], r[11], r[12]];
                    let world = mv(&s.kin.r[0], p);
                    let w = [ledger[0][7], ledger[0][8], ledger[0][9]];
                    let base = mul(s.kin.vel[0].v, who.len.sqrt());
                    let v = add(
                        add(base, cross(w, world)),
                        mv(&s.kin.r[0], [r[13], r[14], r[15]]),
                    );
                    momentum = add(momentum, mul(v, r[0]));
                    assert!(len(sub(v, [r[4], r[5], r[6]])) < 1e-9);
                    if !articulated || i == 0 {
                        assert!(r[13..19].iter().all(|v| v.abs() < 1e-10));
                    }
                }
                assert!(len(sub(momentum, mul(s.kin.vcom, mass * who.len.sqrt()))) < 1e-8);
            }
        }
    }
    #[test]
    fn skater() {
        for kg in [0., 3.] {
            let mut s = standing(person(&CAST[0]).with_boot(RFOOT, kg).into(), 1.);
            // Test initial condition only. Uniform gravity, clear of contacts,
            // vertical spin. No kinematic intervention during the trial.
            s.x[1] += 4.;
            s.qd[4] = 3.;
            s.kin();
            let start = s.momentum(&s.mass_motion());
            let mut drives = [0.; crate::d3::motor_frame::MUSCLES];
            let frame = s.motor_frame();
            // Excite paths with positive hip flexion leverage on the free leg.
            for i in 0..72 {
                let j = super::super::motor_frame::FIBRES + 5 * i;
                let edge = frame.input[j + 3] as usize;
                for a in 0..frame.input[j + 2] as usize {
                    if frame.input[edge + 2 * a] as usize == RLEG
                        && frame.input[edge + 1 + 2 * a] > 0.02
                    {
                        drives[i] = 0.38;
                    }
                }
            }
            for _ in 0..96 {
                s.integrate_fibres(&drives);
            }
            let end = s.momentum(&s.mass_motion());
            eprintln!(
                "boot {kg} kg, hip {}, I {} -> {}, L {} -> {}, spin {} -> {}",
                s.q[RLEG],
                start[10],
                end[10],
                start[8],
                end[8],
                start[8] / start[10],
                end[8] / end[10]
            );
            assert!((end[0] - 74. - kg).abs() < 1e-8);
            assert!(end[10] > start[10] * 1.1);
            assert!((end[8] / start[8] - 1.).abs() < 1e-8);
            assert_eq!(&end[12..15], &[0.; 3]);
        }
    }

    #[test]
    fn one_foot_external_angular_impulse() {
        use super::super::world::GROUND;
        for kg in [0., 3.] {
            let mut s = standing(person(&CAST[0]).with_boot(RFOOT, kg).into(), 1.);
            // Single-support initial condition with a bent, lifted free leg.
            s.q[RLEG] = 0.88;
            s.q[RLEG + 3] = 1.2;
            s.qd[4] = 3.;
            s.ground();
            let start = s.momentum(&s.mass_motion());
            let mut j = 0.;
            for _ in 0..24 {
                s.integrate_fibres(&[0.; crate::d3::motor_frame::MUSCLES]);
                assert!(s
                    .contacts
                    .iter()
                    .filter(|c| c.b == GROUND && c.lam[0] > 0.)
                    .all(|c| c.a == LFOOT));
                j += s.momentum(&s.mass_motion())[13];
            }
            let end = s.momentum(&s.mass_motion());
            let drift = (end[8] - start[8] - j) / start[8];
            eprintln!(
                "Supported {kg} kg, L {} -> {}, ground {j}, relative residual {drift}",
                start[8], end[8]
            );
            assert!(j < -0.1);
            assert!(drift.abs() < 1e-8);
        }
    }

    #[test]
    fn powered_extension_during_single_support() {
        use super::super::world::GROUND;
        let mut results = Vec::new();
        for kg in [0., 3.] {
            let mut s = standing(person(&CAST[0]).with_boot(RFOOT, kg).into(), 1.);
            s.q[RLEG] = 0.94;
            s.q[RLEG + 3] = 1.4;
            s.qd[4] = 3.;
            s.ground();
            let start = s.momentum(&s.mass_motion());
            let mut impulse = 0.;
            let mut drives = [0.; crate::d3::motor_frame::MUSCLES];
            let frame = s.motor_frame();
            for (i, drive) in drives.iter_mut().enumerate().take(72) {
                let j = super::super::motor_frame::FIBRES + 5 * i;
                let edge = frame.input[j + 3] as usize;
                for a in 0..frame.input[j + 2] as usize {
                    let axis = frame.input[edge + 2 * a] as usize;
                    let arm = frame.input[edge + 1 + 2 * a];
                    if axis == RLEG && arm > 0.02 || axis == RLEG + 3 && arm < -0.02 {
                        *drive = 0.28;
                    }
                }
            }
            let mut supported = 0;
            for _ in 0..30 {
                s.integrate_fibres(&drives);
                let mut contact = false;
                for c in s.contacts.iter().filter(|c| c.b == GROUND && c.lam[0] > 0.) {
                    assert_eq!(c.a, LFOOT);
                    contact = true;
                }
                supported += contact as usize;
                impulse += s.momentum(&s.mass_motion())[13];
            }
            let end = s.momentum(&s.mass_motion());
            let drift = (end[8] - start[8] - impulse) / start[8];
            eprintln!("Powered: {kg} kg, {supported} ticks loaded, hip {}, knee {}, I {} -> {}, L {} -> {}, impulse {impulse}, residual {drift}, equivalent rate {}",s.q[RLEG],s.q[RLEG+3],start[10],end[10],start[8],end[8],end[8]/end[10]);
            assert!(supported == 30 && impulse < 0.);
            assert!(s.q[RLEG] > 0.94 && s.q[RLEG + 3] < 1.4);
            assert!(end[10] > start[10] && end[8] / end[10] < 3.);
            assert!(drift.abs() < 1e-8);
            results.push((s.q[RLEG], s.q[RLEG + 3], end[10]));
        }
        assert!(results[0].1 < results[1].1 && results[0].2 < results[1].2);
    }

    #[test]
    fn external_impulse_enters_once_at_the_chest() {
        use super::super::world::{DT, G};
        let mut s = standing(person(&CAST[0]).into(), 1.);
        s.x[1] += 4.;
        s.kin();
        s.ext = [2., 0., -1.];
        let expected = cross(sub(s.place(CHEST, [0., 0.25, 0.]), s.kin.com), s.ext);
        s.integrate_fibres(&[0.; crate::d3::motor_frame::MUSCLES]);
        let p = s.momentum(&s.mass_motion());
        assert!(len(sub([p[4], p[5], p[6]], [2., -G * DT * p[0], -1.])) < 1e-9);
        assert!(len(sub([p[7], p[8], p[9]], expected)) < 1e-9);
        s.integrate_fibres(&[0.; crate::d3::motor_frame::MUSCLES]);
        let p = s.momentum(&s.mass_motion());
        assert!(len(sub([p[4], p[5], p[6]], [2., -2. * G * DT * p[0], -1.])) < 1e-9);
    }
}
