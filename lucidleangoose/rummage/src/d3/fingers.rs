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
pub fn command(e: &mut Env, arm: &Brain, tr: &mut Trace, a: &[f32]) -> [f64; NM] {
    assert_eq!(a.len(), ACT);
    agree(&arm.main, &e.sim.model);
    // In the orchard, internal thumb contact is not fruit contact.
    // The hand policy still sees both pressure channels separately.
    if e.sim.tree.is_some() {
        e.external_touch = true;
    }
    let mut input = [0.; NMOST];
    let o = &mut input[..arm.nobs()];
    arm.sense(e, o);
    tr.flat = e.cut == Cut::Flat;
    arm.run(o, tr);
    let mut y = [0.; NACT];
    y.copy_from_slice(&tr.out()[..NACT]);
    y[HAND..HAND + 3].fill(0.);
    y[BJ + 2] = 0.;
    // The residual arm correction learned at the bin assumes a low rim.
    if e.sim.tree.is_none() {
        for i in 0..7 {
            y[ARM + i] += 0.16 * a[20 + i].tanh();
        }
    }
    Brain::mind(e, tr.out());
    // Limit anticipatory squeezing. Blend in the policy as the estimated
    // target approaches and the pads feel external pressure. A missed
    // reach must be able to reopen without first touching an object.
    let s = &e.sim;
    let proximity = ((0.15 - len(sub(e.believed_core(), s.grip()))) / 0.10).clamp(0., 1.);
    let pressure = if e.cut == Cut::Touch {
        0.
    } else {
        pressures(s)[1][..5].iter().sum::<f64>()
    };
    let load = (pressure / 1.5).clamp(0., 1.);
    let whole_fruit = s.tree.is_some();
    let gain = if whole_fruit {
        // Whole fruit fills the palm. Wait for touch to close.
        0.04 + 0.96 * load
    } else {
        0.10 + 0.9 * (proximity * proximity).max(load)
    };
    let p = &mut e.sim.tendon;
    p.independent = true;
    for (i, &j) in HANDS[0].all()[3..].iter().enumerate() {
        let effort = scale(i) * (a[i] as f64).tanh();
        // Light extensor tone through the fingers during approach. Keep
        // the thumb base mobile and its distal flexors lightly recruited.
        let tone = match (whole_fruit, i < 16) {
            (false, true) => [-0.038, 0., -0.030, -0.005][i % 4],
            (false, false) => [-0.036, 0.018, 0.010, 0.003][i - 16],
            (true, true) => [-0.078, 0., -0.052, -0.008][i % 4],
            (true, false) => [-0.130, 0.042, 0.004, 0.002][i - 16],
        };
        p.want[j] = tone + gain * (effort - tone);
    }
    drive(&y)
}

pub fn step(e: &mut Env, arm: &Brain, tr: &mut Trace, a: &[f32]) {
    let drive = command(e, arm, tr, a);
    e.step(&drive, &[0.; NJ]);
}

/// Shared by training and both manipulation tasks, including carry.
pub fn predict(e: &mut Env, arm: &Brain, tr: &mut Trace, net: &Net) -> [f64; NM] {
    let mut tape = Tape::default();
    net.run(&observe(e), &mut tape);
    command(e, arm, tr, tape.a.last().unwrap())
}

pub fn act(e: &mut Env, arm: &Brain, tr: &mut Trace, net: &Net) {
    let drive = predict(e, arm, tr, net);
    e.step(&drive, &[0.; NJ]);
}

/// Policy and body ship in one WASM. A mismatched checkpoint is fatal.
pub fn policy() -> &'static Net {
    static NET: std::sync::OnceLock<Net> = std::sync::OnceLock::new();
    NET.get_or_init(|| {
        let bytes =
            include_bytes!("../../../docs/people-body/rummage/checkpoints/ana-fingers-contact.pi");
        let (net, _) = Net::load(bytes);
        assert_eq!(net.n, ARCH);
        assert!(net.w.iter().all(|x| x.is_finite()));
        net
    })
}

pub fn clear(s: &mut Sim) {
    if s.tendon.independent {
        s.tendon.independent = false;
        for &j in &HANDS[0].all()[3..] {
            s.tendon.want[j] = 0.;
        }
    }
}
