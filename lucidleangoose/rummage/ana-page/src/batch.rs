//! One pending physical observation and excitation vector per WASM instance.
use super::*;
use rummage::d3::motor_frame::*;
pub(super) type Pending = Frame;

/// A failed GPU submission must not leave any member of a cohort pending.
#[no_mangle]
pub extern "C" fn gpu_abort() {
    app().pending = None;
}

#[no_mangle]
pub extern "C" fn gpu_frame_words() -> usize {
    WORDS
}
#[no_mangle]
pub extern "C" fn gpu_supported() -> bool {
    let a = app();
    a.pending.is_none() && a.sim.finite()
}
#[no_mangle]
pub extern "C" fn gpu_begin() -> *const f32 {
    if !gpu_supported() {
        return std::ptr::null();
    }
    let a = app();
    a.gpu_owner = true;
    a.pending
        .insert(Box::new(a.sim.motor_frame()))
        .input
        .as_ptr()
}
#[no_mangle]
pub extern "C" fn gpu_output() -> *mut f32 {
    app()
        .pending
        .as_mut()
        .map_or(std::ptr::null_mut(), |p| p.output.as_mut_ptr())
}
#[no_mangle]
pub extern "C" fn gpu_commit() -> i32 {
    let a = app();
    let Some(frame) = a.pending.as_ref() else {
        return -1;
    };
    if !frame.output.iter().all(|u| (0.0..=1.0).contains(u)) {
        return -1;
    }
    let s = &mut a.sim;
    if a.left > 0 {
        s.ext = a.force;
        a.left -= 1;
    }
    s.integrate_fibres(&frame.output);
    a.pending = None;
    if let Some(t) = a.trail.as_mut() {
        t.observe(s, 0);
    }
    a.drill.observe(s);
    0
}

/// Caller supplies an actor-local destination. No process-global mass state.
#[no_mangle]
pub extern "C" fn mass_motion() -> *const f64 {
    let a = app();
    a.ledger.copy_from_slice(&a.sim.mass_motion());
    a.ledger.as_ptr().cast()
}

/// Initialise before the first observation. Changing equipment mid-spin
/// would require modelling the momentum of the incoming/outgoing load.
#[no_mangle]
pub extern "C" fn gpu_stand(strength: f64, right_kg: f64, left_kg: f64) -> bool {
    if ![right_kg, left_kg].iter().all(|x| (0.0..=10.0).contains(x))
        || !(0.0..=2.0).contains(&strength)
    {
        return false;
    }
    let m = person(&CAST[unsafe { WHO }])
        .with(unsafe { BODY })
        .with_boot(RFOOT, right_kg)
        .with_boot(LFOOT, left_kg);
    stand_with(m, strength);
    let a = app();
    a.sim.act.fill(0.);
    a.gpu_owner = true;
    true
}

#[no_mangle]
pub extern "C" fn momentum() -> *const f64 {
    let a = app();
    let ledger = a.sim.mass_motion();
    a.momentum = a.sim.momentum(&ledger);
    a.momentum.as_ptr()
}

use rummage::d3::gpu_anatomy::{MODEL_WORDS, POSE_WORDS};

#[no_mangle]
pub extern "C" fn gpu_model_words() -> usize {
    MODEL_WORDS
}
#[no_mangle]
pub extern "C" fn gpu_pose_words() -> usize {
    POSE_WORDS
}
#[no_mangle]
pub extern "C" fn gpu_model() -> *const f32 {
    let a = app();
    if a.gpu_model.is_empty() {
        a.gpu_model = a.sim.gpu_anatomy();
    }
    a.gpu_model.as_ptr()
}

#[no_mangle]
pub extern "C" fn gpu_pose_begin() -> *const f32 {
    if !gpu_supported() {
        return std::ptr::null();
    }
    let a = app();
    a.gpu_owner = true;
    a.pending.insert(Box::new(a.sim.gpu_pose())).input.as_ptr()
}
