//! WebAssembly surface for docs/studies/rummage/ana.html: Ana (rummage::d3) reaches into the bin. The page can choose the case, the controller,
//! the senses, and push her. It cannot set a pose. Build: see docs/people-body/rummage-ana.md.
use rummage::{d3::{body::*, brain::*, comfort, eye, human, math::*, orchard, people::*, task::*, world::*}, sim::Rng};
use std::sync::Arc;
mod cleanup;
struct App { picker: orchard::Picker, env: Env, script: Script, tr: Trace, mode: u32, seen: Cut, out: Vec<f32>, down: bool, next: Option<(f64, u32, Sim)> }
static mut APP: Option<App> = None; static mut PI: Option<Brain> = None; static mut MODEL: Option<(Arc<Model>, Arc<Vec<V3>>)> = None; static mut BYTES: Vec<u8> = Vec::new(); static mut INNER: [f64; 2] = [0.0, -1.0]; static mut NOISE: u64 = 0;
#[allow(static_mut_refs)] fn app() -> &'static mut App { unsafe { APP.as_mut().unwrap() } }
#[allow(static_mut_refs)] fn model() -> (Arc<Model>, Arc<Vec<V3>>) { unsafe { MODEL.get_or_insert_with(|| (Arc::new(ana()), Arc::new(eye::rays()))).clone() } }
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn bin_room(n: usize) -> *mut u8 { unsafe { BYTES = vec![0; n]; BYTES.as_mut_ptr() } }
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn bin_learned() { unsafe { PI = Some(Brain::load(&BYTES).0.feels()); } dress(); }
/// The body version is that of the network file, always (rummage/src/d3/body.rs). A network on another body stops the program.
#[allow(static_mut_refs)] fn dress() { let end = unsafe { PI.as_ref().map_or(HARD_END, |p| p.body()) }; let (m, r) = model(); if m.end != end { unsafe { MODEL = Some((Arc::new((*m).clone().with(end)), r)); } } }
#[no_mangle] pub extern "C" fn bin_body() -> u32 { model().0.end }
/// Choose the person (number in people.rs). Call it before bin_rest and bin_new.
#[no_mangle] pub extern "C" fn bin_who(n: usize) { let r = model().1; unsafe { MODEL = Some((Arc::new(person(&CAST[n % CAST.len()])), r)); } dress(); }
fn cut(k: u32) -> Cut { [Cut::None, Cut::Sight, Cut::Dim, Cut::Touch, Cut::Balance, Cut::Feet, Cut::Length, Cut::Red, Cut::Wide, Cut::Fine][k as usize % 10] }
/// A new trial. mode: 0 practised, 1 script, 2 reflex only. junk: 0 to 2 balls of paper.
#[no_mangle] pub extern "C" fn bin_new(mode: u32, seed: f64, rim: f64, strength: f64, junk: u32, sense: u32) { let mut c = draw(Set::Practice, &mut Rng(8_800_000_000 + seed as u64 * 7919)); c.rim = rim; c.strength = strength; c.junk = junk as usize; let [d, w] = unsafe { INNER }; c.dull = d; c.weary = w; c.steps = true; let (m, r) = model(); let env = Env::new(&m, &r, c, cut(sense)); unsafe { APP = Some(App { picker: orchard::Picker::new(orchard::PICK0), env, script: Script::new(BEST), tr: Trace::default(), mode, seen: cut(sense), out: vec![], down: false, next: None }); } }
/// The noise of her senses in the next trials at the tree (bin_tree, bin_tree_next). 0: that of the case, always the same. A page that shows the same apples again gives each trial a new number.
#[no_mangle] pub extern "C" fn bin_noise(n: u32) { unsafe { NOISE = n as u64 * 0x9E37_79B9; } }
/// A new trial at the apple tree (docs/people-body/orchard-pick.md). set: 0 Practice, 1 High, 2 Low, 3 Far, 4 Strong, 5 Push, 6 out of reach. bin_state then has the apple as object 0; its values 8..14 are no bin.
#[no_mangle] pub extern "C" fn bin_tree(mode: u32, seed: f64, set: u32, strength: f64, sense: u32) { let [d, w] = unsafe { INNER }; let (mut c, t) = orchard::plant(orchard::CROPS[set as usize % 7], &mut Rng(8_800_000_000 + seed as u64 * 7919), false, false); c.strength = strength; c.dull = d; c.weary = w; c.seed ^= unsafe { NOISE }; let (m, r) = model(); let env = Env::from(orchard::grow(m, (c, t)), &r, cut(sense)); unsafe { APP = Some(App { picker: orchard::Picker::new(orchard::PICK0), env, script: Script::new(BEST), tr: Trace::default(), mode, seen: cut(sense), out: vec![], down: false, next: None }); } }
/// The next apple for the same body: posture, speed and tiredness stay. The tree and the apple, placed for where her feet are now.
fn after(seed: f64, set: u32) -> Sim { let a = app(); let [d, w] = unsafe { INNER }; let (mut c, t) = orchard::plant(orchard::CROPS[set as usize % 7], &mut Rng(8_800_000_000 + seed as u64 * 7919), false, false);
    c.strength = a.env.sim.case.strength; c.dull = d; c.weary = w.min(0.0); let mut g = orchard::grow(model().0, (c, t)); let (p, q) = (a.env.sim.mid_feet(), g.mid_feet()); let by = [p[0] - q[0], 0.0, p[2] - q[2]];
    let t = g.tree.as_mut().unwrap(); for p in [&mut t.at, &mut t.root, &mut t.rest, &mut t.tip].into_iter().chain(t.leaves.iter_mut().map(|l| &mut l.0)) { *p = add(*p, by); } g.objs[0].x = t.rest; g }
/// Between two apples: her eyes and head go to the place of the next one. A picture can show it before bin_tree_next makes it real. As bin_tree_state, then from 52: place of the apple, rotation rows. Not after a fall.
#[no_mangle] pub extern "C" fn bin_tree_coming(seed: f64, set: u32) -> *const f32 { let a = app(); if a.down || a.env.sim.tree.is_none() { return std::ptr::null(); } let g = after(seed, set); a.env.glance = Some(g.objs[0].x); let o = tree_state(&g); let x = &g.objs[0]; for i in 0..3 { o[52 + i] = x.x[i] as f32; for k in 0..3 { o[55 + 3 * i + k] = qmat(x.q)[i][k] as f32; } } a.next = Some((seed, set, g)); o.as_ptr() }
/// The next apple is real: what she remembers of the last trial is gone, and the practised network drives again (or the script).
#[no_mangle] pub extern "C" fn bin_tree_next(mode: u32, seed: f64, set: u32) { let a = app(); if a.down || a.env.sim.tree.is_none() { return; } let g = match a.next.take() { Some((s, k, g)) if s == seed && k == set => g, _ => after(seed, set) };
    let mut s = a.env.sim.clone(); s.objs = g.objs; s.asleep = true; s.case = g.case; s.case.seed ^= unsafe { NOISE }; s.tree = g.tree; a.env = Env::from(s, &model().1, a.seen); a.picker = orchard::Picker::new(orchard::PICK0); a.tr = Trace::default(); a.mode = mode; }
// Release through the same muscle allocator as the reach. The teacher's
// maximum aperture is for approaching an apple, not for a hanging hand.
fn release(a: &mut App) {
    let s = &a.env.sim;
    let mut x = a.picker.relax(s);
    if s.tree.is_some() {
        // Relax into a shallow curl once the pads stop sensing load.
        let pressure = a.env.touch[..7].iter().copied().fold(0.0_f64, f64::max).clamp(0., 1.);
        let curl = 0.13 - 0.45 * pressure;
        #[cfg(feature = "paths")]
        { a.env.sim.paths.release_hand = Some(curl); }
        #[cfg(not(feature = "paths"))]
        for j in HAND..HAND + 3 { x[j] = 2.0 * (curl - s.as_two(j).0); }
    } else {
        for j in HAND..HAND + 3 { x[j] = 2.0 * (-orchard::PICK0[14] - s.as_two(j).0); }
    }
    let u = drive(&as_action(&a.env, &x)[..NACT]);
    a.env.step(&u, &[0.0; NJ]);
    #[cfg(feature = "paths")]
    { a.env.sim.paths.release_hand = None; }
}
/// 3: she lets her arm rest: a weak pull of the muscles of the arm to its resting place (the teacher after a loss, orchard.rs). The hand opens.
#[no_mangle] pub extern "C" fn bin_mode(mode: u32) { app().mode = mode; }
/// [0 there is a tree, 1 the stalk is whole, 2 load on the stalk (1 breaks it), 3 pull N, 4 turning moment N m, 5 breaking pull N, 6 branch stiffness N/m, 7 stalk length, 8..11 end of the branch now, 11..14 its rest place, 14..17 thick end, 17 radius of the apple, 18 mass of the apple kg, 19 number of leaves], from 20: leaves x (place now, radius), at most 8.
#[no_mangle] pub extern "C" fn bin_tree_state() -> *const f32 { tree_state(&app().env.sim).as_ptr() }
#[allow(static_mut_refs)] fn tree_state(s: &Sim) -> &'static mut [f32; 64] { static mut OUT: [f32; 64] = [0.0; 64]; let o = unsafe { &mut OUT }; o.fill(0.0); if let Some(t) = &s.tree { let v = [1.0, t.whole() as u8 as f64, t.load, t.pull, t.twist, t.f, t.k, t.l, t.tip[0], t.tip[1], t.tip[2], t.at[0], t.at[1], t.at[2], t.root[0], t.root[1], t.root[2], t.r, s.objs[0].m, t.leaves.len().min(8) as f64]; for (o, x) in o.iter_mut().zip(v) { *o = x as f32; } let bend = sub(t.tip, t.at); for (i, (p, r)) in t.leaves.iter().take(8).enumerate() { for k in 0..3 { o[20 + 4 * i + k] = (p[k] + bend[k]) as f32; } o[23 + 4 * i] = *r as f32; } } o }
/// The inner body sense of the next trial. dull: 0 exact, 1 usual for the age, 2 twice as dull. weary: greatest share of tired muscle at the start, below 0: muscles never tire. soft: the reflexes feel it too (only the first call counts).
#[no_mangle] pub extern "C" fn bin_inner(dull: f64, weary: f64, soft: u32) { rummage::d3::felt::set_soft(soft != 0); unsafe { INNER = [dull, weary]; } }
/// What she feels now: 31 joints x (angle in the range -1 to 1, distance from rest), 62 muscles x (length against rest, load as a share of the strongest, capacity), 5 aches, then the true angles (31) and the true capacity (62).
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn bin_felt() -> *const f32 { static mut OUT: [f32; 346] = [0.0; 346]; let a = app(); let s = &a.env.sim; let o = unsafe { &mut OUT }; let f = s.felt.as_deref(); let q = f.map_or(&s.q, |f| &f.q); let part = |q: &[f64; NJ], j: usize| { let (lo, hi) = human::range(&s.model, q, j); (2.0 * (q[j] - 0.5 * (lo + hi)) / (hi - lo).max(0.1)) as f32 }; let away = comfort::away(&s.model, q);
    for j in 0..BJ { o[2 * j] = part(q, j); o[2 * j + 1] = away[j] as f32; o[253 + j] = part(&s.q, j); } for m in 0..BM { let k = 62 + 3 * m; o[k] = f.map_or(s.len[m], |f| f.len[m]) as f32; o[k + 1] = f.map_or(s.force[m], |f| f.force[m]) as f32; o[k + 2] = f.map_or(s.left(m), |f| f.cap[m]) as f32; o[284 + m] = s.left(m) as f32; } for k in 0..5 { o[248 + k] = a.env.ache[k] as f32; } o.as_ptr() }
#[no_mangle] pub extern "C" fn bin_strength(s: f64) { let a = app(); if !a.down { a.env.sim.case.strength = s; } }
#[no_mangle] pub extern "C" fn bin_sense(k: u32) { let a = app(); a.seen = cut(k); a.env.cut = a.seen; a.env.sim.case.light = if a.seen == Cut::Dim { 0.2 } else { 1.0 }; }
/// The wide retina: [0 in use, 1 eyes turned to her right (rad), 2 eyes down (rad), 3 strength of the red pop that holds the eyes, 4 the policy holds the reflex back (0 to 1)],
/// from 8: 480 pixels x (brightness, redness, pop), from 1448: the share of attention of the 40 patches (mean of the 4 heads).
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn bin_sight() -> *const f32 { static mut OUT: [f32; 1488] = [0.0; 1488]; let a = app(); let o = unsafe { &mut OUT }; o.fill(0.0);
    if a.mode == 0 { if let Some(f) = &a.env.fov { let e = &f.eyes; o[..5].copy_from_slice(&[1.0, e.yaw as f32, e.down as f32, e.red as f32, e.calm as f32]); o[8..8 + eye::NSEEN].copy_from_slice(&f.img); for (i, x) in a.tr.seen.a.iter().enumerate() { o[8 + eye::NSEEN + i % eye::NPATCH] += 0.25 * x; } } } o.as_ptr() }
/// The body state between rest and danger (rummage/src/d3/mood.rs). place: -1 home to 1 dangerous; below -1 turns the state off. Only for a network with the wide retina.
#[no_mangle] pub extern "C" fn bin_place(p: f64) { let a = app(); let can = a.mode == 0 && unsafe { (*(&raw const PI)).as_ref() }.map_or(false, |b| b.sight.is_some()); if p < -1.0 || !can { if let Some(m) = a.env.mood.take() { a.env.sim.reflex = m.reflex; } } else if let Some(m) = &mut a.env.mood { m.place = p.min(1.0); } else { a.env.stir(p); } }
/// [0 on, 1 level, 2 number of the strongest cause (CAUSES) or -1, 3 threat]
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn bin_mood() -> *const f32 { static mut OUT: [f32; 4] = [0.0; 4]; let o = unsafe { &mut OUT }; o.fill(0.0); if let Some(m) = &app().env.mood { *o = [1.0, m.level as f32, m.why().map_or(-1.0, |k| k as f32), m.threat() as f32]; } o.as_ptr() }
/// An impulse (N s) at the chest.
#[no_mangle] pub extern "C" fn bin_push(x: f64, z: f64) { let s = &mut app().env.sim; let d = s.model.dim; let j = d.mass * d.time(); s.ext = [x / j, 0.0, z / j]; }
#[no_mangle] pub extern "C" fn bin_rest(b: usize, k: usize) -> f64 { model().0.links[b].rest[k] }
/// Contact shapes (of the body with itself) in the rest pose: how many, and number c: link, two ends in the link frame, radius.
#[no_mangle] pub extern "C" fn bin_caps() -> usize { model().0.parts.len() }
#[no_mangle] pub extern "C" fn bin_cap(c: usize, k: usize) -> f64 { let p = model().0.parts[c]; match k { 0 => p.body as f64, 1..=3 => p.a[k - 1], 4..=6 => p.b[k - 4], _ => p.r } }
/// One control step (1/30 s of body time: x sqrt(len) for seconds).
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn bin_step() {
    let a = app(); if !a.env.sim.finite() { return; } let t = a.env.t.min(LIMIT - 1); a.env.t = t; // the clock of the trial stops; she goes on
    #[cfg(feature = "hand-trials")]
    if a.mode == 0 && a.env.sim.tree.is_none() && !a.env.fell && !a.env.sim.fallen() {
        if let (Some(p), Some(hand)) = unsafe { (PI.as_ref(), FINGERS.as_ref()) } {
            rummage::d3::fingers::act(&mut a.env, p, &mut a.tr, hand);
            return;
        }
    }
    #[cfg(feature = "hand-trials")]
    rummage::d3::fingers::clear(&mut a.env.sim);
    if a.env.fell || a.env.sim.fallen() { if !a.down { a.down = true; a.env.fell = true; a.env.sim.drop(); } // the protective reaction (d3/fall.rs)
        for _ in 0..SUB { a.env.sim.step(&[0.0; NM], &[0.0; NJ]); } return; }
    let pi = unsafe { PI.as_ref() }; match (a.mode, pi) { (0, Some(p)) => { p.act(&mut a.env, &mut a.tr); } (1, _) if a.env.sim.tree.is_some() => { a.picker.go(&mut a.env); } (1, _) => { a.script.go(&mut a.env); } (3, _) => release(a), _ => { a.env.step(&[0.0; NM], &[0.0; NJ]); } } }
/// Lengths are in the units of the body (x len for metres), time in seconds, forces in newtons.
/// [0 time, 1 won, 2 fell, 3 grips, 4 steps held, 5 objects, 6 contacts, 7 finite, 8..14 bin near, side, width, span, depth, rim, 14..17 believed core, 17..20 gaze point, 20..23 eye],
/// from 24: 17 links x (place, rotation rows); from 228: 62 activations; from 290: 3 objects x (place, rotation, radius, colour); from 338: 480 image values;
/// from 818: 11 touch; from 829: 8 feet (N); from 840: contacts x (place, force N), at most 48.
#[no_mangle] pub extern "C" fn bin_state() -> *const f32 { let a = app(); let e = &a.env; let s = &e.sim; let c = &s.case; let mut o = vec![0f32; 1040]; let mut n = 0; let mut put = |x: f64| { o[n] = x as f32; n += 1; };
    let hits: Vec<_> = s.contacts.iter().filter(|c| c.a < NB && c.lam[0] / DT > 0.3).take(48).collect();
    let dim = s.model.dim; for x in [e.t as f64 / 30.0 * dim.time(), e.won as u8 as f64, a.down as u8 as f64, e.gripped() as u8 as f64, e.held as f64, s.objs.len() as f64, hits.len() as f64, s.finite() as u8 as f64, c.near, c.side, c.width, c.span, c.depth, c.rim] { put(x); } for x in e.believed_core() { put(x); } for x in e.view.at { put(x); } for x in e.view.o { put(x); } put(0.0);
    for b in 0..BB { for x in s.kin.p[b] { put(x); } for r in s.kin.r[b] { for x in r { put(x); } } } for x in &s.act[..BM] { put(*x); }
    for i in 0..3 { match s.objs.get(i) { Some(b) => { for x in b.x { put(x); } for r in qmat(b.q) { for x in r { put(x); } } put(b.caps[0].2); for x in b.colour { put(x); } } None => for _ in 0..16 { put(0.0); } } }
    for x in &e.image { put(*x as f64); } for x in e.touch { put(x); } for x in e.feet { put((x + 1.0) * 90.0 * dim.mass); } for _ in 0..3 { put(0.0); } for h in hits { for x in h.pt { put(x); } put(h.lam[0] / DT * dim.mass); } #[cfg(feature = "hands")]
    rummage::d3::play::append_hands(s, &mut o);
    a.out = o; a.out.as_ptr() }


#[cfg(feature = "paths")]
#[no_mangle]
pub extern "C" fn path_state() -> *const f64 { app().env.sim.paths.activation.as_ptr() }
#[cfg(feature = "paths")]
#[no_mangle]
pub extern "C" fn path_gain(i: usize, x: f64) { app().env.sim.paths.gain[i] = x.clamp(0.1, 2.); }

// Diagnostics are omitted from playable builds. Never modify contact forces.
#[cfg(feature = "hand-trials")]
#[no_mangle]
pub extern "C" fn bin_external_touch(on: u32) { app().env.external_touch = on != 0; }

#[cfg(feature = "hand-trials")]
#[no_mangle]
pub extern "C" fn bin_self_force() -> f64 {
    app().env.sim.right_self_force()
}

#[cfg(feature = "hand-trials")]
static mut FINGERS: Option<rummage::net::Net> = None;

/// Call after bin_room with the second network. A mismatched checkpoint
/// disables the experiment and reports failure to the evaluator.
#[cfg(feature = "hand-trials")]
#[allow(static_mut_refs)]
#[no_mangle]
pub extern "C" fn bin_fingers() -> bool {
    use rummage::d3::fingers::ARCH;
    let bytes = unsafe { &BYTES };
    let count: usize = ARCH.windows(2).map(|p| (p[0]+1)*p[1]).sum();
    let header = std::iter::once(ARCH.len()).chain(ARCH).flat_map(|x| (x as u32).to_le_bytes()).collect::<Vec<_>>();
    let net = if bytes.starts_with(&header) && bytes.len() == header.len() + count*4 {
        let net = rummage::net::Net::load(bytes).0;
        net.w.iter().all(|x| x.is_finite()).then_some(net)
    } else { None };
    let ok = net.is_some();
    unsafe { FINGERS = net; }
    ok
}


/// Called synchronously by the joint runtime after this skill is initialised.
#[cfg(feature="hands")]
pub fn with_sim<R>(f: impl FnOnce(&mut Sim) -> R) -> R {
    f(&mut app().env.sim)
}

#[cfg(feature="hands")]
pub fn obscured() -> bool {
    matches!(app().seen, Cut::Sight | Cut::Red | Cut::Wide | Cut::Fine)
}
