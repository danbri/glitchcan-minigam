//! What the standing foot does while she makes a step of her own, and what it has to do with falls. spin <policy.pi> [dances] [threads] [practice|page|app]: the music and the styles of dancefeat3, 60 s each.
//! For each step: turn of the standing foot in the room (deg), greatest rise of its ankle (cm: the heel is up), how late the other foot lands, distance of the ankles after it.
use rummage::{d3::{band::*, body::*, dance::*, math::*, people::*, step::Phase}, net::*, sim::Rng}; use std::sync::Arc;
const PAGE: [u8; 13] = [0, 6, 3, 1, 4, 7, 2, 5, 9, 10, 8, 11, 12];
#[derive(Clone, Copy, Debug)] struct Step { style: usize, t: f64, spin: f64, rise: f64, late: f64, near: f64, knee: f64, bps: f64, fell: f64 }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let pi = Net::load(&std::fs::read(&a[1]).unwrap()).0; let n: usize = a.get(2).map_or(40, |x| x.parse().unwrap()); let th: usize = a.get(3).map_or(1, |x| x.parse().unwrap()); let set = a.get(4).map_or("page", |x| x.as_str());
    let (fams, wild): (&[u8], f64) = match set { "page" => (&PAGE, 0.0), "app" => (&SONGS, 0.2), _ => (&PRACTISED, 0.2) }; let m = Arc::new(person(&CAST[0]).with(pi.body)); let pi = &pi; let m = &m;
    let all: Vec<Step> = std::thread::scope(|s| { let h: Vec<_> = (0..th).map(|w| s.spawn(move || { let mut out = vec![]; for i in (w..n).step_by(th) {
        let mut r = Rng(12_000 + i as u64); let tr = Arc::new(Track::new(fams[i % fams.len()], 8_800_000_000 + 7919 * i as u64, 61.0, wild, false)); let mut e = Env::new(m, tr.clone(), 60.0, style(&mut r), i as u64); let mut o = [0f32; NIN]; let mut t = Tape::default(); let mut now: Option<(Step, f64, usize)> = None; let from = out.len();
        while !e.done { e.sense(&mut o); think(pi, &o, &mut t); let y = t.a.last().unwrap().clone(); e.step(&y, None); let q = &e.d.sim; let st = q.stepper.unwrap(); let foot = |n: usize| [RFOOT, LFOOT][n]; let yaw = |n: usize| q.yaw_of(foot(n)) + e.d.heading;
            if st.led && st.phase == Phase::Swing && now.is_none() { now = Some((Step { style: kind(&e.d.style), t: e.t, spin: 0.0, rise: 0.0, late: 0.0, near: 0.0, knee: 0.0, bps: tr.at(e.t).bps, fell: 99.0 }, yaw(1 - st.leg), 1 - st.leg)); }
            if let Some((mut p, y0, f)) = now { let d = yaw(f) - y0; if d.abs() > p.spin.abs() { p.spin = d; } p.rise = p.rise.max(100.0 * (q.ankle(f)[1] - FLOOR)); p.knee = p.knee.max(q.q[[RLEG, LLEG][f] + 3].to_degrees()); let air = st.phase == Phase::Swing && st.leg == 1 - f; if air { p.late = st.t - st.time; } let k = sub(q.ankle(0), q.ankle(1)); p.near = 100.0 * k[0].hypot(k[2]); if air { now = Some((p, y0, f)); } else { p.spin = p.spin.to_degrees(); out.push(p); now = None; } } }
        if e.fell { for p in &mut out[from..] { p.fell = e.t - p.t; } } } out })).collect(); h.into_iter().flat_map(|h| h.join().unwrap()).collect() });
    println!("{} | {set} | {} steps of her own", a[1], all.len());
    let row = |name: String, v: Vec<&Step>| { let c = v.len().max(1) as f64; let mean = |f: &dyn Fn(&Step) -> f64| v.iter().map(|x| f(x)).sum::<f64>() / c; println!("{name:34} {:6} | falls in the next 2.5 s {:3} ({:.2} %) | heel up {:.1} cm, knee {:.0} deg, turn {:.0} deg, late over 0.1 s {:.1} %, ankles {:.0} cm apart after it", v.len(), v.iter().filter(|x| x.fell < 2.5).count(), 100.0 * mean(&|x| (x.fell < 2.5) as u8 as f64), mean(&|x| x.rise), mean(&|x| x.knee), mean(&|x| x.spin.abs()), 100.0 * mean(&|x| (x.late > 0.1) as u8 as f64), mean(&|x| x.near)); };
    for (a, b) in [(0.0, 5.0), (5.0, 10.0), (10.0, 20.0), (20.0, 30.0), (30.0, 180.0)] { row(format!("turn of the standing foot {a}-{b}"), all.iter().filter(|x| (a..b).contains(&x.spin.abs())).collect()); }
    for (a, b) in [(-1.0, 1.0), (1.0, 2.0), (2.0, 3.0), (3.0, 4.0), (4.0, 5.0), (5.0, 90.0)] { row(format!("heel up {a}-{b} cm"), all.iter().filter(|x| (a..b).contains(&x.rise)).collect()); }
    for k in 0..4 { row(format!("style {k}"), all.iter().filter(|x| x.style == k).collect()); }
}
