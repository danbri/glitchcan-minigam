//! A feedback policy on top of the existing capture-point and voluntary step reflexes.
//! All outputs are reflex requests. Only recruited path tension moves the body.
use super::{body::*, dance::upright, step::*, world::*};
pub const HANG: [f64; 4] = [0.05, 0.08, 0.1, 0.30];
pub const N: usize = 17;
pub type Policy = [f64; N];
// Stride, width, interval, lift, capture gain, linear and angular spring/damping,
// knee drive, fore bias, speed response, yaw and lateral feedback, then lateral
// pressure bias during transfer, swing and double support.
pub const START: Policy = [
    0.145, 0.172, 0.64, 0.045, 1.6, 3400., 260., 40., 4., 115., 0.02, 0.1, 0.35, 0.0, 0.0, 0.0, 0.0,
];
pub struct Walker {
    pub next: usize,
    pub due: usize,
    pub policy: Policy,
}
impl Walker {
    pub fn new(policy: Policy, first: usize) -> Self {
        Self {
            next: first,
            due: 144,
            policy,
        }
    }
    pub fn tick(&mut self, s: &mut Sim, go: bool) {
        self.request(s, go);
        let tone = upright(s, HANG);
        s.step(&[0.; NM], &tone);
    }
    // The shared motor controller can request a step alongside upper-body
    // actions. Only its caller advances the simulation.
    pub fn request(&mut self, s: &mut Sim, go: bool) {
        let p = self.policy;
        if let Some(st) = &mut s.stepper {
            st.free = go;
            let sign = if st.leg == 0 { 1. } else { -1. };
            st.bias = if go {
                [
                    p[10],
                    sign * match st.phase {
                        Phase::Shift => p[14],
                        Phase::Swing => p[15],
                        _ => p[16],
                    },
                ]
            } else {
                [0.; 2]
            };
            st.g.p[2] = p[3];
            st.g.p[4..9].copy_from_slice(&p[4..9]);
            st.g.p[19] = p[9];
            if go && s.steps >= self.due && st.phase == Phase::Quiet {
                let side = if self.next == 0 { 1. } else { -1. };
                let foot = [LFOOT, RFOOT][self.next];
                let yaw = s.yaw_of(foot);
                let stride = (p[0] + p[11] * s.kin.vcom[0]).clamp(0.06, 0.3);
                let steer = (-p[12] * yaw + p[13] * s.kin.com[2]).clamp(-0.15, 0.15);
                if s.ask_step(
                    self.next,
                    [
                        stride,
                        p[1] - 0.23 - side * 0.1 * s.kin.com[2].clamp(-0.1, 0.1),
                    ],
                    steer,
                ) {
                    self.next = 1 - self.next;
                    self.due = s.steps + (p[2] / DT) as usize;
                }
            }
        }
    }
}
