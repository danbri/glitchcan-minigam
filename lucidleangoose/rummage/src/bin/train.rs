//! Practice: proximal policy optimisation. train <out-prefix> <minutes> [seed] [resume file]
use rummage::{net::*, sim::*, task::*};
use std::{io::Write, time::Instant};
const T: usize = 64; const ENVS: usize = 96; const GAMMA: f32 = 0.99; const LAM: f32 = 0.95;
struct Worker { envs: Vec<Env>, rng: Rng, tape: Tape }
#[derive(Default)] struct Roll { o: Vec<f32>, a: Vec<f32>, lp: Vec<f32>, adv: Vec<f32>, ret: Vec<f32>, wins: [usize; 2], ends: [usize; 2], had: usize, top: f64, score: f64 }
fn logp(a: &[f32], m: &[f32], s: &[f32]) -> f32 { (0..NM).map(|i| { let z = (a[i] - m[i]) / s[i].exp(); -0.5 * z * z - s[i] }).sum() }
fn roll(w: &mut Worker, pi: &Net, ls: &[f32], vf: &Net) -> Roll {
    let n = w.envs.len(); let mut r = Roll::default(); r.o = vec![0.0; n * T * NPRIV]; r.a = vec![0.0; n * T * NM]; r.lp = vec![0.0; n * T]; r.adv = vec![0.0; n * T]; r.ret = vec![0.0; n * T];
    for e in 0..n { let mut v = vec![0f32; T + 1]; let mut rew = vec![0f32; T]; let mut boot = vec![None; T];
        for t in 0..=T { let mut o = [0f32; NPRIV]; w.envs[e].judge(&mut o); vf.run(&o, &mut w.tape); v[t] = w.tape.a.last().unwrap()[0]; if t == T { break; }
            let i = e * T + t; r.o[i * NPRIV..(i + 1) * NPRIV].copy_from_slice(&o); pi.run(&o[..NOBS], &mut w.tape); let m = w.tape.a.last().unwrap(); let a = &mut r.a[i * NM..(i + 1) * NM];
            for k in 0..NM { a[k] = m[k] + ls[k].exp() * w.rng.normal() as f32; } r.lp[i] = logp(a, m, ls); let x = excitation(&w.envs[e], a); rew[t] = w.envs[e].step(&x) as f32; r.score += rew[t] as f64;
            if w.envs[e].done { let late = w.envs[e].t >= LIMIT && !w.envs[e].won; let mut b = 0.0; if late { w.envs[e].judge(&mut o); vf.run(&o, &mut w.tape); b = w.tape.a.last().unwrap()[0]; } boot[t] = Some(b);
                r.ends[0] += 1; r.had += w.envs[e].had as usize; r.top += w.envs[e].top; r.wins[0] += w.envs[e].won as usize; w.envs[e] = Env::practice(&mut w.rng); } }
        let mut g = 0f32; for t in (0..T).rev() { let (nv, c) = match boot[t] { Some(b) => (b, 0.0), None => (v[t + 1], 1.0) }; let d = rew[t] + GAMMA * nv - v[t]; g = d + GAMMA * LAM * c * g; r.adv[e * T + t] = g; r.ret[e * T + t] = g + v[t]; } }
    r
}
pub fn exam(pi: &Net, set: Set, n: usize, seed: u64) -> (f64, f64) { let k = 4; let out: Vec<(usize, f64)> = std::thread::scope(|s| { let h: Vec<_> = (0..k).map(|w| s.spawn(move || { let mut win = 0; let mut time = 0.0; let mut tape = Tape::default(); for i in (w..n).step_by(k) { let mut rng = Rng(seed + 7919 * i as u64); let mut e = Env::new(draw(set, &mut rng), None);
        while !e.done { let mut o = [0f32; NOBS]; e.sense(&mut o); pi.run(&o, &mut tape); let x = excitation(&e, tape.a.last().unwrap()); e.step(&x); } if e.won { win += 1; time += e.t as f64 / 30.0; } } (win, time) })).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
    let w: usize = out.iter().map(|x| x.0).sum(); (w as f64 / n as f64, out.iter().map(|x| x.1).sum::<f64>() / w.max(1) as f64) }
fn main() {
    let arg: Vec<String> = std::env::args().collect(); let out = &arg[1]; let minutes: f64 = arg[2].parse().unwrap(); let seed: u64 = arg.get(3).map_or(1, |x| x.parse().unwrap()); let mut rng = Rng(seed);
    let mut pi = Net::new(&[NOBS, 128, 128, NM], 0.05, &mut rng); let mut vf = Net::new(&[NPRIV, 128, 128, 1], 0.5, &mut rng); let mut ls = vec![-0.4f32; NM];
    if let Some(f) = arg.get(4) { let (p, x) = Net::load(&std::fs::read(format!("{f}.pi")).unwrap()); pi = p; ls = x; vf = Net::load(&std::fs::read(format!("{f}.vf")).unwrap()).0; }
    let np = pi.w.len(); let mut ap = Adam::new(np + NM); let mut av = Adam::new(vf.w.len()); let k = std::thread::available_parallelism().unwrap().get().min(4);
    let mut ws: Vec<Worker> = (0..k).map(|w| { let mut r = Rng(seed * 1000 + w as u64); Worker { envs: (0..ENVS).map(|_| Env::practice(&mut r)).collect(), rng: r, tape: Tape::default() } }).collect();
    let t0 = Instant::now(); let mut it = 0; let (mut wins, mut ends, mut score, mut steps) = (0, 0, 0.0, 0usize); let mut lr = 3e-4f32; let mut log = std::fs::OpenOptions::new().create(true).append(true).open(format!("{out}.log")).unwrap(); let mut mark = 0.0; let mut since = 0; let (mut had, mut top) = (0, 0.0); let mut sim_t = 0.0; let mut best = -1.0;
    while t0.elapsed().as_secs_f64() < minutes * 60.0 {
        let tr = Instant::now(); let rs: Vec<Roll> = std::thread::scope(|s| { let h: Vec<_> = ws.iter_mut().map(|w| { let (pi, ls, vf) = (&pi, &ls, &vf); s.spawn(move || roll(w, pi, ls, vf)) }).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
        let per = ENVS * T; let n = per * k; steps += n; since += n; sim_t += tr.elapsed().as_secs_f64(); for r in &rs { wins += r.wins[0]; ends += r.ends[0]; had += r.had; top += r.top; score += r.score; }
        let mean = rs.iter().flat_map(|r| &r.adv).sum::<f32>() / n as f32; let sd = (rs.iter().flat_map(|r| &r.adv).map(|x| (x - mean).powi(2)).sum::<f32>() / n as f32).sqrt() + 1e-6;
        let mut idx: Vec<u32> = (0..n as u32).collect(); let mut kls = 0.0; let mut kn = 0;
        for _ in 0..4 { for i in (1..n).rev() { idx.swap(i, (rng.next() % (i as u64 + 1)) as usize); }
            for mb in idx.chunks(3072) { let c = mb.len().div_ceil(k); let lsr = &ls; let (pr, vr, rr) = (&pi, &vf, &rs);
                let gs: Vec<(Vec<f32>, Vec<f32>, f32)> = std::thread::scope(|s| { let h: Vec<_> = mb.chunks(c).map(|ch| s.spawn(move || { let mut g = vec![0f32; np + NM]; let mut gv = vec![0f32; vr.w.len()]; let mut kl = 0.0; let (mut tp, mut tv) = (Tape::default(), Tape::default()); let inv = 1.0 / mb.len() as f32;
                    for &i in ch { let (r, i) = (&rr[i as usize / per], i as usize % per); let o = &r.o[i * NPRIV..(i + 1) * NPRIV]; let a = &r.a[i * NM..(i + 1) * NM]; pr.run(&o[..NOBS], &mut tp); let m = tp.a.last().unwrap(); let lp = logp(a, m, lsr); let ratio = (lp - r.lp[i]).exp(); kl += ratio - 1.0 - (lp - r.lp[i]);
                        let adv = (r.adv[i] - mean) / sd; let clipped = (adv > 0.0 && ratio > 1.2) || (adv < 0.0 && ratio < 0.8); let c = if clipped { 0.0 } else { -adv * ratio * inv }; let mut d = [0f32; NM];
                        for j in 0..NM { let iv = (-2.0 * lsr[j]).exp(); let z = a[j] - m[j]; d[j] = c * z * iv; g[np + j] += c * (z * z * iv - 1.0) - 0.002 * inv;
                            let far = if m[j] > 3.5 { m[j] - 3.5 } else if m[j] < -3.5 { m[j] + 3.5 } else { 0.0 }; d[j] += 0.05 * far * inv; }
                        pr.back(&tp, &d, &mut g[..np]); vr.run(o, &mut tv); let e = tv.a.last().unwrap()[0] - r.ret[i]; vr.back(&tv, &[e.clamp(-3.0, 3.0) * inv], &mut gv); } (g, gv, kl) })).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
                let mut it = gs.into_iter(); let (mut g, mut gv, mut kl) = it.next().unwrap(); for (a, b, c) in it { for (x, y) in g.iter_mut().zip(a) { *x += y; } for (x, y) in gv.iter_mut().zip(b) { *x += y; } kl += c; } kls += kl / mb.len() as f32; kn += 1;
                let mut w = pi.w.clone(); w.extend(&ls); ap.step(&mut w, &g, lr, 0.5); ls = w.split_off(np); pi.w = w; for x in ls.iter_mut() { *x = x.clamp(-2.5, 0.0); } av.step(&mut vf.w, &gv, 1e-3, 1.0); } }
        let kl = kls / kn as f32; if kl > 0.02 { lr = (lr / 1.3).max(5e-5); } else if kl < 0.007 { lr = (lr * 1.2).min(1e-3); } it += 1; let el = t0.elapsed().as_secs_f64();
        if el - mark > 60.0 { mark = el; let (p, tm) = exam(&pi, Set::Practice, 200, 1_000_000); let line = format!("{:.1} min it {it} steps {:.1}M practice wins {:.3} ({ends}) grip {:.2} lift {:.3} reward/step {:.4} | from rest {:.3} {:.1}s | lr {:.1e} kl {:.4} std {:.2} simtime {:.0}%", el / 60.0, steps as f64 / 1e6, wins as f64 / ends.max(1) as f64, had as f64 / ends.max(1) as f64, top / ends.max(1) as f64, score / since as f64, p, tm, lr, kl, ls.iter().map(|x| x.exp()).sum::<f32>() / NM as f32, 100.0 * sim_t / el);
            println!("{line}"); writeln!(log, "{line}").unwrap(); wins = 0; ends = 0; since = 0; had = 0; top = 0.0; score = 0.0; std::fs::write(format!("{out}.pi"), pi.save(&ls)).unwrap(); std::fs::write(format!("{out}.vf"), vf.save(&[])).unwrap(); if p > best { best = p; std::fs::write(format!("{out}.best"), pi.save(&ls)).unwrap(); } }
    }
}
