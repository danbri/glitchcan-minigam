//! Practice: proximal policy optimisation. train <out-prefix> <minutes> [seed] [resume prefix]
use std::{io::Write, time::Instant};
use tonguegym::{lanes::*, net::*, play::*, sim::*, task::*};
const T: usize = 48; const B: usize = 24; const ENVS: usize = B * LB; const THREADS: usize = tonguegym::play::THREADS; const GAMMA: f32 = 0.98; const LAM: f32 = 0.95; const EPOCHS: usize = 3;
struct Worker { sims: Vec<Sim<LB>>, tr: Vec<Trial>, home: Vec<usize>, rng: Rng, tape: Tape }
#[derive(Default)] struct Roll { o: Vec<f32>, a: Vec<f32>, lp: Vec<f32>, adv: Vec<f32>, ret: Vec<f32>, wins: [usize; TRIES], ends: [usize; TRIES], ok: [usize; 3], score: f64, effort: f64 }
fn logp(a: &[f32], m: &[f32], s: &[f32]) -> f32 { (0..NM).map(|i| { let z = (a[i] - m[i]) / s[i].exp(); -0.5 * z * z - s[i] }).sum() }
type Pool = Vec<(Case, Sim<1>)>;
fn fresh(pool: &Pool, r: &mut Rng) -> (usize, Case) { let i = r.below(pool.len()); let p = &pool[i].0; let mut c = draw(Set::Practice, r); c.strength = p.strength; c.lump = p.lump; c.wet = p.wet; c.vol = p.vol; (i, c) }
fn roll(w: &World, pool: &Pool, k: &mut Worker, pi: &Net, ls: &[f32], vf: &Net) -> Roll {
    let mut r = Roll::default(); let n = ENVS; r.o = vec![0.0; n * T * NPRIV]; r.a = vec![0.0; n * T * NM]; r.lp = vec![0.0; n * T]; r.adv = vec![0.0; n * T]; r.ret = vec![0.0; n * T]; let mut v = vec![0f32; n * (T + 1)]; let mut rew = vec![0f32; n * T]; let mut stop = vec![false; n * T];
    for b in 0..B { for t in 0..=T { let mut act = [F::<LB>::O; NM];
        for l in 0..LB { let e = b * LB + l; let mut o = [0f32; NPRIV]; k.tr[e].privy(&k.sims[b], &w.home, l, &mut o); vf.run(&o, &mut k.tape); v[e * (T + 1) + t] = k.tape.a.last().unwrap()[0]; if t == T { continue; }
            let i = e * T + t; r.o[i * NPRIV..(i + 1) * NPRIV].copy_from_slice(&o); pi.run(&o[..NOBS], &mut k.tape); let m = k.tape.a.last().unwrap(); let a = &mut r.a[i * NM..(i + 1) * NM]; for j in 0..NM { a[j] = m[j] + ls[j].exp() * k.rng.normal(); act[j].0[l] = a[j]; } r.lp[i] = logp(a, m, ls); }
        if t == T { break; } let u = excite(&k.sims[b], &w.home, &act); k.sims[b].step(&w.body, &u);
        for l in 0..LB { let e = b * LB + l; let x = k.tr[e].judge(&mut k.sims[b], &w.body, l); rew[e * T + t] = x; r.score += x as f64; if k.tr[e].done { stop[e * T + t] = true; let q = &k.tr[e]; r.ends[q.tries] += 1; r.wins[q.tries] += q.won() as usize; for i in 0..3 { r.ok[i] += q.ok[i] as usize; } r.effort += q.effort as f64;
            if q.tries + 1 < TRIES { k.tr[e] = q.again(); } else { let (h, c) = fresh(pool, &mut k.rng); k.home[e] = h; k.tr[e] = Trial::new(c); } let h = k.home[e]; k.sims[b].put(l, &pool[h].1); Trial::begin(&mut k.sims[b], l); } } } }
    for e in 0..n { let mut g = 0f32; for t in (0..T).rev() { let c = if stop[e * T + t] { 0.0 } else { 1.0 }; let y = v[e * (T + 1) + t]; let d = rew[e * T + t] + GAMMA * c * v[e * (T + 1) + t + 1] - y; g = d + GAMMA * LAM * c * g; r.adv[e * T + t] = g; r.ret[e * T + t] = g + y; } } r
}
fn main() {
    let arg: Vec<String> = std::env::args().collect(); let out = &arg[1]; let minutes: f64 = arg[2].parse().unwrap(); let seed: u64 = arg.get(3).map_or(1, |x| x.parse().unwrap()); let mut rng = Rng::new(seed); let w = World::new();
    let mut pi = Net::new(&[NOBS, 128, 128, NM], 0.05, &mut rng); let mut vf = Net::new(&[NPRIV, 128, 128, 1], 0.5, &mut rng); let mut ls = vec![-0.5f32; NM];
    if let Some(f) = arg.get(4) { let (p, x) = Net::load(&std::fs::read(format!("{f}.pi")).unwrap()); pi = p; ls = x; vf = Net::load(&std::fs::read(format!("{f}.vf")).unwrap()).0; }
    let pool: Pool = { let mut r = Rng::new(seed * 77 + 5); let l: Vec<Case> = (0..400).map(|_| draw(Set::Practice, &mut r)).collect(); settle_all(&w, &l) }; let check = cases(&w, Set::Practice, 192, 1_000_000);
    let np = pi.w.len(); let mut ap = Adam::new(np + NM); let mut av = Adam::new(vf.w.len());
    let mut ws: Vec<Worker> = (0..THREADS).map(|t| { let mut r = Rng::new(seed * 1000 + t as u64); let mut sims = vec![Sim::<LB>::new(&w.body); B]; let mut tr = vec![]; let mut home = vec![]; for e in 0..ENVS { let (h, c) = fresh(&pool, &mut r); sims[e / LB].put(e % LB, &pool[h].1); Trial::begin(&mut sims[e / LB], e % LB); home.push(h); tr.push(Trial::new(c)); } Worker { sims, tr, home, rng: r, tape: Tape::default() } }).collect();
    let t0 = Instant::now(); let mut it = 0; let mut lr = 3e-4f32; let mut log = std::fs::OpenOptions::new().create(true).append(true).open(format!("{out}.log")).unwrap(); let mut steps = 0usize; let mut mark = 0.0; let mut sim_t = 0.0; let mut best = -1.0; let mut sum = Roll::default(); let mut since = 0usize;
    while t0.elapsed().as_secs_f64() < minutes * 60.0 {
        let tr = Instant::now(); let rs: Vec<Roll> = std::thread::scope(|s| { let h: Vec<_> = ws.iter_mut().map(|k| { let (pi, ls, vf, w, pool) = (&pi, &ls, &vf, &w, &pool); s.spawn(move || roll(w, pool, k, pi, ls, vf)) }).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
        let per = ENVS * T; let n = per * THREADS; steps += n; since += n; sim_t += tr.elapsed().as_secs_f64(); for r in &rs { for i in 0..TRIES { sum.wins[i] += r.wins[i]; sum.ends[i] += r.ends[i]; } for i in 0..3 { sum.ok[i] += r.ok[i]; } sum.score += r.score; sum.effort += r.effort; }
        let mean = rs.iter().flat_map(|r| &r.adv).sum::<f32>() / n as f32; let sd = (rs.iter().flat_map(|r| &r.adv).map(|x| (x - mean).powi(2)).sum::<f32>() / n as f32).sqrt() + 1e-6; let mut idx: Vec<u32> = (0..n as u32).collect(); let mut kls = 0.0; let mut kn = 0;
        for _ in 0..EPOCHS { for i in (1..n).rev() { idx.swap(i, rng.below(i + 1)); }
            for mb in idx.chunks(2304) { let c = mb.len().div_ceil(THREADS); let lsr = &ls; let (pr, vr, rr) = (&pi, &vf, &rs);
                let gs: Vec<(Vec<f32>, Vec<f32>, f32)> = std::thread::scope(|s| { let h: Vec<_> = mb.chunks(c).map(|ch| s.spawn(move || { let mut g = vec![0f32; np + NM]; let mut gv = vec![0f32; vr.w.len()]; let mut kl = 0.0; let (mut tp, mut tv) = (Tape::default(), Tape::default()); let inv = 1.0 / mb.len() as f32;
                    for &i in ch { let (r, i) = (&rr[i as usize / per], i as usize % per); let o = &r.o[i * NPRIV..(i + 1) * NPRIV]; let a = &r.a[i * NM..(i + 1) * NM]; pr.run(&o[..NOBS], &mut tp); let m = tp.a.last().unwrap(); let lp = logp(a, m, lsr); let ratio = (lp - r.lp[i]).exp(); kl += ratio - 1.0 - (lp - r.lp[i]);
                        let adv = (r.adv[i] - mean) / sd; let clipped = (adv > 0.0 && ratio > 1.2) || (adv < 0.0 && ratio < 0.8); let c = if clipped { 0.0 } else { -adv * ratio * inv }; let mut d = [0f32; NM];
                        for j in 0..NM { let iv = (-2.0 * lsr[j]).exp(); let z = a[j] - m[j]; d[j] = c * z * iv; g[np + j] += c * (z * z * iv - 1.0) - 0.001 * inv; let far = if m[j] > 3.5 { m[j] - 3.5 } else if m[j] < -3.5 { m[j] + 3.5 } else { 0.0 }; d[j] += 0.05 * far * inv; }
                        pr.back(&tp, &d, &mut g[..np]); vr.run(o, &mut tv); let e = tv.a.last().unwrap()[0] - r.ret[i]; vr.back(&tv, &[e.clamp(-3.0, 3.0) * inv], &mut gv); } (g, gv, kl) })).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
                let mut gi = gs.into_iter(); let (mut g, mut gv, mut kl) = gi.next().unwrap(); for (a, b, c) in gi { for (x, y) in g.iter_mut().zip(a) { *x += y; } for (x, y) in gv.iter_mut().zip(b) { *x += y; } kl += c; } kls += kl / mb.len() as f32; kn += 1;
                let mut q = pi.w.clone(); q.extend(&ls); ap.step(&mut q, &g, lr, 0.5); ls = q.split_off(np); pi.w = q; for x in ls.iter_mut() { *x = x.clamp(-2.5, 0.0); } av.step(&mut vf.w, &gv, 1e-3, 1.0); } }
        let kl = kls / kn as f32; if kl > 0.02 { lr = (lr / 1.3).max(3e-5); } else if kl < 0.008 { lr = (lr * 1.2).min(1e-3); } it += 1; let el = t0.elapsed().as_secs_f64();
        if el - mark > 120.0 { mark = el; let o = bench(&w, &Who::Policy(pi.clone(), vec![]), &check); let q = |i: usize| share(&o, |x| x.won[i]); let p = (q(0) + q(1) + q(2)) / 3.0; let ends: usize = sum.ends.iter().sum::<usize>().max(1); let e = ends as f64;
            let line = format!("{:.1} min it {it} steps {:.1}M practice wins {:.3} {:.3} {:.3} | vowel1 {:.2} stop {:.2} vowel2 {:.2} | reward/step {:.4} effort {:.2} | test of 192: {:.3} {:.3} {:.3} | lr {:.1e} kl {:.4} std {:.2} sim {:.0}%", el / 60.0, steps as f64 / 1e6, sum.wins[0] as f64 / sum.ends[0].max(1) as f64, sum.wins[1] as f64 / sum.ends[1].max(1) as f64, sum.wins[2] as f64 / sum.ends[2].max(1) as f64, sum.ok[0] as f64 / e, sum.ok[1] as f64 / e, sum.ok[2] as f64 / e, sum.score / since as f64, sum.effort / e, q(0), q(1), q(2), lr, kl, ls.iter().map(|x| x.exp()).sum::<f32>() / NM as f32, 100.0 * sim_t / el);
            println!("{line}"); writeln!(log, "{line}").unwrap(); sum = Roll::default(); since = 0; std::fs::write(format!("{out}.pi"), pi.save(&ls)).unwrap(); std::fs::write(format!("{out}.vf"), vf.save(&[])).unwrap(); if p > best { best = p; std::fs::write(format!("{out}.best"), pi.save(&ls)).unwrap(); } } }
}
