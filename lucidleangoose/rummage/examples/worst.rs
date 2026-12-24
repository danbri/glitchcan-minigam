//! The steps round the worst moment of the falls on a body version: worst [falls] [version] [passes]. For the solver of contacts and joint ends.
use rummage::{d3::{body::*, step::*, world::*}, sim::Rng}; use std::{f64::consts::PI, sync::Arc};
fn main() { let a: Vec<usize> = std::env::args().skip(1).map(|x| x.parse().unwrap()).collect(); let m = Arc::new(ana().with(a[1] as u32)); let mut list = vec![];
    for i in 0..a[0] { let mut r = Rng(661_000_000 + 7919 * i as u64); r.u(); let size = r.range(30.0, 90.0); let to = r.range(0.0, 2.0 * PI);
        let c = Case { rim: 0.66, near: 40.0, side: 0.12, width: 0.34, span: 0.34, depth: 0.25, core: [0.5; 2], turn: 0.0, strength: r.range(0.8, 1.2), mu: 0.8, junk: 0, push: [size * to.cos(), size * to.sin()], when: 120, light: 1.0, seed: i as u64, steps: false, dull: 0.0, weary: -1.0 };
        let mut s = Sim::new(m.clone(), c); s.asleep = true; s.iters = a[2]; s.stepper = Some(Stepper::new(STEP)); let mut worst: (f64, String) = (0.0, String::new()); let mut bend: (f64, String) = (0.0, String::new()); let mut last: Vec<(u64, f64, f64)> = vec![];
        for n in 0..(6.5 / DT) as usize { s.step(&[0.0; NM], &[0.0; NJ]); if s.fallen() && s.tumble.is_none() { s.drop(); }
            for c in &s.contacts { if c.bone > 0.0 { let d = -c.gap - c.bone; if d > worst.0 { let l = last.iter().find(|x| x.0 == c.key); worst = (d, format!("step {n} body {} on {} depth over bone {:.1} mm, force {:.0} N, one step before {:?} mm {:?} N", c.a, c.b as i64, 1e3 * d, c.lam[0] / DT, l.map(|x| (1e4 * (x.1 - c.bone)).round() / 10.0), l.map(|x| x.2.round()))); } } }
            for e in &s.stops { if e.x > bend.0 { bend = (e.x, format!("step {n} joint {} past {:.1} deg, moment {:.0} N m", if e.key < NJ { m.hinges[e.key].name.to_string() } else { format!("shoulder cone {}", e.key - NJ) }, e.x.to_degrees(), e.lam / DT)); } }
            last = s.contacts.iter().map(|c| (c.key, -c.gap, c.lam[0] / DT)).collect(); }
        list.push((worst.0 / 0.003 + bend.0 / 0.01745, i, worst.1, bend.1)); }
    list.sort_by(|a, b| b.0.total_cmp(&a.0)); for l in list.iter().take(14) { println!("push {}: {} | {}", l.1, l.2, l.3); } }
