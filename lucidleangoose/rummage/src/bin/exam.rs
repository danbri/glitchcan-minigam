//! The final test. Every controller gets the same cases, from the standing rest pose. exam <policy file> <cases per set>
//! [14 script parameters, comma separated]. Seeds are apart from those of practice, policy choice and script tuning.
use rummage::{net::*, sim::*, task::*};
fn run(pi: &Net, sp: [f64; 14], who: usize, set: Set, n: usize) -> Vec<bool> { let parts: Vec<Vec<(usize, bool)>> = std::thread::scope(|s| { let h: Vec<_> = (0..4).map(|w| s.spawn(move || { let mut out = vec![]; let mut tape = Tape::default(); for i in (w..n).step_by(4) {
    let mut e = Env::new(draw(set, &mut Rng(9_000_000_000 + 104_729 * i as u64 + 1_000_003 * set as u64)), None); let mut c = Script::new(sp); let mut o = [0f32; NOBS];
    while !e.done { let u = match who { 1 => c.act(&e), 2 => excitation(&e, &[0.0; NM]), _ => { e.sense(&mut o); if who == 3 { let k = NJ * 2 + NM; o[k..k + 3 * NT + 5].fill(0.0); } pi.run(&o, &mut tape); excitation(&e, tape.a.last().unwrap()) } }; e.step(&u); } out.push((i, e.won && e.overlap > -0.003)); } out })).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
    let mut all: Vec<_> = parts.concat(); all.sort(); all.into_iter().map(|x| x.1).collect() }
fn main() { let a: Vec<String> = std::env::args().collect(); let pi = Net::load(&std::fs::read(&a[1]).unwrap()).0; let n: usize = a[2].parse().unwrap(); let mut sp = BEST; if let Some(s) = a.get(3) { for (i, x) in s.split(',').enumerate() { sp[i] = x.trim().parse().unwrap(); } }
    println!("| cases | policy | script | difference (95%) | reflex only | policy without touch |\n|---|---:|---:|---:|---:|---:|");
    for set in [Set::Practice, Set::Height, Set::Place, Set::Strength, Set::All] { let r: Vec<Vec<bool>> = (0..4).map(|w| run(&pi, sp, w, set, n)).collect(); let p = |v: &Vec<bool>| 100.0 * v.iter().filter(|x| **x).count() as f64 / n as f64;
        let d: Vec<f64> = (0..n).map(|i| r[0][i] as i32 as f64 - r[1][i] as i32 as f64).collect(); let m = d.iter().sum::<f64>() / n as f64; let sd = (d.iter().map(|x| (x - m).powi(2)).sum::<f64>() / (n - 1) as f64 / n as f64).sqrt();
        println!("| {set:?} | {:.1}% | {:.1}% | {:+.1} ± {:.1} | {:.1}% | {:.1}% |", p(&r[0]), p(&r[1]), 100.0 * m, 196.0 * sd, p(&r[2]), p(&r[3])); } }
