//! Reach check before any practice: can constant muscle drive hold the formants of each vowel, and close the tract at /b d g/?
//! reach <generations> [restarts]
use tonguegym::{cma::*, lanes::*, sim::*, sound::*};
/// Mean men, Hillenbrand et al. 1995, from geckopeach/data/hillenbrand1995-means.json.
const V: [(&str, [f32; 3]); 12] = [("IY", [343., 2323., 3005.]), ("IH", [429., 2034., 2687.]), ("EY", [476., 2090., 2688.]), ("EH", [588., 1803., 2604.]), ("AE", [591., 1930., 2595.]), ("AH", [621., 1181., 2548.]), ("AA", [756., 1309., 2535.]), ("AO", [656., 1023., 2521.]), ("OW", [498., 910., 2459.]), ("UH", [469., 1123., 2435.]), ("UW", [380., 992., 2355.]), ("neutral", [500., 1500., 2500.])];
const L: usize = 16;
fn main() { let a: Vec<String> = std::env::args().collect(); let gens: usize = a.get(1).map_or(60, |x| x.parse().unwrap()); let tries: usize = a.get(2).map_or(1, |x| x.parse().unwrap()); let only = a.get(3).cloned();
    let jobs: Vec<usize> = (0..15).filter(|j| only.as_ref().map_or(true, |o| { let n = if *j < 12 { V[*j].0 } else { ["b", "d", "g"][*j - 12] }; o.split(',').any(|x| x == n) })).collect(); let next = std::sync::atomic::AtomicUsize::new(0); let b = Body::new();
    std::thread::scope(|sc| { for _ in 0..2 { sc.spawn(|| loop { let q = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if q >= jobs.len() { break; } let job = jobs[q]; let mut best = (1e9f64, vec![0.0; NM], String::new());
        for t in 0..tries { let mut r = Rng::new(100 * job as u64 + t as u64); let mut m0 = vec![0.08; NM]; m0[8] = 0.2; let mut c = Cma::new(&m0, 0.12, L);
            for _ in 0..gens { let x = c.ask(&mut r); let mut u = [F::<L>::O; NM]; for k in 0..L { for m in 0..NM { u[m].0[k] = x[k][m].clamp(0.0, 1.0) as f32; } } let mut s = Sim::<L>::new(&b); for _ in 0..45 { s.step(&b, &u); }
                let mut cost = vec![0.0f64; L]; for k in 0..L { let t = s.tube(&b, k); let f = formants(&t.a, t.cm); let eff: f64 = x[k].iter().map(|v| v.clamp(0.0, 1.0).powi(2) + 20.0 * (v - v.clamp(0.0, 1.0)).powi(2)).sum(); let sp = s.v.iter().map(|v| (v[0].0[k].powi(2) + v[1].0[k].powi(2)) as f64).sum::<f64>() / NN as f64;
                    let mut e = 0.4 * eff + 0.01 * sp; let j = s.jaw.0[k] as f64; e += 400.0 * (j - 0.22).max(0.0).powi(2) * 10.0 + 2000.0 * (0.01 - j).max(0.0).powi(2); if (7..=10).contains(&job) { e += 3.0 * (t.shut[0] as f64 - 1.6).max(0.0); } else if job < 11 { e += 3.0 * (1.6 - t.shut[0] as f64).max(0.0); } if !s.finite(k) || e.is_nan() { cost[k] = 1e6; continue; }
                    if job < 12 { for i in 0..3 { let d = libm::logf(f[i] / V[job].1[i]) as f64; e += (d / if i == 2 { 0.07 } else { 0.035 }).powi(2); } let w = t.at.iter().cloned().fold(9.0, f32::min); e += 30.0 * (0.12 - w as f64).max(0.0) * 10.0; }
                    else { let z = job - 12; e += 60.0 * t.shut[z] as f64; for o in 0..3 { if o != z { e += 20.0 * (0.4 - t.shut[o] as f64).max(0.0); } } }
                    cost[k] = e; if e < best.0 { best = (e, x[k].iter().map(|v| v.clamp(0.0, 1.0)).collect(), format!("F {:.0?} jaw {:.2} cm {:.1} least {:.2} shut {:.2?} place {:.1?} push {:.2} N\n      areas {:.1?}", f, s.jaw.0[k], t.cm, t.at.iter().cloned().fold(9.0, f32::min), t.shut, t.place, s.push.iter().map(|p| p.0[k]).sum::<f32>() * 2e-5, t.at)); } }
                c.tell(&cost); } }
        let name = if job < 12 { format!("{:8} want {:.0?}", V[job].0, V[job].1) } else { format!("{:8}", ["b", "d", "g"][job - 12]) }; println!("{name} cost {:.2} {}\n      drive {:.2?}", best.0, best.2, best.1); }); } }); }
