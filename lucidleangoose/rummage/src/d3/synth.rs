//! Instruments and effects for `tune.rs`. All sound is made here from oscillators, noise and filters; there are no samples. Work is done in blocks of
//! 16 samples, so that filters and envelopes are cheap on a phone. Record: docs/people-body/dance-music.md
use crate::sim::Rng;
pub const BLOCK: usize = 16;
pub type Buf = [f32; BLOCK];
pub const ZERO: Buf = [0.0; BLOCK];

/// Sine of a turn (x in turns, any size). Error under 0.00001.
#[inline(always)]
pub fn sine(x: f32) -> f32 {
    let x = x - (x + 0.5).floor();
    let x = if x > 0.25 { 0.5 - x } else if x < -0.25 { -0.5 - x } else { x };
    let q = x * x;
    x * (6.283_185_3 + q * (-41.341_7 + q * (81.605_2 + q * (-76.705_9 + q * 42.058_7))))
}
/// Soft saturation, close to tanh, limit 1.
#[inline(always)]
pub fn warm(x: f32) -> f32 { let x = x.clamp(-3.0, 3.0); x * (27.0 + x * x) / (27.0 + 9.0 * x * x) }
/// Factor for one sample (or one block with fs / BLOCK) of a fall to 1/e in `t` seconds.
pub fn fall(t: f32, fs: f32) -> f32 { libm::expf(-1.0 / (t.max(1e-4) * fs)) }
pub fn hertz(midi: f32) -> f32 { 440.0 * libm::exp2f((midi - 69.0) / 12.0) }
pub struct Hiss(u32);
impl Hiss {
    pub fn new(r: &mut Rng) -> Hiss { Hiss(r.next() as u32 | 1) }
    #[inline(always)] pub fn go(&mut self) -> f32 { let mut x = self.0; x ^= x << 13; x ^= x >> 17; x ^= x << 5; self.0 = x; x as i32 as f32 / 2_147_483_648.0 }
}
/// State variable filter (trapezoidal). `go` gives low, band and high.
#[derive(Clone, Copy, Default)]
pub struct Svf { a: f32, b: f32, a1: f32, a2: f32, a3: f32, k: f32 }
impl Svf {
    pub fn at(f: f32, q: f32, fs: f32) -> Svf { let mut s = Svf::default(); s.set(f, q, fs); s }
    pub fn set(&mut self, f: f32, q: f32, fs: f32) { let g = libm::tanf(std::f32::consts::PI * (f / fs).clamp(0.0002, 0.45)); self.k = 1.0 / q; self.a1 = 1.0 / (1.0 + g * (g + self.k)); self.a2 = g * self.a1; self.a3 = g * self.a2; }
    #[inline(always)] pub fn go(&mut self, x: f32) -> (f32, f32, f32) {
        let c = x - self.b; let v = self.a1 * self.a + self.a2 * c; let w = self.b + self.a2 * self.a + self.a3 * c;
        self.a = 2.0 * v - self.a; self.b = 2.0 * w - self.b; (w, v, x - self.k * v - w)
    }
}
/// Saw without the hard step (polynomial correction at the jump).
#[inline(always)]
fn saw(p: f32, d: f32) -> f32 { let y = 2.0 * p - 1.0; if p < d { let t = p / d; y - (t + t - t * t - 1.0) } else if p > 1.0 - d { let t = (p - 1.0) / d; y - (t * t + t + t + 1.0) } else { y } }

// ---------- pitched voices ----------
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Osc {
    Saw,
    /// Pulse with this width.
    Pulse(f32),
    /// Two operators: strength, its fall (s); then the bell of the hammer: ratio, strength, fall (s).
    Fm(f32, f32, f32, f32, f32),
    /// Electric piano, for all styles: growl (rises with the stroke), its fall (s), strength of the two bells of the tine, fall of the first bell (s). Two bars a little apart.
    Tine(f32, f32, f32, f32),
    /// Bass string struck with the thumb: brightness, loss for each round, loss of the high partials (0..1).
    Thumb(f32, f32, f32),
    /// Up to five partials: ratio, amplitude, fall (s; 0 = stays).
    Add([(f32, f32, f32); 5]),
    /// Plucked string: brightness of the pluck, loss for each round (near 1 rings long).
    Pluck(f32, f32),
}
#[derive(Clone, Copy, Debug)]
pub struct Patch {
    pub osc: Osc, /** saws side by side */ pub many: usize, /** their distance, cents */ pub det: f32, /** clean sine under it */ pub sub: f32, pub noise: f32,
    pub a: f32, pub d: f32, pub s: f32, pub r: f32,
    /** low-pass, Hz; 0 = none */ pub cut: f32, pub track: f32, /** octaves */ pub env: f32, pub fd: f32, pub q: f32, /** 24 dB */ pub steep: bool, pub hp: f32, pub drive: f32,
    pub vib: f32, pub glide: f32, pub amp: f32, /** width of a chord */ pub wide: f32, pub rev: f32, pub dly: f32, pub cho: f32,
}
pub const PLAIN: Patch = Patch { osc: Osc::Saw, many: 1, det: 0.0, sub: 0.0, noise: 0.0, a: 0.002, d: 0.3, s: 0.0, r: 0.08, cut: 0.0, track: 0.4, env: 0.0, fd: 0.2, q: 0.7, steep: false, hp: 0.0, drive: 0.0, vib: 0.0, glide: 0.0, amp: 0.3, wide: 0.3, rev: 0.1, dly: 0.0, cho: 0.0 };
pub struct Voice { p: Patch, pub slot: usize, bus: usize, f: f32, from: f32, ph: [f32; 5], e: [f32; 5], env: f32, up: bool, held: f32, t: f32, fe: f32, vel: f32, lp: [Svf; 2], hp: Svf, hiss: Hiss, l: f32, r: f32, string: Vec<f32>, at: usize, damp: f32, odd: f32, pub done: bool }
/// Where a voice goes: its own bus (left, right) and the three sends.
pub struct Sends { pub bus: [[Buf; 2]; 4], pub rev: Buf, pub dly: Buf, pub cho: Buf }
impl Voice {
    pub fn new(p: Patch, slot: usize, bus: usize, midi: f32, vel: f32, secs: f32, pan: f32, from: Option<f32>, fs: f32, r: &mut Rng) -> Voice {
        let mut hiss = Hiss::new(r); let odd = hiss.go(); let f = hertz(midi + 0.012 * hiss.go()); let mut string = vec![]; let mut p = p;
        if let Osc::Tine(..) = p.osc { p.d *= (220.0 / f).sqrt().clamp(0.45, 1.5); } // short bars ring less
        if let Osc::Thumb(bright, ..) = p.osc { let n = (fs / f) as usize + 2; let k = (bright * (0.25 + 0.75 * vel * vel)).min(1.0); let place = (0.13 + 0.015 * odd) * n as f32; let (mut y, mut z) = (0.0, 0.0); for turn in 0..2 { for i in 0..n { let x = if (i as f32) < place { 1.0 } else { -place / (n as f32 - place) }; y += (x + 0.12 * hiss.go() - y) * k; z += (y - z) * k; if turn == 1 { string.push(z); } } } }
        if let Osc::Pluck(bright, _) = p.osc { let n = (fs / f) as usize + 2; let (mut y, k) = (0.0, (bright * (0.6 + 0.4 * vel)).min(1.0)); string = (0..n).map(|_| { y += (hiss.go() - y) * k; y }).collect(); let m = string.iter().sum::<f32>() / n as f32; let top = string.iter().fold(0.01f32, |a, x| a.max((x - m).abs())); for x in &mut string { *x = (*x - m) / top; } }
        // Free phases for wide sounds; the same start for short ones, so that each attack is equal.
        let mut ph = if p.a > 0.02 { [0, 1, 2, 3, 4].map(|_| r.u() as f32) } else if matches!(p.osc, Osc::Saw | Osc::Pulse(_)) { [0.0, 0.33, 0.71, 0.2, 0.0] } else { [0.0; 5] }; ph[4] *= (p.sub == 0.0) as u8 as f32;
        let a = (pan.clamp(-1.0, 1.0) + 1.0) * 0.125; let n = string.len();
        Voice { p, slot, bus, f, from: from.unwrap_or(f), ph, e: [1.0; 5], env: 0.0, up: true, held: secs, t: 0.0, fe: 1.0, vel, lp: [Svf::default(); 2], hp: Svf::at(p.hp.max(20.0), 0.7, fs), hiss, l: sine(a + 0.25) * 1.414, r: sine(a) * 1.414, string, at: n, damp: 0.0, odd, done: false }
    }
    pub fn pitch(&self) -> f32 { self.f }
    pub fn stop(&mut self, in_: f32) { self.held = self.held.min(self.t); self.p.r = self.p.r.min(in_); }
    pub fn run(&mut self, out: &mut Sends, bright: f32, fs: f32) {
        let p = &self.p; let bs = fs / BLOCK as f32; self.t += 1.0 / bs;
        // envelope: one value for each block, straight lines between them
        let old = self.env;
        if self.t > self.held { self.env *= fall(p.r / 2.3, bs); if self.env < 2e-4 { self.done = true; self.env = 0.0; } }
        else if self.up { self.env += 1.0 / (p.a * bs).max(1.0); if self.env >= 1.0 { self.env = 1.0; self.up = false; } }
        else { self.env = p.s + (self.env - p.s) * fall(p.d, bs); if self.env < 2e-4 { self.done = true; } }
        self.from += (self.f - self.from) * (1.0 - fall(p.glide.max(1e-4), bs));
        let wob = if p.vib > 0.0 { p.vib * ((self.t - 0.18) * 3.0).clamp(0.0, 1.0) * sine(self.t * 5.4) } else { 0.0 };
        let f = self.from * (1.0 + wob * 5.8e-4); let d = f / fs; let mut x = ZERO;
        match p.osc {
            Osc::Saw => for u in 0..p.many { let k = d * (1.0 + 5.8e-4 * p.det * [0.0, 1.0, -1.0, 0.55, -0.6][u]); let g = if u == 0 { 1.0 } else { 0.8 }; let ph = &mut self.ph[u]; for y in &mut x { *y += g * saw(*ph, k); *ph += k; if *ph >= 1.0 { *ph -= 1.0; } } },
            Osc::Pulse(w) => for u in 0..p.many { let k = d * (1.0 + 5.8e-4 * p.det * [0.0, 1.0, -1.0, 0.55, -0.6][u]); let ph = &mut self.ph[u]; for y in &mut x { let q = *ph + w; *y += 0.8 * (saw(*ph, k) - saw(if q >= 1.0 { q - 1.0 } else { q }, k)); *ph += k; if *ph >= 1.0 { *ph -= 1.0; } } },
            Osc::Fm(i, fi, r2, j, fj) => { self.e[0] *= fall(fi, bs); self.e[1] *= fall(fj, bs); let (i, j) = (i * self.e[0] * (0.35 + 0.65 * self.vel) * 0.159, if f * r2 < 0.4 * fs { j * self.e[1] * self.vel } else { 0.0 }); let (a, b) = (self.ph[0], self.ph[1]); let (mut a, mut b) = (a, b); for y in &mut x { *y = sine(a + i * sine(a)) + j * sine(b); a += d; b += d * r2; } self.ph[0] = a - a.floor(); self.ph[1] = b - b.floor(); }
            Osc::Tine(i, fi, bell, fb) => {
                for (e, t) in self.e.iter_mut().zip([fi, fb, 0.022, 0.006]) { *e *= fall(t, bs); }
                let v = self.vel; let i = i * self.e[0] * v * v * (1.0 + 0.12 * self.odd) * 0.159; let near = 0.10 + 0.34 * v * (0.35 + 0.65 * self.e[0]);
                let (r1, r2) = (6.27, 17.55); let on = |r: f32| (f * r < 0.36 * fs) as u8 as f32; let (b1, b2, k) = (on(r1) * bell * self.e[1] * (0.25 + 0.75 * v), on(r2) * 0.5 * bell * self.e[2] * v * v, 0.10 * v * self.e[3]);
                let d2 = d * (1.0 + 5.8e-4 * p.det); let [mut a, mut b, mut c, mut g, _] = self.ph;
                for y in &mut x { let s = 0.62 * sine(a + i * sine(a)) + 0.38 * sine(b); *y = s + near * (s * s - 0.27); a += d; b += d2; }
                // the bells end long before the body
                if b1 > 4e-4 { for y in &mut x { *y += b1 * sine(c); c += d * r1; } } if b2.max(k) > 4e-4 { for y in &mut x { *y += b2 * sine(g) + k * self.hiss.go(); g += d * r2; } }
                self.ph = [a - a.floor(), b - b.floor(), c - c.floor(), g - g.floor(), self.ph[4]];
            }
            Osc::Thumb(_, loss, soft) => { let n = self.string.len(); let len = fs / f - soft / (1.0 - soft); let whole = len as usize; let part = len - whole as f32; for y in &mut x { let i = self.at + n; let (a, b) = (self.string[(i - whole) % n], self.string[(i - whole - 1) % n]); let v = a + (b - a) * part; self.damp = v + (self.damp - v) * soft; self.string[self.at % n] = loss * self.damp; self.at = (self.at + 1) % n; *y = v; } }
            Osc::Add(all) => for (u, (ratio, amp, secs)) in all.into_iter().enumerate() { if amp == 0.0 || f * ratio > 0.42 * fs { continue; } let e = self.e[u]; if secs > 0.0 { self.e[u] *= fall(secs, bs); } let de = (self.e[u] - e) / BLOCK as f32; let mut a = self.ph[u]; for (n, y) in x.iter_mut().enumerate() { *y += amp * (e + de * n as f32) * sine(a); a += d * ratio; } self.ph[u] = a - a.floor(); },
            Osc::Pluck(_, loss) => { let n = self.string.len(); let len = fs / f - 0.5; let whole = len as usize; let part = len - whole as f32; for y in &mut x { let i = self.at + n; let (a, b) = (self.string[(i - whole) % n], self.string[(i - whole - 1) % n]); let v = a + (b - a) * part; let w = loss * (0.5 * v + 0.5 * self.damp); self.damp = v; self.string[self.at % n] = w; self.at = (self.at + 1) % n; *y = v; } }
        }
        if p.noise > 0.0 { for y in &mut x { *y += p.noise * self.hiss.go(); } }
        if p.cut > 0.0 {
            self.fe *= fall(p.fd, bs); let c = p.cut * (1.0 + 0.06 * self.odd) * bright * libm::exp2f(p.env * self.fe * (0.4 + 0.6 * self.vel) + p.track * (libm::log2f(self.f) - 8.03)); let c = c.clamp(60.0, 13000.0);
            self.lp[0].set(c, p.q, fs); if p.steep { self.lp[1].set(c, 0.6, fs); let (a, b) = self.lp.split_at_mut(1); for y in &mut x { *y = b[0].go(a[0].go(*y).0).0; } } else { for y in &mut x { *y = self.lp[0].go(*y).0; } }
        }
        if p.sub > 0.0 { let mut a = self.ph[4]; for y in &mut x { *y += p.sub * sine(a); a += d; } self.ph[4] = a - a.floor(); }
        if p.drive > 0.0 { let g = 1.0 + p.drive; for y in &mut x { *y = warm(g * *y) / (1.0 + 0.45 * p.drive); } }
        if p.hp > 0.0 { for y in &mut x { *y = self.hp.go(*y).2; } }
        let (g0, g1) = (old * p.amp * self.vel, self.env * p.amp * self.vel); let dg = (g1 - g0) / BLOCK as f32;
        let bus = &mut out.bus[self.bus];
        for n in 0..BLOCK { let y = x[n] * (g0 + dg * n as f32); bus[0][n] += y * self.l; bus[1][n] += y * self.r; out.rev[n] += p.rev * y; out.dly[n] += p.dly * y; out.cho[n] += p.cho * y; }
    }
}

// ---------- drums ----------
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Hit { Kick, Snare, Clap, Hat, Open, Shaker, Rim, Tom, Conga, Slap, Bell, Crash, Riser, Boom, Ride, Block }
/// The sounds of one song's drums.
#[derive(Clone, Copy, Debug)]
pub struct Kit { /** end pitch, start pitch (Hz), fall of the pitch, fall of the level (s), click, drive */ pub kick: [f32; 6], /** pitch, tone, noise, fall (s), colour of the noise (Hz) */ pub snare: [f32; 5], /** fall of the closed hat, of the open hat (s), high-pass (Hz) */ pub hat: [f32; 3], /** levels: kick, snare, clap, hat, open, shaker, rim, tom and conga, bell, crash */ pub mix: [f32; 10], /** share of the room */ pub room: f32 }
pub struct Drum { pub hit: Hit, vel: f32, k: Kit, t: f32, len: f32, tune: f32, f: [Svf; 3], ph: [f32; 6], e: f32, e2: f32, m: [f32; 3], odd: [f32; 3], hiss: Hiss, l: f32, r: f32, rev: f32, pub done: bool, shut: bool }
const METAL: [f32; 6] = [2.0, 3.0, 4.16, 5.43, 6.79, 8.21];
impl Drum {
    /// `x`: pitch factor (toms, congas, bells), or length in seconds (riser, boom).
    pub fn new(hit: Hit, vel: f32, x: f32, pan: f32, k: Kit, fs: f32, r: &mut Rng) -> Drum {
        let v = 1.0 + 0.02 * r.normal() as f32; let mut hiss = Hiss::new(r); let odd = [0; 3].map(|_| hiss.go()); let mut f = [Svf::default(); 3];
        match hit {
            Hit::Snare => { f[0] = Svf::at(k.snare[4] * (0.8 + 0.25 * vel) * (1.0 + 0.06 * odd[0]), 0.6, fs); f[1] = Svf::at(3800.0 + 6000.0 * vel, 0.6, fs); f[2] = Svf::at(3300.0 * (1.0 + 0.05 * odd[1]), 1.4, fs); }
            Hit::Clap => { f[0] = Svf::at(1250.0 * v, 1.1, fs); f[1] = Svf::at(700.0, 0.7, fs); f[2] = Svf::at(7500.0, 0.6, fs); }
            Hit::Hat | Hit::Open | Hit::Ride | Hit::Crash => { let h = if hit == Hit::Crash { 3000.0 } else if hit == Hit::Ride { 4500.0 } else { k.hat[2] * (0.93 + 0.1 * vel) }; f[0] = Svf::at(h * v, 0.8, fs); f[1] = Svf::at(h * v, 0.6, fs); f[2] = Svf::at(11500.0, 0.6, fs); }
            Hit::Shaker => { f[0] = Svf::at(5200.0 * v, 0.9, fs); f[1] = Svf::at(3000.0, 0.7, fs); }
            Hit::Slap | Hit::Conga | Hit::Tom => f[0] = Svf::at((if hit == Hit::Slap { 1900.0 } else { 700.0 + 700.0 * vel }) * (1.0 + 0.1 * odd[0]), 0.9, fs),
            Hit::Rim | Hit::Block => f[0] = Svf::at(500.0, 0.7, fs),
            Hit::Bell => f[0] = Svf::at(420.0 * x, 0.7, fs),
            _ => {}
        }
        let a = (pan.clamp(-1.0, 1.0) + 1.0) * 0.125; let rev = match hit { Hit::Kick => 0.012, Hit::Snare => 0.16, Hit::Clap => 0.22, Hit::Hat => 0.02, Hit::Open => 0.04, Hit::Rim | Hit::Block => 0.18, Hit::Tom | Hit::Conga | Hit::Slap => 0.12, Hit::Bell => 0.1, Hit::Crash => 0.12, Hit::Riser => 0.35, Hit::Boom => 0.1, _ => 0.05 };
        // no two hats start with the same wave
        let ph = if matches!(hit, Hit::Hat | Hit::Open | Hit::Ride | Hit::Crash) { [0; 6].map(|_| 0.5 + 0.499 * hiss.go()) } else { [0.0; 6] };
        Drum { hit, vel, k, t: 0.0, len: x, tune: x * v, f, ph, e: 1.0, e2: 1.0, m: [1.0; 3], odd, hiss, l: sine(a + 0.25) * 1.414, r: sine(a) * 1.414, rev: rev * k.room, done: false, shut: false }
    }
    /// A closed hat ends the open one.
    pub fn choke(&mut self) { self.shut = true; }
    pub fn run(&mut self, out: &mut Sends, fs: f32) {
        let dt = 1.0 / fs; let k = &self.k; let v = self.vel; let mut x = ZERO; let end; let mix = k.mix;
        match self.hit {
            Hit::Kick => { let [lo, hi, pt, dec, click, drive] = k.kick; let (kp, kc, kd) = (fall(pt, fs), fall(0.0022, fs), fall(dec, fs)); let mut p = self.ph[1]; if self.t == 0.0 { p = 1.0; self.ph[2] = 1.0; } let mut c = self.ph[2]; let g = 1.0 + drive;
                for y in &mut x { self.ph[0] += (lo + (hi - lo) * p + 900.0 * c * click) * dt; p *= kp; c *= kc; if self.t > 0.035 { self.e *= kd; } self.t += dt; *y = warm(g * self.e * sine(self.ph[0])) / (1.0 + 0.35 * drive) + 0.35 * click * c * self.hiss.go(); } self.ph[0] -= self.ph[0].floor(); self.ph[1] = p; self.ph[2] = c; for y in &mut x { *y *= v * mix[0]; } end = self.e; }
            // Two modes of the head (the higher one falls faster), the wires (they start a little later, and a hard stroke makes them longer and brighter), the stick.
            Hit::Snare => { let [f, tone, noise, dec, _] = k.snare; let o = self.odd; let q = [0.060 + 0.045 * v, 0.030 + 0.020 * v, 0.004].map(|t| fall(t, fs)); let (a, b) = (fall(dec * (0.40 + 0.60 * v) * (1.0 + 0.10 * o[2]), fs), fall(0.012, fs)); if self.t == 0.0 { self.ph[3] = 1.0; }
                let (g1, g2, ring) = (1.0 + 0.12 * o[0], (0.40 + 0.35 * v) * (1.0 + 0.25 * o[1]), 0.5 + 0.2 * o[2]);
                for y in &mut x { let bend = self.tune * (1.0 + (0.12 + 0.22 * v) * self.ph[3]); self.ph[0] += f * bend * dt; self.ph[1] += 1.593 * f * bend * dt; self.ph[3] *= b; for (m, q) in self.m.iter_mut().zip(q) { *m *= q; } self.e *= a; self.t += dt; let h = self.hiss.go(); let n = self.f[0].go(h).2; let n = self.f[1].go(n).0; let n = n + ring * self.f[2].go(n).1; let late = (self.t * 700.0).min(1.0);
                    *y = tone * (g1 * self.m[0] * sine(self.ph[0]) + g2 * self.m[1] * sine(self.ph[1])) + noise * n * late * (0.75 * self.e + 0.55 * self.ph[3]) + 0.30 * v * self.m[2] * h; } for y in &mut x { *y = warm(1.4 * *y) * v * mix[1]; } end = self.e.max(self.m[0]); }
            Hit::Clap => { let (q, tail) = (fall(0.006, fs), fall(0.085 * (1.0 + 0.12 * self.odd[1]), fs)); if self.t == 0.0 { self.e2 = 0.0; } for y in &mut x { let t = self.t * (1.0 + 0.10 * self.odd[0]); let n = self.f[2].go(self.hiss.go()).0; let m = self.f[0].go(n).1; let m = self.f[1].go(m).2; for (i, at) in [0.0, 0.0105, 0.0205, 0.030].into_iter().enumerate() { if t >= at && self.ph[0] as usize == i { self.ph[0] += 1.0; self.e = 1.0; } } self.e *= if self.ph[0] >= 4.0 { tail } else { q }; self.t += dt; self.e2 += (self.e - self.e2) * 0.06; let up = (t * 1500.0).min(1.0); *y = m * self.e2 * up * v * mix[2] * 1.6; } end = if self.t < 0.04 { 1.0 } else { self.e }; }
            Hit::Hat | Hit::Open | Hit::Ride | Hit::Crash => { let (dec, g, metal) = match self.hit { Hit::Hat => (k.hat[0] * (0.6 + 0.6 * v), mix[3], 0.55), Hit::Open => (k.hat[1], mix[4], 0.55), Hit::Ride => (0.32, 0.5 * mix[4], 0.85), _ => (0.75, mix[9], 0.35) }; let q = fall(if self.shut { 0.012 } else { dec * (1.0 + 0.14 * self.odd[0]) }, fs); let metal = metal * (1.0 + 0.2 * self.odd[1]); let q2 = fall(0.006, fs);
                for y in &mut x { let mut m = 0.0; for (p, r) in self.ph.iter_mut().zip(METAL) { *p += 205.0 * r * self.tune.clamp(0.8, 1.3) * dt; if *p >= 1.0 { *p -= 1.0; } m += if *p < 0.5 { 1.0 } else { -1.0 }; } let n = metal * 0.3 * m + (1.0 - metal) * self.hiss.go(); let n = self.f[0].go(n).2; let n = self.f[1].go(n).2; let n = self.f[2].go(n).0; self.e *= q; self.e2 *= q2; self.t += dt; *y = n * (self.e + 0.5 * self.e2) * (self.t * 2500.0).min(1.0) * v * g; } end = self.e; }
            Hit::Shaker => { let (up, dec) = (0.018 * (1.0 + 0.25 * self.odd[0]), fall(0.035 * (1.0 + 0.2 * self.odd[1]), fs)); for y in &mut x { let n = self.f[0].go(self.hiss.go()).1; let n = self.f[1].go(n).2; self.t += dt; let e = if self.t < up { self.t / up } else { self.e *= dec; self.e }; *y = n * e * v * mix[5]; } end = self.e; }
            Hit::Rim | Hit::Block => { let (f, g, d) = if self.hit == Hit::Rim { (1720.0, 0.55, 0.009) } else { (880.0 * self.len, 0.3, 0.030) }; let q = fall(d, fs); for y in &mut x { self.ph[0] += f * dt; self.ph[1] += f * 0.47 * dt; self.e *= q; self.t += dt; *y = self.f[0].go((sine(self.ph[0]) + g * sine(self.ph[1])) * self.e).2 * v * mix[6] * (self.t * 4000.0).min(1.0); } end = self.e; }
            // Hand drums: three modes of a round skin, each with its own fall. A hard stroke bends the pitch more and wakes the high modes. The hand is short noise.
            Hit::Tom | Hit::Conga | Hit::Slap => { let (f, bend, d, n0, hi) = match self.hit { Hit::Tom => (105.0, 0.45, 0.22, 0.25, 0.25), Hit::Conga => (208.0, 0.10, 0.17, 0.45, 0.34), _ => (330.0, 0.08, 0.050, 1.5, 0.8) }; let o = self.odd; let long = 1.0 + 0.10 * o[0]; let q = [d * long, 0.42 * d * long, 0.22 * d].map(|t| fall(t, fs)); let (q2, qb) = (fall(0.007 + 0.006 * v, fs), fall(0.022, fs)); if self.t == 0.0 { self.ph[3] = 1.0; } let (h1, h2) = (hi * (0.4 + 0.8 * v) * (1.0 + 0.3 * o[1]), 0.6 * hi * v * (1.0 + 0.3 * o[2]));
                for y in &mut x { let g = f * self.tune * (1.0 + bend * (0.4 + 0.9 * v) * self.ph[3]) * dt; self.ph[0] += g; self.ph[1] += 1.593 * g; self.ph[2] += 2.296 * g; self.ph[3] *= qb; for (m, q) in self.m.iter_mut().zip(q) { *m *= q; } self.e2 *= q2; self.t += dt;
                    *y = (self.m[0] * sine(self.ph[0]) + h1 * self.m[1] * sine(self.ph[1]) + h2 * self.m[2] * sine(self.ph[2]) + n0 * self.e2 * self.f[0].go(self.hiss.go()).1) * v * mix[7]; } for p in &mut self.ph[..3] { *p -= p.floor(); } end = self.m[0] - 2e-3; }
            // A forged bell: partials that are not in tune with each other; the high ones fall first.
            Hit::Bell => { let q = [0.16, 0.075, 0.028].map(|t| fall(t * (1.0 + 0.1 * self.odd[0]), fs)); let f = 587.0 * self.tune; let (b1, b2) = (0.55 * (0.4 + 0.8 * v), 0.60 * v * (1.0 + 0.3 * self.odd[1])); for y in &mut x { for (p, r) in self.ph.iter_mut().zip([1.0, 1.006, 2.71, 4.13, 6.83, 0.503]) { *p += f * r * dt; } for (m, q) in self.m.iter_mut().zip(q) { *m *= q; } self.t += dt; let [p0, p1, p2, p3, p4, p5] = self.ph; let m = self.m[0] * (0.7 * sine(p0) + 0.5 * sine(p1) + 0.25 * sine(p5)) + b1 * self.m[1] * (sine(p2) + 0.6 * sine(p3)) + b2 * self.m[2] * sine(p4); *y = self.f[0].go(m).2 * v * mix[8] * (self.t * 2500.0).min(1.0); } for p in &mut self.ph { *p -= p.floor(); } end = self.m[0] - 2e-3; }
            Hit::Riser => { let u = (self.t / self.len).min(1.0); self.f[0].set(500.0 * libm::exp2f(3.6 * u), 1.6, fs); let g = u * u * v * 0.20; let off = ((self.len - self.t) * 60.0).clamp(0.0, 1.0); for y in &mut x { *y = self.f[0].go(self.hiss.go()).1 * g * off; } self.t += dt * BLOCK as f32; end = if self.t > self.len + 0.02 { 0.0 } else { 1.0 }; }
            Hit::Boom => { let q = fall(0.45, fs); for y in &mut x { let f = 38.0 + 60.0 * libm::expf(-self.t * 9.0); self.ph[0] += f * dt; self.e *= q; self.t += dt; *y = warm(1.6 * sine(self.ph[0]) * self.e) * v * 0.5 * (self.t * 300.0).min(1.0); } end = self.e; }
        }
        self.done = end < 6e-4; let bus = &mut out.bus[0]; for n in 0..BLOCK { bus[0][n] += x[n] * self.l; bus[1][n] += x[n] * self.r; out.rev[n] += self.rev * x[n]; }
    }
}

// ---------- effects ----------
/// A small room: eight delays that feed each other, with loss of high sound.
pub struct Room { line: [Vec<f32>; 8], at: [usize; 8], low: [f32; 8], pre: Vec<f32>, p: usize, cut: Svf, loss: [f32; 8] }
impl Room {
    pub fn new(fs: f32, secs: f32) -> Room { let len = [0.0171, 0.0213, 0.0249, 0.0297, 0.0331, 0.0379, 0.0413, 0.0467]; Room { line: len.map(|s| vec![0.0; (s * fs) as usize | 1]), at: [0; 8], low: [0.0; 8], pre: vec![0.0; (0.013 * fs) as usize], p: 0, cut: Svf::at(260.0, 0.7, fs), loss: len.map(|s| libm::powf(0.001, s / secs)) } }
    pub fn run(&mut self, x: &Buf, l: &mut Buf, r: &mut Buf) {
        for n in 0..BLOCK { let i = self.cut.go(x[n]).2; let y = self.pre[self.p]; self.pre[self.p] = i; self.p += 1; if self.p == self.pre.len() { self.p = 0; }
            let mut v = [0.0; 8]; let mut sum = 0.0; for k in 0..8 { let o = self.line[k][self.at[k]]; self.low[k] += (o - self.low[k]) * 0.42; v[k] = self.low[k] * self.loss[k]; sum += v[k]; } let sum = 0.25 * sum;
            for k in 0..8 { self.line[k][self.at[k]] = y + v[k] - sum + 1e-20; self.at[k] += 1; if self.at[k] == self.line[k].len() { self.at[k] = 0; } }
            l[n] += 0.5 * (v[0] - v[2] + v[4] - v[6]); r[n] += 0.5 * (v[1] - v[3] + v[5] - v[7]); }
    }
}
/// Echo in time with the beat, from side to side.
pub struct Echo { l: Vec<f32>, r: Vec<f32>, at: usize, len: f32, f: [Svf; 2], pub back: f32 }
impl Echo {
    pub fn new(fs: f32) -> Echo { let n = (1.6 * fs) as usize; Echo { l: vec![0.0; n], r: vec![0.0; n], at: 0, len: 0.0, f: [Svf::at(3200.0, 0.6, fs), Svf::at(350.0, 0.6, fs)], back: 0.42 } }
    pub fn run(&mut self, x: &Buf, len: f32, l: &mut Buf, r: &mut Buf) {
        let n = self.l.len(); if self.len == 0.0 || (self.len / len - 1.0).abs() > 0.2 { self.len = len; } self.len += (len - self.len) * 0.002; let len = self.len.min(n as f32 - 2.0); let w = len as usize; let p = len - w as f32;
        for i in 0..BLOCK { let read = |b: &Vec<f32>| { let j = self.at + n - w; let (a, c) = (b[j % n], b[(j + n - 1) % n]); a + (c - a) * p }; let (a, b) = (read(&self.l), read(&self.r)); let y = self.f[0].go(x[i] + self.back * b).0; let y = self.f[1].go(y).2; self.l[self.at] = y; self.r[self.at] = a; self.at = (self.at + 1) % n; l[i] += a; r[i] += b; }
    }
}
/// Slow chorus: two delays that move against each other.
pub struct Chorus { b: Vec<f32>, at: usize, t: f32 }
impl Chorus {
    pub fn new(fs: f32) -> Chorus { Chorus { b: vec![0.0; (0.04 * fs) as usize], at: 0, t: 0.0 } }
    pub fn run(&mut self, x: &Buf, l: &mut Buf, r: &mut Buf, fs: f32) {
        let n = self.b.len(); let d0 = |t: f32| fs * (0.0125 + 0.0032 * sine(t)); let (a0, b0) = (d0(self.t), d0(self.t + 0.5)); self.t += 0.55 * BLOCK as f32 / fs; self.t -= self.t.floor(); let (a1, b1) = (d0(self.t), d0(self.t + 0.5));
        for i in 0..BLOCK { self.b[self.at] = x[i]; let u = i as f32 / BLOCK as f32; let read = |d: f32| { let w = d as usize; let p = d - w as f32; let j = self.at + n - w; let (a, c) = (self.b[j % n], self.b[(j - 1) % n]); a + (c - a) * p }; l[i] += 0.7 * read(a0 + (a1 - a0) * u); r[i] += 0.7 * read(b0 + (b1 - b0) * u); self.at = (self.at + 1) % n; }
    }
}
/// Blocks that the limiter looks ahead.
pub const AHEAD: usize = 4;
/// Soft limiter: it sees a peak 64 samples before it comes, so the level moves without a click. It also looks between the samples.
pub struct Limit { q: [[Buf; 2]; AHEAD], need: [f32; AHEAD], i: usize, g: f32, last: [[f32; 3]; 2], top: f32, pub least: f32 }
impl Limit {
    pub fn new(top: f32) -> Limit { Limit { q: [[ZERO; 2]; AHEAD], need: [1.0; AHEAD], i: 0, g: 1.0, last: [[0.0; 3]; 2], top, least: 1.0 } }
    pub fn run(&mut self, x: [Buf; 2], fs: f32) -> [Buf; 2] {
        let mut peak = 1e-9f32; for c in 0..2 { let w = &mut self.last[c]; for y in x[c] { let mid = 0.5625 * (w[1] + w[2]) - 0.0625 * (w[0] + y); peak = peak.max(y.abs()).max(mid.abs()); *w = [w[1], w[2], y]; } }
        // the block that comes out now, and those behind it
        let out = self.q[self.i]; let mut to = 1.0f32.min(self.g + (1.0 - self.g) * (1.0 - fall(0.12, fs / BLOCK as f32))); to = to.min(self.need[self.i]);
        self.q[self.i] = x; self.need[self.i] = (self.top / peak).min(1.0);
        for j in 1..=AHEAD { let n = self.need[(self.i + j) % AHEAD]; let to_n = self.g + (n - self.g) / j as f32; if n < self.g { to = to.min(to_n); } }
        self.i = (self.i + 1) % AHEAD; let (a, d) = (self.g, (to - self.g) / BLOCK as f32); self.g = to; self.least = self.least.min(to); let mut o = out; for c in &mut o { for (n, y) in c.iter_mut().enumerate() { *y *= a + d * (n + 1) as f32; } } o
    }
}
