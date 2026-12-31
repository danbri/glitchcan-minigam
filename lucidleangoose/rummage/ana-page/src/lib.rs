//! WebAssembly surface for docs/studies/ana-push: Ana (rummage::d3) on her own feet. The page may push her, weaken her, or switch
//! her muscles off. It cannot set a pose or a position. Run: see docs/people-body/ana-push.md.
#[cfg(not(feature="unified"))]
mod eye;
#[cfg(feature="unified")]
use rummage::d3::eye;
use rummage::{d3::{body::*, math::*, people::*, step::*, world::*}, sim::Rng};
use std::sync::Arc;
#[cfg(any(feature = "paths", feature = "hands"))]
use rummage::d3::walk::{Walker, START};
#[cfg(any(feature = "paths", feature = "hands"))]
#[no_mangle]
pub extern "C" fn ana_walk(on: u32) { app().walking = on != 0; }
#[cfg(any(feature = "paths", feature = "hands"))]
#[no_mangle]
pub extern "C" fn walk_policy() -> *mut f64 { app().walker.policy.as_mut_ptr() }
#[cfg(feature = "paths")]
#[no_mangle]
pub extern "C" fn path_state() -> *const f64 { app().sim.paths.activation.as_ptr() }
#[cfg(any(feature = "paths", feature = "hands"))]
use rummage::d3::drill::Drill;
#[cfg(any(feature = "paths", feature = "hands"))]
#[no_mangle]
pub extern "C" fn drill_mode(mode:u32) {
    let a=app();
    #[cfg(feature="hands")] { a.lesson = None; a.trail = None; }
    a.drill.mode=mode;
    a.drill.tick=0;
    a.walking=false;
    if let Some(st)=&mut a.sim.stepper { st.free=false; st.pace=0.; st.bias=[0.;2]; }
}
#[cfg(any(feature = "paths", feature = "hands"))]
#[no_mangle]
pub extern "C" fn drill_policy()->*mut f64 { app().drill.p.as_mut_ptr() }
#[cfg(any(feature = "paths", feature = "hands"))]
#[no_mangle]
pub extern "C" fn brace_policy()->*mut f64 { app().drill.brace.as_mut_ptr() }
#[cfg(any(feature = "paths", feature = "hands"))]
#[no_mangle]
pub extern "C" fn impact()->*const f64 { app().drill.impact.as_ptr() }
#[cfg(feature="unified")] mod batch;
pub struct App {
    #[cfg(feature="unified")] pending: Option<Box<batch::Pending>>,
    #[cfg(feature="unified")] gpu_mirror: bool,
    #[cfg(feature="unified")] gpu_report: Vec<f32>,
    #[cfg(feature="unified")] gpu_angles: [f32;96],
    #[cfg(feature="unified")] gpu_model: Vec<f32>,
    #[cfg(feature="unified")] gpu_owner: bool,
    #[cfg(feature="unified")] momentum: [f64;15],
    #[cfg(feature="unified")] ledger: Box<rummage::d3::mass_motion::Ledger>,
    #[cfg(feature="hands")] trail: Option<rummage::d3::trail::Trail>,
    #[cfg(feature="hands")] lesson: Option<Lesson>,
    #[cfg(any(feature = "paths", feature = "hands"))] drill: Drill,
    #[cfg(any(feature = "paths", feature = "hands"))] walker: Walker,
    #[cfg(any(feature = "paths", feature = "hands"))] walking: bool,
    pub sim: Sim, on: f64, limp: bool, force: V3, left: usize, out: Vec<f32>, rays: Vec<V3>, image: Vec<f32>, coming: Vec<f32>, rng: Rng, feet: [f64; 8], touch: [f64; 11], felt: [f32; 700] }
/// Place of a hanging arm (rad): flexion, abduction, turn, elbow. As at rest in the dance.
#[cfg(not(any(feature = "paths", feature = "hands")))]
const HANG: [f64; 4] = [0.05, 0.08, 0.1, 0.30];
static mut ANA: Option<App> = None; static mut WHO: usize = 0; static mut BODY: u32 = 0;
/// Version of the body (d3/body.rs) for the next ana_stand. 0 as before; 2: her feet do not creep, and the standing foot does not spin in a step that catches her.
#[no_mangle] pub extern "C" fn ana_body(v: u32) { unsafe { BODY = v; } }
/// Choose the person (number in people.rs) for the next ana_stand. Lengths of all states are in the units of the body (x size for metres); forces are in N.
#[no_mangle] pub extern "C" fn ana_who(n: usize) { unsafe { WHO = n % CAST.len(); } }
#[allow(static_mut_refs)] fn app() -> &'static mut App { unsafe { ANA.as_mut().unwrap() } }

#[no_mangle] pub extern "C" fn ana_stand(strength: f64) { stand_with(person(&CAST[unsafe { WHO }]).with(unsafe { BODY }), strength); }
#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn paced_stand(strength: f64, kg: f64) {
    let mut m = person(&CAST[unsafe { WHO }]).with(unsafe { BODY });
    rummage::d3::stretch::cues::load(&mut m, kg.clamp(0.,1.));
    stand_with(m, strength);
}
fn stand_with(m: Model, strength: f64) { let sim = standing(Arc::new(m), strength); let on = strength; unsafe { ANA = Some(App {
    #[cfg(feature="unified")] pending: None,
    #[cfg(feature="unified")] gpu_mirror: false,
    #[cfg(feature="unified")] gpu_report: vec![0.;4096 + NB * 24],
    #[cfg(feature="unified")] gpu_angles: [0.;96],
    #[cfg(feature="unified")] gpu_model: Vec::new(),
    #[cfg(feature="unified")] gpu_owner: false,
    #[cfg(feature="unified")] momentum: [0.;15],
    #[cfg(feature="unified")] ledger: Box::new([[0.;24];NB]),
    #[cfg(any(feature = "paths", feature = "hands"))] walker: Walker::new(START, 0),
    #[cfg(feature="hands")] lesson: None,
    #[cfg(feature="hands")] trail: None,
    #[cfg(any(feature = "paths", feature = "hands"))] drill: Drill::new(),
    #[cfg(any(feature = "paths", feature = "hands"))] walking: false,
    sim, on, limp: false, force: [0.0; 3], left: 0, out: vec![0.0; 512], rays: eye::rays(), image: vec![0.0; eye::NIMG], coming: vec![0.0; eye::NIMG], rng: Rng(11), feet: [0.0; 8], touch: [0.0; 11], felt: [0.0; 700] }); see(); see(); } }
#[no_mangle] pub extern "C" fn ana_strength(s: f64) { let a = app(); a.on = s; if !a.limp { a.sim.case.strength = s; } }
#[no_mangle] pub extern "C" fn ana_limp(on: u32) { let a = app(); a.limp = on != 0; let s = if a.limp { if cfg!(any(feature = "paths", feature = "hands")) { 0.0 } else { 0.02 } } else { a.on }; a.sim.case.strength = s; }
/// Step reflex on or off. Off only acts from the quiet stance: a step in progress ends first.
#[no_mangle] pub extern "C" fn ana_steps(on: u32) { let s = &mut app().sim; if s.tumble.is_some() { return; } if on != 0 { if s.stepper.is_none() { s.stepper = Some(Stepper::new(STEP)); } } else if s.stepper.map_or(false, |s| s.phase == Phase::Quiet) { s.stepper = None; } }
/// 0 stands, 1 a foot is in the air, 2 both feet down after a step, 3 moves her weight to bring the feet together.
#[no_mangle] pub extern "C" fn ana_phase() -> u32 { app().sim.stepper.map_or(0, |s| s.phase as u32) }
/// A new picture each 0.1 s. What she sees is one picture old, as in the bin practice.
fn see() { let a = app(); let mut col = [[0.0; 3]; eye::NPIX]; #[cfg(not(feature="unified"))]
    eye::look(&a.sim, &a.rays, &mut col);
    #[cfg(feature="unified")] {
        let s=&a.sim;
        let g=eye::gaze(s,add(s.place(HEAD,EYES),mv(&s.kin.r[HEAD],[1.,-0.16,0.])));
        eye::look(s,&g,&a.rays,&mut col);
    } std::mem::swap(&mut a.image, &mut a.coming); eye::nerve(&col, &mut a.rng, &mut a.coming); }
/// Roll a red ball (0.4 kg, 11 cm radius) across her view. It is a body in the same physics.
#[no_mangle] pub extern "C" fn ana_ball() { let s = &mut app().sim; let m = s.mid_feet(); let d = s.model.dim; let u = 1.0 / d.len; let mut b = s.objs[0].clone(); b.x = [m[0] + 0.85 * u, 0.112 * u, m[2] - 1.5 * u]; b.q = [1.0, 0.0, 0.0, 0.0]; b.v = [0.0, 0.0, 1.1 * u * d.time()]; b.w = [10.0 * d.time(), 0.0, 0.0]; b.m = 0.4 / d.mass; b.i = [0.002 / d.mass * u * u; 3]; b.caps = vec![([0.0; 3], [0.0; 3], 0.11 * u)]; b.colour = [0.80, 0.12, 0.08]; s.objs.truncate(1); s.objs.push(b); s.asleep = false; }
/// What her senses report now: feet 8 (N), touch 11 (N), trunk lean forward and to the right (deg), turning speed 3 (deg/s), then for each of the
/// 62 muscles length (1 = best length), speed and load, then image values (432 in the study, 480 in the shared app) (brightness, redness; wide field, narrow field), then the ball (there, place).
#[no_mangle] pub extern "C" fn ana_sense() -> *const f32 { let a = app(); let s = &a.sim; let mut o: Vec<f64> = vec![]; o.extend(a.feet); o.extend(a.touch); let r = &s.kin.r[CHEST]; let d = 57.29578;
    o.push(d * r[0][1].atan2(r[1][1])); o.push(d * r[2][1].atan2(r[1][1])); let w = tmv(r, s.kin.vel[CHEST].w); o.extend(w.map(|x| x * d / s.model.dim.time())); o.extend_from_slice(&s.len[..BM]); o.extend_from_slice(&s.speed[..BM]); o.extend_from_slice(&s.force[..BM]); o.extend(a.image.iter().map(|x| *x as f64));
    match s.objs.get(1) { Some(b) => { o.push(1.0); o.extend(b.x); } None => o.extend([0.0; 4]) } for (d, v) in a.felt.iter_mut().zip(o) { *d = v as f32; } a.felt.as_ptr() }
/// Push at the chest: an impulse (N s) in the ground plane, spread over 0.1 s.
#[no_mangle] pub extern "C" fn ana_push(x: f64, z: f64) { let a = app(); let d = a.sim.model.dim; let j = 24.0 * d.mass * d.time(); a.left = 24; a.force = [x / j, 0.0, z / j]; }
#[no_mangle] pub extern "C" fn ana_rest(b: usize, k: usize) -> f64 { app().sim.model.links[b].rest[k] }
/// n solver steps of 1/240 s, then the state: [time, fallen, contacts, finite], 17 links x (place, rotation rows), 62 activations, contacts x (place, force N).
#[no_mangle] pub extern "C" fn ana_tick(n: usize) -> *const f32 {
    let a = app();
    #[cfg(feature="unified")]
    if n>0 && a.gpu_owner{return std::ptr::null();}
    let (mut ft, mut tc) = ([0.0; 8], [0.0; 11]); for _ in 0..n { if !a.sim.finite() { break; } if a.left > 0 { a.sim.ext = a.force; a.left -= 1; }
        #[cfg(any(feature = "paths", feature = "hands"))]
        {
            if !a.limp && a.sim.terrain.is_none() { a.drill.prepare(&mut a.sim); }
            #[cfg(feature="hands")]
            let practising = if !a.limp && a.sim.recover_tick() {
                true
            } else if let Some(t) = a.trail.as_mut().filter(|_| !a.limp && a.sim.tumble.is_none()) {
                t.tick(&mut a.sim);
                true
            } else if let Some(l) = a.lesson.as_mut().filter(|_| !a.limp && a.sim.tumble.is_none()) {
                l.step(&mut a.sim);
                true
            } else { false };
            #[cfg(not(feature="hands"))]
            let practising = false;
            if !practising {
                if !a.limp && (a.drill.mode!=0 || (a.sim.tumble.is_some() && a.drill.brace[0]>0.)) {
                    a.drill.step(&mut a.sim);
                } else { a.walker.tick(&mut a.sim, a.walking && !a.limp); }
            }
            a.drill.observe(&a.sim);
        }
        #[cfg(not(any(feature = "paths", feature = "hands")))]
        { let tone = rummage::d3::dance::upright(&a.sim, HANG); a.sim.step(&[0.0; NM], &tone); }
        if a.sim.steps % 24 == 0 { see(); }
        for c in &a.sim.contacts { let f = c.lam[0] / DT / n as f64 * a.sim.model.dim.mass; if f <= 0.0 || c.a >= NB { continue; } if c.zone >= 30 { ft[c.zone - 30] += f; } else { if c.zone < 11 { tc[c.zone] += f; } if c.b < NB && c.zone_b < 11 { tc[c.zone_b] += f; } } }
        // When she cannot stay up, she protects herself and then lies relaxed (d3/fall.rs).
        if a.sim.tumble.is_none() && a.sim.fallen() { a.sim.drop(); } }
    if n > 0 { a.feet = ft; a.touch = tc; }
    let s = &a.sim; let mut o = vec![s.steps as f64 * DT * s.model.dim.time(), s.fallen() as u8 as f64, 0.0, s.finite() as u8 as f64];
    for b in 0..BB { o.extend(s.kin.p[b]); for r in s.kin.r[b] { o.extend(r); } } o.extend_from_slice(&s.act[..BM]);
    let mut k = 0; for c in s.contacts.iter().filter(|c| c.b == GROUND && c.a < NB && c.lam[0].abs() / DT > 5.0).take(48) { o.extend(c.pt); o.push(c.lam[0].abs() / DT * s.model.dim.mass); k += 1; } o[2] = k as f64;
    for (d, v) in a.out.iter_mut().zip(o) { *d = v as f32; }
    #[cfg(feature = "hands")]
    {
        a.out.truncate(512);
        rummage::d3::play::append_hands(s, &mut a.out);
    }
    a.out.as_ptr()
}

#[cfg(test)] mod tests { use super::*;
    fn run(p: [f64; 2], off: bool, secs: usize) -> (bool, f64, f64, bool, f64, f64) { ana_stand(1.0); ana_tick(240); if off { ana_limp(1); } ana_push(p[0], p[1]); let mut worst = 0f64; let mut low = 9f64; let mut fast = 0f64; for _ in 0..secs * 240 { ana_tick(1); let s = &app().sim; worst = worst.min(s.worst_gap()); for b in 0..NB { low = low.min(s.kin.p[b][1]); }  fast = s.qd.iter().fold(0f64, |a, v| a.max(v.abs())); } let s = &app().sim; (s.fallen(), s.kin.com[1], worst, s.finite(), low, fast) }
    #[test] fn falls() { for (p, off) in [([0.0, 0.0], false), ([11.0, 0.0], false), ([-30.0, 0.0], false), ([40.0, 0.0], false), ([0.0, 45.0], false), ([0.0, 0.0], true)] { println!("{p:?} limp {off}: fallen, com height, overlap, finite, lowest joint, end speed {:?}", run(p, off, 6)); } }
}

/// Vertical support per foot for measuring unloaded swings.
#[cfg(any(feature = "paths", feature = "hands"))]
#[no_mangle]
pub extern "C" fn walk_load(n: usize) -> f64 {
    app().sim.push([RFOOT,LFOOT][n], GROUND)
}

/// Load-weighted horizontal contact speed (m/s), independent of ankle roll.
#[cfg(any(feature = "paths", feature = "hands"))]
#[no_mangle]
pub extern "C" fn walk_slip() -> f64 {
    let s = &app().sim;
    let mut total = 0.;
    let mut speed = 0.;
    for c in &s.contacts {
        if c.b == GROUND && (c.a == RFOOT || c.a == LFOOT) && c.lam[0] > 0. {
            let v = s.speed_at(c.a, c.pt);
            total += c.lam[0];
            speed += c.lam[0] * v[0].hypot(v[2]);
        }
    }
    if total > 0. { speed/total } else { 0. }
}

#[cfg(feature="hands")]
use rummage::d3::stretch::Lesson;
#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn stretch_start(kind: usize, level: u32, seed: u32, sensed: u32) -> *mut f64 {
    drill_mode(0);
    let a = app();
    a.lesson.insert(Lesson::new(&a.sim, kind, level, seed, sensed != 0)).p.as_mut_ptr()
}
#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn stretch_status(field: usize) -> usize {
    app().lesson.as_ref().map_or(0, |l| match field {
        0 => l.kind, 1 => l.phase, 2 => l.successes, 3 => l.reps, 4 => l.level as usize,
        5 => l.coach.as_ref().map_or(0, |c| c.detected() as usize),
        6 => l.coach.as_ref().map_or(0, |c| c.rise),
        7 => l.last.pace_error,
        8 => l.last.response_ticks.unwrap_or(0),
        9 => l.last.reach_ticks.unwrap_or(0),
        10 => l.last.recovery.unwrap_or(0),
        11 | 12 => (1000. * l.last.support[field-11]).round() as usize,
        13 | 14 => l.last.cycles[field-13],
        15 => (1000. * l.last.progress.max(0.)).round() as usize,
        16 => l.last.passed as usize,
        17 => l.circuit.as_ref().and_then(|c|c.next).map_or(0, |n|n+1),
        _ => 0
    })
}

#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn circuit_queue(next: usize) {
    if let Some(c)=app().lesson.as_mut().and_then(|l|l.circuit.as_mut()) {
        c.next=next.checked_sub(1).filter(|&i|i<8);
    }
}
#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn circuit_start() -> *mut f64 {
    let a = app();
    a.lesson.as_mut().unwrap().circuit(&a.sim, a.walker.policy, 0).as_mut_ptr()
}
#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn paced_response(gain: f64) {
    let lesson = app().lesson.as_mut().unwrap();
    lesson.coach.as_mut().unwrap().response = Some(gain.clamp(0., 10.));
}
#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn paced_start(seed: u32, cut: u32) -> *mut f64 {
    app().lesson.as_mut().unwrap().paced(seed,cut).gains.as_mut_ptr()
}

#[cfg(feature="unified")]
mod controller;

#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn trail_start(seed: u32) -> *mut f64 {
    drill_mode(0);
    let a = app();
    let trial = rummage::d3::trail::Trail::new(&mut a.sim, a.walker.policy, seed);
    a.trail.insert(trial).gains.as_mut_ptr()
}

#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn sprint_policy(brake: u32) -> *mut f64 {
    use rummage::d3::trail::Sprint;
    let Some(t) = app().trail.as_mut() else { return std::ptr::null_mut() };
    let gait = t.sprint.get_or_insert(Sprint { run:[0.;24], brake:[0.;24] });
    if brake == 0 { gait.run.as_mut_ptr() } else { gait.brake.as_mut_ptr() }
}

#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn trail_read(k: usize) -> f64 {
    use rummage::d3::{terrain::*, trail::*};
    let a = app();
    let Some(t) = &a.trail else {return 0.};
    match k {
        0 => COUNT as f64,
        1 => DX,
        2 => t.speed,
        3 => t.flights as f64,
        4 => t.steps[0] as f64,
        5 => t.steps[1] as f64,
        6 => {
            let at = if t.sprint.is_some() { [BURST, BURST+86, COAST, FINISH] } else { [ACCEL, FAST, BRAKE, END] };
            at.iter().filter(|&&n| a.sim.steps >= n).count() as f64
        },
        7 => a.sim.kin.r[CHEST][1][1].clamp(-1.,1.).acos().to_degrees(),
        8 => a.sim.kin.com[0],
        _ => a.sim.terrain.as_ref().and_then(|g| g.0.get(k-9)).copied().unwrap_or(0.),
    }
}

#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn rise_policy(enabled:u32)->*mut f64 {
    use rummage::d3::rise::*;
    let m=&mut app().sim.motor;
    if enabled==0 {m.recovery=None;return std::ptr::null_mut();}
    m.recovery.insert(Box::new(Recovery::new([0.;N]))).weights.as_mut_ptr()
}
#[cfg(feature="hands")]
#[no_mangle]
pub extern "C" fn rise_status()->u32{
    let s=&app().sim;
    let Some(r)=s.motor.recovery.as_ref() else{return 0;};
    if r.finished {
        if r.standing && s.tumble.is_none() && r.held>=rummage::d3::rise::HOLD{return 5;}
        if r.resting_seated && s.kin.r[CHEST][1][1]>0.7{return 4;}
        return 6;
    }
    if r.standing{return 3;}
    if r.active(){return 2;}
    s.tumble.is_some() as u32
}
