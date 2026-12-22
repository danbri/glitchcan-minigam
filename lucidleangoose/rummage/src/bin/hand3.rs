//! Measures and tests of the real hands (feature `hands`): cargo run --release --features hands --bin hand3 -- <what>
#[cfg(not(feature = "hands"))] fn main() { eprintln!("build with --features hands"); }
#[cfg(feature = "hands")] fn main() { real::main() }
#[cfg(feature = "hands")] mod real {
use rummage::d3::{bench::*, body::*, hand::*, math::*, people::*, world::*}; use std::sync::Arc;
const NAMES: [&str; 5] = ["index", "middle", "ring", "little", "thumb"];
fn show(b: &Bench, h: usize) { let a = b.angles(h); println!("  turn {:.0} wrist bend {:.0} side {:.0}", a[0], a[1], a[2]); for f in 0..4 { println!("  {:7} knuckle {:5.1} spread {:5.1} middle joint {:5.1} end joint {:5.1}", NAMES[f], a[3 + 4 * f], a[4 + 4 * f], a[5 + 4 * f], a[6 + 4 * f]); } println!("  thumb   base across {:5.1} away {:5.1} knuckle {:5.1} end joint {:5.1}", a[19], a[20], a[21], a[22]); }
fn body(n: &str) -> Arc<Model> { Arc::new(if n == "Ana" { ana() } else { person(who(n)) }) }
pub fn main() { let a: Vec<String> = std::env::args().collect(); let what = a.get(1).map(|s| s.as_str()).unwrap_or("rest"); let md = body(a.get(2).map(|s| s.as_str()).unwrap_or("Ana"));
    match what {
        "rest" => { for (name, arm, turn) in [("arm hangs, forearm in the middle", [0.0, 5.0, 0.0, 10.0], 0.0), ("elbow 90, forearm in the middle", [0.0, 5.0, 0.0, 90.0], 0.0), ("elbow 90, palm down", [0.0, 5.0, 0.0, 90.0], 75.0), ("elbow 90, palm up", [0.0, 5.0, 0.0, 90.0], -80.0)] { let mut b = Bench::new(md.clone()); b.arms([arm; 2]); for h in HANDS { b.sim.held.as_mut().unwrap()[h.turn + 6] = true; b.sim.q[h.turn] = f64::to_radians(turn); } b.sim.kin(); b.run(4.0); let e = b.angles(0); b.run(4.0); let f = b.angles(0); let l = b.angles(1); println!("{name}; moved in the last 4 s {:.3} deg; left against right {:.3} deg", (0..23).map(|i| (e[i] - f[i]).abs()).fold(0.0, f64::max), (0..23).map(|i| (l[i] - f[i]).abs()).fold(0.0, f64::max)); show(&b, 0); } }
        "len" => { let mut b = Bench::new(md); b.run(3.0); for (i, t) in b.sim.model.tendons.iter().enumerate() { if t.hand == 0 { println!("{:52} length {:.2} force {:6.2} N", t.name, b.sim.tendon.len[i], b.sim.tendon.force[i] * b.sim.model.dim.mass); } } }
        _ => { let _ = (GROUND, dot([0.0; 3], [0.0; 3])); }
    } }
}
