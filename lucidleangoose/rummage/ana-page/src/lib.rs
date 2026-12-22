//! WebAssembly surface for docs/studies/ana-push: Ana (rummage::d3) on her own feet. The page may push her, weaken her, or switch
//! her muscles off. It cannot set a pose or a position. Run: see docs/people-body/ana-push.md.
use rummage::d3::{body::*, math::*, step::*, world::*};
use std::sync::Arc;
pub struct App { pub sim: Sim, on: f64, limp: bool, force: V3, left: usize, out: [f32; 512] }
static mut ANA: Option<App> = None;
#[allow(static_mut_refs)] fn app() -> &'static mut App { unsafe { ANA.as_mut().unwrap() } }
fn case() -> Case { Case { rim: 0.66, near: 40.0, side: 0.12, width: 0.34, span: 0.34, depth: 0.25, core: [0.5, 0.5], turn: 0.4, strength: 1.0, mu: 0.8, junk: 0, push: [0.0; 2], when: usize::MAX, light: 1.0, seed: 3 } }
#[no_mangle] pub extern "C" fn ana_stand(strength: f64) { let mut c = case(); c.strength = strength; let mut sim = Sim::new(Arc::new(ana()), c); sim.floor = true; sim.stepper = Some(Stepper::new(STEP)); let on = strength; unsafe { ANA = Some(App { sim, on, limp: false, force: [0.0; 3], left: 0, out: [0.0; 512] }); } }
#[no_mangle] pub extern "C" fn ana_strength(s: f64) { let a = app(); a.on = s; if !a.limp { a.sim.case.strength = s; } }
#[no_mangle] pub extern "C" fn ana_limp(on: u32) { let a = app(); a.limp = on != 0; let s = if a.limp { 0.02 } else { a.on }; a.sim.case.strength = s; }
/// Step reflex on or off. Off only acts from the quiet stance: a step in progress ends first.
#[no_mangle] pub extern "C" fn ana_steps(on: u32) { let s = &mut app().sim; if on != 0 { if s.stepper.is_none() { s.stepper = Some(Stepper::new(STEP)); } } else if s.stepper.map_or(false, |s| s.phase == Phase::Quiet) { s.stepper = None; } }
/// 0 stands, 1 a foot is in the air, 2 both feet down after a step, 3 moves her weight to bring the feet together.
#[no_mangle] pub extern "C" fn ana_phase() -> u32 { app().sim.stepper.map_or(0, |s| s.phase as u32) }
/// Push at the chest: an impulse (N s) in the ground plane, spread over 0.1 s.
#[no_mangle] pub extern "C" fn ana_push(x: f64, z: f64) { let a = app(); a.left = 24; a.force = [x / 24.0, 0.0, z / 24.0]; }
#[no_mangle] pub extern "C" fn ana_rest(b: usize, k: usize) -> f64 { app().sim.model.links[b].rest[k] }
/// n solver steps of 1/240 s, then the state: [time, fallen, contacts, finite], 17 links x (place, rotation rows), 62 activations, contacts x (place, force N).
#[no_mangle] pub extern "C" fn ana_tick(n: usize) -> *const f32 {
    let a = app(); for _ in 0..n { if !a.sim.finite() { break; } if a.left > 0 { a.sim.ext = a.force; a.left -= 1; } a.sim.step(&[0.0; NM], &[0.0; NJ]);
        // She has no reflex for lying down: after a fall the muscles relax.
        if !a.limp && a.sim.fallen() { a.limp = true; a.sim.case.strength = 0.02; } }
    let s = &a.sim; let mut o = vec![s.steps as f64 * DT, s.fallen() as u8 as f64, 0.0, s.finite() as u8 as f64];
    for b in 0..NB { o.extend(s.kin.p[b]); for r in s.kin.r[b] { o.extend(r); } } o.extend(s.act);
    let mut k = 0; for c in s.contacts.iter().filter(|c| c.b == GROUND && c.a < NB && c.lam[0].abs() / DT > 5.0).take(48) { o.extend(c.pt); o.push(c.lam[0].abs() / DT); k += 1; } o[2] = k as f64;
    for (d, v) in a.out.iter_mut().zip(o) { *d = v as f32; } a.out.as_ptr() }
#[cfg(test)] mod tests { use super::*;
    fn run(p: [f64; 2], off: bool, secs: usize) -> (bool, f64, f64, bool, f64, f64) { ana_stand(1.0); ana_tick(240); if off { ana_limp(1); } ana_push(p[0], p[1]); let mut worst = 0f64; let mut low = 9f64; let mut fast = 0f64; for _ in 0..secs * 240 { ana_tick(1); let s = &app().sim; worst = worst.min(s.worst_gap()); for b in 0..NB { low = low.min(s.kin.p[b][1]); }  fast = s.qd.iter().fold(0f64, |a, v| a.max(v.abs())); } let s = &app().sim; (s.fallen(), s.kin.com[1], worst, s.finite(), low, fast) }
    #[test] fn falls() { for (p, off) in [([0.0, 0.0], false), ([11.0, 0.0], false), ([-30.0, 0.0], false), ([40.0, 0.0], false), ([0.0, 45.0], false), ([0.0, 0.0], true)] { println!("{p:?} limp {off}: fallen, com height, overlap, finite, lowest joint, end speed {:?}", run(p, off, 6)); } }
}
