//! WebAssembly surface for docs/studies/ana-push: Ana (rummage::d3) on her own feet. The page may push her, weaken her, or switch
//! her muscles off. It cannot set a pose or a position. Run: see docs/people-body/ana-push.md.
mod eye;
use rummage::{d3::{body::*, math::*, people::*, step::*, world::*}, sim::Rng};
use std::sync::Arc;
pub struct App { pub sim: Sim, on: f64, limp: bool, force: V3, left: usize, out: [f32; 512], rays: Vec<V3>, image: Vec<f32>, coming: Vec<f32>, rng: Rng, feet: [f64; 8], touch: [f64; 11], felt: [f32; 700], fault: u32 }
use rummage::d3::falling::{Faller, HANG};
static mut ANA: Option<App> = None; static mut WHO: usize = 0; static mut BODY: u32 = 0; static mut BYTES: Vec<u8> = vec![]; static mut FALLER: Option<Faller> = None;
/// Chance at which the alarm acts (falling.rs).
const LIMIT: f32 = 0.98;
/// Room for the file of the falling skill (docs/people-body/fall-well.md). Then ana_learned reads it: 1 if it fits. Without it the designed reflex of fall.rs acts when she is down.
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn ana_room(n: usize) -> *mut u8 { unsafe { BYTES = vec![0; n]; BYTES.as_mut_ptr() } }
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn ana_learned() -> u32 { unsafe { FALLER = Faller::load(&BYTES, LIMIT); if ANA.is_some() && FALLER.is_some() { app().sim.feel(1.0); } FALLER.is_some() as u32 } }
/// 1 from the moment when she feels that a step cannot save her.
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn ana_falling() -> u32 { unsafe { FALLER.as_ref().is_some_and(|f| f.fall.is_some()) as u32 } }
/// Version of the body (d3/body.rs) for the next ana_stand. 0 as before; 2: her feet do not creep, and the standing foot does not spin in a step that catches her.
#[no_mangle] pub extern "C" fn ana_body(v: u32) { unsafe { BODY = v; } }
/// Choose the person (number in people.rs) for the next ana_stand. Lengths of all states are in the units of the body (x size for metres); forces are in N.
#[no_mangle] pub extern "C" fn ana_who(n: usize) { unsafe { WHO = n % CAST.len(); } }
#[allow(static_mut_refs)] fn app() -> &'static mut App { unsafe { ANA.as_mut().unwrap() } }
fn case() -> Case { Case { rim: 0.66, near: 40.0, side: 0.12, width: 0.34, span: 0.34, depth: 0.25, core: [0.5, 0.5], turn: 0.4, strength: 1.0, mu: 0.8, junk: 0, push: [0.0; 2], when: usize::MAX, light: 1.0, seed: 3, steps: false, dull: 0.0, weary: -1.0 } }
#[no_mangle] pub extern "C" fn ana_stand(strength: f64) { let mut c = case(); c.strength = strength; let mut sim = Sim::new(Arc::new(person(&CAST[unsafe { WHO }]).with(unsafe { BODY })), c); sim.floor = true; sim.stepper = Some(Stepper::new(STEP)); for i in 0..4 { sim.q[ARM + i] = HANG[i]; } sim.q[NECK] = 0.06; sim.ground(); #[allow(static_mut_refs)] if let Some(f) = unsafe { &mut FALLER } { f.up(); sim.feel(1.0); } let on = strength; unsafe { ANA = Some(App { sim, on, limp: false, force: [0.0; 3], left: 0, out: [0.0; 512], rays: eye::rays(), image: vec![0.0; eye::NIMG], coming: vec![0.0; eye::NIMG], rng: Rng(11), feet: [0.0; 8], touch: [0.0; 11], felt: [0.0; 700], fault: 0 }); see(); see(); } }
#[no_mangle] pub extern "C" fn ana_strength(s: f64) { let a = app(); a.on = s; if !a.limp { a.sim.case.strength = s; } }
/// Share of the strength that is left when she faints: a low tone, not none (a choice). The joints keep their ends and their tissue.
const FAINT: f64 = 0.08;
/// Why the program stopped: 0 it runs, 1 a number is not finite, 2 a joint is more than 15 degrees past its end, 3 a bone is more than 20 mm in the ground or in herself. It then keeps the last good picture; ana_stand starts again.
#[no_mangle] pub extern "C" fn ana_fault() -> u32 { app().fault }
/// For the test of that stop: makes the state of the body impossible.
#[no_mangle] pub extern "C" fn ana_break() { app().sim.q[SPINE] = f64::NAN; }
fn fault(s: &Sim) -> u32 { if !s.finite() { return 1; } if !s.model.flesh() { return 0; } if (0..NJ).any(|j| { let (lo, hi) = rummage::d3::human::range(&s.model, &s.q, j); s.q[j] < lo - 0.26 || s.q[j] > hi + 0.26 }) { return 2; } if s.contacts.iter().any(|c| c.bone > 0.0 && -c.gap - c.bone > 0.020) { return 3; } 0 }
#[no_mangle] pub extern "C" fn ana_limp(on: u32) { let a = app(); a.limp = on != 0; let s = if a.limp { FAINT } else { a.on }; a.sim.case.strength = s; }
/// Step reflex on or off. Off only acts from the quiet stance: a step in progress ends first.
#[no_mangle] pub extern "C" fn ana_steps(on: u32) { let s = &mut app().sim; if s.tumble.is_some() { return; } if on != 0 { if s.stepper.is_none() { s.stepper = Some(Stepper::new(STEP)); } } else if s.stepper.map_or(false, |s| s.phase == Phase::Quiet) { s.stepper = None; } }
/// 0 stands, 1 a foot is in the air, 2 both feet down after a step, 3 moves her weight to bring the feet together.
#[no_mangle] pub extern "C" fn ana_phase() -> u32 { app().sim.stepper.map_or(0, |s| s.phase as u32) }
/// A new picture each 0.1 s. What she sees is one picture old, as in the bin practice.
fn see() { let a = app(); let mut col = [[0.0; 3]; eye::NPIX]; eye::look(&a.sim, &a.rays, &mut col); std::mem::swap(&mut a.image, &mut a.coming); eye::nerve(&col, &mut a.rng, &mut a.coming); }
/// Roll a red ball (0.4 kg, 11 cm radius) across her view. It is a body in the same physics.
#[no_mangle] pub extern "C" fn ana_ball() { let s = &mut app().sim; let m = s.mid_feet(); let d = s.model.dim; let u = 1.0 / d.len; let mut b = s.objs[0].clone(); b.x = [m[0] + 0.85 * u, 0.112 * u, m[2] - 1.5 * u]; b.q = [1.0, 0.0, 0.0, 0.0]; b.v = [0.0, 0.0, 1.1 * u * d.time()]; b.w = [10.0 * d.time(), 0.0, 0.0]; b.m = 0.4 / d.mass; b.i = [0.002 / d.mass * u * u; 3]; b.caps = vec![([0.0; 3], [0.0; 3], 0.11 * u)]; b.colour = [0.80, 0.12, 0.08]; s.objs.truncate(1); s.objs.push(b); s.asleep = false; }
/// What her senses report now: feet 8 (N), touch 11 (N), trunk lean forward and to the right (deg), turning speed 3 (deg/s), then for each of the
/// 62 muscles length (1 = best length), speed and load, then 432 image values (brightness, redness; wide field, narrow field), then the ball (there, place).
#[no_mangle] pub extern "C" fn ana_sense() -> *const f32 { let a = app(); let s = &a.sim; let mut o: Vec<f64> = vec![]; o.extend(a.feet); o.extend(a.touch); let r = &s.kin.r[CHEST]; let d = 57.29578;
    o.push(d * r[0][1].atan2(r[1][1])); o.push(d * r[2][1].atan2(r[1][1])); let w = tmv(r, s.kin.vel[CHEST].w); o.extend(w.map(|x| x * d / s.model.dim.time())); o.extend(s.len); o.extend(s.speed); o.extend(s.force); o.extend(a.image.iter().map(|x| *x as f64));
    match s.objs.get(1) { Some(b) => { o.push(1.0); o.extend(b.x); } None => o.extend([0.0; 4]) } for (d, v) in a.felt.iter_mut().zip(o) { *d = v as f32; } a.felt.as_ptr() }
/// Push at the chest: an impulse (N s) in the ground plane, spread over 0.1 s.
#[no_mangle] pub extern "C" fn ana_push(x: f64, z: f64) { let a = app(); let d = a.sim.model.dim; let j = 24.0 * d.mass * d.time(); a.left = 24; a.force = [x / j, 0.0, z / j]; }
#[no_mangle] pub extern "C" fn ana_rest(b: usize, k: usize) -> f64 { app().sim.model.links[b].rest[k] }
/// n solver steps of 1/240 s, then the state: [time, fallen, contacts, finite], 17 links x (place, rotation rows), 62 activations, contacts x (place, force N).
#[no_mangle] pub extern "C" fn ana_tick(n: usize) -> *const f32 {
    let a = app(); let (mut ft, mut tc) = ([0.0; 8], [0.0; 11]); for _ in 0..n { if a.fault > 0 { return a.out.as_ptr(); } if a.left > 0 { a.sim.ext = a.force; a.left -= 1; } let tone = rummage::d3::dance::upright(&a.sim, HANG); #[allow(static_mut_refs)] match unsafe { &mut FALLER } { Some(f) if !a.limp && a.sim.model.flesh() => f.step(&mut a.sim, &tone), _ => a.sim.step(&[0.0; NM], &tone) } a.fault = fault(&a.sim); if a.fault > 0 { a.out[3] = 0.0; return a.out.as_ptr(); } if a.sim.steps % 24 == 0 { see(); }
        for c in &a.sim.contacts { let f = c.lam[0] / DT / n as f64 * a.sim.model.dim.mass; if f <= 0.0 || c.a >= NB { continue; } if c.zone >= 30 { ft[c.zone - 30] += f; } else { if c.zone < 11 { tc[c.zone] += f; } if c.b < NB && c.zone_b < 11 { tc[c.zone_b] += f; } } }
        // When she cannot stay up, she protects herself and then lies relaxed (d3/fall.rs).
        if a.sim.tumble.is_none() && a.sim.fallen() { a.sim.drop(); } }
    if n > 0 { a.feet = ft; a.touch = tc; }
    let s = &a.sim; let mut o = vec![s.steps as f64 * DT * s.model.dim.time(), s.fallen() as u8 as f64, 0.0, s.finite() as u8 as f64];
    for b in 0..NB { o.extend(s.kin.p[b]); for r in s.kin.r[b] { o.extend(r); } } o.extend(s.act);
    let mut k = 0; for c in s.contacts.iter().filter(|c| c.b == GROUND && c.a < NB && c.lam[0].abs() / DT > 5.0).take(48) { o.extend(c.pt); o.push(c.lam[0].abs() / DT * s.model.dim.mass); k += 1; } o[2] = k as f64;
    for (d, v) in a.out.iter_mut().zip(o) { *d = v as f32; } a.out.as_ptr() }
#[cfg(test)] mod tests { use super::*;
    fn run(p: [f64; 2], off: bool, secs: usize) -> (bool, f64, f64, bool, f64, f64) { ana_stand(1.0); ana_tick(240); if off { ana_limp(1); } ana_push(p[0], p[1]); let mut worst = 0f64; let mut low = 9f64; let mut fast = 0f64; for _ in 0..secs * 240 { ana_tick(1); let s = &app().sim; worst = worst.min(s.worst_gap()); for b in 0..NB { low = low.min(s.kin.p[b][1]); }  fast = s.qd.iter().fold(0f64, |a, v| a.max(v.abs())); } let s = &app().sim; (s.fallen(), s.kin.com[1], worst, s.finite(), low, fast) }
    #[test] fn falls() { for (p, off) in [([0.0, 0.0], false), ([11.0, 0.0], false), ([-30.0, 0.0], false), ([40.0, 0.0], false), ([0.0, 45.0], false), ([0.0, 0.0], true)] { println!("{p:?} limp {off}: fallen, com height, overlap, finite, lowest joint, end speed {:?}", run(p, off, 6)); } }
}
