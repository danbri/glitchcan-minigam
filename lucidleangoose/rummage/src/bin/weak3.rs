//! Does she stay up when her muscles are weak? Wins and falls against strength, for the reflex alone, the script and a network. weak3 <policy> [threads] [trials]
use rummage::{d3::{body::*, brain::*, eye, task::*}, sim::Rng}; use std::sync::Arc;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let pi = Brain::load(&std::fs::read(&a[1]).unwrap()).0; let k: usize = a.get(2).map_or(3, |x| x.parse().unwrap()); let n: usize = a.get(3).map_or(60, |x| x.parse().unwrap()); let m = Arc::new(ana()); let r = Arc::new(eye::rays());
    println!("| strength | reflex falls | script wins / falls | network wins / falls |\n|---|---:|---:|---:|");
    for s in [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.9, 1.0, 1.25, 1.5] { let mut o = [[0usize; 2]; 3];
        for who in 0..3 { let v: Vec<[usize; 2]> = std::thread::scope(|t| { let h: Vec<_> = (0..k).map(|w| { let (m, r, pi) = (&m, &r, &pi); t.spawn(move || { let mut c = [0; 2]; let mut tr = Trace::default(); for i in (w..n).step_by(k) { let mut q = draw(Set::Practice, &mut Rng(4_900_000_000 + 7919 * i as u64)); q.strength = s; let mut e = Env::new(m, r, q, Cut::None); let mut sc = Script::new(BEST);
            while !e.done { match who { 0 => { e.step(&[0.0; NM], &[0.0; NJ]); } 1 => { sc.go(&mut e); } _ => { pi.act(&mut e, &mut tr); } } } c[0] += e.won as usize; c[1] += e.fell as usize; } c }) }).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() }); for x in v { o[who][0] += x[0]; o[who][1] += x[1]; } }
        println!("| {:.0} % | {} | {} / {} | {} / {} |", s * 100.0, o[0][1], o[1][0], o[1][1], o[2][0], o[2][1]); }
}
