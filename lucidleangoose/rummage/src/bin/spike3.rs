//! Largest contact force of each kind of pair in a push trial. spike3
use rummage::d3::{body::*, step::*, world::*}; use std::{collections::BTreeMap, sync::Arc};
fn main() { let m = Arc::new(ana()); for (size, deg) in [(0.0, 0.0f64), (30.0, 180.0), (30.0, 90.0), (40.0, 0.0)] { let a = deg.to_radians();
    let c = Case { rim: 0.66, near: 40.0, side: 0.12, width: 0.34, span: 0.34, depth: 0.25, core: [0.5; 2], turn: 0.0, strength: 1.0, mu: 0.8, junk: 0, push: [size * a.cos(), size * a.sin()], when: 120, light: 1.0, seed: 1, steps: false, dull: 0.0, weary: -1.0 };
    let mut s = Sim::new(m.clone(), c); s.asleep = true; s.stepper = Some(Stepper::new(STEP)); let mut top: BTreeMap<(usize, usize), (f64, f64, f64, usize)> = BTreeMap::new();
    for k in 0..1440 { s.step(&[0.0; NM], &[0.0; NJ]); for c in &s.contacts { let f = c.lam[0] / DT; let e = top.entry((c.a, c.b)).or_insert((0.0, 0.0, 9.0, 0)); if f > e.0 { e.0 = f; e.1 = k as f64 * DT; } e.2 = e.2.min(c.gap * 1e3); if f > 1.0 { e.3 += 1; } } }
    println!("push {size} at {deg}: hand joints {:.2?}", &s.q[HAND..HAND + 3]); for (k, v) in top { println!("   {k:?} max {:.0} N at {:.2} s, deepest {:.1} mm, loaded steps {}", v.0, v.1, v.2, v.3); } } }
