//! What moves in a stop of the music? still <policy.pi> [teacher.txt|-]: for each half second after the stop, mean over many stops: speed of all motions, joint speeds (rad/s) of trunk, arms and legs, change of the outputs from step to step, how sure she is of the beat, own steps, reflex steps.
//! Ways: the network; quiet: all outputs 0 from 1 s after the stop (what the body and the reflex do alone); set: outputs 31 to 36 are 0 from then on; arms: only the arms get 0.
use rummage::{d3::{band::*, body::*, dance::*, people::*, teach}, net::*, sim::Rng}; use std::sync::Arc;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let pi = Net::load(&std::fs::read(&a[1]).unwrap()).0; let m = Arc::new(person(&CAST[0]).with(pi.body));
    let p: Option<[f64; teach::NP]> = a.get(2).filter(|x| *x != "-").map(|f| { let v: Vec<f64> = std::fs::read_to_string(f).unwrap().trim().split(',').map(|x| x.parse().unwrap()).collect(); v.try_into().unwrap() });
    for way in ["network", "quiet", "set", "arms"] { const B: usize = 9; let mut s = [[0f64; 9]; B];
        for i in 0..20u64 { let tr = Arc::new(Track::with(PRACTISED[i as usize % PRACTISED.len()], 77_000 + i, 41.0, 0.6, false, 12.0)); let mut e = Env::new(&m, tr.clone(), 40.0, style(&mut Rng(i)), i); let mut o = [0f32; NIN]; let mut t = Tape::default(); let mut quiet = 0.0; let mut old: Vec<f32> = vec![]; let mut reflex = 0;
            while !e.done { e.sense(&mut o); think(&pi, &o, &mut t); let mut y = t.a.last().unwrap().clone(); let f = tr.at(e.t).clone(); if let Some(p) = &p { y = teach::show(p, &y, &f.feel, &e.d).to_vec(); }
                if quiet > 1.0 { for (j, x) in y.iter_mut().enumerate() { let arm = j < PAIRS.len() && (3..17).contains(&PAIRS[j]); if way == "quiet" || (way == "set" && j > 30) || (way == "arms" && arm) { *x = 0.0; } } }
                e.step(&y, None); if f.drive > 0.0 { quiet = 0.0; } else { quiet += e.d.dt(); }
                let k = if f.drive > 0.0 { 0 } else { (1 + (quiet / 0.5) as usize).min(B - 1) }; let qd = |r: std::ops::Range<usize>| { let n = r.len() as f64; r.map(|j| e.d.sim.qd[j + 6].abs()).sum::<f64>() / n };
                let v = (0..7).map(|c| (e.d.v[c] / (SIZE[c] * 6.0)).powi(2)).sum::<f64>().sqrt(); let du = if old.len() == y.len() { old.iter().zip(&y).take(31).map(|(a, b)| (a - b).abs() as f64).sum::<f64>() / 31.0 } else { 0.0 }; old = y;
                let st = e.d.sim.stepper.map_or((false, 0), |s| (s.led, s.steps)); for (x, z) in s[k].iter_mut().zip([1.0, v, qd(0..3), qd(3..17), qd(17..29), du, f64::hypot(f.feel[0] as f64, f.feel[1] as f64), st.0 as u8 as f64, (st.1 != reflex) as u8 as f64]) { *x += z; } reflex = st.1; } }
        println!("{} | {way}", a[1].rsplit('/').next().unwrap()); for (k, x) in s.iter().enumerate() { if x[0] > 0.0 { let n = x[0]; println!("  {:>10} n {:5.0} | speed {:.2} | trunk {:.2} arms {:.2} legs {:.2} | outputs change {:.3} | sure {:.2} | own steps {:.0} % | reflex steps {:.0}", if k == 0 { "music".to_string() } else { format!("{:.1} s", (k - 1) as f64 * 0.5) }, n, x[1] / n, x[2] / n, x[3] / n, x[4] / n, x[5] / n, x[6] / n, 100.0 * x[7] / n, x[8]); } } }
}
