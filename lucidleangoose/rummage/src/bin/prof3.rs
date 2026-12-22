//! Time of the parts of a 3D step. prof3
use rummage::d3::{body::*, world::*}; use std::{sync::Arc, time::Instant};
fn main() { let c = Case { rim: 0.66, near: 0.32, side: 0.12, width: 0.34, span: 0.34, depth: 0.25, core: [0.5, 0.5], turn: 0.4, strength: 1.0, mu: 0.8, junk: 2, push: [0.0; 2], when: 0, light: 1.0, seed: 3, steps: false, dull: 0.0, weary: -1.0 }; let mut s = Sim::new(Arc::new(ana()), c); s.still = std::env::args().nth(1).is_some(); for _ in 0..100 { s.step(&[0.0; NM], &[0.0; NJ]); }
    let own = s.contacts.iter().filter(|c| c.a < NB && c.b < NB).count(); println!("{} degrees of freedom, {} contacts, {own} of them of the body on itself; awake {}", ND, s.contacts.len(), !s.asleep);
    let n = 20000; let t = Instant::now(); for _ in 0..n { s.kin(); } println!("kin {:.2} us", t.elapsed().as_secs_f64() / n as f64 * 1e6);
    let t = Instant::now(); let mut x = 0.0; for _ in 0..n { x += s.excite(&[0.0; NJ])[3]; } println!("reflex {:.2} us {x:.0}", t.elapsed().as_secs_f64() / n as f64 * 1e6);
    for wake in [false, true] { for it in [0, 14]  { s.iters = it; let mut z = s.clone(); let t = Instant::now(); for k in 0..4000 { if k % 40 == 0 { z = s.clone(); } if wake { z.asleep = false; } z.step(&[0.0; NM], &[0.0; NJ]); } println!("step, objects {}, {it} sweeps {:.2} us", if wake { "awake" } else { "asleep" }, t.elapsed().as_secs_f64() / 4000.0 * 1e6); } } }
