//! Async inference for batches of independent locomotion episodes.
//! The same active actor owns the model, contacts and command history.
use super::*;
use rummage::d3::{dance::upright, motor_frame::*, walk::HANG};
pub(super) struct Pending {
    frame: Frame,
    recovering: bool,
    trail: bool,
}
#[no_mangle]
pub extern "C" fn gpu_supported() -> bool {
    let a = app();
    a.pending.is_none()
        && a.sim.finite()
        && !a.limp
        && a.lesson.is_none()
        && a.drill.mode == 0
        && a.sim.felt.is_none()
        && a.sim.motor.reaction.is_none()
}
#[no_mangle]
pub extern "C" fn gpu_begin(check: bool) -> *const f32 {
    if !gpu_supported() {
        return std::ptr::null();
    }
    let a = app();
    let s = &mut a.sim;
    if a.left > 0 {
        s.ext = a.force;
        a.left -= 1;
    }
    if s.terrain.is_none() {
        a.drill.prepare(s);
    }
    let recovering = s.begin_recovery();
    let trail = !recovering && s.tumble.is_none() && a.trail.is_some();
    let (tone, stride) = if trail {
        a.trail.as_mut().unwrap().request(s, 0)
    } else {
        let mut t = upright(s, HANG);
        if !recovering {
            if let Some(f) = s.tumble.filter(|_| a.drill.brace[0] > 0.) {
                a.drill.bracing(s, f, &mut t);
            } else {
                a.walker.request(s, a.walking);
            }
        }
        (t, None)
    };
    let frame = s.motor_frame(tone, stride, check);
    a.pending
        .insert(Box::new(Pending {
            frame,
            recovering,
            trail,
        }))
        .frame
        .input
        .as_ptr()
}
#[no_mangle]
pub extern "C" fn gpu_output() -> *mut f32 {
    app()
        .pending
        .as_mut()
        .map_or(std::ptr::null_mut(), |p| p.frame.output.as_mut_ptr())
}
#[no_mangle]
pub extern "C" fn gpu_commit() -> f64 {
    let a = app();
    let Some(p) = a.pending.take() else {
        return -1.;
    };
    if !p.frame.output.iter().all(|x| (0.0..=1.0).contains(x)) {
        a.pending = Some(p);
        return -1.;
    }
    let e = p.frame.reference.map_or(0., |cpu| {
        cpu.iter()
            .zip(p.frame.output)
            .map(|(x, y)| (x - y as f64).abs())
            .fold(0., f64::max)
    });
    let s = &mut a.sim;
    s.consume_motor(&p.frame);
    if p.recovering && s.motor.recovery.as_ref().is_some_and(|r| r.ticks > 0) {
        s.finish_recovery();
    }
    if let Some(t) = a.trail.as_mut().filter(|_| p.trail) {
        t.observe(s, 0);
    }
    a.drill.observe(s);
    a.feet.fill(0.);
    a.touch.fill(0.);
    for c in &s.contacts {
        let f = c.lam[0] / DT * s.model.dim.mass;
        if f <= 0. || c.a >= NB {
            continue;
        }
        if c.zone >= 30 {
            a.feet[c.zone - 30] += f;
        } else if c.zone < 11 {
            a.touch[c.zone] += f;
        }
        if c.b < NB && c.zone_b < 11 {
            a.touch[c.zone_b] += f;
        }
    }
    if s.tumble.is_none() && s.fallen() {
        s.drop();
    }
    if s.steps % 24 == 0 {
        see();
    }
    e
}
