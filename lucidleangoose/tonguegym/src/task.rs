//! The task: say vowel - /b d g/ - vowel at given times. What the controller senses, how it is judged, and which cases there are.
use crate::{air::W, lanes::*, sim::*, sound::*};
pub const NV: usize = 8;
pub const VOWELS: [&str; NV] = ["IY", "IH", "EH", "AE", "AA", "AO", "UH", "UW"];
/// Mean men, steady part: Hillenbrand et al. 1995, from geckopeach/data/hillenbrand1995-means.json. Hz.
pub const TARGET: [[f32; 3]; NV] = [[343., 2323., 3005.], [429., 2034., 2687.], [588., 1803., 2604.], [591., 1930., 2595.], [756., 1309., 2535.], [656., 1023., 2521.], [469., 1123., 2435.], [380., 992., 2355.]];
/// A vowel is right when the mean of F1, F2 and F3 in its window is this near the target (natural logarithm).
pub const TOL: [f32; 3] = [0.10, 0.10, 0.14];
pub const CLOSED: f32 = 0.05; // cm2: the tract is shut
pub const WIN: i32 = 2; // a vowel window is 5 steps, 50 ms
pub const LATE: usize = 10; // its own sound arrives 100 ms late
pub const TRIES: usize = 3; // the same word three times in one body

#[derive(Clone, Copy, Debug, PartialEq)] pub enum Set { Practice, Pairs, Fast, Strength, Palate, Block, Dry, Flooded, All }
pub const SETS: [Set; 9] = [Set::Practice, Set::Pairs, Set::Fast, Set::Strength, Set::Palate, Set::Block, Set::Dry, Set::Flooded, Set::All];
#[derive(Clone, Copy, Debug)] pub struct Case { pub v1: usize, pub c: usize, pub v2: usize, pub t1: i32, pub tc: i32, pub t2: i32, pub strength: f32, pub lump: f32, pub block: f32, pub wet: f32, pub vol: f32 }
/// 16 of the 64 vowel pairs are never practised. Each vowel is still practised in both places.
pub fn held_out(v1: usize, v2: usize) -> bool { v2 == (2 * v1 + 3) % 8 || v2 == (2 * v1 + 6) % 8 }
pub fn draw(set: Set, r: &mut Rng) -> Case {
    let new = matches!(set, Set::Pairs | Set::All); let (v1, v2) = loop { let p = (r.below(NV), r.below(NV)); if held_out(p.0, p.1) == new { break p; } };
    let (t1, tc, t2) = if matches!(set, Set::Fast | Set::All) { let t1 = 20 + r.below(3) as i32; let tc = t1 + 8 + r.below(3) as i32; (t1, tc, tc + 8 + r.below(3) as i32) } else { let t1 = 24 + r.below(9) as i32; let tc = t1 + 12 + r.below(5) as i32; (t1, tc, tc + 12 + r.below(5) as i32) };
    let two = |r: &mut Rng, a: (f32, f32), b: (f32, f32)| if r.u() < 0.5 { r.range(a.0, a.1) } else { r.range(b.0, b.1) };
    let strength = if matches!(set, Set::Strength | Set::All) { two(r, (0.65, 0.80), (1.20, 1.40)) } else { r.range(0.88, 1.12) };
    let lump = if matches!(set, Set::Palate | Set::All) { two(r, (-0.35, -0.20), (0.20, 0.35)) } else { r.range(-0.10, 0.10) };
    let block = if matches!(set, Set::Block | Set::All) { r.range(0.15, 0.20) } else { 0.0 }; let wet = match set { Set::Dry | Set::All => r.range(0.15, 0.45), Set::Flooded => r.range(1.6, 2.0), _ => r.range(0.8, 1.2) }; Case { v1, c: r.below(3), v2, t1, tc, t2, strength, lump, block, wet, vol: r.range(2700.0, 3300.0) }
}

// ---- reflexes -----------------------------------------------------------------------------------------------------------------------
/// Steady drive that holds the neutral shape of a nominal body, and how the reflex answers stretch and speed.
pub const TONE: [f32; 14] = [0.10, 0.02, 0.02, 0.10, 0.06, 0.03, 0.06, 0.02, 0.10, 0.02, 0.02, 0.06, 0.04, 0.10];
const STRETCH: [f32; 14] = [0.5, 0.5, 0.5, 0.5, 0.3, 0.3, 0.5, 0.3, 1.5, 1.5, 0.0, 0.0, 0.3, 0.3];
const RATE: [f32; 14] = [0.02, 0.02, 0.02, 0.02, 0.01, 0.01, 0.02, 0.01, 0.05, 0.05, 0.0, 0.0, 0.01, 0.01];
/// Share of full excitation for a drive of 1.
pub const GAIN: [f32; NM] = [0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.03, 0.03, 0.15, 0.15, 0.15, 0.15, 0.15, 0.15];
/// Excitation = reflexes + the drive `a` of the controller. All controllers use it. Tongue, jaw, lips and hyoid: tone and a stretch reflex about
/// the neutral length. Breath, larynx and velum: quiet breathing, or the set for speech when a word is due (air.rs).
#[inline] pub fn excite<const L: usize>(s: &Sim<L>, home: &[f32; NM], a: &[F<L>; NM]) -> [F<L>; NM] { let base = s.air.reflex(); let gulp = s.swallow.pick(F::of(1.0), F::O); std::array::from_fn(|m| (gulp * GULP[m] + a[m] * GAIN[m] + if m < 14 { (s.len[m] - home[m]) * STRETCH[m] + s.speed[m] * RATE[m] + TONE[m] } else { base[m - 14] }).max(0.0).min(1.0)) }

/// Added excitation during a swallow (0.7 s, only between words): the hyoid and larynx rise, the tongue presses up, the folds and the velum shut, no breath.
const GULP: [f32; NM] = [0.25, 0.0, 0.0, 0.25, 0.1, 0.0, 0.0, 0.0, 0.2, 0.0, 0.2, 0.0, 0.5, 0.0, -1.0, 0.0, 0.0, 0.8, 0.0, 0.0, 0.8, 0.0];
/// The neutral body at rest and its muscle lengths.
pub struct World { pub body: Body, pub home: [f32; NM], pub rest: Sim<1> }
impl World {
    pub fn new() -> World { let body = Body::new(); let mut s = Sim::<1>::new(&body); let mut home = [1.0; NM]; let z = [F::O; NM];
        // without the stretch reflex first (home = present length), then keep that length as home
        for t in 0..80 { if t < 60 { for m in 0..NM { home[m] = s.len[m].0[0]; } } let u = excite(&s, &home, &z); s.step(&body, &u); } World { body, home, rest: s } }
    pub fn settle(&self, c: &Case) -> Sim<1> { let mut s = self.rest.clone(); s.strength = F::of(c.strength); s.wet = F::of(c.wet); s.moist = F::of(c.wet.min(1.0)); let z = [F::O; NM]; for t in 0..45 { let k = ((t + 1) as f32 / 25.0).min(1.0); s.lump = F::of(c.lump * k); s.block = F::of(c.block * k); let u = excite(&s, &self.home, &z); s.step(&self.body, &u); } s.air.vol = F::of(c.vol); s.air.need = F::O; s }
}

// ---- one trial ----------------------------------------------------------------------------------------------------------------------
pub const NT: usize = 8; // touch zones: tip, blade, front of the back, back, front side edge, back side edge, lips, lower teeth
pub const NOBS: usize = NM * 3 + 2 + NT + 9 + 6 + 4 + 7 + NI;
/// Inner senses: height and place of the hyoid with the larynx, chest stretch, pressure under the glottis and in the mouth, flow through mouth and nose, need
/// for air, felt dryness of the mouth and of the throat.
pub const NI: usize = 10;
pub const NPRIV: usize = NOBS + 14;
#[derive(Clone)] pub struct Trial { pub case: Case, pub t: i32, pub done: bool, pub f: [f32; 3], pub shut: [f32; 3], pub least: f32, late: [[f32; 4]; LATE + 1], sum: [[f32; 3]; 2], pub err: [[f32; 3]; 2], heard: [[f32; 3]; 2], /// sums of the heard errors over the tries before
    pub memory: [[f32; 3]; 2], pub tries: usize, run: i32, pub ok: [bool; 3], hit: bool, bad: bool, pub effort: f32, pub touch: [f32; NT], pub log: [f32; 4] }
fn ln3(f: &[f32; 3]) -> [f32; 3] { std::array::from_fn(|i| libm::logf(f[i])) }
const MID: [f32; 3] = [6.2146, 7.3132, 7.8240]; // ln 500, 1500, 2500
impl Trial {
    pub fn new(case: Case) -> Trial { Trial { case, t: 0, done: false, f: [500.0, 1500.0, 2500.0], shut: [1.0; 3], least: 1.0, late: [[0.0; 4]; LATE + 1], sum: [[0.0; 3]; 2], err: [[9.0; 3]; 2], heard: [[0.0; 3]; 2], memory: [[0.0; 3]; 2], tries: 0, run: 0, ok: [false; 3], hit: false, bad: false, effort: 0.0, touch: [0.0; NT], log: [0.0; 4] } }
    /// The next try of the same word in the same body. Only the sums of the heard errors stay.
    pub fn again(&self) -> Trial { let mut n = Trial::new(self.case); n.tries = self.tries + 1; for w in 0..2 { for i in 0..3 { n.memory[w][i] = (self.memory[w][i] + self.heard[w][i].clamp(-0.4, 0.4)).clamp(-0.8, 0.8); } } n }
    pub fn won(&self) -> bool { self.ok.iter().all(|x| *x) }
    pub fn end(&self) -> i32 { self.case.t2 + 3 }
    /// Set the parts of the body that follow the word. Call before the first step.
    pub fn begin<const L: usize>(s: &mut Sim<L>, k: usize) { s.air.speak.0[k] = 1.0; }
    /// Judge the step that the body has just made. Returns the reward of practice.
    pub fn judge<const L: usize>(&mut self, s: &mut Sim<L>, b: &Body, k: usize) -> f32 {
        let tube = s.tube(b, k); self.f = formants(&tube.a, tube.cm); self.shut = tube.shut; self.least = tube.at.iter().cloned().fold(9.0, f32::min); let c = self.case; self.t += 1; let t = self.t; let mut r = 0.0; let f = ln3(&self.f); let open = self.least > CLOSED; s.air.mouth.0[k] = self.least;
        // a vowel needs a voice, and a shut velum
        let sung = open && s.air.voiced(k, s.moist.0[k]) && s.air.velum.0[k] < 0.1;
        // vowels
        for (w, (v, at)) in [(c.v1, c.t1), (c.v2, c.t2)].into_iter().enumerate() { let g = ln3(&TARGET[v]); let d = t - at; let mut e = 0.0; for i in 0..3 { let x = (f[i] - g[i]) / TOL[i]; e += x * x / 3.0; }
            if d.abs() <= WIN { for i in 0..3 { self.sum[w][i] += (f[i] - g[i]) / (2 * WIN + 1) as f32; } if !sung { self.bad = true; } if d == WIN { self.err[w] = self.sum[w]; self.ok[2 * w] = !self.bad && (0..3).all(|i| self.sum[w][i].abs() <= TOL[i]); } }
            let near = if d.abs() <= WIN { 1.0 } else if d < 0 && d >= -WIN - 5 { 0.25 } else { 0.0 }; if near > 0.0 { r += near * (0.12 / (1.0 + e / 6.0) + 0.2 * libm::expf(-e)) * if sung { 1.0 } else { 0.0 }; } }
        // hearing
        self.late.rotate_left(1); self.late[LATE] = if open { [f[0] - MID[0], f[1] - MID[1], f[2] - MID[2], 1.0] } else { [0.0; 4] };
        if t == c.t1 + WIN + LATE as i32 { self.heard[0] = self.err[0]; } if t == self.end() { self.heard[1] = self.err[1]; if t < c.t1 + WIN + LATE as i32 { self.heard[0] = self.err[0]; } }
        // the stop: shut at its place, for 20 to 120 ms, at the correct time, and not shut at another time
        let z = c.c; let d = t - c.tc; if !open { self.run += 1; if self.shut[z] <= CLOSED && d.abs() <= 3 { self.hit = true; } if t < c.tc - 7 || t > c.tc + 7 || (0..3).any(|o| o != z && self.shut[o] <= CLOSED * 0.5) { self.log[3] += 1.0; r -= 0.15; } }
        // The pull towards the closure must reach to the open area of the place (4 to 6 cm2 at the ridge and the soft palate). With 3 cm2 practice learned only /b/.
        if d >= -6 && d <= 3 { let a = self.shut[z].min(8.0); let k = if d < -3 { 0.3 } else { 1.0 }; r += k * 0.30 * (1.0 - (a / 8.0).sqrt()) + if a <= CLOSED && d >= -3 { 0.15 } else { 0.0 }; }
        if t == c.t2 - WIN - 1 { self.ok[1] = self.hit && self.run >= 2 && self.run <= 12 && self.log[3] == 0.0; }
        let mut work = 0.0; for m in 0..14 { work += s.act[m].0[k] * s.act[m].0[k]; } self.effort += work; r -= 0.012 * work;
        // a normal voice: without this cost practice let the pitch fall to 60 Hz
        let (p, q) = (s.air.tense.0[k], (s.air.ps.0[k] / W - 8.0).clamp(-6.0, 6.0)); r -= 0.02 * p * p + 0.0005 * q * q;
        // touch
        let mut p = [0f32; NT]; for i in 0..NS { for z in 0..NZ { let f = s.push[i * NZ + z].0[k]; let g = if z == 2 { if i >= 6 { 4 } else { 5 } } else if i >= 9 { 0 } else if i >= 7 { 1 } else if i >= 5 { 2 } else { 3 }; p[g] += f; } } p[0] += s.push[NS * NZ].0[k] + s.push[NS * NZ + 1].0[k]; p[6] = s.lip_push.0[k]; for q in 0..NJ { p[7] += s.jpush[q].0[k]; } for g in 0..NT { self.touch[g] = 1.5 * p[g] / (p[g] + 2e4); }
        if !s.finite(k) || self.f.iter().any(|x| x.is_nan()) { self.done = true; self.ok = [false; 3]; return -3.0; }
        if t >= self.end() { self.done = true; r += self.ok.iter().filter(|x| **x).count() as f32 * 0.7 + if self.won() { 2.5 } else { 0.0 }; } r
    }
    pub fn sense<const L: usize>(&self, s: &Sim<L>, home: &[f32; NM], k: usize, o: &mut [f32]) { let mut n = 0; let mut put = |x: f32| { o[n] = x.clamp(-4.0, 4.0); n += 1; }; let c = &self.case;
        for m in 0..NM { put((s.len[m].0[k] - home[m]) * 5.0); } for m in 0..NM { put(s.speed[m].0[k] * 0.3); } for m in 0..NM { put(s.load[m].0[k] * 4.0); } put(s.jaw.0[k] * 8.0 - 0.8); put(s.jaw_v.0[k] * 0.4); for x in self.touch { put(x); }
        for v in [c.v1, c.v2] { let g = ln3(&TARGET[v]); for i in 0..3 { put((g[i] - MID[i]) * [3.0, 3.0, 8.0][i]); } } for q in 0..3 { put(if q == c.c { 1.0 } else { 0.0 }); }
        for at in [c.t1, c.tc, c.t2] { let d = (self.t - at) as f32; put((d / 10.0).clamp(-3.0, 1.5)); put(libm::expf(-(d / 5.0) * (d / 5.0))); }
        let h = self.late[0]; for i in 0..3 { put(h[i] * [3.0, 3.0, 8.0][i]); } put(h[3]);
        let now = self.t >= c.t1 + WIN + LATE as i32; for i in 0..3 { put((self.memory[0][i] + if now { self.heard[0][i].clamp(-0.4, 0.4) } else { 0.0 }) * 6.0); } for i in 0..3 { put(self.memory[1][i] * 6.0); } put(self.tries as f32 - 1.0);
        let a = &s.air; put(s.hy[0].0[k] * 2.0); put(s.hy[1].0[k] * 2.0); put((a.vol.0[k] - 3000.0) / 500.0); put(a.ps.0[k] / W - 8.0); put(a.po.0[k] / W * 0.25); put(a.um.0[k] / 200.0); put(a.un.0[k] / 200.0); put(a.need.0[k] * 2.0); put((1.0 - s.wet.0[k]) * 2.0); put((1.0 - s.moist.0[k]) * 2.0); debug_assert!(n == NOBS);
    }
    /// The judge in practice also sees the true sound and shape now, and the body.
    pub fn privy<const L: usize>(&self, s: &Sim<L>, home: &[f32; NM], k: usize, o: &mut [f32]) { self.sense(s, home, k, o); let f = ln3(&self.f); let c = &self.case; let mut n = NOBS; let mut put = |x: f32| { o[n] = x.clamp(-4.0, 4.0); n += 1; };
        for i in 0..3 { put((f[i] - MID[i]) * [3.0, 3.0, 8.0][i]); } for a in self.shut { put((a.min(4.0)).sqrt() - 0.5); } put(self.least.min(4.0).sqrt()); put((c.strength - 1.0) * 5.0); put(c.lump * 5.0); put(c.block * 5.0); for x in self.ok { put(x as u8 as f32); } put(self.run as f32 * 0.2 - 0.5); }
}
/// What an ablation removes from the senses, by group.
pub const GROUPS: [(&str, &[(usize, usize)]); 7] = [("muscle length", &[(0, NM)]), ("muscle speed", &[(NM, NM)]), ("muscle load", &[(2 * NM, NM)]), ("jaw", &[(3 * NM, 2)]), ("touch", &[(3 * NM + 2, NT)]), ("breath, pressure, hyoid, wetness", &[(3 * NM + 2 + NT + 26, NI)]), ("hearing", &[(3 * NM + 2 + NT + 15, 10)])];
