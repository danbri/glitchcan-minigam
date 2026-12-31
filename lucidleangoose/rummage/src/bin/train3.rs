//! Practice in 3D: proximal policy optimisation. train3 <out-prefix> <minutes> [seed] [threads] [resume prefix]
//! Environment PEOPLE: a name of people.rs, or all (one network for the twelve bodies, a new body at each new trial). Without it: Ana.
//! Environment STATE=1: with the body state between rest and danger (mood.rs), and in some trials a ball that comes from her side.
//! Environment, all for a hard start, measured one by one (docs/people-body/hands.md): GROW=1 the costs grow with her success; FAIR=1 a drop costs at most what the lift paid;
//! NEAR=1 trials begin at the core and further back as she wins; TEACH=<weight> a pull to the start network, which fades with her success (TEACHER=<prefix>: to this one).
//! ANCHOR=<start>,<end>: at the tree, a pull of her posture (back, legs, neck, free arm; the reaching arm only after a loss) to what the teacher would do in the same state (`orchard::stance`). The weight falls in a straight line to its end value at half of the time and stays there. PART=<k>: no advice in the reach to an apple over the hips, and k is the weight after a loss, constant to the end.
//! ROW=<share>: so many of the trials begin with the body of the last trial, after a rest, as on the page (`orchard::between`). NEARBY=<share>: apples 30 to 50 cm from the hand. CALM=<k>: the noise of the practice is k times as large at the start, and there is no pay for noise.
//! <out>.mean: the mean of the weights over about the last 150 passes. It is usually the better network (docs/people-body/orchard-pick.md, "The mean of the walk").
//! AGAIN=<share>: so many of the new trials begin where an apple was just lost, so that she practises the arm that goes down more often (needs AFTER=1). MIX and SPOTS: which apples (orchard.rs).
//! The policy also learns to say where the core and the bin are (its belief), from its own senses. With the wide retina it also drives its eyes.
#[cfg(feature = "hands")]
#[path = "train3/hand_cost.rs"]
mod hand_cost;
use rummage::{d3::{body::*, brain::*, eye, math::V3, orchard, people::*, task::*}, net::*, sim::Rng}; use std::{io::Write, sync::Arc, time::Instant};
const T: usize = 64; const GAMMA: f32 = 0.99; const LAM: f32 = 0.95; const BEL: f32 = 0.3;
/// A ball that comes from her left: start step, speed, place where it stops.
type Ball = Option<(usize, f64, V3)>;
/// With STATE: three of four trials have the state, with a random place; a third of the trials with rubbish have a ball.
fn stir(e: &mut Env, r: &mut Rng) -> Ball { if r.u() < 0.25 { return None; } e.stir(2.0 * r.u() - 1.0); if e.sim.objs.len() < 2 || r.u() > 0.33 { return None; } let b = &mut e.sim.objs[1]; b.caps[0].2 = 0.03 + 0.04 * r.u(); b.colour = if r.u() < 0.5 { [0.75, 0.10, 0.08] } else { let g = 0.05 + 0.7 * r.u(); [g; 3] }; Some((e.t + (r.u() * 45.0) as usize, 0.5 + 3.0 * r.u(), [0.4 + 0.4 * r.u(), 0.65 + 0.25 * r.u(), -0.42 - 0.3 * r.u()])) }
fn move_ball(e: &mut Env, b: &Ball) { if let Some((t, v, p)) = b { let q = e.t as f64 - *t as f64; let o = &mut e.sim.objs[1]; o.v = [0.0; 3]; o.w = [0.0; 3]; o.x = if q >= 0.0 { [p[0], p[1], (-1.7 + v * q / 30.0).min(p[2])] } else { [9.0, 0.5, 9.0] }; } }
struct Worker { balls: Vec<Ball>, state: bool, envs: Vec<Env>, rng: Rng, tr: Trace, tape: Tape, part: f64, bank: Vec<Env>, /** just lost the apple */ lost: Vec<Env>, again: f64, /** chain of apples for one body: chance, and how many so far */ row: f64, chain: Vec<usize>, fail: Vec<f64>, guides: Vec<orchard::Picker>, anchor: bool, some: bool }
#[derive(Default)] struct Roll { o: Vec<f32>, c: Vec<f32>, a: Vec<f32>, b: Vec<f32>, l: Vec<f32>, lost: Vec<bool>, apart: (f64, usize), lp: Vec<f32>, adv: Vec<f32>, ret: Vec<f32>, wins: usize, ends: usize, falls: usize, drops: usize, holds: usize, had: usize, top: f64, score: f64, miss: f64 }
/// Place of action i in the output of the network: drives and memory first; the eyes (only with the wide retina) come after the belief.
#[inline] fn at(i: usize) -> usize { if i < NACT { i } else { i + NBEL } }
fn logp(a: &[f32], m: &[f32], s: &[f32]) -> f32 { (0..a.len()).map(|i| { let z = (a[i] - m[at(i)]) / s[i].exp(); -0.5 * z * z - s[i] }).sum() }
/// A body for the next trial. A body that fails more gets more trials: chance in proportion to 0.15 + the share of its trials that end without the core in the hand (a mean over about 50 trials).
fn any<'a>(m: &'a [Arc<Model>], fail: &[f64], r: &mut Rng) -> &'a Arc<Model> { let mut u = r.u() * fail.iter().map(|f| 0.15 + f).sum::<f64>(); if m.len() == 16 && r.u() < 0.4 { return &m[0]; } for (m, f) in m.iter().zip(fail) { u -= 0.15 + f; if u < 0.0 { return m; } } &m[0] } // near: 40 % Ana herself
fn roll(w: &mut Worker, m: &[Arc<Model>], rays: &Arc<Vec<V3>>, pi: &Brain, ls: &[f32], vf: &Net) -> Roll {
    #[cfg(feature = "hands")]
    let pressure = std::env::var("HAND_PRESSURE").as_deref() == Ok("1");
    #[cfg(feature = "hands")]
    let external_touch = std::env::var("HAND_EXTERNAL").as_deref() == Ok("1");
    let n = w.envs.len(); let (no, na) = (pi.nobs(), ls.len()); let mut r = Roll { o: vec![0.0; n * T * no], c: vec![0.0; n * T * NPRIV], a: vec![0.0; n * T * na], b: vec![0.0; n * T * NBEL], l: vec![f32::NAN; if w.anchor { n * T * NDRIVE } else { 0 }], lost: vec![false; n * T], lp: vec![0.0; n * T], adv: vec![0.0; n * T], ret: vec![0.0; n * T], ..Default::default() };
    for e in 0..n { let mut v = [0f32; T + 1]; let mut rew = [0f32; T]; let mut boot = [None; T];
        for t in 0..=T { let mut c = [0f32; NPRIV]; w.envs[e].judge(&mut c); vf.run(&c, &mut w.tape); v[t] = w.tape.a.last().unwrap()[0]; if t == T { break; }
            let i = e * T + t; r.c[i * NPRIV..(i + 1) * NPRIV].copy_from_slice(&c); let o = &mut r.o[i * no..(i + 1) * no]; pi.sense(&mut w.envs[e], o); pi.run(o, &mut w.tr); let y = w.tr.out(); if w.anchor { let l = &mut r.l[i * NDRIVE..(i + 1) * NDRIVE]; r.lost[i] = orchard::stance(&w.envs[e], &mut w.guides[e], w.some, l); for (l, y) in l.iter().zip(y).filter(|x| !x.0.is_nan()) { r.apart.0 += (l - y).abs() as f64; r.apart.1 += 1; } } let a = &mut r.a[i * na..(i + 1) * na];
            for k in 0..na { a[k] = y[at(k)] + ls[k].exp() * w.rng.normal() as f32; } r.lp[i] = logp(a, y, ls); let truth = w.envs[e].truth(); for k in 0..NBEL { r.b[i * NBEL + k] = truth[k] as f32; } r.miss += ((0..3).map(|k| ((truth[k] - y[NACT + k] as f64) / [6.0, 5.0, 6.0][k]).powi(2)).sum::<f64>()).sqrt();
            let mut z = y.to_vec(); for k in 0..na { z[at(k)] = a[k]; } Brain::mind(&mut w.envs[e], &z); move_ball(&mut w.envs[e], &w.balls[e]);
            #[cfg(feature = "hands")]
            { w.envs[e].external_touch = external_touch; }
            #[cfg(feature = "hands")]
            let before: [f64; 2*rummage::d3::hand::TENDONS_PER_HAND] = w.envs[e].sim.tendon.act.as_slice().try_into().unwrap();
            rew[t] = w.envs[e].step(&drive(a), &[0.0; NJ]) as f32;
            #[cfg(feature = "hands")]
            if hand_cost::weight() > 0. {
                rew[t] -= (hand_cost::weight() * hand_cost::cost(&w.envs[e], &before)) as f32;
            }
            #[cfg(feature = "hands")]
            if pressure {
                rew[t] -= hand_cost::empty_pressure(&w.envs[e]) as f32;
            }
            r.score += rew[t] as f64; let x = &w.envs[e];
            if x.done { let mut b = 0.0; if x.t >= LIMIT && !x.won && !x.fell { x.judge(&mut c); vf.run(&c, &mut w.tape); b = w.tape.a.last().unwrap()[0]; } boot[t] = Some(b); if x.won { r.holds += 1; r.drops += (x.dropped || x.fell || x.left) as usize; } if !x.given { if let Some(b) = m.iter().position(|m| Arc::ptr_eq(m, &x.sim.model)) { w.fail[b] += 0.02 * ((!x.won || x.dropped || x.fell || x.left) as u8 as f64 - w.fail[b]); } r.ends += 1; r.falls += x.fell as usize; r.had += x.had as usize; r.top += x.top; r.wins += x.won as usize; }
                // A quarter of the trials begin where a trial was just won: before, she had never seen what comes after a win, and she opened the hand (drop3).
                // ROW: the next apple for the same body, as on the page. A fresh start after 12 apples, or when her feet are turned by more than 30 degrees.
                let on = if w.row > 0.0 && !x.fell && x.sim.finite() && w.chain[e] < 12 && x.sim.yaw_of(RFOOT).abs().max(x.sim.yaw_of(LFOOT).abs()) < 0.52 && w.rng.u() < w.row { let l = inner(Set::Wide); let g = orchard::grow(x.sim.model.clone(), orchard::plant(orchard::Crop::Wide, &mut w.rng, l, l)); let n = if w.rng.u() < 0.1 { 80 + (w.rng.u() * 220.0) as usize } else { 15 + (w.rng.u() * 65.0) as usize }; orchard::between(&mut w.envs[e], g, n) } else { None };
                if let Some(s) = on { w.chain[e] += 1; let mut z = Env::from(s, rays, Cut::None); z.after = LONG; w.balls[e] = if w.state { stir(&mut z, &mut w.rng) } else { None }; w.envs[e] = z; if w.anchor { w.guides[e] = orchard::guide(); } continue; } w.chain[e] = 0;
                if w.again > 0.0 && !w.lost.is_empty() && w.rng.u() < w.again { let i = (w.rng.u() * w.lost.len() as f64) as usize % w.lost.len(); w.envs[e] = w.lost[i].clone(); w.balls[e] = None; if w.anchor { w.guides[e] = orchard::guide(); } } else if !w.bank.is_empty() && w.rng.u() < 0.25 { let i = (w.rng.u() * w.bank.len() as f64) as usize % w.bank.len(); w.envs[e] = w.bank[i].clone(); w.balls[e] = None; if w.anchor { w.guides[e] = orchard::guide(); w.guides[e].takes(&w.envs[e]); } } else { let m = any(m, &w.fail, &mut w.rng); w.envs[e] = Env::practice(m, rays, &mut w.rng, w.part); if w.anchor { w.guides[e] = orchard::guide(); } if w.state { w.balls[e] = stir(&mut w.envs[e], &mut w.rng); } } }
            else if w.again > 0.0 && x.gone == 1 { let mut z = x.clone(); z.given = true; if w.lost.len() < 64 { w.lost.push(z); } else { let i = (w.rng.u() * 64.0) as usize % 64; w.lost[i] = z; } } else if x.just_won() { let mut z = x.clone(); z.given = true; if w.bank.len() < 32 { w.bank.push(z); } else { let i = (w.rng.u() * 32.0) as usize % 32; w.bank[i] = z; } } }
        let mut g = 0f32; for t in (0..T).rev() { let (nv, c) = match boot[t] { Some(b) => (b, 0.0), None => (v[t + 1], 1.0) }; let d = rew[t] + GAMMA * nv - v[t]; g = d + GAMMA * LAM * c * g; r.adv[e * T + t] = g; r.ret[e * T + t] = g + v[t]; } }
    r
}
fn exam(m: &[Arc<Model>], rays: &Arc<Vec<V3>>, pi: &Brain, n: usize, k: usize) -> (f64, f64, f64, f64) { let o: Vec<(usize, usize, usize, usize)> = std::thread::scope(|s| { let h: Vec<_> = (0..k).map(|w| s.spawn(move || { let mut r = (0, 0, 0, 0); let mut tr = Trace::default(); for i in (w..n).step_by(k) { let g = &mut Rng(1_000_000 + 7919 * i as u64); let mut e = if orchard::on() { let l = inner(Set::Practice); Env::from(orchard::grow(m[i % m.len()].clone(), orchard::plant(orchard::Crop::Practice, g, l, l)), rays, Cut::None) } else { Env::new(&m[i % m.len()], rays, draw(Set::Practice, g), Cut::None) }; while !e.done { pi.act(&mut e, &mut tr); } r.0 += e.won as usize; r.1 += e.fell as usize; r.2 += e.had as usize; r.3 += e.keeps(AFTER, |e| { pi.act(e, &mut tr); }) as usize; } r })).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
    let f = |g: fn(&(usize, usize, usize, usize)) -> usize| o.iter().map(g).sum::<usize>() as f64 / n as f64; (f(|x| x.0), f(|x| x.1), f(|x| x.2), f(|x| x.3) / f(|x| x.0).max(1e-3)) }
fn main() {
    let arg: Vec<String> = std::env::args().collect(); let out = &arg[1]; let minutes: f64 = arg[2].parse().unwrap(); let seed: u64 = arg.get(3).map_or(1, |x| x.parse().unwrap()); let k: usize = arg.get(4).map_or(2, |x| x.parse().unwrap()); let mut rng = Rng(seed); let envs = 384 / k;
    #[cfg(feature="paths")]
    let envs = std::env::var("PATH_BATCH").map_or(envs, |v| v.parse::<usize>().unwrap().max(k) / k);
    // Optional fixed iteration pairs use identical batch size and RNG seed.
    // Keep historical timed practice unchanged unless explicitly requested.
    #[cfg(feature = "hands")]
    let envs = std::env::var("HAND_BATCH").map_or(envs, |v| v.parse::<usize>().unwrap().max(k) / k);
    let cycles: Option<usize> = std::env::var("PPO_CYCLES").ok().map(|v| v.parse().unwrap());
    let rays = Arc::new(eye::rays()); let mut pi = Brain::new(128, &mut rng); let mut vf = Net::new(&[NPRIV, 128, 128, 1], 0.5, &mut rng); let mut ls = vec![-0.5f32; NACT]; let mut warm = 0; // iterations that train only the value network, after lessons
    if let Some(f) = arg.get(5) { let (p, x) = Brain::load(&std::fs::read(format!("{f}.pi")).unwrap()); pi = p; ls = x; if let Ok(b) = std::fs::read(format!("{f}.vf")) { vf = Net::load(&b).0; widen(&mut vf, NPRIV); } else { warm = 12; } }
    let end = practice_body(pi.body()); if end != pi.body() { println!("she moves from body version {} to {end}", pi.body()); } pi.main.body = end; let m: Vec<Arc<Model>> = bodies_on(end); println!("body version {end}");
    let state = std::env::var("STATE").is_ok(); if state { pi = pi.feels(); } let na = NACT + if pi.sight.is_some() { NLOOK } else { 0 }; ls.resize(na, -1.0); let no = pi.nobs(); let nout = pi.nout();
    let np = pi.len(); let mut ap = Adam::new(np + na); let mut av = Adam::new(vf.w.len()); let part = if arg.len() > 5 { 0.4 } else { 0.75 }; // after lessons, more trials from standing
    let anchor: Option<(f64, f64)> = std::env::var("ANCHOR").ok().map(|x| { let (a, b) = x.split_once(',').unwrap(); (a.parse().unwrap(), b.parse().unwrap()) });
    let after: Option<f32> = std::env::var("PART").ok().map(|x| x.parse().unwrap());
    let row: f64 = std::env::var("ROW").map_or(0.0, |x| x.parse().unwrap()); let calm: Option<f32> = std::env::var("CALM").ok().map(|x| x.parse().unwrap()); if let Some(c) = calm { for x in ls.iter_mut() { *x += c.ln(); } } let spice = if calm.is_some() { 0.0 } else { 0.001f32 };
    let again: f64 = std::env::var("AGAIN").map_or(0.0, |x| x.parse().unwrap());
    let mut ws: Vec<Worker> = (0..k).map(|w| { let mut r = Rng(seed * 1000 + w as u64 + 500 * arg.len() as u64); let guides = if anchor.is_some() { vec![orchard::guide(); envs] } else { vec![] }; let mut balls = vec![None; envs]; let envs = (0..envs).map(|i| { let mut e = Env::practice(any(&m, &vec![0.3; m.len()], &mut r), &rays, &mut r, part); if state { balls[i] = stir(&mut e, &mut r); } e.t += (r.u() * 100.0) as usize; e }).collect(); Worker { balls, state, envs, rng: r, tr: Trace::default(), tape: Tape::default(), part, bank: vec![], lost: vec![], again, row, chain: vec![0; 384 / k], fail: vec![0.3; m.len()], guides, anchor: anchor.is_some(), some: after.is_some() } }).collect();
    let t0 = Instant::now(); let (mut lr, mut mark, mut best, mut it, mut steps, mut sim_t) = (if arg.len() > 5 { 3e-5f32 } else { 3e-4 }, 0.0, -1.0, 0, 0usize, 0.0); let mut log = std::fs::OpenOptions::new().create(true).append(true).open(format!("{out}.log")).unwrap(); let mut sum = Roll::default(); let mut since = 0; let mut mean_w = pi.flat(); let mut mean_n = 0f32;
    let old = match std::env::var("TEACHER") { Ok(f) => { let b = Brain::load(&std::fs::read(format!("{f}.pi")).unwrap()).0; if state { b.feels() } else { b } } _ => pi.clone() }; let teach: f32 = std::env::var("TEACH").map_or(0.0, |x| x.parse().unwrap()); let near = std::env::var("NEAR").is_ok(); let grow = std::env::var("GROW").is_ok(); if grow || near || teach > 0.0 { for w in &mut ws { w.fail.fill(1.0); } }
    while t0.elapsed().as_secs_f64() < minutes * 60.0 {
        // The costs grow with her skill: a tenth at the start, all of them when half of her trials end with the thing still in the hand.
        let skill = 1.0 - ws.iter().map(|w| w.fail.iter().sum::<f64>() / w.fail.len() as f64).sum::<f64>() / k as f64; let pull = teach * (1.0 - 2.0 * skill).max(0.0) as f32; if near { let c = (1.0 - 2.0 * skill).max(0.0); CLOSE.store(c.to_bits(), std::sync::atomic::Ordering::Relaxed); for w in &mut ws { w.part = part + (0.95 - part) * c; } }
        if grow { TOLL.store((2.0 * skill).clamp(0.1, 1.0).to_bits(), std::sync::atomic::Ordering::Relaxed); }
        let firm = anchor.map_or(0.0, |(a, b)| a + (b - a) * (t0.elapsed().as_secs_f64() / (minutes * 30.0)).min(1.0)) as f32;
        let tr = Instant::now(); let rs: Vec<Roll> = std::thread::scope(|s| { let h: Vec<_> = ws.iter_mut().map(|w| { let (pi, ls, vf, m, rays) = (&pi, &ls, &vf, &m, &rays); s.spawn(move || roll(w, m, rays, pi, ls, vf)) }).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
        let per = envs * T; let n = per * k; steps += n; since += n; sim_t += tr.elapsed().as_secs_f64(); for r in &rs { sum.wins += r.wins; sum.ends += r.ends; sum.falls += r.falls; sum.drops += r.drops; sum.holds += r.holds; sum.had += r.had; sum.top += r.top; sum.score += r.score; sum.miss += r.miss; sum.apart.0 += r.apart.0; sum.apart.1 += r.apart.1; }
        let mean = rs.iter().flat_map(|r| &r.adv).sum::<f32>() / n as f32; let sd = (rs.iter().flat_map(|r| &r.adv).map(|x| (x - mean).powi(2)).sum::<f32>() / n as f32).sqrt() + 1e-6; let mut idx: Vec<u32> = (0..n as u32).collect(); let (mut kls, mut kn) = (0.0, 0);
        for ep in 0..3 { if ep > 0 && it >= warm && kls / kn as f32 > 0.03 { break; } for i in (1..n).rev() { idx.swap(i, (rng.next() % (i as u64 + 1)) as usize); }
            for mb in idx.chunks(4096) { let c = mb.len().div_ceil(k); let (pr, vr, rr, lsr, old) = (&pi, &vf, &rs, &ls, &old);
                let gs: Vec<(Vec<f32>, Vec<f32>, f32)> = std::thread::scope(|s| { let h: Vec<_> = mb.chunks(c).map(|ch| s.spawn(move || { let mut g = vec![0f32; np + na]; let mut gv = vec![0f32; vr.w.len()]; let mut kl = 0.0; let (mut tp, mut tv, mut to) = (Trace::default(), Tape::default(), Trace::default()); let inv = 1.0 / mb.len() as f32;
                    for &i in ch { let (r, i) = (&rr[i as usize / per], i as usize % per); let a = &r.a[i * na..(i + 1) * na]; pr.run(&r.o[i * no..(i + 1) * no], &mut tp); let y = tp.out(); let lp = logp(a, y, lsr); let ratio = (lp - r.lp[i]).exp(); kl += ratio - 1.0 - (lp - r.lp[i]);
                        let adv = ((r.adv[i] - mean) / sd).clamp(-6.0, 6.0); let clipped = (adv > 0.0 && ratio > 1.2) || (adv < 0.0 && ratio < 0.8); let c = if clipped { 0.0 } else { -adv * ratio * inv }; let mut d = [0f32; NALL]; let d = &mut d[..nout];
                        for j in 0..na { let u = at(j); let iv = (-2.0 * lsr[j]).exp(); let z = a[j] - y[u]; d[u] = c * z * iv; g[np + j] += c * (z * z * iv - 1.0) - spice * inv; let far = if y[u] > 3.0 { y[u] - 3.0 } else if y[u] < -3.0 { y[u] + 3.0 } else { 0.0 }; d[u] += 0.05 * far * inv; }
                        if pull > 0.0 { old.run(&r.o[i * no..(i + 1) * no], &mut to); for j in 0..na { let u = at(j); d[u] += pull * inv * (y[u] - to.out()[u]).clamp(-1.0, 1.0); } }
                        if firm > 0.0 { let firm = match after { Some(k) if r.lost[i] => k, _ => firm }; for (j, l) in r.l[i * NDRIVE..(i + 1) * NDRIVE].iter().enumerate() { if !l.is_nan() { d[j] += firm * inv * (y[j] - l).clamp(-1.0, 1.0); } } }
                        for j in 0..NBEL { d[NACT + j] = BEL * inv * (y[NACT + j] - r.b[i * NBEL + j].clamp(-3.0, 3.0)).clamp(-1.0, 1.0); }
                        pr.back(&tp, d, &mut g[..np]); vr.run(&r.c[i * NPRIV..(i + 1) * NPRIV], &mut tv); let e = tv.a.last().unwrap()[0] - r.ret[i]; vr.back(&tv, &[e.clamp(-3.0, 3.0) * inv], &mut gv); } (g, gv, kl) })).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
                let mut q = gs.into_iter(); let (mut g, mut gv, mut kl) = q.next().unwrap(); for (a, b, c) in q { for (x, y) in g.iter_mut().zip(a) { *x += y; } for (x, y) in gv.iter_mut().zip(b) { *x += y; } kl += c; } kls += kl / mb.len() as f32; kn += 1;
                let mut w = pi.flat(); w.extend(&ls); if it >= warm { ap.step(&mut w, &g, lr, 1.0); } ls.copy_from_slice(&w[np..]); pi.set(&w[..np]); for x in ls.iter_mut() { *x = x.clamp(-2.5, 0.0); } av.step(&mut vf.w, &gv, 1e-3, 1.0); } }
        let kl = kls / kn as f32; if it < warm { lr = 3e-5; } else if kl > 0.02 { lr = (lr / 1.3).max(1e-5); } else if kl < 0.008 { lr = (lr * 1.2).min(1e-3); } it += 1; let el = t0.elapsed().as_secs_f64(); mean_n += 1.0; let k0 = (1.0 / mean_n).max(1.0 / 150.0); for (m, w) in mean_w.iter_mut().zip(pi.flat()) { *m += k0 * (w - *m); }
        #[cfg(feature="paths")]
        if it % 5 == 0 {
            println!("paths {it} iterations {steps} steps, critic warmup {warm}");
            std::fs::write(format!("{out}.paths.pi"), pi.save(&ls)).unwrap();
            std::fs::write(format!("{out}.paths.vf"), vf.save(&[])).unwrap();
        }
        if let Some(limit) = cycles {
            if it % 5 == 0 || it >= limit {
                let name = format!("{out}.{it:04}");
                let mut mid = pi.clone();
                mid.set(&mean_w);
                std::fs::write(format!("{name}.vf"), vf.save(&[])).unwrap();
                std::fs::write(format!("{name}.mean"), mid.save(&ls)).unwrap();
                std::fs::write(format!("{name}.pi"), pi.save(&ls)).unwrap();
                let line = format!("it={it} steps={steps} warm={warm} seconds={el:.1} kl={kl:.5} lr={lr:.2e} ends={} wins={} falls={} holds={} drops={}",sum.ends,sum.wins,sum.falls,sum.holds,sum.drops);
                println!("{line}");
                writeln!(log, "{line}").unwrap();
            }
            if it >= limit { break; }
            continue;
        }
        if el - mark > 120.0 { mark = el; let p = exam(&m, &rays, &pi, if m.len() > 1 { 240 } else { 100 }, k); let f = sum.ends.max(1) as f64; let line = format!("costs {:.2} | {:.1} min it {it} steps {:.2}M | practice wins {:.3} falls {:.3} of these the core dropped in the 5 s after {:.3} grip {:.2} lift {:.3} ({}) reward {:.4} belief error {:.0} mm | from rest wins {:.2} falls {:.2} grip {:.2} still up after 3 s {:.2} | lr {:.1e} kl {:.4} std {:.2} simtime {:.0}%", toll(), el / 60.0, steps as f64 / 1e6, sum.wins as f64 / f, sum.falls as f64 / f, sum.drops as f64 / sum.holds.max(1) as f64, sum.had as f64 / f, sum.top / f, sum.ends, sum.score / since as f64, 1e3 * sum.miss / since as f64, p.0, p.1, p.2, p.3, lr, kl, ls.iter().map(|x| x.exp()).sum::<f32>() / na as f32, 100.0 * sim_t / el);
            let line = if anchor.is_some() { format!("{line} | posture: weight {firm:.2}, mean distance from the teacher {:.3}", sum.apart.0 / sum.apart.1.max(1) as f64) } else { line };
            let line = if m.len() == CAST.len() { let a = exam(&m[..1], &rays, &pi, 60, k); let i = exam(&m[10..11], &rays, &pi, 60, k); format!("{line} | Ana wins {:.2} falls {:.2} | Ian wins {:.2} falls {:.2}", a.0, a.1, i.0, i.1) } else { line };
            let line = if m.len() == 16 { let a = exam(&m[..1], &rays, &pi, 100, k); format!("{line} | Ana wins {:.2} falls {:.2} still up after 3 s {:.2} | share of failed trials: Ana {:.2}, bodies near her {:.2}", a.0, a.1, a.3, ws.iter().map(|w| w.fail[0]).sum::<f64>() / k as f64, ws.iter().map(|w| w.fail[1..].iter().sum::<f64>() / 15.0).sum::<f64>() / k as f64) } else if m.len() > 1 { format!("{line} | share of failed trials {}", (0..m.len()).map(|b| format!("{} {:.2}", CAST[b].name, ws.iter().map(|w| w.fail[b]).sum::<f64>() / k as f64)).collect::<Vec<_>>().join(" ")) } else { line }; println!("{line}"); writeln!(log, "{line}").unwrap(); sum = Roll::default(); since = 0; std::fs::write(format!("{out}.pi"), pi.save(&ls)).unwrap(); std::fs::write(format!("{out}.vf"), vf.save(&[])).unwrap(); let mut mid = pi.clone(); mid.set(&mean_w); std::fs::write(format!("{out}.mean"), mid.save(&ls)).unwrap(); if p.0 >= best { best = p.0; std::fs::write(format!("{out}.best"), pi.save(&ls)).unwrap(); } }
    }
}
