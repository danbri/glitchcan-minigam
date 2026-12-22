//! Give a network with the two old images the wide retina: open3 <old .pi> <new .pi> [seed] [trials]. The new part has zero weight to the main network, so the
//! outputs stay the same. The program tests this on the first bins of the page (default 5; 80 = all page bins) with exploration-free control, and does not write the file if one bit differs.
//! The value network (.vf) needs no change: copy it. To remove the old images, use see3 (lessons). Record: docs/people-body/ana-eyes.md
use rummage::{d3::{body::*, brain::*, eye, task::*, trial::*}, sim::Rng}; use std::sync::Arc;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let (old, mut std) = Brain::load(&std::fs::read(&a[1]).unwrap()); if old.sight.is_some() { println!("{} has the wide retina already", a[1]); std::process::exit(1); }
    let new = old.open(false, &mut Rng(a.get(3).map_or(1, |x| x.parse().unwrap()))); std.resize(NACT, -1.0); std.extend([-1.0; NLOOK]); let bytes = new.save(&std); let (back, x) = Brain::load(&bytes); assert_eq!(x, std); let m = Arc::new(ana()); let r = Arc::new(eye::rays()); let (mut n, mut bad, mut w) = (0, 0, [0, 0]); let k: usize = a.get(4).map_or(5, |x| x.parse().unwrap());
    for i in 0..k { let c = Bins::Page.case(i); let (mut e, mut f) = (Env::new(&m, &r, c, Cut::None), Env::new(&m, &r, c, Cut::None)); let (mut s, mut t) = (Trace::default(), Trace::default()); while !e.done && !f.done { old.act(&mut e, &mut s); back.act(&mut f, &mut t); n += 1; bad += (s.out() != &t.out()[..NOUT]) as usize; } bad += (e.done != f.done || e.won != f.won) as usize; w[0] += e.won as usize; w[1] += f.won as usize; }
    println!("{n} control steps in {k} trials, {bad} with a different output; wins {} before, {} after", w[0], w[1]); if bad > 0 { std::process::exit(1); } std::fs::write(&a[2], bytes).unwrap(); println!("wrote {}", a[2]);
}
