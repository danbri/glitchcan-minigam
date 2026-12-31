//! WebAssembly surface for docs/studies/hands: the real hands of body 3 (rummage::d3, feature `hands`). The body is held still; forearm turn, wrist and
//! all digits move by their tendons. The page chooses a wish and extra activation. It cannot set an angle. Build: docs/people-body/hands.md.
use rummage::d3::{body::*, hand::*, human, people::*, play::*, world::*};
use std::sync::Arc;
struct App { play: Play, out: Vec<f32>, names: String }
static mut APP: Option<App> = None;
#[allow(static_mut_refs)] fn app() -> &'static mut App { unsafe { APP.get_or_insert_with(|| fresh(0)) } }
fn fresh(n: usize) -> App { let md = Arc::new(person(&CAST[n % CAST.len()])); let names = md.tendons.iter().filter(|t| t.hand == 0).map(|t| t.name).collect::<Vec<_>>().join("\n"); App { play: Play::new(md), out: vec![], names } }
/// Choose the person (number in people.rs); both hands start relaxed.
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn hand_who(n: usize) { unsafe { APP = Some(fresh(n)); } }
/// Names of the muscles of one hand, one on each line.
#[no_mangle] pub extern "C" fn hand_names() -> *const u8 { app().names.as_ptr() }
#[no_mangle] pub extern "C" fn hand_names_len() -> usize { app().names.len() }
/// Place of link b in the rest pose.
#[no_mangle] pub extern "C" fn hand_rest(b: usize, k: usize) -> f64 { app().play.bench.sim.model.links[b].rest[k] }
/// Pose of a hand (0 right, 1 left): 0 relaxed, 1 fist, 2 point, 3 pinch, 4 spread, 5 ball, 6 cup, 7 open.
#[no_mangle] pub extern "C" fn hand_pose(h: usize, p: usize) { app().play.choose(h % 2, p); }
/// Wish for the wrist (deg). k: 0 forearm turn (palm down positive), 1 bend, 2 to the thumb side. More than 900: relaxed.
#[no_mangle] pub extern "C" fn hand_wrist(h: usize, k: usize, x: f64) { app().play.wrist[h % 2][k % 3] = if x > 900.0 { f64::NAN } else { x }; }
/// Extra activation (0 to 1) of muscle i of a hand.
#[no_mangle] pub extern "C" fn hand_drive(h: usize, i: usize, x: f64) { let p = &mut app().play; let n = p.user.len() / 2; p.user[h % 2 * n + i % n] = x.clamp(0.0, 1.0); }
/// How many times faster than in a person the muscles get tired; 0: never.
#[no_mangle] pub extern "C" fn hand_tire(x: f64) { app().play.tire = x.clamp(0.0, 100.0); }
#[no_mangle] pub extern "C" fn hand_step(n: usize) { let a = app(); for _ in 0..n { if a.play.bench.sim.finite() { a.play.tick(); } } }
/// Seconds of one step.
#[no_mangle] pub extern "C" fn hand_dt() -> f64 { DT * app().play.bench.sim.model.dim.time() }
/// Range of joint i of `Hand::all` now (deg): k 0 low, 1 high. The range of a finger joint can depend on its neighbours.
#[no_mangle] pub extern "C" fn hand_range(h: usize, i: usize, k: usize) -> f64 { let s = &app().play.bench.sim; let r = human::range(&s.model, &s.q, HANDS[h % 2].all()[i]); if k == 0 { r.0 } else { r.1 }.to_degrees() }
/// Lengths in the units of the body (x len for metres), forces in newtons.
/// 49 links x (place, rotation rows) [588]; touch: 2 hands x 16 parts x (pad, back, sideways) [96]; 68 muscles x (activation, force, tired share, length) [272]; 2 x 23 angles (deg) [46];
/// 2 objects x (kind, place, rotation, radius, half length) [30]; contacts [1] and 40 x (place, force) [160]; for each muscle the number of points of its line and 12 x place [68 x 37].
#[no_mangle] pub extern "C" fn hand_state() -> *const f32 { let a = app(); let p = &a.play; let s = &p.bench.sim; let o = &mut a.out; o.clear(); let mut put = |x: f64| o.push(x as f32);
    for b in 0..SKIN_FRAMES { for x in s.kin.p[b] { put(x); } for r in s.kin.r[b] { for x in r { put(x); } } }
    for h in 0..2 { for t in s.touch_map(h) { for x in t { put(x); } } }
    let force = s.model.dim.mass * 1.0; for i in 0..s.tendon.act.len() { if rummage::d3::hand::extended_report(i) { continue; } for x in [s.tendon.act[i], s.tendon.force[i] * force, s.tendon.tired[i], s.tendon.len[i]] { put(x); } }
    for h in 0..2 { for x in p.bench.angles(h) { put(x); } }
    for h in 0..2 { match p.has[h] { Some(i) => { let b = &s.objs[i]; put(p.pose[h] as f64); for x in b.x { put(x); } for r in rummage::d3::math::qmat(b.q) { for x in r { put(x); } } put(b.caps[0].2); put(b.caps[0].1[0]); } None => for _ in 0..15 { put(0.0); } } }
    let hits: Vec<_> = s.contacts.iter().filter(|c| c.lam[0] / DT * s.model.dim.mass > 0.05).take(40).collect(); put(hits.len() as f64); for i in 0..40 { if let Some(c) = hits.get(i) { for x in c.pt { put(x); } put(c.lam[0] / DT * s.model.dim.mass); } else { for _ in 0..4 { put(0.0); } } }
    for (j,l) in lines(s).into_iter().enumerate() { if rummage::d3::hand::extended_report(j) { continue; } put(l.len().min(12) as f64); for i in 0..12 { let v = l.get(i).copied().unwrap_or([0.0; 3]); for x in v { put(x); } } }
    a.out.as_ptr() }
/// 1 while the simulation is sound. 0: a speed or a place is out of all bounds, and `hand_step` does nothing more. The page then starts the person again.
#[no_mangle] pub extern "C" fn hand_ok() -> u32 { app().play.bench.sim.finite() as u32 }


/// Called synchronously by the joint runtime after this skill is initialised.
pub fn with_sim<R>(f: impl FnOnce(&mut Sim) -> R) -> R {
    f(&mut app().play.bench.sim)
}
