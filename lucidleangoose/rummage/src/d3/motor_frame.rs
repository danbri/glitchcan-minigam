//! Optional two-phase interface to a batch of WebGPU controllers.
//! Keep sensing, contact, muscle force integration and policy timing in Sim.
//! Pack one shared state for both devices. No replacement pose on readback.
use super::{body::*, trail::Stride, world::*};
pub const HEADER: usize = 64;
pub const ROW: usize = 9;
pub const WORDS: usize = HEADER + NJ * ROW;
pub struct Frame {
    pub input: [f32; WORDS],
    pub output: [f32; NM],
    pub reference: Option<[f64; NM]>,
}
impl Sim {
    /// For the live articulated locomotion model only. Delayed perception,
    /// extra digit drive and cue overrides need their own scheduling.
    pub fn motor_frame(
        &mut self,
        mut tone: [f64; NJ],
        stride: Option<Stride>,
        check: bool,
    ) -> Frame {
        let mut input = [0f32; WORDS];
        let mut prior = [0.; NJ];
        let mut reference = tone;
        if let Some(c) = stride {
            input[0] = 1.;
            input[1] = c.time as f32;
            // One oscillator sample per body. WebGPU trigonometric precision
            // varies by adapter, and all joints need exactly the same beat.
            input[9..12].copy_from_slice(
                &super::drill::Drill::rhythm(c.time, c.gains[0], c.offset).map(|x| x as f32),
            );
            input[3] = self.kin.r[CHEST][0][1] as f32;
            input[4] = self.kin.r[CHEST][2][1] as f32;
            input[5] = self.kin.vcom[0] as f32;
            input[6] = self.kin.vcom[2] as f32;
            input[7] = (self.push(RFOOT, GROUND) / 500.).clamp(0., 1.) as f32;
            input[8] = (self.push(LFOOT, GROUND) / 500.).clamp(0., 1.) as f32;
            input[16..40].copy_from_slice(&c.gains.map(|x| x as f32));
            prior = self.balance();
            if check {
                c.apply(self, &mut reference);
            }
        }
        tone = self.request(&tone);
        self.know += (self.case.strength - self.know) * DT / 0.4;
        self.fall_on();
        self.plan();
        let base = if let Some(r) = self.motor.recovery.as_deref().filter(|r| r.active()) {
            input[0] = 2.;
            input[1] = ((r.ticks - 1) as f64 * DT) as f32;
            input[2] = r.side as f32;
            input[3] = r.extension as u8 as f32;
            input[16..61].copy_from_slice(&r.policy.map(|x| x as f32));
            self.protect(self.tumble.as_ref().unwrap())
        } else {
            self.balance()
        };
        for j in 0..NJ {
            let cap = |k| {
                let m = 2 * j + k;
                self.arm[m] * self.fl[m] * self.model.pairs[j].peak[k] * self.know.max(0.3)
            };
            let at = HEADER + j * ROW;
            let [lo, hi] = self.model.pairs[j].lim;
            input[at..at + ROW].copy_from_slice(
                &[
                    self.q[j],
                    self.qd[j + 6],
                    base[j],
                    tone[j],
                    cap(0),
                    cap(1),
                    lo,
                    hi,
                    prior[j],
                ]
                .map(|x| x as f32),
            );
        }
        Frame {
            input,
            output: [0.; NM],
            reference: check.then(|| self.excite(&reference)),
        }
    }
    pub fn consume_motor(&mut self, frame: &Frame) {
        self.integrate_excitation(frame.output.map(f64::from));
    }
}
