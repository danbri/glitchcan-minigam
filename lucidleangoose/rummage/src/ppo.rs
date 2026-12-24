//! Practice for one skill: proximal policy optimisation, the same method as train3 and dance3, for any `Trial`. New skills (falling, getting up) use this; the older programs keep their own copy so that their results stay the same.
use crate::{net::*, sim::Rng};
const LAM: f32 = 0.95;
/// One body that practises. The network sees `sense`; only the judge of the practice sees `judge`.
pub trait Trial: Send { const IN: usize; const JUDGE: usize; const DO: usize; /** steps of one round for each body */ const T: usize; const GAMMA: f32;
    fn sense(&mut self, o: &mut [f32]); fn judge(&mut self, o: &mut [f32]); /** acts for one control step and gives the pay */ fn act(&mut self, a: &[f32]) -> f32;
    /// The trial is over. Some(true): only the time was over, so what comes later still counts.
    fn over(&self) -> Option<bool>; /** starts the next trial */ fn next(&mut self); }
struct Roll { o: Vec<f32>, c: Vec<f32>, a: Vec<f32>, lp: Vec<f32>, adv: Vec<f32>, ret: Vec<f32>, pay: f64 }
pub struct Practice { pub pi: Net, pub vf: Net, /** log of the noise for each output */ pub ls: Vec<f32>, ap: Adam, av: Adam, pub lr: f32, pub kl: f32, pub it: usize, pub steps: usize, /** rounds in which only the judge learns */ pub warm: usize, /** mean of the weights over about the last 150 rounds */ pub mean: Vec<f32>, rng: Rng }
fn logp(a: &[f32], m: &[f32], s: &[f32]) -> f32 { (0..a.len()).map(|i| { let z = (a[i] - m[i]) / s[i].exp(); -0.5 * z * z - s[i] }).sum() }
fn roll<E: Trial>(es: &mut [E], rng: &mut Rng, pi: &Net, ls: &[f32], vf: &Net) -> Roll {
    let (n, t, ni, nc, na) = (es.len(), E::T, E::IN, E::JUDGE, E::DO); let mut r = Roll { o: vec![0.0; n * t * ni], c: vec![0.0; n * t * nc], a: vec![0.0; n * t * na], lp: vec![0.0; n * t], adv: vec![0.0; n * t], ret: vec![0.0; n * t], pay: 0.0 }; let (mut tp, mut tv) = (Tape::default(), Tape::default()); let mut c = vec![0f32; nc];
    for (e, x) in es.iter_mut().enumerate() { let mut v = vec![0f32; t + 1]; let mut rew = vec![0f32; t]; let mut boot: Vec<Option<f32>> = vec![None; t];
        for s in 0..=t { x.judge(&mut c); vf.run(&c, &mut tv); v[s] = tv.a.last().unwrap()[0]; if s == t { break; } let i = e * t + s; r.c[i * nc..(i + 1) * nc].copy_from_slice(&c); let o = &mut r.o[i * ni..(i + 1) * ni]; x.sense(o); pi.run(o, &mut tp); let y = tp.a.last().unwrap(); let a = &mut r.a[i * na..(i + 1) * na];
            for k in 0..na { a[k] = y[k] + ls[k].exp() * rng.normal() as f32; } r.lp[i] = logp(a, y, ls); rew[s] = x.act(a); r.pay += rew[s] as f64;
            if let Some(late) = x.over() { boot[s] = Some(if late { x.judge(&mut c); vf.run(&c, &mut tv); tv.a.last().unwrap()[0] } else { 0.0 }); x.next(); } }
        let mut g = 0f32; for s in (0..t).rev() { let (nv, k) = match boot[s] { Some(b) => (b, 0.0), None => (v[s + 1], 1.0) }; let d = rew[s] + E::GAMMA * nv - v[s]; g = d + E::GAMMA * LAM * k * g; r.adv[e * t + s] = g; r.ret[e * t + s] = g + v[s]; } }
    r }
impl Practice {
    pub fn new<E: Trial>(seed: u64, start: Option<&str>, noise: f32) -> Practice { let mut rng = Rng(seed ^ 0xA11); let mut pi = Net::new(&[E::IN, 192, 128, E::DO], 0.02, &mut rng); let mut vf = Net::new(&[E::JUDGE, 192, 128, 1], 0.5, &mut rng); let mut ls = vec![noise; E::DO]; let mut warm = 5;
        if let Some(f) = start { let (p, l) = Net::load(&std::fs::read(format!("{f}.pi")).unwrap()); assert_eq!(p.n[0], E::IN); pi = p; ls = l.iter().map(|x| x.max(noise)).collect(); if let Ok(b) = std::fs::read(format!("{f}.vf")) { vf = Net::load(&b).0; } else { warm = 20; } }
        let np = pi.w.len(); Practice { ap: Adam::new(np + E::DO), av: Adam::new(vf.w.len()), mean: pi.w.clone(), pi, vf, ls, lr: 3e-4, kl: 0.0, it: 0, steps: 0, warm, rng } }
    /// One round: all bodies act for T steps, then the networks learn from it. `ws`: the bodies of each thread. `cap`: largest noise (log). Gives the mean pay of a step.
    pub fn round<E: Trial>(&mut self, ws: &mut [Vec<E>], cap: f32) -> f64 { let na = E::DO; let (ni, nc) = (E::IN, E::JUDGE); for x in &mut self.ls { *x = x.min(cap); } let k = ws.len(); let seeds: Vec<u64> = (0..k).map(|_| self.rng.next()).collect();
        let rs: Vec<Roll> = std::thread::scope(|s| { let h: Vec<_> = ws.iter_mut().zip(seeds).map(|(w, z)| { let (pi, ls, vf) = (&self.pi, &self.ls, &self.vf); s.spawn(move || roll(w, &mut Rng(z), pi, ls, vf)) }).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
        let per = rs[0].lp.len(); let n = per * k; let np = self.pi.w.len(); self.steps += n; let mean = rs.iter().flat_map(|r| &r.adv).sum::<f32>() / n as f32; let sd = (rs.iter().flat_map(|r| &r.adv).map(|x| (x - mean).powi(2)).sum::<f32>() / n as f32).sqrt() + 1e-6; let mut idx: Vec<u32> = (0..n as u32).collect(); let (mut kls, mut kn) = (0.0, 0);
        for ep in 0..4 { if ep > 0 && kls / kn as f32 > 0.03 { break; } for i in (1..n).rev() { idx.swap(i, (self.rng.next() % (i as u64 + 1)) as usize); }
            for mb in idx.chunks(4096) { if mb.len() < 1024 { continue; } let c = mb.len().div_ceil(k); let (pr, vr, rr, ls) = (&self.pi, &self.vf, &rs, &self.ls);
                let gs: Vec<(Vec<f32>, Vec<f32>, f32)> = std::thread::scope(|s| { let h: Vec<_> = mb.chunks(c).map(|ch| s.spawn(move || { let mut g = vec![0f32; np + na]; let mut gv = vec![0f32; vr.w.len()]; let mut kl = 0.0; let (mut tp, mut tv) = (Tape::default(), Tape::default()); let inv = 1.0 / mb.len() as f32;
                    for &i in ch { let (r, i) = (&rr[i as usize / per], i as usize % per); let a = &r.a[i * na..(i + 1) * na]; pr.run(&r.o[i * ni..(i + 1) * ni], &mut tp); let y = tp.a.last().unwrap(); let lp = logp(a, y, ls); let ratio = (lp - r.lp[i]).exp(); kl += ratio - 1.0 - (lp - r.lp[i]);
                        let adv = ((r.adv[i] - mean) / sd).clamp(-6.0, 6.0); let clipped = (adv > 0.0 && ratio > 1.2) || (adv < 0.0 && ratio < 0.8); let c = if clipped { 0.0 } else { -adv * ratio * inv }; let mut d = vec![0f32; na];
                        for j in 0..na { let iv = (-2.0 * ls[j]).exp(); let z = a[j] - y[j]; d[j] = c * z * iv; g[np + j] += c * (z * z * iv - 1.0) - 0.001 * inv; d[j] += 0.05 * (y[j] - y[j].clamp(-2.5, 2.5)) * inv; }
                        pr.back(&tp, &d, &mut g[..np]); vr.run(&r.c[i * nc..(i + 1) * nc], &mut tv); let e = tv.a.last().unwrap()[0] - r.ret[i]; vr.back(&tv, &[e.clamp(-3.0, 3.0) * inv], &mut gv); } (g, gv, kl) })).collect(); h.into_iter().map(|h| h.join().unwrap()).collect() });
                let mut q = gs.into_iter(); let (mut g, mut gv, mut kl) = q.next().unwrap(); for (a, b, c) in q { for (x, y) in g.iter_mut().zip(a) { *x += y; } for (x, y) in gv.iter_mut().zip(b) { *x += y; } kl += c; } kls += kl / mb.len() as f32; kn += 1;
                if self.it >= self.warm { let mut w = self.pi.w.clone(); w.extend(&self.ls); self.ap.step(&mut w, &g, self.lr, 1.0); self.ls.copy_from_slice(&w[np..]); self.pi.w.copy_from_slice(&w[..np]); } for x in self.ls.iter_mut() { *x = x.clamp(-2.5, 0.0); } self.av.step(&mut self.vf.w, &gv, 1e-3, 1.0); } }
        self.kl = kls / kn.max(1) as f32; if self.it < self.warm { self.lr = 1e-4; } else if self.kl > 0.02 { self.lr = (self.lr / 1.3).max(1e-5); } else if self.kl < 0.008 { self.lr = (self.lr * 1.2).min(1e-3); } self.it += 1; let k0 = (1.0 / self.it as f32).max(1.0 / 150.0); for (m, w) in self.mean.iter_mut().zip(&self.pi.w) { *m += k0 * (w - *m); }
        rs.iter().map(|r| r.pay).sum::<f64>() / n as f64 }
    pub fn save(&self, out: &str) { std::fs::write(format!("{out}.pi"), self.pi.save(&self.ls)).unwrap(); std::fs::write(format!("{out}.vf"), self.vf.save(&[])).unwrap(); let mut m = self.pi.clone(); m.w.copy_from_slice(&self.mean); std::fs::write(format!("{out}.mean.pi"), m.save(&self.ls)).unwrap(); }
}
