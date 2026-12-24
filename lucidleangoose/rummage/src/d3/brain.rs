//! The policy network. A small dense layer reads the two old retina images; the main network joins it to the other senses. The output is
//! the drive of the muscle pairs and her new belief about the bin and the core. The belief returns as an input at the next step.
//! `Sight` reads the wide retina (eye::look_wide) by attention: a query from her own senses and her belief asks the patches of the image. It adds
//! features for the main network, a correction of the belief, and the drive of the eyes. Record: docs/people-body/ana-eyes.md
use crate::{net::*, sim::Rng}; use super::{eye::{self, *}, mood::NSTATE, task::*};
pub const NEYE: usize = 32; pub const NOUT: usize = NACT + NBEL;
/// With `Sight` the output also has NLOOK values at the end.
pub const NALL: usize = NOUT + NLOOK;
/// Token: 12 pixels and the place of the patch. Query: the last own senses (hand, time, gaze, belief, memory, hand against belief). 4 heads.
pub const NTOK: usize = PPIX * CHAN + NGEO; pub const NASK: usize = 9 + 1 + 6 + 6 + NMEM + 6; const DT: usize = 24; const H: usize = 4; const K: usize = 8; const V: usize = 8; const HK: usize = H * K; const HV: usize = H * V;
const READ: usize = H * (V + NGEO); const W1: usize = (NTOK + 1) * DT; const W2: usize = W1 + DT * HK; const W3: usize = W2 + (NASK + 1) * HK; const WS: usize = W3 + DT * HV;
/// `dense`: one ordinary layer in place of attention, for comparison only.
#[derive(Clone)] pub struct Sight { pub w: Vec<f32>, pub head: Net, pub dense: bool }
#[derive(Default, Clone)] pub struct Seen { tok: Vec<f32>, z: Vec<f32>, h: Vec<f32>, k: Vec<f32>, v: Vec<f32>, q: Vec<f32>, pub a: Vec<f32>, ask: Vec<f32>, pub head: Tape, tape: Tape, r: Vec<f32> }
/// y += x W, for a matrix with one row for each input.
#[inline] fn mul_in(x: &[f32], w: &[f32], y: &mut [f32]) { let n = y.len(); for (x, w) in x.iter().zip(w.chunks_exact(n)) { if *x != 0.0 { for (y, w) in y.iter_mut().zip(w) { *y += x * w; } } } }
/// The gradient of `mul_in`: at the matrix and at the input.
#[inline] fn mul_back(x: &[f32], w: &[f32], d: &[f32], g: &mut [f32], e: Option<&mut [f32]>) { let n = d.len(); for (x, g) in x.iter().zip(g.chunks_exact_mut(n)) { for (g, d) in g.iter_mut().zip(d) { *g += x * d; } } if let Some(e) = e { for (e, w) in e.iter_mut().zip(w.chunks_exact(n)) { *e += w.iter().zip(d).map(|(a, b)| a * b).sum::<f32>(); } } }
impl Sight {
    /// The last layer starts at zero for the belief and the eyes, so a new Sight changes nothing.
    pub fn new(dense: bool, rng: &mut Rng) -> Sight { let r = if dense { HV + H * NGEO } else { READ }; let mut head = Net::new(&[r + NASK, 64, NEYE + NBEL + NLOOK], 0.5, rng); let l = head.w.len(); let no = NEYE + NBEL + NLOOK; let o = l - no - 64 * no; for i in 0..64 { for j in NEYE..no { head.w[o + i * no + j] = 0.0; } }
        let w = if dense { Net::new(&[NFOV, r], 1.3, rng).w } else { let mut w = vec![0f32; WS]; let mut fill = |a: usize, b: usize, s: f64, rng: &mut Rng| for x in &mut w[a..b] { *x = (rng.normal() * s) as f32; }; fill(0, NTOK * DT, 1.3 / (NTOK as f64).sqrt(), rng); fill(W1, W2, 1.0 / (DT as f64).sqrt(), rng); fill(W2, W2 + NASK * HK, 0.5 / (NASK as f64).sqrt(), rng); fill(W2 + NASK * HK, W3, 1.0, rng); fill(W3, WS, 1.0 / (DT as f64).sqrt(), rng);
            // Born with one habit, which practice can change: hidden value 0 of a patch sums its red pops, and head 0 looks at the patch where it is largest. So head 0 reads where the red is.
            for i in 0..NTOK { w[i * DT] = if i < PPIX * CHAN && i % CHAN == 2 { 0.6 } else { 0.0 }; } for i in 0..K { for h in 0..DT { w[W1 + h * HK + i] = 0.0; } for a in 0..NASK { w[W2 + a * HK + i] = 0.0; } w[W2 + NASK * HK + i] = 2.0; w[W1 + i] = 1.0; } w }; Sight { w, head, dense } }
    /// A file from before the movement signal has 7 values for the place of a patch. The new one starts with zero weight.
    fn grown(mut self) -> Sight { let (old, new) = (NGEO - 1, NGEO); if self.dense || self.w.len() == WS { return self; } assert_eq!(self.w.len(), WS - DT); let at = (NTOK - 1) * DT; self.w.splice(at..at, [0.0; DT]);
        let n1 = self.head.n[1]; let mut w = vec![]; for h in 0..H { w.extend_from_slice(&self.head.w[h * (V + old) * n1..(h + 1) * (V + old) * n1]); w.extend(vec![0f32; (new - old) * n1]); } w.extend_from_slice(&self.head.w[H * (V + old) * n1..]); self.head.w = w; self.head.n[0] += H * (new - old); self }
    pub fn len(&self) -> usize { self.w.len() + self.head.w.len() }
    /// `own`: her own senses (NOWN). `s`: the wide retina (NFOV). `flat`: equal attention, for a test.
    pub fn run(&self, own: &[f32], s: &[f32], t: &mut Seen, flat: bool, bias: &[f32]) { t.ask.clear(); t.ask.extend_from_slice(&own[NOWN - NASK..NOWN]); let w = &self.w;
        if self.dense { let r = w.len() / (NFOV + 1); t.z.clear(); t.z.extend_from_slice(&w[NFOV * r..]); mul_in(s, &w[..NFOV * r], &mut t.z); t.r.clear(); t.r.extend(t.z.iter().map(|x| squash(*x))); t.tape.a = vec![s.to_vec()]; }
        else { let e = eye::retina(); let (px, geo) = s.split_at(NSEEN); t.tok.clear(); for (p, v) in e.patch.iter().enumerate() { for n in v { t.tok.extend_from_slice(&px[CHAN * n..CHAN * (n + 1)]); } t.tok.extend_from_slice(&geo[NGEO * p..NGEO * (p + 1)]); }
            t.z.clear(); t.k.clear(); t.k.resize(NPATCH * HK, 0.0); t.v.clear(); t.v.resize(NPATCH * HV, 0.0); for _ in 0..NPATCH { t.z.extend_from_slice(&w[NTOK * DT..W1]); }
            for (x, z) in t.tok.chunks_exact(NTOK).zip(t.z.chunks_exact_mut(DT)) { mul_in(x, &w[..NTOK * DT], z); } t.h.clear(); t.h.extend(t.z.iter().map(|x| squash(*x)));
            for (p, h) in t.h.chunks_exact(DT).enumerate() { mul_in(h, &w[W1..W2], &mut t.k[p * HK..(p + 1) * HK]); mul_in(h, &w[W3..WS], &mut t.v[p * HV..(p + 1) * HV]); }
            t.q.clear(); t.q.extend_from_slice(&w[W2 + NASK * HK..W3]); mul_in(&t.ask, &w[W2..W2 + NASK * HK], &mut t.q);
            t.a.clear(); t.a.resize(H * NPATCH, 0.0); t.r.clear(); t.r.resize(READ, 0.0);
            for h in 0..H { let a = &mut t.a[h * NPATCH..(h + 1) * NPATCH]; if !flat { for (p, a) in a.iter_mut().enumerate() { *a = 0.3536 * t.q[h * K..(h + 1) * K].iter().zip(&t.k[p * HK + h * K..p * HK + (h + 1) * K]).map(|(a, b)| a * b).sum::<f32>(); } for (a, b) in a.iter_mut().zip(bias) { *a += b; } }
                let m = a.iter().cloned().fold(f32::MIN, f32::max); let mut sum = 0.0; for a in a.iter_mut() { *a = libm::expf(*a - m); sum += *a; } let r = &mut t.r[h * (V + NGEO)..(h + 1) * (V + NGEO)];
                for (p, a) in a.iter_mut().enumerate() { *a /= sum; for (r, v) in r.iter_mut().zip(t.v[p * HV + h * V..p * HV + (h + 1) * V].iter().chain(&geo[NGEO * p..NGEO * (p + 1)])) { *r += *a * v; } } } }
        let mut x = std::mem::take(&mut t.r); let n = x.len(); x.extend_from_slice(&t.ask); self.head.run(&x, &mut t.head); x.truncate(n); t.r = x; }
    /// Gradient `d` at the head output, added to `g`.
    pub fn back(&self, t: &Seen, d: &[f32], g: &mut [f32]) { let w = &self.w; let (g, gh) = g.split_at_mut(w.len()); let mut e = self.head.back(&t.head, d, gh); e.truncate(t.r.len());
        if self.dense { let r = e.len(); for (e, z) in e.iter_mut().zip(&t.z) { *e *= slope(*z); } mul_back(&t.tape.a[0], w, &e, &mut g[..NFOV * r], None); for (g, e) in g[NFOV * r..].iter_mut().zip(&e) { *g += e; } return; }
        let mut dq = [0f32; HK]; let mut dk = vec![0f32; NPATCH * HK]; let mut dv = vec![0f32; NPATCH * HV];
        for h in 0..H { let e = &e[h * (V + NGEO)..(h + 1) * (V + NGEO)]; let a = &t.a[h * NPATCH..(h + 1) * NPATCH]; let mut s = [0f32; NPATCH]; // gradient at each weight before the softmax
            for p in 0..NPATCH { let v = &t.v[p * HV + h * V..p * HV + (h + 1) * V]; let geo = &t.tok[p * NTOK + PPIX * CHAN..(p + 1) * NTOK]; s[p] = e.iter().zip(v.iter().chain(geo)).map(|(a, b)| a * b).sum(); for i in 0..V { dv[p * HV + h * V + i] = e[i] * a[p]; } }
            let m: f32 = s.iter().zip(a).map(|(s, a)| s * a).sum(); for p in 0..NPATCH { let c = 0.3536 * a[p] * (s[p] - m); for i in h * K..(h + 1) * K { dq[i] += c * t.k[p * HK + i]; dk[p * HK + i] += c * t.q[i]; } } }
        mul_back(&t.ask, w, &dq, &mut g[W2..W2 + NASK * HK], None); for (g, d) in g[W2 + NASK * HK..W3].iter_mut().zip(&dq) { *g += d; }
        for p in 0..NPATCH { let h = &t.h[p * DT..(p + 1) * DT]; let mut dh = [0f32; DT]; mul_back(h, &w[W1..W2], &dk[p * HK..(p + 1) * HK], &mut g[W1..W2], Some(&mut dh)); mul_back(h, &w[W3..WS], &dv[p * HV..(p + 1) * HV], &mut g[W3..WS], Some(&mut dh)); for (d, z) in dh.iter_mut().zip(&t.z[p * DT..]) { *d *= slope(*z); } mul_back(&t.tok[p * NTOK..(p + 1) * NTOK], w, &dh, &mut g[..NTOK * DT], None); for (g, d) in g[NTOK * DT..W1].iter_mut().zip(&dh) { *g += d; } } }
}
/// `old`: the dense layer on the two old images is in use. Input of `main`: own senses, old features (if `old`), new features (if `sight`), the state between rest and danger (if `feel`).
#[derive(Clone)] pub struct Brain { pub eye: Net, pub main: Net, pub sight: Option<Sight>, pub old: bool, pub feel: bool }
#[derive(Default, Clone)] pub struct Trace { pub eye: Tape, pub main: Tape, pub seen: Seen, pub x: Vec<f32>, y: Vec<f32>, pub flat: bool }
impl Trace { pub fn out(&self) -> &[f32] { &self.y } }
/// A network from before the joint angles and the capacity: it gets these inputs with zero weights, so it does exactly the same.
pub fn widen(n: &mut Net, want: usize) { if n.n[0] + NINNER == want { let mut w = vec![0f32; NINNER * n.n[1]]; w.append(&mut n.w); n.w = w; n.n[0] = want; } }
impl Brain {
    pub fn new(h: usize, rng: &mut Rng) -> Brain { let mut main = Net::new(&[NOWN + NEYE, h, h, NOUT], 0.05, rng); main.n.shrink_to_fit(); Brain { eye: Net::new(&[NIMG, NEYE], 1.3, rng), main, sight: None, old: true, feel: false } }
    /// The same policy with the wide retina added. The weights from the new features start at zero: the first step is exactly as before.
    pub fn open(&self, dense: bool, rng: &mut Rng) -> Brain { let mut b = self.clone(); let (ni, no) = (self.main.n[0], self.main.n[1]); let mut w = self.main.w[..ni * no].to_vec(); w.extend(vec![0f32; NEYE * no]); w.extend(&self.main.w[ni * no..]); b.main.w = w; b.main.n[0] = ni + NEYE; b.sight = Some(Sight::new(dense, rng)); b }
    /// The same policy with the inputs for the Mood. Their weights start at zero.
    pub fn feels(&self) -> Brain { let mut b = self.clone(); if b.feel || b.sight.is_none() { return b; } let at = b.main.n[0] * b.main.n[1]; b.main.w.splice(at..at, vec![0f32; NSTATE * b.main.n[1]]); b.main.n[0] += NSTATE; b.feel = true; b }
    /// The new features take the place of the old ones (they were taught to say the same), and the two old images are gone.
    pub fn swap(&self, sight: Sight) -> Brain { let mut b = self.clone(); b.sight = Some(sight); b.old = false; b }
    /// `o`: NOBS values, or NFULL with the wide retina, or NMOST with the Mood too.
    pub fn run(&self, o: &[f32], t: &mut Trace) { t.x.clear(); t.x.extend_from_slice(&o[..NOWN]); if self.old { self.eye.run(&o[NOWN..NOBS], &mut t.eye); t.x.extend(t.eye.a[1].iter().map(|x| squash(*x))); }
        if let Some(s) = &self.sight { s.run(&o[..NOWN], &o[NOBS..NFULL], &mut t.seen, t.flat, if self.feel { &o[NFULL + NSTATE..NMOST] } else { &[] }); t.x.extend(t.seen.head.a.last().unwrap()[..NEYE].iter().map(|x| squash(*x))); }
        if self.feel { t.x.extend_from_slice(&o[NFULL..NFULL + NSTATE]); }
        self.main.run(&t.x, &mut t.main); t.y.clear(); t.y.extend_from_slice(t.main.a.last().unwrap()); if self.sight.is_some() { let e = &t.seen.head.a.last().unwrap()[NEYE..]; for j in 0..NBEL { t.y[NACT + j] += e[j]; } t.y.extend_from_slice(&e[NBEL..]); } }
    /// Version of the body that it learned on. The main network carries it, so it is in the file.
    pub fn body(&self) -> u32 { self.main.body }
    pub fn nout(&self) -> usize { if self.sight.is_some() { NALL } else { NOUT } } pub fn nobs(&self) -> usize { if self.feel { NMOST } else if self.sight.is_some() { NFULL } else { NOBS } }
    fn parts(&self) -> [usize; 3] { [if self.old { self.eye.w.len() } else { 0 }, self.main.w.len(), self.sight.as_ref().map_or(0, |s| s.len())] }
    pub fn len(&self) -> usize { self.parts().iter().sum() }
    pub fn back(&self, t: &Trace, d: &[f32], g: &mut [f32]) { let [a, b, _] = self.parts(); let (ga, r) = g.split_at_mut(a); let (gb, gc) = r.split_at_mut(b); let mut e = self.main.back(&t.main, &d[..NOUT], gb).split_off(NOWN); if self.feel { e.truncate(e.len() - NSTATE); }
        if let Some(s) = &self.sight { let f = e.split_off(e.len() - NEYE); let mut h = [0f32; NEYE + NBEL + NLOOK]; for (h, (f, z)) in h.iter_mut().zip(f.iter().zip(t.seen.head.a.last().unwrap())) { *h = f * slope(*z); } h[NEYE..].copy_from_slice(&d[NACT..NALL]); s.back(&t.seen, &h, gc); }
        if self.old { for (e, z) in e.iter_mut().zip(&t.eye.a[1]) { *e *= slope(*z); } self.eye.back(&t.eye, &e, ga); } }
    pub fn flat(&self) -> Vec<f32> { let mut w = if self.old { self.eye.w.clone() } else { vec![] }; w.extend(&self.main.w); if let Some(s) = &self.sight { w.extend(&s.w); w.extend(&s.head.w); } w }
    pub fn set(&mut self, w: &[f32]) { let [a, b, _] = self.parts(); if self.old { self.eye.w.copy_from_slice(&w[..a]); } self.main.w.copy_from_slice(&w[a..a + b]); if let Some(s) = &mut self.sight { let (n, m) = (s.w.len(), s.head.w.len()); s.w.copy_from_slice(&w[a + b..a + b + n]); s.head.w.copy_from_slice(&w[a + b + n..a + b + n + m]); } }
    /// File: length of the old eye, old eye, main network, extra. With Sight, first the word SIGH, old (0/1), dense (0/1), length of the first part of Sight, and both parts.
    pub fn save(&self, extra: &[f32]) -> Vec<u8> { let mut b = vec![]; if let Some(s) = &self.sight { b.extend(*b"SIGH"); let h = s.head.save(&[]); for x in [self.old as usize, s.dense as usize, s.w.len(), h.len()] { b.extend((x as u32).to_le_bytes()); } for w in &s.w { b.extend(w.to_le_bytes()); } b.extend(h); }
        let a = if self.old { self.eye.save(&[]) } else { vec![] }; b.extend((a.len() as u32).to_le_bytes()); b.extend(a); b.extend(self.main.save(extra)); b }
    pub fn load(b: &[u8]) -> (Brain, Vec<f32>) { let u = |i: usize| u32::from_le_bytes(b[i..i + 4].try_into().unwrap()) as usize; let (mut o, mut sight, mut old) = (0, None, true);
        if &b[..4] == b"SIGH" { let (n, h) = (u(12), u(16)); old = u(4) == 1; let w = b[20..20 + 4 * n].chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect(); sight = Some(Sight { w, dense: u(8) == 1, head: Net::load(&b[20 + 4 * n..20 + 4 * n + h]).0 }.grown()); o = 20 + 4 * n + h; }
        let n = u(o); let eye = if n > 0 { Net::load(&b[o + 4..o + 4 + n]).0 } else { Net { n: vec![], w: vec![], body: 0 } }; let (mut main, x) = Net::load(&b[o + 4 + n..]); let plain = NOWN + NEYE * (old as usize + sight.is_some() as usize); let feel = sight.is_some() && (main.n[0] == plain + NSTATE || main.n[0] + NINNER == plain + NSTATE); widen(&mut main, plain + if feel { NSTATE } else { 0 }); (Brain { eye, main, sight, old, feel }, x) }
    /// Senses for this network. The body gets the wide retina when the network has one.
    pub fn sense(&self, e: &mut Env, o: &mut [f32]) { if self.sight.is_some() && (e.fov.is_none() || e.old_eye != self.old) { e.wake(self.old); } e.sense(o); if self.feel { e.sense_mood(&mut o[NFULL..NMOST]); } }
    /// The parts of the output that are not muscles: belief, memory, eyes.
    pub fn mind(e: &mut Env, y: &[f32]) { for i in 0..NBEL { e.belief[i] = (y[NACT + i] as f64).clamp(-3.0, 3.0); } if y.len() >= NALL { for i in 0..NLOOK { e.look[i] = (y[NOUT + i] as f64).clamp(-4.0, 4.0); } } e.keep(&y[..NACT]); }
    /// One control step with no exploration noise.
    pub fn act(&self, e: &mut Env, t: &mut Trace) -> f64 { super::body::agree(&self.main, &e.sim.model); let mut o = [0f32; NMOST]; let o = &mut o[..self.nobs()]; self.sense(e, o); t.flat = e.cut == Cut::Flat; self.run(o, t); let u = drive(&t.out()[..NACT]); Self::mind(e, t.out()); e.step(&u, &[0.0; super::body::NJ]) }
}
