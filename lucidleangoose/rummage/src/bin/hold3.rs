//! What carries the core in a win? hold3 <policy .pi> [cases]. At the last control step of each win: the vertical force on the core from contact normals (support
//! from below) and from friction, the largest overlap of the hand with the core, and the contacts. Normal friction, then 0.05. Validation-like cases of honest3.
use rummage::{d3::{body::*, brain::*, eye, task::*, world::*}, sim::Rng}; use std::sync::Arc;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let pi = Brain::load(&std::fs::read(&a[1]).unwrap()).0; let n: usize = a.get(2).map_or(40, |x| x.parse().unwrap()); let m = Arc::new(ana()); let r = Arc::new(eye::rays());
    for mu in [None, Some(0.05)] { let (mut won, mut nor, mut fri, mut deep, mut other) = (0, vec![], vec![], vec![], 0);
        for i in 0..n { let mut c = draw(Set::Practice, &mut Rng(7_700_000_000 + 31 * i as u64)); if let Some(x) = mu { c.mu = x; } let mut e = Env::new(&m, &r, c, Cut::None); let mut o = vec![0f32; pi.nobs()]; let mut tr = Trace::default(); let mut last = (0.0, 0.0, 0.0, false);
            while !e.done { pi.sense(&mut e, &mut o); pi.run(&o, &mut tr); let y = tr.out(); let u = drive(&y[..NACT]); Brain::mind(&mut e, y); let mut t = e.sim.clone(); last = (0.0, 0.0, 0.0, false); let h = SUB as f64 * DT;
                for _ in 0..SUB { t.step(&u, &[0.0; NJ]); for c in &t.contacts { let s = if c.a == CORE { 1.0 } else if c.b == CORE { -1.0 } else { continue }; let z = if c.a == CORE { c.b } else { c.a }; if z >= NB { last.3 = true; } last.0 += s * c.n[1] * c.lam[0] / h; last.1 += s * (c.t[0][1] * c.lam[1] + c.t[1][1] * c.lam[2]) / h; last.2 = f64::max(last.2, -c.gap); } }
                e.step(&u, &[0.0; NJ]); }
            if e.won { won += 1; nor.push(last.0); fri.push(last.1); deep.push(1000.0 * last.2); other += last.3 as usize; } }
        let med = |v: &mut Vec<f64>| { v.sort_by(|a, b| a.partial_cmp(b).unwrap()); if v.is_empty() { f64::NAN } else { v[v.len() / 2] } };
        println!("friction {:?}: wins {won} of {n}; median force up on the core in the last step (N): normals {:.2}, friction {:.2}; overlap with the core, median {:.1} mm, largest {:.1} mm; touches something other than her in {other}", mu, med(&mut nor), med(&mut fri), med(&mut deep), deep.last().copied().unwrap_or(f64::NAN)); } }
