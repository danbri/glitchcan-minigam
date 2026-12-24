//! Which joint of trunk or neck comes near its limit, and when? limits3 <cases> <policy .pi> ... Six sets, cases to choose a network (7.7e9). Share of the time beyond 80 % of the range for each joint and side, over the whole trial,
//! and how much of that time is in lost trials. Record: docs/people-body/orchard-pick.md
use rummage::{d3::{body::*, brain::*, comfort, eye, orchard::*, task::*}, sim::Rng}; use std::sync::Arc;
fn main() { let a: Vec<String> = std::env::args().collect(); let n: u64 = a[1].parse().unwrap(); let r = Arc::new(eye::rays());
    for f in &a[2..] { let pi = Brain::load(&std::fs::read(f).unwrap()).0; let m = Arc::new(ana().with(pi.body())); println!("\n{f}\n| Set | cases with any | low back: back / forward | side bend: left / right | twist: right / left | neck: back / forward | neck twist: right / left | of this time, in lost trials |\n|---|---:|---|---|---|---|---|---:|");
        for (k, set) in CROPS.into_iter().enumerate().take(6) { let mut c = [[0usize; 2]; 5]; let (mut time, mut cases, mut bad, mut lost) = (0usize, 0usize, 0usize, 0usize);
            for i in 0..n { let mut e = Env::from(grow(m.clone(), plant(set, &mut Rng(7_700_000_000 + 10_000_000 * k as u64 + 7919 * i), true, true)), &r, Cut::None); let mut tr = Trace::default(); let mut here = 0usize;
                while !e.done { pi.act(&mut e, &mut tr); let d = comfort::away(&e.sim.model, &e.sim.q); time += 1; let mut any = false; for (j, x) in (SPINE..SPINE + 3).chain(NECK..BJ).enumerate() { if d[x].abs() > 0.8 { c[j][(d[x] > 0.0) as usize] += 1; any = true; } } here += any as usize; }
                cases += (here > 0) as usize; bad += here; if !e.won { lost += here; } }
            let q = |j: usize| format!("{:.1} / {:.1} %", 100.0 * c[j][0] as f64 / time as f64, 100.0 * c[j][1] as f64 / time as f64); println!("| {set:?} | {cases} of {n} | {} | {} | {} | {} | {} | {:.0} % |", q(0), q(1), q(2), q(3), q(4), 100.0 * lost as f64 / bad.max(1) as f64); } } }
