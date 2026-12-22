//! Tune the scripted opponent on practice cases. script <minutes> <out file> [seed]
//! Covariance search. Each generation has new cases, the same for all members. Every 4 generations the mean is tested on 400 fixed practice cases, and the
//! best tested set is kept: the search alone drifts with the noise of the cases.
use tonguegym::{cma::*, lanes::*, play::*, task::*};
fn main() { let a: Vec<String> = std::env::args().collect(); let minutes: f64 = a[1].parse().unwrap(); let seed: u64 = a.get(3).map_or(1, |x| x.parse().unwrap());
    let scale = [0.06, 0.04, 0.03, 15.0, 25.0, 20.0, 0.25, 1.5, 0.05, 0.4, 0.3, 0.4, 0.3, 0.04, 0.04, 0.4, 0.4]; let make = |x: &[f64]| -> [f64; 17] { std::array::from_fn(|i| START[i] + scale[i] * x[i]) }; let w = World::new(); let mut c = Cma::new(&[0.0; 17], 0.5, 24); let mut r = Rng::new(3 + seed); let t0 = std::time::Instant::now(); let mut g = 0;
    // words, then the share of correct parts, then a little for low effort
    let score = |o: &[Out]| { let n = o.len() as f64 * TRIES as f64; o.iter().map(|x| x.won.iter().filter(|w| **w).count() as f64 + 0.15 * x.ok.iter().flatten().filter(|w| **w).count() as f64 - 0.001 * x.effort as f64).sum::<f64>() / n };
    let test = cases(&w, Set::Practice, 400, 700_000_000); let mut best = (-1.0, START);
    while t0.elapsed().as_secs_f64() < minutes * 60.0 { let cs = cases(&w, Set::Practice, 128, 500_000_000 + 10_000_000 * seed + 100_000 * g); let x = c.ask(&mut r); let y: Vec<f64> = x.iter().map(|x| -score(&bench(&w, &Who::Script(make(x)), &cs))).collect(); c.tell(&y); g += 1;
        if g % 4 == 0 { let p = make(&c.m); let o = bench(&w, &Who::Script(p), &test); let s = |i: usize| share(&o, |x| x.won[i]); let all = (s(0) + s(1) + s(2)) / 3.0; if all > best.0 { best = (all, p); std::fs::write(&a[2], format!("{:?}\n", p)).unwrap(); }
            println!("{:.1} min gen {g} test of 400: {:.3} {:.3} {:.3} | vowel1 {:.2} stop {:.2} vowel2 {:.2} | best {:.3}", t0.elapsed().as_secs_f64() / 60.0, s(0), s(1), s(2), share(&o, |x| x.ok[0][0]), share(&o, |x| x.ok[0][1]), share(&o, |x| x.ok[0][2]), best.0); } } }
