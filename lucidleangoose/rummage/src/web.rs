//! WebAssembly surface for the page. The page can choose a case, change strength or friction, and knock the core. It cannot set a pose.
use crate::{net::*, sim::*, task::*};
struct App { env: Env, brain: Net, script: Script, mode: u32, tape: Tape, out: [f32; 256] }
static mut APP: Option<App> = None;
#[allow(static_mut_refs)] fn app() -> &'static mut App { unsafe { APP.as_mut().unwrap() } }
#[no_mangle] pub extern "C" fn alloc(n: usize) -> *mut u8 { let mut v = vec![0u8; n]; let p = v.as_mut_ptr(); std::mem::forget(v); p }
#[no_mangle] pub unsafe extern "C" fn init(p: *const u8, n: usize) { let brain = Net::load(std::slice::from_raw_parts(p, n)).0; let env = Env::new(draw(Set::Practice, &mut Rng(1)), None); APP = Some(App { env, brain, script: Script::new(BEST), mode: 0, tape: Tape::default(), out: [0.0; 256] }); }
/// mode 0: practised policy. 1: script. 2: posture reflex only.
#[no_mangle] pub extern "C" fn start(seed: u32, mode: u32, rim: f64, core_u: f64, strength: f64, mu: f64, junk: u32) {
    let a = app(); let mut c = draw(Set::Practice, &mut Rng(seed as u64 * 7919 + 77)); c.rim = rim; c.core_u = core_u; c.strength = strength; c.mu = mu; c.junk = junk as usize; a.env = Env::new(c, None); a.mode = mode; a.script = Script::new(BEST); }
#[no_mangle] pub extern "C" fn body(strength: f64, mu: f64) { let a = app(); a.env.sim.case.strength = strength; a.env.sim.case.mu = mu; a.env.sim.pairs = pairs(strength); }
#[no_mangle] pub extern "C" fn knock(vx: f64, vy: f64) { let b = &mut app().env.sim.bodies[CORE]; b.v[0] += vx; b.v[1] += vy; }
#[no_mangle] pub extern "C" fn case(i: u32) -> f64 { let c = app().env.sim.case; [c.rim, c.near, c.width, c.depth][i as usize] }
/// One policy step (1/30 s). Returns a pointer to the state for drawing.
#[no_mangle] pub extern "C" fn tick() -> *const f32 {
    let a = app(); if !a.env.done { let u = match a.mode { 0 => { let mut o = [0f32; NOBS]; a.env.sense(&mut o); a.brain.run(&o, &mut a.tape); excitation(&a.env, a.tape.a.last().unwrap()) } 1 => a.script.act(&a.env), _ => excitation(&a.env, &[0.0; NM]) }; a.env.step(&u); }
    view() }
#[no_mangle] pub extern "C" fn view() -> *const f32 {
    let a = app(); let s = &a.env.sim; let o = &mut a.out; let mut n = 0; let mut put = |x: f64| { if n < 256 { o[n] = x as f32; n += 1; } };
    put(a.env.t as f64); put(a.env.done as u8 as f64); put(a.env.won as u8 as f64); put(a.env.gripped() as u8 as f64); put(s.bodies.len() as f64); let nc = s.contacts.iter().filter(|c| c.lam[0] < -0.05).count().min(30); put(nc as f64); put(0.0); put(0.0);
    for m in 0..NM { put(s.act[m]); } for m in 0..NM { put(s.force[m]); } for z in 0..NT { put(a.env.touch[z]); }
    for b in &s.bodies { put(b.p[0]); put(b.p[1]); put(b.p[2]); put(b.shapes[0].r); }
    for c in s.contacts.iter().filter(|c| c.lam[0] < -0.05).take(nc) { put(c.pt.0); put(c.pt.1); put(-c.lam[0]); }
    a.out.as_ptr() }
