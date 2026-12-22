use rummage::sim::*;
fn main() {
    let case = |s: u64| Case { rim: 0.66, near: 0.32, width: 0.36, depth: 0.26, core_u: 0.5, core_th: 0.0, strength: 1.0, mu: 0.8, junk: 2, seed: s };
    // 1 hold still from rest with constant excitation
    let mut s = Sim::new(case(1), None); let u = s.act; let q0 = s.q(); let mut je = 0f64;
    for _ in 0..240 { s.step(&u); je = je.max(s.joint_error()); }
    println!("hold: q moved {:?} joint err {:.2e}", s.q().iter().zip(q0).map(|(a, b)| ((a - b) * 57.3 * 10.0).round() / 10.0).collect::<Vec<_>>(), je);
    // 2 grasp in place: PD through muscles
    for mu in [0.8, 0.0] { let mut c = case(2); c.mu = mu; c.junk = 0; let fl = c.rim - c.depth; let mut s = Sim::new(c, Some((c.near + 0.055 + 0.5 * (c.width - 0.11), fl + 0.045, 45.0)));
        let core0 = s.bodies[CORE].p; let (mut je, mut gap) = (0f64, 0f64); let q0 = s.q(); let mut t = q0;
        for k in 0..960 { let close = k > 60; let lift = ((k as f64 - 240.0) / 360.0).clamp(0.0, 1.0);
            if close { let p = pose_for(c.near + 0.055 + 0.5 * (c.width - 0.11), fl + 0.045 + 0.4 * lift, 45.0); for j in 0..4 { t[j] = p[j]; } }
            let (q, qd) = (s.q(), s.qd()); let mut tau = s.gravity_hold(); let kp = [900.0, 250.0, 150.0, 25.0, 0.0, 0.0];
            for j in 0..4 { tau[j] += kp[j] * (t[j] - q[j]) - 0.12 * kp[j] * qd[j]; }
            tau[4] = if close { -1.2 } else { 0.4 }; tau[5] = -tau[4];
            let u = s.excite_for(&tau, 0.03); s.step(&u); je = je.max(s.joint_error()); gap = gap.min(s.worst_gap());
            if k % 160 == 0 { println!("  t{:.2} grip {:.3?} core {:.3?} digit forces {:.1} {:.1}", k as f64 * DT, s.grip(), s.bodies[CORE].p, s.push(4, CORE), s.push(5, CORE)); } }
        println!("mu {mu}: core rose {:.3} joint err {:.2e} worst gap {:.2e}", s.bodies[CORE].p[1] - core0[1], je, gap); }
    let t = std::time::Instant::now(); let mut s = Sim::new(case(3), None); let u = s.act; for _ in 0..24000 { s.step(&u); } println!("{:.1} us/step", t.elapsed().as_secs_f64() / 24000.0 * 1e6);
}
