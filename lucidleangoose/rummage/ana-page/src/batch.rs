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
    // Reference-only observation from the current state. The studio
    // dispatches its own kinematics and never calls this comparison API.
    a.sim.kin();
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
    a.gpu_mirror = false;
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
    if !a.gpu_mirror {
        a.ledger.copy_from_slice(&a.sim.mass_motion());
    }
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
    if !a.gpu_mirror {
        let ledger = a.sim.mass_motion();
        a.momentum = a.sim.momentum(&ledger);
    }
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

// Display snapshot and command mailbox. The solver never reads a published
// pose back from the mirror. The only variable inputs are external events.
#[no_mangle]
pub extern "C" fn gpu_ledger_words() -> usize { rummage::d3::body::NB * 24 }
#[no_mangle]
pub extern "C" fn gpu_mailbox() -> *mut f32 {
    let a = app();
    let r = &mut a.gpu_report;
    r[0] = a.sim.case.strength as f32;
    r[1..4].copy_from_slice(&a.force.map(|v| v as f32));
    r[4] = a.left as f32;
    if let Some(h) = &a.sim.terrain {
        r[5..105].copy_from_slice(&h.0.map(|v| v as f32));
    } else {
        r[5..105].fill(0.);
    }
    r.as_mut_ptr()
}
#[no_mangle]
pub extern "C" fn gpu_publish() {
    let a = app();
    a.sim.present_gpu(&a.gpu_report);
    // The joint angles are already in the moving state. Only download
    // coupled ranges in the presentation region, then interleave for UI.
    let limits = 32+2*rummage::d3::body::NJ+MUSCLES;
    for j in 0..32 {
        a.gpu_angles[3*j] = a.gpu_report[32+2*j];
        a.gpu_angles[3*j+1..3*j+3].copy_from_slice(&a.gpu_report[limits+2*j..limits+2*j+2]);
    }
    a.gpu_mirror = true;
    for (d, &v) in a.momentum.iter_mut().zip(&a.gpu_report[1972..1987]) {
        *d = v as f64;
    }
    for (d, &v) in a.ledger.iter_mut().flatten().zip(&a.gpu_report[4096..]) {
        *d = v as f64;
    }
    a.pending = None;
    if let Some(t) = a.trail.as_mut() {
        t.speed = a.sim.kin.vcom[0];
    }
}
#[no_mangle]
pub extern "C" fn gpu_reserve() -> bool {
    if !gpu_supported() {
        return false;
    }
    let a = app();
    a.pending = Some(Box::new(Frame {
        input: [0.; WORDS],
        output: [f32::NAN; MUSCLES],
    }));
    true
}
#[no_mangle]
pub extern "C" fn gpu_consume_shove(n: usize) {
    let a = app();
    a.left = a.left.saturating_sub(n);
}

/// Independent CPU observables for offline shader validation only.
#[no_mangle]
pub extern "C" fn gpu_reference_ledger() -> *const f64 {
    let a = app();
    a.ledger.copy_from_slice(&a.sim.mass_motion());
    a.ledger.as_ptr().cast()
}

/// Angle, lower limit and upper limit after the current GPU step.
/// Slots occupied by terrain on input are free in the display report.
#[no_mangle]
pub extern "C" fn gpu_body_joints() -> *const f32 {
    let a = app();
    if a.gpu_mirror { a.gpu_angles.as_ptr() } else { std::ptr::null() }
}
