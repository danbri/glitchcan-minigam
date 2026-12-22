//! Checks of the movement signal of the wide retina: move3 <policy .pi> [trials]. She practises her usual bins; a dark ball of 12 cm comes from her left at the height of the bin, or hangs still there. Prints how often the signal is on, and where. Every test line ends with ok or WRONG. Record: docs/people-body/state.md
use rummage::d3::{body::*, brain::*, eye::{self, *}, math::*, task::*, trial::*, world::*}; use std::sync::Arc;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let pi = Brain::load(&std::fs::read(&a[1]).unwrap()).0; let n: usize = a.get(2).map_or(20, |x| x.parse().unwrap()); let m = Arc::new(ana()); let r = Arc::new(eye::rays()); let mut bad = 0;
    // For each case: share of images with movement, mean rush, share of flights that were seen (movement within 12 degrees of the ball).
    let mut run = |speed: Option<f64>, colour: V3| { let (mut img, mut on, mut sum, mut seen, mut late) = (0, 0, 0.0, 0, 0); for i in 0..n { let mut c = Bins::Page.case(i); c.junk = 1; let mut e = Env::new(&m, &r, c, Cut::None); let mut t = Trace::default(); let mut hit = None; let mut path = vec![]; e.sim.objs[1].caps[0].2 = 0.06; e.sim.objs[1].colour = colour;
            while !e.done && e.t < 120 { let q = e.t as f64 / 30.0 - 0.5; let z = speed.map(|v| if v == 0.0 { -0.8 } else { (-1.7 + v * q).min(-0.4) }); let b = &mut e.sim.objs[1]; b.v = [0.0; 3]; b.w = [0.0; 3]; b.x = match z { Some(z) if q >= 0.0 => [0.6, 0.75, z], _ => [9.0, 0.5, 9.0] }; path.push(b.x); pi.act(&mut e, &mut t); let b = path[path.len().saturating_sub(4)]; // the image is 0.1 s old
                if e.t % 3 == 0 && e.t > 6 { let f = e.fov.as_ref().unwrap(); img += 1; on += (f.rush > 0.0) as usize; sum += f.rush; let ret = eye::retina(); let o = f.view.o; if hit.is_none() && b[0] < 5.0 && f.mov.iter().enumerate().any(|(n, v)| *v > 0.0 && dot(mv(&f.view.r, ret.base[n].0), unit(sub(b, o))) > 0.93) { hit = Some(e.t); } } }
            if let Some(h) = hit { seen += 1; late += h - 15; } } (on as f64 / img as f64, sum / img as f64, seen, late as f64 / 30.0 / f64::max(seen as f64, 1.0)) };
    let mut say = |ok: bool, s: String| { println!("{s} : {}", if ok { "ok" } else { bad += 1; "WRONG" }); }; let grey = [0.05; 3];
    let q = run(None, grey); say(q.0 < 0.15, format!("usual bins, nothing flies: movement in {:.1} % of the images, mean share {:.4}", 100.0 * q.0, q.1));
    let q = run(Some(0.0), grey); println!("a ball that hangs still at her side: {:.1} %, mean {:.4}, noticed {} of {n} (she leans, and she has no depth to take that away)", 100.0 * q.0, q.1, q.2);
    for v in [0.5, 1.5, 4.0] { let q = run(Some(v), grey); say(v < 1.0 || q.2 * 10 >= 9 * n, format!("dark ball, {v} m/s from the side: seen in {} of {n} trials, {:.2} s after the start, movement in {:.1} % of the images, mean {:.4}", q.2, q.3, 100.0 * q.0, q.1)); }
    if bad > 0 { std::process::exit(1); }
}
