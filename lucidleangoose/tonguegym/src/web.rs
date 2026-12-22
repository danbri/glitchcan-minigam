//! WebAssembly surface for the page. The page chooses the word, the body and who drives the muscles. It cannot set a pose. The physics, the reflexes,
//! the senses and the judge are the ones of practice.
use crate::{lanes::*, net::*, play::*, sim::*, task::*};
struct App { w: World, s: Sim<1>, start: Sim<1>, who: Vec<Who>, mode: usize, t: Trial, track: Track, tape: Tape, idle: bool, still: i32, out: Vec<f32> }
static mut APP: Option<App> = None;
#[allow(static_mut_refs)] fn app() -> &'static mut App { unsafe { APP.as_mut().unwrap() } }
#[no_mangle] pub extern "C" fn alloc(n: usize) -> *mut u8 { let mut v = vec![0u8; n]; let p = v.as_mut_ptr(); std::mem::forget(v); p }
/// `p`, `n`: the policy file. With n = 0 the practised mode is the script.
#[no_mangle] pub unsafe extern "C" fn init(p: *const u8, n: usize) -> u32 { let w = World::new(); let script = Who::Script(BEST); let first = if n > 0 { Who::Policy(Net::load(std::slice::from_raw_parts(p, n)).0, vec![]) } else { script.clone() };
    let s = w.rest.clone(); let t = Trial::new(draw(Set::Practice, &mut Rng::new(1))); APP = Some(App { start: s.clone(), s, w, who: vec![first, script, Who::Reflex], mode: 0, t, track: Track::new(), tape: Tape::default(), idle: true, still: 0, out: vec![0.0; 1200] }); NOBS as u32 }
/// What does not move: how many points, then x and y of the midline of the wall; then for each point the drop at the sides, the half width, and the lump share.
#[no_mangle] pub extern "C" fn shape() -> *const f32 { let a = app(); let mut o = vec![a.w.body.line.len() as f32]; let mut u = 0.0; let l = &a.w.body.line; for i in 0..l.len() { if i > 0 { u += ((l[i].0 - l[i - 1].0).powi(2) + (l[i].1 - l[i - 1].1).powi(2)).sqrt(); } let (w, d, k) = a.w.body.side(u); o.extend([l[i].0, l[i].1, d, w, k]); } a.out = o; let p = a.out.as_ptr(); std::mem::forget(std::mem::replace(&mut a.out, vec![0.0; 1200])); p }
/// The muscle strands of the tongue: how many, then for each the kind of the first end (0 node, 1 jaw, 2 fixed, 3 hyoid), its x, y, z (or the node number), the node of the other end, the muscle.
#[no_mangle] pub extern "C" fn strands() -> *const f32 { let l = &app().w.body.strands; let mut o = vec![l.len() as f32]; for s in l { let (k, p) = match s.a { End::Node(i) => (0.0, [i as f32, 0.0, 0.0]), End::Jaw(p) => (1.0, p), End::Fixed(p) => (2.0, p), End::Hyoid(p) => (3.0, p) }; o.extend([k, p[0], p[1], p[2], s.b as f32, s.m as f32]); } let p = o.as_ptr(); std::mem::forget(o); p }
/// Say a word. mode 0 practised, 1 script, 2 reflexes only. `fresh` 1: the body starts from its rest shape; 0: from where it is now, as a next try with the memory of the heard errors.
#[no_mangle] pub extern "C" fn say(v1: usize, c: usize, v2: usize, mode: usize, gap: i32, fresh: u32) { let a = app(); let t1 = 28; a.mode = mode; let c = Case { v1, c, v2, t1, tc: t1 + gap, t2: t1 + 2 * gap, strength: a.s.strength.0[0], lump: a.s.lump.0[0], block: a.s.block.0[0], wet: a.s.wet.0[0], vol: a.s.air.vol.0[0] };
    if fresh == 1 { let mut s = a.start.clone(); s.strength = a.s.strength; s.lump = a.s.lump; s.block = a.s.block; s.wet = a.s.wet; s.moist = a.s.moist; s.air = a.s.air.clone(); a.s = s; a.t = Trial::new(c); } else { let mut t = a.t.again(); t.case = c; t.tries = t.tries.min(TRIES - 1); a.t = t; } a.track = Track::new(); a.idle = false; Trial::begin(&mut a.s, 0); }
/// Change the body. It acts at once. Dryness acts on the contact and on the voice.
#[no_mangle] pub extern "C" fn body(strength: f32, lump: f32, block: f32) { let s = &mut app().s; s.strength = F::of(strength); s.lump = F::of(lump); s.block = F::of(block); }
#[no_mangle] pub extern "C" fn wet(w: f32) { let s = &mut app().s; s.wet = F::of(w); s.moist = F::of(w.min(1.0)); }
#[no_mangle] pub extern "C" fn swallow() { let a = app(); if a.idle { a.s.swallow = F::of(0.7); } }
/// One control step, 10 ms. After the word the drive ends: the reflexes bring the body to rest and quiet breathing goes on.
#[no_mangle] pub extern "C" fn tick() -> *const f32 { let a = app(); let mut u = [F::<1>::O; NM];
    if !a.idle { let d = drive(&a.who[a.mode], &mut a.track, &mut a.tape, &a.t, &a.s, &a.w, 0); for m in 0..NM { u[m] = F::of(d[m]); } }
    let e = excite(&a.s, &a.w.home, &u); a.s.step(&a.w.body, &e);
    if !a.idle { a.t.judge(&mut a.s, &a.w.body, 0); if a.t.done { a.idle = true; a.still = 0; if !a.s.finite(0) { a.s = a.start.clone(); } } } else { a.still += 1; if a.still == 8 { a.s.air.speak = F::O; } if a.still > 60 { a.start = a.s.clone(); a.start.swallow = F::O; a.still = 61; } } view() }
#[no_mangle] pub extern "C" fn view() -> *const f32 { let a = app(); let s = &a.s; let tube = s.tube(&a.w.body, 0); let f = if a.idle { crate::sound::formants(&tube.a, tube.cm) } else { a.t.f }; if a.idle { a.s.air.mouth = F::of(tube.at.iter().cloned().fold(9.0, f32::min)); } let s = &a.s; let q = &s.air; let t = &a.t; let o = &mut a.out; o.clear();
    // 0..: word
    o.extend([t.t as f32, a.idle as u8 as f32, t.won() as u8 as f32, t.ok[0] as u8 as f32, t.ok[1] as u8 as f32, t.ok[2] as u8 as f32, t.case.t1 as f32, t.case.tc as f32, t.case.t2 as f32, tube.at.iter().cloned().fold(9.0, f32::min)]);
    // 10..: sound and body
    o.extend([f[0], f[1], f[2], tube.cm, s.jaw.0[0], s.hy[0].0[0], s.hy[1].0[0], s.lip[0].0[0], s.lip[1].0[0], s.lip[2].0[0], s.lip_gap().0[0], s.lip_push.0[0], q.vol.0[0], q.ps.0[0] / crate::air::W, q.po.0[0] / crate::air::W, q.um.0[0], q.un.0[0], q.gap.0[0], q.velum.0[0], q.need.0[0], q.voiced(0, s.moist.0[0]) as u8 as f32, q.pitch(0), s.wet.0[0], s.moist.0[0], tube.shut[0], tube.shut[1], tube.shut[2], q.speak.0[0], s.swallow.0[0], s.snap.0[0]]);
    // 40..: touch zones, muscles, tube
    for x in t.touch { o.push(x); } for m in 0..NM { o.push(s.act[m].0[0]); } for m in 0..NM { o.push(s.load[m].0[0]); } o.extend(tube.a);
    // 136..: nodes of the tongue, then the contact force at the upper surface
    for p in &s.x { o.extend([p[0].0[0], p[1].0[0], p[2].0[0]]); } for p in &s.push { o.push(p.0[0]); } o.as_ptr() }
/// Results of the three tries so far of the sums that the ear keeps: errors of ln F for vowel 1 and vowel 2.
#[no_mangle] pub extern "C" fn error(w: usize, i: usize) -> f32 { app().t.err[w][i] }
