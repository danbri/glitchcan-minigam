//! A second policy for the manipulating hand. The original network supplies
//! vision, belief, stance and reaching. Its three digit outputs are discarded.
use super::{
    body::*,
    brain::{Brain, Trace},
    hand::{same_right_hand, HANDS},
    math::*,
    task::{drive, Cut, Env, NACT, NMOST},
    world::{Sim, DT},
};
use crate::net::{Net, Tape};

/// Start of the six external pressure channels in the saved policy layout.
pub const EXTERNAL: usize = 46 + 68 + 6;
pub const OBS: usize = EXTERNAL + 6 + 3 + 7;
pub const ACT: usize = 20 + 7;
pub const ARCH: [usize; 3] = [OBS, 64, ACT];

/// Internal pressure at each pad and pressure from everything else. Palm last.
/// One physical contact can be felt at two pads. No target labels in the input.
pub fn pressures(s: &Sim) -> [[f64; 6]; 2] {
    let mut force = [[0.; 6]; 2];
    let seg = HANDS[0].segments();
    for c in &s.contacts {
        let kind = usize::from(!same_right_hand(c.a, c.b));
        for b in [c.a, c.b] {
            if let Some(i) = seg.iter().position(|&k| k == b) {
                force[kind][i / 3] += c.lam[0].max(0.) * s.model.dim.mass / DT;
            }
        }
    }
    force
}

pub fn observe(e: &Env) -> [f32; OBS] {
    let s = &e.sim;
    let mut x = [0f32; OBS];
    let mut i = 0;
    let mut put = |v: f64| {
        x[i] = v.clamp(-3., 3.) as f32;
        i += 1;
    };
    for j in HANDS[0].all() {
        put(s.q[j]);
        put(s.qd[j + 6] / 6.);
    }
    for k in 0..34 {
        put(s.tendon.act[k]);
        put(s.tendon.force[k] / s.model.tendons[k].peak);
    }
    let pressure = if e.cut == Cut::Touch {
        [[0.; 6]; 2]
    } else {
        pressures(s)
    };
    for v in pressure.into_iter().flatten() {
        put(v / (v + 4.));
    }
    for v in tmv(&s.kin.r[PALM], sub(e.believed_core(), s.grip())) {
        put(v * 8.);
    }
    for j in ARM..HAND {
        put(e.sent[2 * j] - e.sent[2 * j + 1]);
    }
    debug_assert_eq!(i, OBS);
    x
}

pub fn scale(i: usize) -> f64 {
    if i < 16 {
        [0.42, 0.10, 0.27, 0.12][i % 4]
    } else {
        [0.65, 0.45, 0.35, 0.22][i - 16]
    }
}

/// Signed effort intents, in Nm at the muscle allocator. Only tendon tension
/// produces movement. The arm offsets are bounded corrections to muscle drive.
pub fn step(e: &mut Env, arm: &Brain, tr: &mut Trace, a: &[f32]) {
    assert_eq!(a.len(), ACT);
    agree(&arm.main, &e.sim.model);
    let mut input = [0.; NMOST];
    let o = &mut input[..arm.nobs()];
    arm.sense(e, o);
    tr.flat = e.cut == Cut::Flat;
    arm.run(o, tr);
    let mut y = tr.out()[..NACT].to_vec();
    y[HAND..HAND + 3].fill(0.);
    y[BJ + 2] = 0.;
    for i in 0..7 {
        y[ARM + i] += 0.16 * a[20 + i].tanh();
    }
    Brain::mind(e, tr.out());
    let p = &mut e.sim.tendon;
    p.independent = true;
    for (i, &j) in HANDS[0].all()[3..].iter().enumerate() {
        p.want[j] = scale(i) * (a[i] as f64).tanh();
    }
    e.step(&drive(&y), &[0.; NJ]);
}

pub fn act(e: &mut Env, arm: &Brain, tr: &mut Trace, net: &Net) {
    let mut tape = Tape::default();
    net.run(&observe(e), &mut tape);
    step(e, arm, tr, tape.a.last().unwrap());
}

pub fn clear(s: &mut Sim) {
    if s.tendon.independent {
        s.tendon.independent = false;
        for &j in &HANDS[0].all()[3..] {
            s.tendon.want[j] = 0.;
        }
    }
}
