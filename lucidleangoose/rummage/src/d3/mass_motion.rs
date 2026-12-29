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
        let mut impulse = [0.; 3];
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
        for q in &self.contacts {
            let sign = (q.a < NB) as i32 - (q.b < NB) as i32;
            if sign == 0 {
                continue;
            }
            let j = add(
                mul(q.n, q.lam[0]),
                add(mul(q.t[0], q.lam[1]), mul(q.t[1], q.lam[2])),
            );
            impulse = add(impulse, mul(cross(sub(q.pt, self.kin.com), j), sign as f64));
        }
        out[1..4].copy_from_slice(&c);
        out[4..7].copy_from_slice(&linear);
        out[7..10].copy_from_slice(&angular);
        out[12..15].copy_from_slice(&mul(impulse, d.mass * d.len * d.len / d.time()));
        out
    }
}

#[cfg(test)]
mod tests {
    use super::super::{people::*, step::standing};
    use super::*;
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
                assert!((mass - who.mass).abs() < 0.01, "{} {mass}", who.name);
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
            let mut drives = [0.; 140];
            let frame = s.motor_frame();
            // Excite paths with positive hip flexion leverage on the free leg.
            for i in 0..72 {
                let j = 1264 + 20 * i;
                for a in 0..frame.input[j + 2] as usize {
                    if frame.input[j + 4 + 2 * a] as usize == RLEG
                        && frame.input[j + 5 + 2 * a] > 0.02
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
            assert!((end[8] / start[8] - 1.).abs() < 0.01);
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
                s.integrate_fibres(&[0.; 140]);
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
            assert!(drift.abs() < 0.01);
        }
    }
}
