//! Fingerprint of Ana's motion: practised trials, script trials, and pushes with the step reflex. A change that must not touch her keeps the
//! same number. same3 <policy .pi>
use rummage::{d3::{body::*, brain::*, eye, step::*, task::*, world::*}, sim::Rng}; use std::sync::Arc;
fn main() {
    let pi = Brain::load(&std::fs::read(std::env::args().nth(1).unwrap()).unwrap()).0; let (m, r) = (Arc::new(ana().with(pi.body())), Arc::new(eye::rays())); let h = std::cell::Cell::new(0xcbf29ce484222325u64); let part = |n: &str| { println!("{n} {:016x}", h.replace(0xcbf29ce484222325)); };
    let eat = |s: &Sim| for x in s.q.iter().chain(&s.qd).chain(&s.x).chain(&s.act) { h.set((h.get() ^ x.to_bits()).wrapping_mul(0x100000001b3)); };
    for i in 0..6u64 { let mut e = Env::new(&m, &r, draw(SETS[i as usize], &mut Rng(4_400_000_000 + i)), Cut::None); let mut tr = Trace::default(); let mut c = Script::new(BEST); while !e.done { if i % 2 == 0 { pi.act(&mut e, &mut tr); } else { c.go(&mut e); } eat(&e.sim); } }
    part("test trials"); let mut g = Rng(5); for _ in 0..4 { let e = Env::practice(&m, &r, &mut g, 1.0); eat(&e.sim); }
    part("practice starts (change with the practice set)"); for i in 0..3 { let mut c = draw(Set::Practice, &mut Rng(9)); c.near = 40.0; c.push = [15.0 * i as f64, 10.0]; c.when = 100; let mut s = Sim::new(m.clone(), c); s.stepper = Some(Stepper::new(STEP)); for _ in 0..720 { s.step(&[0.0; NM], &[0.0; NJ]); eat(&s); } }
    part("pushes with steps");
}
