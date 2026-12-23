//! Where her soles slide. slide <policy.pi> [dances] [threads] [practice|page|app]: the music and the styles of dancefeat3, 60 s each. The way of each sole point under load,
//! split by the load on the foot, the time since the foot landed or before it leaves, the part of the sole, and turn against shift. cm in 16 beats, both feet. Record: docs/people-body/dance.md.
use rummage::{d3::{band::*, body::*, dance::*, math::*, people::*}, net::*, sim::Rng}; use std::sync::Arc;
const PAGE: [u8; 13] = [0, 6, 3, 1, 4, 7, 2, 5, 9, 10, 8, 11, 12];
fn main() {
    let a: Vec<String> = std::env::args().collect(); let pi = Net::load(&std::fs::read(&a[1]).unwrap()).0; let n: usize = a.get(2).map_or(8, |x| x.parse().unwrap()); let th: usize = a.get(3).map_or(1, |x| x.parse().unwrap()); let set = a.get(4).map_or("page", |x| x.as_str());
    let (fams, wild): (&[u8], f64) = match set { "page" => (&PAGE, 0.0), "app" => (&SONGS, 0.2), _ => (&PRACTISED, 0.2) }; let m = &Arc::new(person(&CAST[0]).with(pi.body)); let pi = &pi;
    // For each foot and control step: way of the loaded points (weighted by load), load of the foot, turn of the foot, share of the load on the heel, phase of the stepper.
    let all: Vec<(f64, Vec<[f64; 7]>)> = std::thread::scope(|s| { let h: Vec<_> = (0..th).map(|w| s.spawn(move || { let mut out = vec![]; for i in (w..n).step_by(th) {
        let mut r = Rng(12_000 + i as u64); let tr = Arc::new(Track::new(fams[i % fams.len()], 8_800_000_000 + 7919 * i as u64, 61.0, wild, false)); let mut e = Env::new(m, tr.clone(), 60.0, style(&mut r), i as u64); let mut o = [0f32; NIN]; let mut t = Tape::default(); let b0 = tr.at(0.0).beat; let mut was: [Option<(V3, f64)>; 8] = [None; 8]; let mut feet: [Vec<[f64; 7]>; 2] = Default::default();
        while !e.done { e.sense(&mut o); think(pi, &o, &mut t); let mut y = t.a.last().unwrap().clone(); y.resize(NDO, 0.0); e.step(&y, None); let f = tr.at(e.t);
            for g in 0..2 { let load: f64 = 90.0 * (e.d.feet[4 * g..4 * g + 4].iter().sum::<f64>() + 4.0); let yaw = e.d.sim.yaw_of([RFOOT, LFOOT][g]) + e.d.heading; let (mut way, mut sum, mut heel, mut mid) = (0.0, 0.0, 0.0, [0.0; 2]); let mut turn = 0.0;
                for k in 4 * g..4 * g + 4 { let l = 90.0 * (e.d.feet[k] + 1.0); let at = e.d.room(e.d.sim.sole(k).1); if l > 6.0 { if let Some((o, y0)) = was[k] { let d = [at[0] - o[0], at[2] - o[2]]; way += l * d[0].hypot(d[1]); mid[0] += l * d[0]; mid[1] += l * d[1]; turn = yaw - y0; } sum += l; if k % 4 / 2 == 0 { heel += l; } } was[k] = (l > 6.0).then_some((at, yaw)); }
                feet[g].push([way / f64::max(sum, 1.0), load, mid[0].hypot(mid[1]) / f64::max(sum, 1.0), turn, heel / f64::max(sum, 1.0), if f.drive > 0.0 { 1.0 } else { 0.0 }, e.d.sim.stepper.unwrap().phase as usize as f64]); } }
        out.push((tr.at(e.t).beat - b0, feet[0].clone())); out.push((0.0, feet[1].clone())); } out })).collect(); h.into_iter().flat_map(|h| h.join().unwrap()).collect() });
    let beats: f64 = all.iter().map(|x| x.0).sum(); let per = |x: f64| 1600.0 * x / beats; let on = |x: &[f64; 7]| x[1] > 60.0;
    // Time since the landing (load went over 60 N) and to the next lift, in control steps.
    let mut cut = [[0f64; 6]; 3]; let mut time = [0f64; 4]; let mut heel = [0f64; 2]; let mut total = 0.0; let mut shift = 0.0; let mut large = 0.0; let mut phases = [0f64; 4];
    for (_, v) in &all { for i in 0..v.len() { if !on(&v[i]) { continue; } let since = (0..=i).rev().take_while(|&j| on(&v[j])).count(); let left = (i..v.len()).take_while(|&j| on(&v[j])).count(); let w = v[i][0]; total += w; shift += v[i][2]; if w > 0.003 { large += w; }
        time[if since <= 4 { 0 } else if left <= 4 { 1 } else if left <= 8 { 2 } else { 3 }] += w; cut[0][((v[i][1] / 150.0) as usize).min(5)] += w; heel[(v[i][4] < 0.5) as usize] += w; phases[v[i][6] as usize] += w; } }
    println!("{} | {} | {n} dances | way of the soles under more than 60 N: {:.2} cm in 16 beats, of it a shift of the foot {:.2}, parts of more than 3 mm in one step of 1/30 s {:.2}", a[1], set, per(total), per(shift), per(large));
    println!("  first 0.13 s after the landing {:.2} | last 0.13 s before the lift {:.2} | 0.13 to 0.27 s before the lift {:.2} | between {:.2}", per(time[0]), per(time[1]), per(time[2]), per(time[3]));
    println!("  load of the foot under 150, 300, 450, 600, 750 N, and more: {:.2?} | weight on the heel {:.2}, on the ball {:.2} | stepper quiet, swing, double, shift: {:.2?}", cut[0].map(per), per(heel[0]), per(heel[1]), phases.map(per));
}
