//! Checks of the body: volume, rest, force balance, contact, speed.
use tonguegym::{lanes::*, sim::*};
fn main() {
    let b = Body::new(); let m: f32 = b.mass.iter().sum::<f32>() * 2.0; println!("tongue {m:.1} g, {} nodes, {} cells, {} strands, {} rays", NN, NE, b.strands.len(), b.rays.len());
    const L: usize = 16; let mut s = Sim::<L>::new(&b); let mut u = [F::<L>::O; NM]; // lane 0: no drive; lane 1..=12: one muscle at 0.5
    for k in 1..=NM { u[k - 1].0[k % L] = 0.3; }
    let v0 = s.volume(&b, 0).0; let t = std::time::Instant::now(); for _ in 0..50 { s.step(&b, &u); } let el = t.elapsed().as_secs_f64();
    println!("volume at rest {v0:.2} cm3; {:.0} control steps/s on one thread", 50.0 * L as f64 / el);
    let at = |s: &Sim<L>, i: usize, k: usize| (s.x[id(i, NR - 1, 0)][0].0[k], s.x[id(i, NR - 1, 0)][1].0[k]);
    for k in 0..L.min(13) { let (v, w) = s.volume(&b, k); let d = |i| { let (p, q) = (at(&s, i, k), at(&s, i, 0)); (p.0 - q.0, p.1 - q.1) }; let (a, c, e) = (d(2), d(6), d(10)); let vmax = s.v.iter().map(|v| v[0].0[k].abs() + v[1].0[k].abs()).fold(0.0, f32::max);
        println!("{:26} vol {:+.2}% cell {:.3} jaw {:.3} | root {:+.2} {:+.2}  body {:+.2} {:+.2}  tip {:+.2} {:+.2} | lip {:.2} fwd {:.2} | push {:.2} N deep {:.3} speed {:.1}", if k == 0 { "none" } else { NAMES[k - 1] }, 100.0 * (v / v0 - 1.0), w, s.jaw.0[k], a.0, a.1, c.0, c.1, e.0, e.1, s.lip_gap().0[k], s.lip[2].0[k], s.push.iter().map(|p| p.0[k]).sum::<f32>() * 2e-5, s.deep.0[k], vmax); }
    println!("rest shape, no drive: {:?}", (0..NS).map(|i| { let p = at(&s, i, 0); ((p.0 * 100.0).round() / 100.0, (p.1 * 100.0).round() / 100.0) }).collect::<Vec<_>>());
}
