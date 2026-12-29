//! The app loads one module per actor. Each skill provides its current scene
//! and high-level request. All run Sim::step and the same motor feedback.
use super::*;
use rummage::d3::motor::{Reaction, START};

fn body<R>(skill: u32, f: impl FnOnce(&mut Sim) -> R) -> R {
    match skill {
        1 => ana_bin::with_sim(f),
        2 => dance_page::with_sim(f),
        3 => hands_bin::with_sim(f),
        _ => f(&mut app().sim),
    }
}

#[no_mangle]
pub extern "C" fn motor_weights() -> usize {
    START.len()
}

/// Configure only between ticks. Keep the same command history, stance and
/// ongoing skill. Never advance the physics here. Mode 2 masks the cue.
#[no_mangle]
pub extern "C" fn motor_config(skill: u32, mode: u32, seed: u32, highlight: u32) -> *mut f64 {
    let blocked = skill == 1 && ana_bin::obscured();
    body(skill, |s| {
        s.motor.highlight = skill == 1 && highlight != 0;
        if mode == 0 || skill == 3 {
            s.motor.reaction = None;
            return std::ptr::null_mut();
        }
        if s.motor.reaction.is_none() {
            let mut response = Reaction::new(s.mid_feet(), START);
            response.sequence = Some((s.motor.tick, seed as u64));
            s.motor.reaction = Some(Box::new(response));
        }
        let r = s.motor.reaction.as_mut().unwrap();
        r.blind = blocked || mode == 2;
        r.weights.as_mut_ptr()
    })
}

/// Read-only telemetry for measuring response and drawing the scene lights.
/// No target data flows from this interface into muscle commands.
#[no_mangle]
pub extern "C" fn motor_read(skill: u32, field: usize) -> f64 {
    body(skill, |s| {
        if field == 0 {
            return s.motor.tick as f64;
        }
        if field == 1 {
            return s.motor.copy[ARM];
        }
        if field == 2 {
            return s.motor.effort[ARM];
        }
        let Some(r) = s.motor.reaction.as_ref() else {
            return 0.;
        };
        match field {
            3 => r.lights.active.map_or(0., |i| (i + 1) as f64),
            4..=9 => r.lights.at[(field - 4) / 3][(field - 4) % 3],
            10..=11 => r.seen[field - 10],
            12..=13 => r.gate[field - 12],
            14 => 1.,
            _ => 0.,
        }
    })
}

// A new activity builds its own scene. Transfer only the person's motor
// history, never the previous scene's sensory queue, pose or velocities.
struct History {
    tick: usize,
    copy: [f64; NJ],
    effort: [f64; NJ],
}
thread_local! {
    static LAST: std::cell::Cell<Option<History>> = const { std::cell::Cell::new(None) };
}
#[no_mangle]
pub extern "C" fn motor_leave(skill: u32) {
    body(skill, |s| {
        LAST.set(Some(History {
            tick: s.motor.tick,
            copy: s.motor.copy,
            effort: s.motor.effort,
        }))
    });
}

#[no_mangle]
pub extern "C" fn motor_enter(skill: u32) {
    if let Some(h) = LAST.take() {
        body(skill, |s| {
            s.motor.tick = h.tick;
            s.motor.copy = h.copy;
            s.motor.effort = h.effort;
        });
    }
}

/// Four contiguous arrays of N doubles, in the same order as articulatedPaths.
/// All skills use the same routes, but each owns its current physics sample.
#[no_mangle]
pub extern "C" fn motor_path_count() -> usize {
    rummage::d3::paths::N
}
#[no_mangle]
pub extern "C" fn motor_paths(skill: u32) -> *const f64 {
    body(skill, |s| s.paths.activation.as_ptr())
}
