//! Controllers and the test bench. All controllers get the same reflexes, the same muscles and the same cases.
use crate::{lanes::*, net::*, postures::*, sim::*, task::*};
/// What drives the muscles.
#[derive(Clone)] pub enum Who { Policy(Net, Vec<usize>), Script([f64; 17]), Reflex }
/// The scripted opponent: planner-style targets at set lead times, smoothed by critically damped filters (as in geckopeach/src/articulators.js), and a
/// controller of muscle length and speed. Its targets are the best static postures of this same body (src/bin/reach.rs), and it corrects them by ear with
/// the measured slope of ln F. It has the same senses as the policy.
/// p: lead of vowel 1, lead of the stop, release after the stop time, (s); speed of the vowel, stop and release filters (rad/s); share of the posture drive;
/// length gain, speed gain; overshoot of the stop; weight of the second vowel in the stop posture; gain of the correction by ear; its damping; more lead for /d/ and /g/ (s); more overshoot for /d/ and /g/.
/// Tuned on practice cases by src/bin/script.rs.
pub const BEST: [f64; 17] = START;
pub const START: [f64; 17] = [0.16, 0.06, 0.01, 40.0, 60.0, 50.0, 1.0, 2.0, 0.05, 0.3, 0.5, 0.5, 0.3, 0.0, 0.0, 0.0, 0.0];
#[derive(Clone)] pub struct Track { x: [[f32; 14]; 2], v: [[f32; 14]; 2] }
impl Track { pub fn new() -> Track { Track { x: [[0.0; 14], [1.0; 14]], v: [[0.0; 14]; 2] } }
    pub fn act<const L: usize>(&mut self, p: &[f64; 17], t: &Trial, s: &Sim<L>, home: &[f32; NM], k: usize) -> [f32; NM] {
        let c = &t.case; let time = t.t as f32 * DT; let at = |i: i32| i as f32 * DT; let q = |i: usize| p[i] as f32; if t.t == 0 { self.x = [[0.0; 14], std::array::from_fn(|m| home[m])]; self.v = [[0.0; 14]; 2]; }
        let own = |i: usize| match c.c { 1 => q(i), 2 => q(i + 1), _ => 0.0 }; let (lead, over) = (q(1) + own(13), q(9) + own(15));
        let ear = |v: usize, e: &[f32; 3]| -> [f32; 14] { let j = &SLOPE[v]; let mut a = [[0f64; 4]; 3]; for r in 0..3 { for c in 0..3 { a[r][c] = (0..14).map(|m| (j[r][m] * j[c][m]) as f64).sum(); } a[r][r] += (p[12] * 0.1).powi(2) + 1e-5; a[r][3] = e[r] as f64; }
            for i in 0..3 { let d = a[i][i]; for c in 0..4 { a[i][c] /= d; } for r in 0..3 { if r != i { let f = a[r][i]; for c in 0..4 { a[r][c] -= f * a[i][c]; } } } } std::array::from_fn(|m| (-(p[11]) * (0..3).map(|r| j[r][m] as f64 * a[r][3]).sum::<f64>()).clamp(-1.5, 1.5) as f32) };
        let (goal, w): (Pose, f32) = if time < at(c.t1) - q(0) { (([0.0; 14], std::array::from_fn(|m| home[m])), 30.0) } else if time < at(c.tc) - lead { let mut g = VOWEL[c.v1]; let d = ear(c.v1, &t.memory[0]); for m in 0..14 { g.0[m] += d[m]; } (g, q(3)) } else if time < at(c.tc) + q(2) { let (a, b) = (STOP[c.c][c.v1], STOP[c.c][c.v2]); let (u, v) = (VOWEL[c.v1], VOWEL[c.v2]); let y = q(10).clamp(0.0, 1.0); let mix = |a: f32, b: f32| a * (1.0 - y) + b * y; let mut g = a; for m in 0..14 { let (s, n) = (mix(a.0[m], b.0[m]), mix(u.0[m], v.0[m])); g.0[m] = s + over * (s - n); let (s, n) = (mix(a.1[m], b.1[m]), mix(u.1[m], v.1[m])); g.1[m] = s + over * (s - n); } (g, q(4)) } else { let mut g = VOWEL[c.v2]; let d = ear(c.v2, &t.memory[1]); for m in 0..14 { g.0[m] += d[m]; } (g, q(5)) };
        let w = w.clamp(5.0, 200.0); let g = [goal.0, goal.1]; for i in 0..2 { for m in 0..14 { self.v[i][m] = (self.v[i][m] + DT * w * w * (g[i][m] - self.x[i][m])) / (1.0 + 2.0 * w * DT); self.x[i][m] += self.v[i][m] * DT; } }
        let mut a = [0f32; NM]; for m in 0..14 { let u = q(6) * self.x[0][m] + (q(7) * (s.len[m].0[k] - self.x[1][m]) + q(8) * (s.speed[m].0[k] - self.v[1][m])) / GAIN[m]; a[m] = u.clamp(-4.0, 4.0); } a }
}
#[derive(Clone, Default, Debug)] pub struct Out { pub won: [bool; TRIES], pub ok: [[bool; 3]; TRIES], pub err: [[[f32; 3]; 2]; TRIES], pub effort: f32, pub deep: f32, pub volume: f32 }
pub const LB: usize = 8;
/// Worker threads for practice, tuning and tests: all cores on GitHub's runners, else one, because the other machine is shared.
pub fn threads() -> usize { if std::env::var_os("GITHUB_ACTIONS").is_some() { std::thread::available_parallelism().map_or(1, |n| n.get()).clamp(1, 8) } else { 1 } }
/// Run the cases, three tries each. Two threads.
pub fn bench(w: &World, who: &Who, cases: &[(Case, Sim<1>)]) -> Vec<Out> { let next = std::sync::atomic::AtomicUsize::new(0); let mut all: Vec<(usize, Out)> = std::thread::scope(|sc| { let h: Vec<_> = (0..threads()).map(|_| sc.spawn(|| { let mut o = vec![]; loop { let b = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed) * LB; if b >= cases.len() { return o; } let n = LB.min(cases.len() - b); for (i, x) in batch(w, who, &cases[b..b + n]).into_iter().enumerate() { o.push((b + i, x)); } } })).collect(); h.into_iter().flat_map(|h| h.join().unwrap()).collect() }); all.sort_by_key(|x| x.0); all.into_iter().map(|x| x.1).collect() }
fn batch(w: &World, who: &Who, cases: &[(Case, Sim<1>)]) -> Vec<Out> { let n = cases.len(); let mut s = Sim::<LB>::new(&w.body); let mut tr: Vec<Trial> = cases.iter().map(|c| Trial::new(c.0)).collect(); let mut out = vec![Out::default(); n]; let mut track = vec![Track::new(); n]; let mut tape = Tape::default(); let v0 = cases.iter().map(|c| c.1.volume(&w.body, 0).0).collect::<Vec<_>>();
    for k in 0..n { s.put(k, &cases[k].1); Trial::begin(&mut s, k); } let mut left = n; let mut live = vec![true; n];
    while left > 0 { let mut a = [F::<LB>::O; NM]; for k in 0..n { if !live[k] { continue; } let u = drive(who, &mut track[k], &mut tape, &tr[k], &s, w, k); for m in 0..NM { a[m].0[k] = u[m]; } } let u = excite(&s, &w.home, &a); s.step(&w.body, &u);
        for k in 0..n { if !live[k] { continue; } tr[k].judge(&mut s, &w.body, k); if tr[k].done { let i = tr[k].tries; let t = &tr[k]; out[k].won[i] = t.won(); out[k].ok[i] = t.ok; out[k].err[i] = t.err; out[k].effort += t.effort / TRIES as f32; out[k].deep = out[k].deep.min(s.deep.0[k]); let v = (s.volume(&w.body, k).0 / v0[k] - 1.0).abs(); out[k].volume = out[k].volume.max(if v.is_nan() { 9.0 } else { v }); if i + 1 == TRIES { live[k] = false; left -= 1; } s.put(k, &cases[k].1); Trial::begin(&mut s, k); if live[k] { tr[k] = tr[k].again(); } } } } out }
pub fn drive<const L: usize>(who: &Who, track: &mut Track, tape: &mut Tape, t: &Trial, s: &Sim<L>, w: &World, k: usize) -> [f32; NM] { match who { Who::Reflex => [0.0; NM], Who::Script(p) => track.act(p, t, s, &w.home, k), Who::Policy(net, off) => { let mut o = [0f32; NOBS]; t.sense(s, &w.home, k, &mut o); for g in off { for &(a, n) in GROUPS[*g].1 { o[a..a + n].fill(0.0); } } net.run(&o, tape); let y = tape.a.last().unwrap(); std::array::from_fn(|m| y[m]) } } }
/// Unseen cases: `seed` apart for each use. Each body settles first.
pub fn cases(w: &World, set: Set, n: usize, seed: u64) -> Vec<(Case, Sim<1>)> { let list: Vec<Case> = (0..n).map(|i| draw(set, &mut Rng::new(seed + 7919 * i as u64 + 1_000_003 * set as u64))).collect(); settle_all(w, &list) }
/// Settle many bodies, eight at a time, on two threads.
pub fn settle_all(w: &World, list: &[Case]) -> Vec<(Case, Sim<1>)> { let next = std::sync::atomic::AtomicUsize::new(0); let mut all: Vec<(usize, Case, Sim<1>)> = std::thread::scope(|sc| { let h: Vec<_> = (0..threads()).map(|_| sc.spawn(|| { let mut o = vec![]; loop { let b = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if b >= list.len() { return o; } o.push((b, list[b], w.settle(&list[b]))); } })).collect(); h.into_iter().flat_map(|h| h.join().unwrap()).collect() }); all.sort_by_key(|x| x.0); all.into_iter().map(|x| (x.1, x.2)).collect() }
pub fn share(o: &[Out], f: impl Fn(&Out) -> bool) -> f64 { o.iter().filter(|x| f(x)).count() as f64 / o.len().max(1) as f64 }
