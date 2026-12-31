// Transfer learned antagonistic drives into requested moments. Neither the
// drive nor any residual is a force. Only tension times leverage reaches Sim.
use super::{
    body::*,
    math::*,
    world::{Sim, DT},
};
include!(concat!(env!("OUT_DIR"), "/table.rs"));

#[cfg(feature = "hands")]
pub(super) fn route_table() -> &'static [[f64; 28]; N] {
    &TABLE
}

#[derive(Clone)]
#[repr(C)]
pub struct Paths {
    pub activation: [f64; N],
    pub force: [f64; N],
    pub length: [f64; N],
    pub speed: [f64; N],
    pub request: [f64; NJ],
    pub actual: [f64; NJ],
    command: [f64; NM],
    pub gain: [f64; 10],
    /// Resting digit flexion request (rad) while unloading the picking hand.
    pub release_hand: Option<f64>,
    previous: Option<([f64; NJ], [f64; N])>,
    delta: Option<[f64; NJ]>,
}
// Match the browser's frozen output gains during native PPO rollouts.
fn training_gain() -> [f64; 10] {
    static GAINS: std::sync::OnceLock<[f64; 10]> = std::sync::OnceLock::new();
    *GAINS.get_or_init(|| match std::env::var("PATH_GAINS") {
        Err(_) => [1.; 10],
        Ok(s) => s
            .split(',')
            .map(|x| x.parse::<f64>().unwrap().clamp(0.1, 2.))
            .collect::<Vec<_>>()
            .try_into()
            .expect("ten output gains"),
    })
}

impl Paths {
    // One measurement per control tick. Bound the cost during impacts so
    // absorbing a shove or closing a grip can still be worth doing.
    pub(super) fn motion_cost(&mut self, qd: &[f64; ND]) -> f64 {
        let v = std::array::from_fn(|i| qd[6 + i]);
        let Some((last, activation)) = self.previous.replace((v, self.activation)) else {
            return 0.;
        };
        let change = std::array::from_fn(|i| v[i] - last[i]);
        let muscle = self
            .activation
            .iter()
            .zip(activation)
            .map(|(x, y)| (x - y).powi(2))
            .sum::<f64>()
            / N as f64;
        let Some(prior) = self.delta.replace(change) else {
            return 0.;
        };
        let jerk = (0..NJ)
            .map(|j| ((change[j] - prior[j]).powi(2)).min(4.))
            .sum::<f64>()
            / NJ as f64;
        (0.012 * jerk + 0.08 * muscle).min(0.025)
    }

    pub fn new() -> Self {
        Self {
            activation: [0.; N],
            release_hand: None,
            force: [0.; N],
            length: [0.; N],
            speed: [0.; N],
            request: [0.; NJ],
            actual: [0.; NJ],
            command: [0.02; NM],
            gain: training_gain(),
            previous: None,
            delta: None,
        }
    }
}

#[derive(Clone, Copy, Default)]
struct Row {
    arms: [(usize, f64); 6],
    n: usize,
    peak: f64,
    norm: f64,
    excitation: f64,
    lo: f64,
    hi: f64,
}
impl Row {
    fn section(&mut self, s: &Sim, v: &[f64]) -> f64 {
        let a = [v[0], v[1], v[2]];
        let b = [v[4], v[5], v[6]];
        let tag = v[7] as usize;
        let first = (tag >> 5) & 31;
        let count = (tag >> 10) & 3;
        if count == 0 {
            return len(sub(a, b));
        }
        if v[11] == -1. {
            let mut l = len(sub(a, b));
            for i in 0..count {
                let arm = v[9 + i];
                self.arms[self.n] = (first + i, arm);
                self.n += 1;
                l -= arm * s.q[first + i];
            }
            return l;
        }
        if v[8] != 0. && s.q[first] >= v[9] {
            let arc = v[10] + (s.q[first] - v[9]) * v[8];
            let l = libm::sqrt(arc * arc + v[11] * v[11]);
            self.arms[self.n] = (first, -v[8] * arc / l);
            self.n += 1;
            return l;
        }
        let mut rot = s.kin.r[tag & 31];
        if tag >= 4096 {
            rot = if REAL { s.kin.r[s.model.hinges[first].body] } else { turn(&rot, 1, -s.q[7]) }
        }
        let dst = mv(&rot, b);
        // Shoulder guide points are relative to the moving socket.
        let source = match first {
            ARM if REAL => SCAPULA,
            LARM if REAL => SCAPULA+1,
            _ => v[3] as usize,
        };
        let trunk = v[11] == -3.;
        let b = s.model.hinges[first].body;
        let offset = s.model.links[b].at;
        let socket = mv(&s.kin.r[source],offset);
        let mut collar = [0.;3];
        let line = if trunk {
            let ac = s.model.links[source].at;
            collar = mv(&s.kin.r[s.model.links[source].parent],ac);
            sub(mv(&s.kin.r[CHEST],add(add(a,offset),ac)),add(collar,add(socket,dst)))
        } else if v[11] == -4. {
            // Signed hip wrap about the pelvic transverse axis. Use the
            // same three-axis distal tangent as hip-wrap.js.
            let pelvis = &s.kin.r[source];
            let [x, y, z] = tmv(pelvis, dst);
            let r = v[9];
            let d2 = x*x + y*y;
            let t = libm::sqrt((d2 - r*r).max(0.));
            let sweep = r.signum()*libm::atan2(y, x) - libm::atan2(t, r.abs()) - v[10];
            if sweep > 0. && d2 > r*r {
                let run = libm::sqrt(a[0]*a[0] + a[1]*a[1] - r*r) + sweep*r.abs() + t;
                mv(pelvis, [run*(r*y - t*x)/d2, -run*(r*x + t*y)/d2, a[2] - z])
            } else {
                sub(mv(pelvis, a), dst)
            }
        } else { sub(mv(&s.kin.r[source], a), dst) };
        let l = len(line);
        let moment = cross(dst, mul(line, 1. / l.max(1e-9)));
        for j in first..first + count {
            self.arms[self.n] = (j, dot(moment, s.kin.s[j + 6].w));
            self.n += 1
        }
        if trunk {
            let side=source-SCAPULA;
            let distal=add(socket,dst);
            for (j,v) in [(ELEVATE+side,add(collar,distal)),(UPWARD+side,distal)] {
                let r=cross(v,mul(line,1./l.max(1e-9)));
                self.arms[self.n]=(j,dot(r,s.kin.s[j+6].w));
                self.n+=1;
            }
        }
        if v[11] == -2. {
            // Excursion = effective radius(elbow) * pronation.
            // Differentiate the SAME length at both joints, including
            // the flexion effect of the changing moment arm.
            let turn = v[9] as usize;
            let (sin, cos) = s.q[first].sin_cos();
            let radius = v[10] * (0.55 + 0.45 * sin);
            self.arms[self.n - 1].1 -= v[10] * 0.45 * cos * s.q[turn];
            self.arms[self.n] = (turn, -radius);
            self.n += 1;
            return l + radius * s.q[turn];
        }
        l
    }
}

impl Sim {
    fn measure_route(&self, i: usize, row: &mut Row) -> (f64, f64) {
        let v = &TABLE[i];
        let l = row.section(self, &v[4..16]) + row.section(self, &v[16..]);
        let mut speed = 0.;
        let mut norm = 0.;
        for &(j, a) in &row.arms[..row.n] {
            speed -= a * self.qd[6 + j];
            norm += a * a
        }

        let stretch = (l - v[1]) / v[2];
        let x = (-speed / (10. * v[2])).clamp(-1., 1.);
        let fv = super::hand::force_velocity(x).0;
        row.peak = v[0] * libm::exp(-2. * stretch * stretch) * fv;

        if REAL {
            // Person-specific strength in the solver's dimensionless units.
            row.peak *= self.model.dim.power[row.arms[0].0];
        }
        row.norm = 0.01 + norm * row.peak * row.peak;
        (l, speed)
    }

    #[cfg(feature = "hands")]
    pub(super) fn route_geometry(&self, i: usize) -> ([(usize, f64); 6], usize, f64) {
        let mut row = Row::default();
        self.measure_route(i, &mut row);
        (row.arms, row.n, row.peak)
    }

    // Pure actuator mechanics. No policy, recruitment or error correction.
    #[cfg(feature = "hands")]
    pub(super) fn contract_routes(&mut self, drives: &[f32]) -> [f64; NJ] {
        let slow = self.model.dim.slow / self.model.dim.time();
        let mut torque = [0.; NJ];
        self.act.fill(0.);
        self.force.fill(0.);
        for (i, &u) in drives[..N].iter().enumerate() {
            let mut row = Row::default();
            let (l, v) = self.measure_route(i, &mut row);
            let old = self.paths.activation[i];
            let tc = if u as f64 > old { 0.025 } else { 0.05 } * slow;
            let act = old + (u as f64 - old) * DT / (tc + DT);
            let force = act * row.peak * self.case.strength;
            self.paths.activation[i] = act;
            self.paths.length[i] = l;
            self.paths.speed[i] = v;
            self.paths.force[i] = force;
            for &(j, arm) in &row.arms[..row.n] {
                torque[j] += force * arm;
                let m = 2 * j + usize::from(arm < 0.);
                if arm.abs() > 0.001 {
                    self.act[m] = self.act[m].max(act);
                }
            }
        }
        self.paths.actual = torque;
        torque
    }

    pub(super) fn transfer_drive(&self, m: usize, x: f64) -> f64 {
        let group = match m / 2 {
            0..=2 => 0,
            3..=5 => 1,
            6 => 2,
            7 => 3,
            8..=9 => 4,
            10..=11 => 5,
            12 => 6,
            13..=16 => 7,
            17..=28 => 8,
            _ => 9,
        };
        x * self.paths.gain[group]
    }
    pub(super) fn recruit_paths(&mut self, u: &[f64; NM]) -> [f64; NJ] {
        let mut residual = [0.; NJ];
        let time = self.model.dim.time();
        let slow = self.model.dim.slow / time;
        // Decode the learned channels with their original filtering and
        // force-velocity curve. They have no entry in the equations of motion.
        let mut common = [0.; NJ];
        for (j, r) in residual.iter_mut().enumerate() {
            // No requests for the old wrist or three-digit model enter
            // recruitment. Sim::pull owns these axes on both real hands.
            if REAL && super::hand::is_hand(j) {
                continue;
            }
            let mut wanted = [0.; 2];
            for side in 0..2 {
                let m = 2 * j + side;
                let z = &mut self.paths.command[m];
                let delay = if u[m] > *z { 0.025 } else { 0.05 } * slow;
                *z = (*z + (u[m] - *z) * DT / (delay + DT)).min(1. - self.tired[m]);
                let v = (-self.speed[m] / (10. * time)).clamp(-1., 1.);
                let fv = if v >= 0. {
                    (1. - v) / (1. + 4. * v)
                } else {
                    1.4 - 0.4 * (1. + v) / (1. - 7.56 * v)
                };
                wanted[side] = self.model.pairs[j].peak[side] * self.fl[m] * self.arm[m] * *z * fv;
            }
            *r = wanted[0] - wanted[1];
            common[j] = wanted[0].min(wanted[1]);
        }
        self.paths.request = residual;
        let mut rows = [Row::default(); N];
        for (i, row) in rows.iter_mut().enumerate() {
            let (length, speed) = self.measure_route(i, row);
            self.paths.length[i] = length;
            self.paths.speed[i] = speed;
            let old = self.paths.activation[i];
            row.lo = old - old * DT / (0.05 * slow + DT);
            row.hi = old + (1. - old) * DT / (0.025 * slow + DT);
            // A sustained grip can leave opposing tendons highly recruited
            // with almost zero net moment. On release prefer the lowest
            // reachable activation, then recruit only what the request needs.
            row.excitation = old;
            if !REAL
                && self.paths.release_hand.is_some()
                && row.arms[..row.n]
                    .iter()
                    .any(|&(j, _)| (ARM + 5..HAND + 3).contains(&j))
            {
                // Bound neural excitation (not activation or force). Even a
                // fully loaded tendon must unload through its usual time constant.
                let cap = 0.035;
                let delay = if cap > old { 0.025 } else { 0.05 } * slow;
                row.hi = (old + (cap - old) * DT / (delay + DT)).max(row.lo);
                row.excitation = row.lo;
            }
            for &(j, a) in &row.arms[..row.n] {
                residual[j] -= a * row.peak * row.excitation;
            }
        }
        // Solve for the next activation inside the interval reachable with
        // excitation in [0,1]. Warm start from the feasible activation above.
        for _ in 0..SWEEPS {
            for row in &mut rows {
                let mut error = -0.01 * row.excitation;
                for &(j, a) in &row.arms[..row.n] {
                    error += a * row.peak * residual[j]
                }
                let next = (row.excitation + error / row.norm).clamp(row.lo, row.hi);
                for &(j, a) in &row.arms[..row.n] {
                    residual[j] -= a * row.peak * (next - row.excitation)
                }
                row.excitation = next;
            }
        }
        let mut torque = [0.; NJ];
        self.act.fill(0.);
        self.force.fill(0.);
        for (i, row) in rows.iter().enumerate() {
            let mut act = row.excitation;
            for &(j, a) in &row.arms[..row.n] {
                if a.abs() > 0.001 {
                    act = act.min(1. - self.tired[2 * j + usize::from(a < 0.)])
                }
            }
            let force = self.case.strength * row.peak * act;
            self.paths.activation[i] = act;
            self.paths.force[i] = force;
            for &(j, a) in &row.arms[..row.n] {
                torque[j] += a * force;
                // Legacy observation slots now report activity and normalised load.
                if a.abs() > 0.001 {
                    let m = 2 * j + usize::from(a < 0.);
                    self.act[m] = self.act[m].max(act);
                }
            }
        }
        // Preserve the policy's expected co-contraction signal on both
        // sides. Differential load measures the achieved muscular moment.
        // These sensory features are not individual measured path tensions.
        for j in 0..NJ {
            for side in 0..2 {
                let m = 2 * j + side;
                let net = if side == 0 { torque[j] } else { -torque[j] };
                self.force[m] = (net.max(0.) + common[j] * self.case.strength)
                    / (self.arm[m] * self.model.pairs[j].peak[side]).max(1e-9);
            }
        }
        self.paths.actual = torque;
        torque
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        d3::task::{draw, Set},
        sim::Rng,
    };

    #[cfg(feature = "hands")]
    #[test]
    fn moving_shoulders_preserve_mirrored_leverage_and_work() {
        use crate::d3::people::{CAST,person};
        for who in &CAST {
            let mut s=Sim::new(person(who).into(),draw(Set::Practice,&mut Rng(42)));
            for side in 0..2 {
                let j=ELEVATE+side;
                let upper=[UPPER,LUPPER][side];
                let other=[LUPPER,UPPER][side];
                s.kin();
                let neutral=s.kin.p[upper];
                let fixed=s.kin.p[other];
                let k=UPWARD+side;
                s.q[j]=0.22;
                s.q[k]=0.19;
                s.qd[6+j]=0.73;
                s.qd[6+k]=-0.42;
                s.kin();
                assert!(s.kin.p[upper][1]-neutral[1]>0.025);
                assert!(len(sub(fixed,s.kin.p[other]))<1e-12);
                for axis in [j,k] {
                    let mut count=0;
                    for i in 0..N {
                        let (arms,n,_)=s.route_geometry(i);
                        let r=arms[..n].iter().find(|(j,_)|*j==axis).map_or(0.,|a|a.1);
                        if r!=0. {count+=1;}
                        let measure=|d| {
                            let mut a=s.clone();
                            a.q[axis]+=d;
                            a.kin();
                            a.measure_route(i,&mut Row::default()).0
                        };
                        assert!(((measure(-1e-6)-measure(1e-6))/2e-6-r).abs()<1e-8);
                    }
                    assert_eq!(count,2);
                }
                for n in 0..4 {
                    let t=&s.model.tendons[2*super::super::hand::TENDONS_PER_HAND+4*side+n];
                    let span=t.span.as_ref().unwrap();
                    let child=if n==0 {GIRDLE+side} else {SCAPULA+side};
                    let a=s.place(CHEST,span.origin);
                    let b=s.place(child,span.insertion);
                    let mut arms=[(0,0.);8];
                    let (_,count)=t.at(&s.q,&mut arms);
                    assert_eq!(count,if n==0 {1} else {2});
                    if n<2 {assert!(arms[0].1*if n==0 {1.} else {-1.}>0.045);}
                    else {assert!(arms[1].1*if n==2 {1.} else {-1.}>0.015);}
                    let power=dot(sub(s.speed_at(child,b),s.speed_at(CHEST,a)),unit(sub(a,b)));
                    let work:f64=arms[..count].iter().map(|&(axis,r)|r*s.qd[6+axis]).sum();
                    assert!((power-work).abs()<1e-10);
                    for &(axis,r) in &arms[..count] {
                        let length=|q| {
                            let mut other=s.clone();
                            other.q[axis]+=q;
                            other.kin();
                            len(sub(other.place(CHEST,span.origin),other.place(child,span.insertion)))
                        };
                        assert!(((length(-1e-6)-length(1e-6))/2e-6-r).abs()<1e-8);
                    }
                }
                for axis in [j,k] {s.q[axis]=0.;s.qd[6+axis]=0.;}
            }
        }
    }

    #[cfg(feature = "hands")]
    #[test]
    fn both_biceps_heads_supinate_only_their_own_radius() {
        use super::super::hand::HANDS;
        let mut s = Sim::new(ana().into(), draw(Set::Practice, &mut Rng(42)));
        let mut count = [0; 2];
        for (i, route) in TABLE.iter().enumerate() {
            if route[27] != -2. { continue; }
            let side = usize::from(route[25] as usize == HANDS[1].turn);
            let pronation = HANDS[side].turn;
            let elbow = [ARM, LARM][side] + 3;
            count[side] += 1;
            let mut previous = 0.;
            for flex in [0.1, 0.8, std::f64::consts::FRAC_PI_2] {
                s.q[elbow] = flex;
                s.q[pronation] = 0.7;
                s.kin();
                let (arms, n, _) = s.route_geometry(i);
                let lookup = |j| arms[..n].iter().find(|a| a.0 == j).map_or(0., |a| a.1);
                assert!(lookup(elbow) > 0.);
                assert!(lookup(pronation) < previous);
                assert_eq!(lookup(HANDS[1-side].turn), 0.);
                previous = lookup(pronation);
                for j in [elbow, pronation] {
                    let length = |delta| {
                        let mut p = s.clone();
                        p.q[j] += delta;
                        p.kin();
                        p.measure_route(i, &mut Row::default()).0
                    };
                    let lever = (length(-1e-6) - length(1e-6)) / 2e-6;
                    assert!((lever - lookup(j)).abs() < 1e-8);
                }
            }
        }
        assert_eq!(count, [2, 2]);
    }

    #[cfg(feature = "hands")]
    #[test]
    fn neck_rebase_preserves_landmarks_and_head_mass_velocity() {
        let before = plain();
        let model = ana();
        let head = &model.links[HEAD];
        let old = &before.links[HEAD];
        // Only the rest midline moves laterally. Check that contact
        // and mass centres all use the same plane as the rotation centre.
        let point = |offset| sub(add(head.rest, offset),[0.,0.,head.rest[2]]);
        assert_eq!(head.c[2], 0.);
        assert!(len(sub(point(head.c), add(old.rest, old.c))) < 1e-12);
        assert_eq!((head.m, head.i), (old.m, old.i));
        assert!(len(sub(add(head.rest,EYES), [0.0901, 1.6515, -0.0125])) < 1e-12);
        for (a,b) in [(&before.caps,&model.caps),(&before.parts,&model.parts)] {
            let cap = |c: &&Cap| c.body == HEAD;
            let source = a.iter().filter(cap).collect::<Vec<_>>();
            let target = b.iter().filter(cap).collect::<Vec<_>>();
            assert!(!source.is_empty());
            assert_eq!(source.len(),target.len());
            for (x,y) in source.into_iter().zip(target) {
                assert_eq!(x.r,y.r);
                assert!(len(sub(point(y.a),add(old.rest,x.a)))<1e-12);
                assert!(len(sub(point(y.b),add(old.rest,x.b)))<1e-12);
            }
        }
        let mut s = Sim::new(model.into(), draw(Set::Practice, &mut Rng(42)));
        s.q[NECK..=NECK_SIDE].copy_from_slice(&[0.19, -0.28, 0.37]);
        s.qd.fill(0.);
        s.qd[6+NECK..=6+NECK_SIDE].copy_from_slice(&[-1.2, 0.9, 1.6]);
        s.kin();
        let sample = |dt: f64| {
            let mut other = s.clone();
            for j in NECK..=NECK_SIDE { other.q[j] += dt*s.qd[6+j]; }
            other.kin();
            other.place(HEAD, other.model.links[HEAD].c)
        };
        let velocity = mul(sub(sample(1e-6),sample(-1e-6)),0.5e6);
        assert!(len(velocity)>0.01);
        let measured = s.mass_motion()[HEAD];
        for k in 0..3 {
            assert!((measured[4+k]-velocity[k]).abs()<1e-8);
            assert!((measured[13+k]-tmv(&s.kin.r[PELVIS],velocity)[k]).abs()<1e-8);
        }
    }

    #[cfg(feature = "hands")]
    #[test]
    fn cervical_paths_pull_in_anatomical_directions_at_rest() {
        let mut s = Sim::new(ana().into(), draw(Set::Practice, &mut Rng(42)));
        s.q.fill(0.);
        s.kin();
        for (base,side) in [(34,1.),(70,-1.)] {
            for (index,flex) in [(base,1.),(base+1,-1.)] {
                let (arms,n,_) = s.route_geometry(index);
                assert_eq!(n,3);
                for (k,sign) in [flex,side*flex,side].into_iter().enumerate() {
                    let (j,arm) = arms[k];
                    assert_eq!(j,NECK+k);
                    assert!(arm*sign>0., "route {index}, joint {j}, arm {arm}");
                }
            }
        }
    }

    #[cfg(feature = "hands")]
    #[test]
    fn flexors_keep_shortening_through_the_seated_range() {
        let mut s = Sim::new(ana().into(), draw(Set::Practice, &mut Rng(42)));
        s.q.fill(0.);
        for side in 0..2 {
            let hip = RLEG + 6 * side;
            let iliacus = 13 + 36 * side;
            for degrees in (0..=145).step_by(5) {
                let flex = (degrees as f64).to_radians();
                s.q[hip] = flex.min(125_f64.to_radians());
                s.q[hip + 3] = flex;
                s.kin();
                for (index, axis) in [(iliacus, hip), (iliacus + 10, hip + 3)] {
                    let mut row = Row::default();
                    let (length, _) = s.measure_route(index, &mut row);
                    let arm = row.arms[..row.n].iter().find(|(j, _)| *j == axis).unwrap().1;
                    assert!(arm > 0., "route {index} reversed at {degrees} degrees");
                    if degrees == 0 {
                        assert!((length - TABLE[index][1]).abs() < 1e-7);
                    }
                    let shifted = |delta| {
                        let mut other = s.clone();
                        other.q[axis] += delta;
                        other.kin();
                        other.measure_route(index, &mut Row::default()).0
                    };
                    assert!(((shifted(-1e-6) - shifted(1e-6)) / 2e-6 - arm).abs() < 1e-7);
                }
            }
        }
    }

    #[test]
    fn moments_match_independent_length_differences() {
        let mut s = Sim::new(ana().into(), draw(Set::Practice, &mut Rng(42)));
        s.q[6] = 1.15;
        s.q[7] = -0.6;
        s.q[10] = 0.8;
        // A wrapped hip path must keep the abduction and twist derivatives.
        s.q[17..20].copy_from_slice(&[2.05, 0.22, 0.39]);
        s.q[23..26].copy_from_slice(&[1.95, 0.18, -0.23]);
        s.q[20] = 1.2;
        #[cfg(feature = "hands")]
        s.q[29..32].copy_from_slice(&[0.18, -0.25, 0.24]);
        s.kin();
        s.lengths();
        let u = [0.65; NM];
        let torque = s.recruit_paths(&u);
        let force = s.paths.force;
        assert!(force.iter().all(|x| x.is_finite() && *x >= 0.));
        assert!(force.iter().any(|x| *x > 1.));
        assert!(s
            .paths
            .request
            .iter()
            .zip(torque)
            .any(|(r, t)| (r - t).abs() > 0.01));
        let eps = 1e-6;
        for j in 0..NJ {
            let length = |delta: f64| {
                let mut p = s.clone();
                p.q[j] += delta;
                p.kin();
                p.recruit_paths(&u);
                p.paths.length
            };
            let (a, b) = (length(-eps), length(eps));
            let moment: f64 = (0..N).map(|i| force[i] * (a[i] - b[i]) / (2. * eps)).sum();
            assert!(
                (moment - torque[j]).abs() < 1e-6,
                "axis {j}: {moment} vs {}",
                torque[j]
            );
        }
    }

    #[test]
    fn releasing_the_hand_cannot_move_a_body_with_disabled_muscles() {
        let mut a = Sim::new(ana().into(), draw(Set::Practice, &mut Rng(11)));
        a.case.strength = 0.;
        let mut b = a.clone();
        a.paths.release_hand = Some(0.13);
        for _ in 0..48 {
            a.step(&[0.; NM], &[0.; NJ]);
            b.step(&[0.; NM], &[0.; NJ]);
            assert_eq!(a.paths.force, [0.; N]);
            assert_eq!(a.q, b.q);
            assert_eq!(a.qd, b.qd);
        }
    }

    #[test]
    fn disabled_paths_cannot_apply_even_a_large_request() {
        let mut a = Sim::new(ana().into(), draw(Set::Practice, &mut Rng(7)));
        a.case.strength = 0.;
        let mut b = a.clone();
        for _ in 0..24 {
            a.step(&[1.; NM], &[1000.; NJ]);
            b.step(&[0.; NM], &[0.; NJ]);
            assert_eq!(a.paths.force, [0.; N]);
            assert_eq!(a.paths.actual, [0.; NJ]);
            assert_eq!(a.qd, b.qd);
        }
    }
}
