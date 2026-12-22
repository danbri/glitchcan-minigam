//! Falls against the bin and rest after a fall. Prints: how deep a part of her is in the bin (walls and legs), and how high her hands stay. fall3 [falls] [threads]
use rummage::{d3::{body::*, math::*, task::*, world::*}, sim::Rng}; use std::sync::Arc;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n: usize = a.get(1).map_or(60, |x| x.parse().unwrap()); let th: usize = a.get(2).map_or(2, |x| x.parse().unwrap()); let m = Arc::new(ana());
    for (name, lo, hi) in [("forward, on the bin", -0.5, 0.5), ("backward", 2.6, 3.7), ("to the side", 1.2, 1.9)] {
        let mut v: Vec<[f64; 6]> = std::thread::scope(|s| { let h: Vec<_> = (0..th).map(|w| { let m = &m; s.spawn(move || { let mut out = vec![]; for i in (w..n).step_by(th) { let mut r = Rng(5_100_000_000 + 7919 * i as u64); let mut c = draw(Set::Practice, &mut r); let f = r.range(lo, hi); let j = r.range(30.0, 50.0); c.push = [j * f.cos(), j * f.sin()]; c.when = 60;
            let mut s = Sim::new(m.clone(), c); let mut t = 0; while !s.fallen() && t < 1200 { s.step(&[0.0; NM], &[0.0; NJ]); t += 1; } if t == 1200 { continue; } s.drop(); let mut deep = 0.0f64; let mut late = 0.0f64; let mut most = 0.0f64;
            for k in 0..1200 { s.step(&[0.0; NM], &[0.0; NJ]); let g = s.contacts.iter().filter(|c| c.a < NB && c.b == STATIC).map(|c| -c.gap).fold(0.0, f64::max); deep = deep.max(g); if k > 960 { late = late.max(g); most = most.max(len(s.kin.vcom)); } } if !s.finite() { println!("NOT FINITE {i}"); }
            out.push([1e3 * deep, 1e3 * late, s.place(PALM, [0.0, -0.05, 0.0])[1], s.place(LUPPER + 1, [0.0, -0.32, 0.0])[1], s.kin.com[1], most]); } out }) }).collect(); h.into_iter().flat_map(|h| h.join().unwrap()).collect() });
        let k = v.len(); let mut q = |i: usize| { v.sort_by(|a, b| a[i].total_cmp(&b[i])); (v[k / 2][i], v[k * 95 / 100][i]) };
        println!("{name}: {k} falls. Median and 95 %: in the bin, deepest {:.1?} mm; 4 to 5 s after {:.1?} mm; right hand height {:.2?} m; left {:.2?} m; mass centre {:.2?} m; speed {:.2?} m/s", q(0), q(1), q(2), q(3), q(4), q(5)); }
}
