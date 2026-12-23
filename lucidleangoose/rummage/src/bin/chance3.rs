//! Ana's chances: the share of wins over strength x bin height x rubbish. chance3 <policy .pi> <minutes> <threads> <seed> <out .json>
//! One round plays every cell once with one case (same core place, bin and noise seed in every cell), for the practised network and the script.
//! The other settings of a case come from the Practice set, as on the page. Counts add up over seeds. Guide: docs/people-body/ana-chances.md
use rummage::{d3::{body::*, brain::*, eye, task::*}, sim::Rng}; use std::{sync::{atomic::{AtomicUsize, Ordering::Relaxed}, Arc, Mutex}, time::Instant};
const S: usize = 11; const H: usize = 11; const J: usize = 3; const N: usize = S * H * J;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let bytes = std::fs::read(&a[1]).unwrap(); let pi = Brain::load(&bytes).0; let secs = a[2].parse::<f64>().unwrap() * 60.0; let th: usize = a[3].parse().unwrap(); let seed: u64 = a[4].parse().unwrap();
    let m = Arc::new(ana().with(pi.body())); let r = Arc::new(eye::rays()); let t0 = Instant::now(); let next = AtomicUsize::new(0); let per = 2 * N;
    // Won, fell, had a grip, control steps of the wins, still up after 3 s; for each controller and cell. A round counts only when all its cells are done.
    let rounds: Mutex<std::collections::HashMap<usize, (usize, Vec<[u32; 5]>)>> = Mutex::new(Default::default()); let total = Mutex::new((0usize, vec![[0u32; 5]; per]));
    std::thread::scope(|s| for _ in 0..th { s.spawn(|| { let mut tr = Trace::default(); loop {
        let k = next.fetch_add(1, Relaxed); let (round, u) = (k / per, k % per); if u == 0 && t0.elapsed().as_secs_f64() > secs { next.fetch_add(per * 1000, Relaxed); break; } if round >= 1000 { break; }
        let (who, i) = (u / N, u % N); let mut c = draw(Set::Practice, &mut Rng(7_700_000_000 + seed * 1_000_003 + round as u64 * 7919)); c.strength = 0.5 + 0.1 * (i % S) as f64; c.rim = 0.55 + 0.025 * (i / S % H) as f64; c.junk = i / (S * H);
        let mut e = Env::new(&m, &r, c, Cut::None); let mut sc = Script::new(BEST); while !e.done { if who == 0 { pi.act(&mut e, &mut tr); } else { sc.go(&mut e); } }
        let end = [e.won as u32, e.fell as u32, e.had as u32, if e.won { e.t as u32 } else { 0 }]; let held = e.keeps(AFTER, |e| if who == 0 { pi.act(e, &mut tr); } else { sc.go(e); }); let mut g = rounds.lock().unwrap(); let x = g.entry(round).or_insert_with(|| (0, vec![[0; 5]; per])); x.0 += 1; x.1[u] = [end[0], end[1], end[2], end[3], held as u32];
        if x.0 == per { let v = g.remove(&round).unwrap().1; let mut t = total.lock().unwrap(); t.0 += 1; for (p, q) in t.1.iter_mut().zip(v) { for n in 0..5 { p[n] += q[n]; } } } } }); });
    let t = total.into_inner().unwrap(); let hash = bytes.iter().fold(0xcbf29ce484222325u64, |h, b| (h ^ *b as u64).wrapping_mul(0x100000001b3));
    std::fs::write(&a[5], format!("{{\"policy_fnv\":\"{hash:016x}\",\"seed\":{seed},\"rounds\":{},\"order\":\"strength 0.5..1.5 step 0.1, then bin height 0.55..0.80 step 0.025, then rubbish 0..2\",\"fields\":[\"won\",\"fell\",\"gripped\",\"steps of wins\",\"held\"],\"practised\":{:?},\"script\":{:?}}}\n", t.0, &t.1[..N], &t.1[N..])).unwrap();
    let w = |r: std::ops::Range<usize>, n: usize| 100.0 * t.1[r.clone()].iter().map(|x| x[n] as f64).sum::<f64>() / (t.0 * r.len()) as f64; println!("{} rounds in {:.0} s; wins over all cells: practised {:.1} %, script {:.1} %; still up after 3 s: {:.1} %, {:.1} %", t.0, t0.elapsed().as_secs_f64(), w(0..N, 0), w(N..per, 0), w(0..N, 4), w(N..per, 4));
}
