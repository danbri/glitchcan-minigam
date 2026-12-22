//! Practice in 3D: proximal policy optimisation. train3 <out-prefix> <minutes> [seed] [threads] [resume prefix]
//! The policy also learns to say where the core and the bin are (its belief), from its own senses.
use rummage::{d3::{body::*, brain::*, eye, math::V3, task::*}, net::*, sim::Rng}; use std::{io::Write, sync::Arc, time::Instant};
const T: usize = 64; const GAMMA: f32 = 0.99; const LAM: f32 = 0.95; const BEL: f32 = 0.3;
struct Worker { envs: Vec<Env>, rng: Rng, tr: Trace, tape: Tape, part: f64 }
#[derive(Default)] struct Roll { o: Vec<f32>, c: Vec<f32>, a: Vec<f32>, b: Vec<f32>, lp: Vec<f32>, adv: Vec<f32>, ret: Vec<f32>, wins: usize, ends: usize, falls: usize, had: usize, top: f64, score: f64, miss: f64 }
fn logp(a: &[f32], m: &[f32], s: &[f32]) -> f32 { (0..NACT).map(|i| { let z = (a[i] - m[i]) / s[i].exp(); -0.5 * z * z - s[i] }).sum() }
fn roll(w: &mut Worker, m: &Arc<Model>, rays: &Arc<Vec<V3>>, pi: &Brain, ls: &[f32], vf: &Net) -> Roll {
    let n = w.envs.len(); let mut r = Roll { o: vec![0.0; n * T * NOBS], c: vec![0.0; n * T * NPRIV], a: vec![0.0; n * T * NACT], b: vec![0.0; n * T * NBEL], lp: vec![0.0; n * T], adv: vec![0.0; n * T], ret: vec![0.0; n * T], ..Default::default() };
    for e in 0..n { let mut v = [0f32; T + 1]; let mut rew = [0f32; T]; let mut boot = [None; T];
        for t in 0..=T { let mut c = [0f32; NPRIV]; w.envs[e].judge(&mut c); vf.run(&c, &mut w.tape); v[t] = w.tape.a.last().unwrap()[0]; if t == T { break; }
            let i = e * T + t; r.c[i * NPRIV..(i + 1) * NPRIV].copy_from_slice(&c); let o = &mut r.o[i * NOBS..(i + 1) * NOBS]; w.envs[e].sense(o); pi.run(o, &mut w.tr); let y = w.tr.out(); let a = &mut r.a[i * NACT..(i + 1) * NACT];
            for k in 0..NACT { a[k] = y[k] + ls[k].exp() * w.rng.normal() as f32; } r.lp[i] = logp(a, y, ls); let truth = w.envs[e].truth(); for k in 0..NBEL { r.b[i * NBEL + k] = truth[k] as f32; w.envs[e].belief[k] = (y[NACT + k] as f64).clamp(-3.0, 3.0); } r.miss += ((0..3).map(|k| ((truth[k] - y[NACT + k] as f64) / [6.0, 5.0, 6.0][k]).powi(2)).sum::<f64>()).sqrt();
            rew[t] = w.envs[e].step(&drive(a), &[0.0; NJ]) as f32; r.score += rew[t] as f64; let x = &w.envs[e];
            if x.done { let mut b = 0.0; if x.t >= LIMIT && !x.won && !x.fell { x.judge(&mut c); vf.run(&c, &mut w.tape); b = w.tape.a.last().unwrap()[0]; } boot[t] = Some(b); r.ends += 1; r.falls += x.fell as usize; r.had += x.had as usize; r.top += x.top; r.wins += x.won as usize; w.envs[e] = Env::practice(m, rays, &mut w.rng, w.part); } }
        let mut g = 0f32; for t in (0..T).rev() { let (nv, c) = match boot[t] { Some(b) => (b, 0.0), None => (v[t + 1], 1.0) }; let d = rew[t] + GAMMA * nv - v[t]; g = d + GAMMA * LAM * c * g; r.adv[e * T + t] = g; r.ret[e * T + t] = g + v[t]; } }
    r
}
fn exam(m: &Arc<Model>, rays: &Arc<Vec<V3>>, pi: &Brain, n: usize, k: usize) -> (f64, f64, f64) { let o: Vec<(usize, usize, usize)> = std::thread::scope(|s| { let h: Vec<_> = (0..k).map(|w| s.spawn(move || { let mut r = (0, 0, 0); let mut tr = Trace::default(); for i in (w..n).step_by(k) { let mut e = Env::new(m, rays, draw(Set::Practice, &mut Rng(1_000_000 + 7919 * i as u64)), Cut::None); while !e.done { pi.act(&mut e, &mut tr); } r.0 += e.won as usize; r.1 += e.fell as usize; r.2 += e.had as usize; } r })).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
    let f = |g: fn(&(usize, usize, usize)) -> usize| o.iter().map(g).sum::<usize>() as f64 / n as f64; (f(|x| x.0), f(|x| x.1), f(|x| x.2)) }
fn main() {
    let arg: Vec<String> = std::env::args().collect(); let out = &arg[1]; let minutes: f64 = arg[2].parse().unwrap(); let seed: u64 = arg.get(3).map_or(1, |x| x.parse().unwrap()); let k: usize = arg.get(4).map_or(2, |x| x.parse().unwrap()); let mut rng = Rng(seed); let envs = 384 / k;
    let m = Arc::new(ana()); let rays = Arc::new(eye::rays()); let mut pi = Brain::new(128, &mut rng); let mut vf = Net::new(&[NPRIV, 128, 128, 1], 0.5, &mut rng); let mut ls = vec![-0.5f32; NACT];
    if let Some(f) = arg.get(5) { let (p, x) = Brain::load(&std::fs::read(format!("{f}.pi")).unwrap()); pi = p; ls = x; vf = Net::load(&std::fs::read(format!("{f}.vf")).unwrap()).0; }
    let np = pi.len(); let mut ap = Adam::new(np + NACT); let mut av = Adam::new(vf.w.len()); let part = 0.75;
    let mut ws: Vec<Worker> = (0..k).map(|w| { let mut r = Rng(seed * 1000 + w as u64 + 500 * arg.len() as u64); Worker { envs: (0..envs).map(|_| { let mut e = Env::practice(&m, &rays, &mut r, part); e.t += (r.u() * 100.0) as usize; e }).collect(), rng: r, tr: Trace::default(), tape: Tape::default(), part } }).collect();
    let t0 = Instant::now(); let (mut lr, mut mark, mut best, mut it, mut steps, mut sim_t) = (3e-4f32, 0.0, -1.0, 0, 0usize, 0.0); let mut log = std::fs::OpenOptions::new().create(true).append(true).open(format!("{out}.log")).unwrap(); let mut sum = Roll::default(); let mut since = 0;
    while t0.elapsed().as_secs_f64() < minutes * 60.0 {
        let tr = Instant::now(); let rs: Vec<Roll> = std::thread::scope(|s| { let h: Vec<_> = ws.iter_mut().map(|w| { let (pi, ls, vf, m, rays) = (&pi, &ls, &vf, &m, &rays); s.spawn(move || roll(w, m, rays, pi, ls, vf)) }).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
        let per = envs * T; let n = per * k; steps += n; since += n; sim_t += tr.elapsed().as_secs_f64(); for r in &rs { sum.wins += r.wins; sum.ends += r.ends; sum.falls += r.falls; sum.had += r.had; sum.top += r.top; sum.score += r.score; sum.miss += r.miss; }
        let mean = rs.iter().flat_map(|r| &r.adv).sum::<f32>() / n as f32; let sd = (rs.iter().flat_map(|r| &r.adv).map(|x| (x - mean).powi(2)).sum::<f32>() / n as f32).sqrt() + 1e-6; let mut idx: Vec<u32> = (0..n as u32).collect(); let (mut kls, mut kn) = (0.0, 0);
        for _ in 0..3 { for i in (1..n).rev() { idx.swap(i, (rng.next() % (i as u64 + 1)) as usize); }
            for mb in idx.chunks(4096) { let c = mb.len().div_ceil(k); let (pr, vr, rr, lsr) = (&pi, &vf, &rs, &ls);
                let gs: Vec<(Vec<f32>, Vec<f32>, f32)> = std::thread::scope(|s| { let h: Vec<_> = mb.chunks(c).map(|ch| s.spawn(move || { let mut g = vec![0f32; np + NACT]; let mut gv = vec![0f32; vr.w.len()]; let mut kl = 0.0; let (mut tp, mut tv) = (Trace::default(), Tape::default()); let inv = 1.0 / mb.len() as f32;
                    for &i in ch { let (r, i) = (&rr[i as usize / per], i as usize % per); let a = &r.a[i * NACT..(i + 1) * NACT]; pr.run(&r.o[i * NOBS..(i + 1) * NOBS], &mut tp); let y = tp.out(); let lp = logp(a, y, lsr); let ratio = (lp - r.lp[i]).exp(); kl += ratio - 1.0 - (lp - r.lp[i]);
                        let adv = ((r.adv[i] - mean) / sd).clamp(-6.0, 6.0); let clipped = (adv > 0.0 && ratio > 1.2) || (adv < 0.0 && ratio < 0.8); let c = if clipped { 0.0 } else { -adv * ratio * inv }; let mut d = [0f32; NOUT];
                        for j in 0..NACT { let iv = (-2.0 * lsr[j]).exp(); let z = a[j] - y[j]; d[j] = c * z * iv; g[np + j] += c * (z * z * iv - 1.0) - 0.001 * inv; let far = if y[j] > 3.0 { y[j] - 3.0 } else if y[j] < -3.0 { y[j] + 3.0 } else { 0.0 }; d[j] += 0.05 * far * inv; }
                        for j in 0..NBEL { d[NACT + j] = BEL * inv * (y[NACT + j] - r.b[i * NBEL + j].clamp(-3.0, 3.0)).clamp(-1.0, 1.0); }
                        pr.back(&tp, &d, &mut g[..np]); vr.run(&r.c[i * NPRIV..(i + 1) * NPRIV], &mut tv); let e = tv.a.last().unwrap()[0] - r.ret[i]; vr.back(&tv, &[e.clamp(-3.0, 3.0) * inv], &mut gv); } (g, gv, kl) })).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
                let mut q = gs.into_iter(); let (mut g, mut gv, mut kl) = q.next().unwrap(); for (a, b, c) in q { for (x, y) in g.iter_mut().zip(a) { *x += y; } for (x, y) in gv.iter_mut().zip(b) { *x += y; } kl += c; } kls += kl / mb.len() as f32; kn += 1;
                let mut w = pi.flat(); w.extend(&ls); ap.step(&mut w, &g, lr, 1.0); ls.copy_from_slice(&w[np..]); pi.set(&w[..np]); for x in ls.iter_mut() { *x = x.clamp(-2.5, 0.0); } av.step(&mut vf.w, &gv, 1e-3, 1.0); } }
        let kl = kls / kn as f32; if kl > 0.02 { lr = (lr / 1.3).max(5e-5); } else if kl < 0.008 { lr = (lr * 1.2).min(1e-3); } it += 1; let el = t0.elapsed().as_secs_f64();
        if el - mark > 120.0 { mark = el; let p = exam(&m, &rays, &pi, 100, k); let f = sum.ends.max(1) as f64; let line = format!("{:.1} min it {it} steps {:.2}M | practice wins {:.3} falls {:.3} grip {:.2} lift {:.3} ({}) reward {:.4} belief error {:.0} mm | from rest wins {:.2} falls {:.2} grip {:.2} | lr {:.1e} kl {:.4} std {:.2} simtime {:.0}%", el / 60.0, steps as f64 / 1e6, sum.wins as f64 / f, sum.falls as f64 / f, sum.had as f64 / f, sum.top / f, sum.ends, sum.score / since as f64, 1e3 * sum.miss / since as f64, p.0, p.1, p.2, lr, kl, ls.iter().map(|x| x.exp()).sum::<f32>() / NACT as f32, 100.0 * sim_t / el);
            println!("{line}"); writeln!(log, "{line}").unwrap(); sum = Roll::default(); since = 0; std::fs::write(format!("{out}.pi"), pi.save(&ls)).unwrap(); std::fs::write(format!("{out}.vf"), vf.save(&[])).unwrap(); if p.0 >= best { best = p.0; std::fs::write(format!("{out}.best"), pi.save(&ls)).unwrap(); } }
    }
}
