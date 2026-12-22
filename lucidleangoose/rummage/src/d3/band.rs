//! A band that plays in code: music for practice, for the tests and for the page. Nothing here is a recording. A track has a family (how the
//! patterns are built), its own patterns, timbres, layers and level, and events: drift and jumps of the tempo, stops, fills, missing beats, quiet and loud parts.
//! The truth (`beat`, `drive`, `on`) goes only to the training judge and to the tests, never to the dancer. Record: docs/people-body/dance.md
use crate::sim::Rng;
/// Families 0 to 7 are for practice. Families 8 to 12 are for the final test only; practice and tuning never use them. 20: noise with no beat.
pub const PRACTISED: [u8; 8] = [0, 1, 2, 3, 4, 5, 6, 7]; pub const UNHEARD: [u8; 5] = [8, 9, 10, 11, 12]; pub const NOISE: u8 = 20;
pub const NAMES: [&str; 13] = ["house", "rock", "hip-hop", "dembow", "arpeggio", "breaks", "funk", "swing", "waltz", "bossa", "drums in six", "bells", "plucked chords"];
#[derive(Clone, Copy, Debug, PartialEq)] enum Kind { Sine, Saw, Square, Tri, Noise, Fm, String }
/// How a voice sounds: wave, pitch (Hz), start of the pitch sweep (times the pitch), sweep time, decay (s), attack (s), low-pass and high-pass (share of the change for each sample), amplitude.
#[derive(Clone, Copy, Debug)] struct Tone { kind: Kind, f: f64, sweep: f64, fall: f64, decay: f64, rise: f64, lp: f64, hp: f64, amp: f64 }
#[derive(Clone, Debug)] struct Voice { t: Tone, ph: f64, ph2: f64, env: f64, up: f64, swp: f64, k_env: f64, k_up: f64, k_swp: f64, lp: f64, hp: f64, buf: Vec<f32>, i: usize }
/// One hit in a bar: time in steps, tone, strength. `layer`: 0 always there; higher layers come in when the music gets fuller.
#[derive(Clone, Copy, Debug)] struct Hit { at: f64, tone: usize, vel: f64, layer: u8 }
#[derive(Clone, Copy, Debug, PartialEq)] pub enum Event { Jump, Stop, Fill, Quiet, Loud, Drop }
#[derive(Clone)] pub struct Band { pub fs: f64, pub family: u8, rng: Rng, tones: Vec<Tone>, bars: Vec<Vec<Hit>>, fill: Vec<Hit>, steps: usize, per: f64, /// swing of the off-steps, 0 to 0.33
    pub swing: f64, human: f64, pub drift: f64, /// chance that a hit is missing
    pub miss: f64, /// chance of an event at each bar
    pub wild: f64, gain: f64, hiss: f64, pub bpm: f64, home: f64, step: i64, due: Vec<(f64, usize, f64)>, voices: Vec<Voice>, root: f64, notes: [f64; 4], bar: usize, filling: bool, hold: f64, slip: f64,
    /// Truth: beats so far (whole numbers are beats), how strong the music is now (0 to 1), and whether it plays.
    pub beat: f64, pub drive: f64, pub on: bool, pub events: Vec<(f64, Event)>, pub time: f64, duck: f64 }
/// Fast sine of a turn (x in turns, 0 to 1). The same on all machines.
#[inline(always)] fn wave(x: f64) -> f64 { let y = 2.0 * x - 1.0; let s = -4.0 * y * (1.0 - y.abs()); s * (0.775 + 0.225 * s.abs()) }
impl Voice {
    fn new(t: Tone, vel: f64, fs: f64, r: &mut Rng) -> Voice { let mut t = t; t.amp *= vel; let buf = if t.kind == Kind::String { (0..((fs / t.f) as usize).max(2)).map(|_| (r.u() * 2.0 - 1.0) as f32).collect() } else { vec![] };
        let k = |s: f64| 1.0 - libm::exp(-1.0 / (s.max(1e-4) * fs)); let bl = |x: f64| if x <= 0.0 { 0.0 } else { 1.0 - libm::exp(-6.2832 * x / fs) }; t.lp = if t.lp <= 0.0 { 1.0 } else { bl(t.lp) }; t.hp = bl(t.hp); Voice { t, ph: 0.0, ph2: 0.0, env: 1.0, up: 0.0, swp: t.sweep - 1.0, k_env: k(t.decay), k_up: k(t.rise), k_swp: k(t.fall), lp: 0.0, hp: 0.0, buf, i: 0 } }
    #[inline] fn go(&mut self, fs: f64, r: &mut Rng) -> f64 { let t = &self.t; self.env -= self.env * self.k_env; self.up += (1.0 - self.up) * self.k_up; self.swp -= self.swp * self.k_swp; let f = t.f * (1.0 + self.swp) / fs; self.ph += f; if self.ph >= 1.0 { self.ph -= libm::floor(self.ph); }
        let x = match t.kind { Kind::Sine => wave(self.ph), Kind::Saw => 2.0 * self.ph - 1.0, Kind::Square => if self.ph < 0.5 { 0.7 } else { -0.7 }, Kind::Tri => 4.0 * (self.ph - 0.5).abs() - 1.0, Kind::Noise => (r.next() >> 40) as f64 / 8388608.0 - 1.0,
            Kind::Fm => { self.ph2 += 1.41 * f; self.ph2 -= libm::floor(self.ph2); let p = self.ph + 0.35 * self.env * wave(self.ph2); wave(p - libm::floor(p)) }
            Kind::String => { let n = self.buf.len(); let j = (self.i + 1) % n; let y = self.buf[self.i]; self.buf[self.i] = 0.498 * (y + self.buf[j]); self.i = j; y as f64 } };
        self.lp += (x - self.lp) * t.lp; let y = self.lp; self.hp += (y - self.hp) * t.hp; (y - if t.hp > 0.0 { self.hp } else { 0.0 }) * self.env * self.up * t.amp } }
fn tone(kind: Kind, f: f64, decay: f64, amp: f64) -> Tone { Tone { kind, f, sweep: 1.0, fall: 0.03, decay, rise: 0.002, lp: 0.0, hp: 0.0, amp } }
const KICK: usize = 0; const SNARE: usize = 1; const HAT: usize = 2; const OPEN: usize = 3; const BASS: usize = 4; const CHORD: usize = 8; const LEAD: usize = 12; const TOM: usize = 16; const RIM: usize = 18; const NTONE: usize = 19; // four pitches each for bass, chord and lead, two toms
impl Band {
    pub fn new(fs: f64, family: u8, seed: u64) -> Band {
        let mut r = Rng(seed ^ 0xBA2D); for _ in 0..3 { r.next(); } let bpm = match family { 2 | 12 => r.range(70.0, 105.0), 7 => r.range(90.0, 160.0), 0 => r.range(105.0, 140.0), 10 => r.range(75.0, 130.0), _ => r.range(75.0, 155.0) };
        let swing = match family { 2 | 6 => r.range(0.0, 0.25), 7 => r.range(0.2, 0.33), 1 | 4 | 5 => if r.u() < 0.3 { r.range(0.1, 0.33) } else { 0.0 }, _ => 0.0 };
        let mut b = Band { fs, family, tones: vec![], bars: vec![], fill: vec![], steps: 16, per: 4.0, swing, human: r.range(0.0, 0.008), drift: if r.u() < 0.4 { r.range(0.002, 0.02) } else { 0.0 }, miss: if r.u() < 0.4 { r.range(0.02, 0.12) } else { 0.0 }, wild: 0.15, gain: libm::pow(10.0, r.range(-1.6, -0.2)), hiss: libm::pow(10.0, r.range(-4.5, -2.3)), bpm, home: bpm, step: 0, due: vec![], voices: vec![], root: r.range(38.0, 62.0), notes: [1.0; 4], bar: 0, filling: false, hold: 0.0, slip: 0.0, beat: 0.0, drive: 0.8, on: family != NOISE, events: vec![], time: 0.0, duck: 1.0, rng: r };
        b.timbre(); b.write(); if family == NOISE { b.drive = 0.0; } b }
    /// New sounds for all voices.
    fn timbre(&mut self) { let r = &mut self.rng; let f = self.family; let soft = f >= 8; let pick = |r: &mut Rng, k: &[Kind]| k[(r.u() * k.len() as f64) as usize % k.len()];
        let scale = if r.u() < 0.5 { [1.0, 1.1892, 1.3348, 1.4983] } else { [1.0, 1.2599, 1.4983, 1.6818] }; self.notes = scale; let mut t = vec![];
        t.push(Tone { sweep: r.range(2.0, 5.0), fall: r.range(0.015, 0.05), decay: r.range(0.06, 0.25), hp: 0.0, ..tone(Kind::Sine, r.range(42.0, 65.0), 0.1, 1.0) });
        t.push(Tone { hp: r.range(700.0, 1800.0), lp: r.range(4000.0, 7500.0), decay: r.range(0.04, 0.14), ..tone(Kind::Noise, 100.0, 0.1, r.range(0.35, 0.7)) });
        t.push(Tone { hp: 5500.0, decay: r.range(0.012, 0.04), ..tone(Kind::Noise, 100.0, 0.02, r.range(0.12, 0.35)) }); t.push(Tone { hp: 5000.0, decay: r.range(0.09, 0.25), ..tone(Kind::Noise, 100.0, 0.02, r.range(0.1, 0.28)) });
        let k = if soft { pick(r, &[Kind::String, Kind::Fm, Kind::Tri]) } else { pick(r, &[Kind::Saw, Kind::Square, Kind::Sine, Kind::Tri]) }; let (d, lp, a) = (r.range(0.10, 0.35), r.range(250.0, 900.0), r.range(0.3, 0.6)); for n in scale { t.push(Tone { lp, ..tone(k, self.root * n, d, a) }); }
        let k = if soft { pick(r, &[Kind::String, Kind::Fm, Kind::Square]) } else { pick(r, &[Kind::Saw, Kind::Square, Kind::Tri]) }; let (d, lp, a, up) = (r.range(0.12, 0.8), r.range(900.0, 4000.0), r.range(0.12, 0.3), if r.u() < 0.3 { 0.03 } else { 0.003 }); for n in scale { t.push(Tone { lp, rise: up, ..tone(k, 4.0 * self.root * n, d, a) }); }
        let k = if soft { pick(r, &[Kind::String, Kind::Fm]) } else { pick(r, &[Kind::Saw, Kind::Square, Kind::Sine]) }; let (d, lp, a) = (r.range(0.06, 0.3), r.range(1500.0, 6000.0), r.range(0.12, 0.35)); for n in scale { t.push(Tone { lp, ..tone(k, 8.0 * self.root * n, d, a) }); }
        let p = r.range(80.0, 120.0); for m in [1.0, 1.6] { t.push(Tone { sweep: 1.6, decay: r.range(0.08, 0.22), ..tone(Kind::Sine, p * m, 0.1, 0.7) }); } t.push(Tone { hp: 800.0, ..tone(Kind::Tri, r.range(700.0, 1500.0), 0.02, 0.5) }); debug_assert_eq!(t.len(), NTONE); self.tones = t; }
    /// Write the patterns of two different bars and one fill.
    pub fn write(&mut self) { let f = self.family; self.per = if f == 10 || (f == 11 && self.rng.u() < 0.4) { 3.0 } else { 4.0 }; self.steps = if f == 8 { 12 } else if self.per == 3.0 { 12 } else { 16 }; let n = self.steps; self.bars.clear(); let lead: Vec<usize> = (0..8).map(|_| (self.rng.u() * 4.0) as usize).collect(); let dens = self.rng.range(0.25, 0.8);
        for _ in 0..2 { let mut v: Vec<Hit> = vec![]; let r = &mut self.rng; let mut h = |at: usize, tone: usize, vel: f64, layer: u8| v.push(Hit { at: at as f64, tone, vel, layer }); let maybe = |r: &mut Rng, p: f64| r.u() < p; let note = |r: &mut Rng| (r.u() * 4.0) as usize % 4;
            match f {
                0 => { for i in (0..16).step_by(4) { h(i, KICK, 1.0, 0); h(i + 2, OPEN, 0.9, 1); if maybe(r, 0.7) { h(i + 2, BASS + note(r), 0.8, 1); } } h(4, SNARE, 0.7, 2); h(12, SNARE, 0.7, 2); for i in 0..16 { if maybe(r, dens) { h(i, HAT, 0.5, 2); } } for i in [3, 6, 11, 14] { if maybe(r, 0.5) { h(i, CHORD + note(r), 0.8, 2); } } }
                1 => { h(0, KICK, 1.0, 0); h(8, KICK, 1.0, 0); for i in [6, 7, 10, 14] { if maybe(r, 0.35) { h(i, KICK, 0.8, 1); } } h(4, SNARE, 1.0, 0); h(12, SNARE, 1.0, 0); for i in (0..16).step_by(2) { h(i, HAT, if i % 4 == 0 { 0.9 } else { 0.6 }, 1); h(i, BASS + if i < 8 { 0 } else { 2 }, 0.8, 1); } h(0, CHORD, 1.0, 2); h(8, CHORD + 2, 1.0, 2); if maybe(r, 0.6) { h(6, CHORD + 1, 0.8, 2); } }
                2 => { h(0, KICK, 1.0, 0); for i in [3, 6, 7, 10, 11] { if maybe(r, 0.4) { h(i, KICK, 0.9, 0); } } h(4, SNARE, 1.0, 0); h(12, SNARE, 1.0, 0); for i in 0..16 { if i % 2 == 0 || maybe(r, dens * 0.6) { h(i, HAT, 0.6, 1); } } h(0, BASS, 1.0, 1); for i in [5, 8, 10, 14] { if maybe(r, 0.5) { h(i, BASS + note(r), 0.8, 1); } } h(0, CHORD + note(r), 0.7, 2); if maybe(r, 0.5) { h(7, CHORD + note(r), 0.6, 2); } }
                3 => { for i in (0..16).step_by(4) { h(i, KICK, 1.0, 0); } for i in [3, 6, 11, 14] { h(i, SNARE, 0.85, 0); } for i in (0..16).step_by(2) { h(i, HAT, 0.4, 2); } h(0, BASS, 0.9, 1); h(6, BASS + note(r), 0.8, 1); h(11, BASS + note(r), 0.8, 1); for i in [2, 6, 10, 14] { if maybe(r, 0.6) { h(i, CHORD + note(r), 0.7, 2); } } }
                4 => { for i in 0..16 { if i % 4 == 0 { h(i, LEAD + lead[i / 2 % 8], 1.0, 0); } else if maybe(r, 0.4 + 0.6 * dens) { h(i, LEAD + lead[i % 8], 0.55, 0); } } for i in (0..16).step_by(4) { h(i, BASS + if i < 8 { 0 } else { 3 }, 1.0, 0); } h(0, CHORD, 0.6, 2); h(8, CHORD + 2, 0.6, 2); for i in (2..16).step_by(4) { h(i, HAT, 0.6, 2); } }
                5 => { h(0, KICK, 1.0, 0); h(4, SNARE, 1.0, 0); h(12, SNARE, 1.0, 0); for i in [2, 7, 9, 10, 11, 15] { if maybe(r, 0.4) { h(i, KICK, 0.9, 0); } } for i in [3, 6, 7, 9, 14, 15] { if maybe(r, 0.3) { h(i, SNARE, 0.4, 1); } } for i in 0..16 { if i % 2 == 0 || maybe(r, 0.3) { h(i, HAT, 0.7, 1); } } for i in [0, 6, 8, 11] { if maybe(r, 0.7) { h(i, BASS + note(r), 0.9, 1); } } h(0, CHORD + note(r), 0.7, 2); }
                6 => { h(0, KICK, 1.0, 0); for i in [3, 7, 8, 10, 13] { if maybe(r, 0.4) { h(i, KICK, 0.8, 0); } } h(4, SNARE, 0.9, 0); h(12, SNARE, 0.9, 0); for i in 0..16 { h(i, HAT, if i % 4 == 0 { 0.8 } else { 0.45 }, 1); } h(0, BASS, 1.0, 0); for i in [2, 3, 6, 7, 10, 11, 14, 15] { if maybe(r, dens) { h(i, BASS + note(r), 0.7, 0); } } for i in [2, 6, 10, 14, 5, 13] { if maybe(r, 0.4) { h(i, CHORD + note(r), 0.7, 2); } } }
                7 => { for i in (0..16).step_by(4) { h(i, BASS + note(r), 1.0, 0); h(i, OPEN, 0.8, 0); } for i in [6, 14] { h(i, OPEN, 0.6, 0); } h(4, HAT, 0.9, 1); h(12, HAT, 0.9, 1); for i in (0..16).step_by(4) { h(i, KICK, 0.35, 1); } for i in [2, 6, 8, 10, 14] { if maybe(r, 0.4) { h(i, CHORD + note(r), 0.8, 2); } } for i in 0..8 { if maybe(r, dens) { h(2 * i, LEAD + note(r), 0.7, 2); } } }
                8 => { h(0, BASS, 1.0, 0); h(0, KICK, 0.6, 1); for i in [4, 8] { h(i, CHORD + note(r), 0.8, 0); h(i, CHORD + 2, 0.7, 0); h(i, RIM, 0.3, 1); } for i in [0, 2, 4, 6, 8, 10] { if maybe(r, 0.6) { h(i, LEAD + note(r), 0.7, 2); } } }
                9 => { let clave = [0, 3, 6, 10, 13]; for i in clave { h(i, RIM, 0.9, 0); } for i in 0..16 { h(i, HAT, if i % 4 == 0 { 0.6 } else { 0.4 }, 1); } h(0, KICK, 0.8, 0); h(3, KICK, 0.5, 0); h(8, KICK, 0.8, 0); h(11, KICK, 0.5, 0); h(0, BASS, 0.9, 1); h(8, BASS + 2, 0.9, 1); for i in [0, 4, 6, 9, 12, 14] { if maybe(r, 0.6) { h(i, CHORD + note(r), 0.8, 1); } } }
                10 => { for i in (0..12).step_by(3) { h(i, TOM, 1.0, 0); } for i in 0..12 { if i % 3 != 0 && maybe(r, dens) { h(i, TOM + 1, 0.6, 0); } if maybe(r, 0.3) { h(i, RIM, 0.4, 2); } } h(0, KICK, 1.0, 1); h(6, KICK, 0.9, 1); }
                11 => { let p = self.per as usize; for i in (0..n).step_by(p) { h(i, CHORD + note(r), 1.0, 0); } for i in 0..n { if i % p != 0 && maybe(r, 0.4 + 0.5 * dens) { h(i, LEAD + lead[i % 8], 0.6, 0); } } h(0, BASS, 0.9, 1); h(n / 2, BASS + 3, 0.7, 1); }
                12 => { for i in (0..16).step_by(4) { let c = if i < 8 { 0 } else { 2 }; h(i, CHORD + c, 0.9, 0); h(i, CHORD + (c + 1) % 4, 0.7, 0); h(i, LEAD + note(r), 0.6, 1); } h(0, BASS, 1.0, 0); h(8, BASS + 2, 0.9, 0); for i in [2, 6, 7, 10, 14] { if maybe(r, 0.4) { h(i, LEAD + note(r), 0.6, 1); } } }
                _ => {} }
            self.bars.push(v); }
        let r = &mut self.rng; self.fill = (0..n).filter_map(|i| if i % self.per as usize == 0 || r.u() < 0.6 { Some(Hit { at: i as f64, tone: [SNARE, TOM, TOM + 1, KICK][(r.u() * 4.0) as usize % 4], vel: 0.6 + 0.4 * i as f64 / n as f64, layer: 0 }) } else { None }).collect(); }
    pub fn tempo(&mut self, bpm: f64) { self.home = bpm.clamp(50.0, 200.0); self.bpm = self.home; }
    pub fn level(&mut self, x: f64) { self.gain = x; }
    pub fn quiet_room(&mut self) { self.hiss = 0.0; }
    pub fn event(&mut self, e: Event) { let r = &mut self.rng; self.events.push((self.time, e)); match e {
        Event::Jump => { let mut k = r.range(0.78, 1.28); if (k - 1.0f64).abs() < 0.08 { k = if k < 1.0 { 0.88 } else { 1.13 }; } let mut b = self.home * k; if !(70.0..=160.0).contains(&b) { b = self.home / k; } self.home = b.clamp(70.0, 160.0); self.bpm = self.home; }
        Event::Stop => { self.on = false; self.hold = r.range(1.5, 4.0); self.due.clear(); }
        Event::Fill => self.filling = true, Event::Quiet => self.drive = r.range(0.3, 0.45), Event::Loud => self.drive = r.range(0.85, 1.0), Event::Drop => { self.drive = 0.4; } } }
    /// No music, only the hits that the caller asks for.
    pub fn pause(&mut self) { self.on = false; self.hold = 1e9; }
    /// A single hit now, for the drum pad of the page and for noise. n: 0 kick, 1 snare, 2 hat, 3 tom.
    pub fn hit(&mut self, n: usize, vel: f64) { let t = self.tones[[KICK, SNARE, OPEN, TOM][n % 4]]; let v = Voice::new(t, vel, self.fs, &mut self.rng); self.voices.push(v); }
    fn bar_line(&mut self) { self.bar += 1; self.filling = false; let r = &mut self.rng; if r.u() < self.wild { let u = r.u(); let e = if u < 0.22 { Event::Jump } else if u < 0.40 { Event::Stop } else if u < 0.60 { Event::Fill } else if u < 0.80 { Event::Quiet } else { Event::Loud }; self.event(e); } else if self.bar % 8 == 7 && r.u() < 0.5 { self.filling = true; self.events.push((self.time, Event::Fill)); } }
    fn plan(&mut self) { let s = self.step.rem_euclid(self.steps as i64) as usize; if s == 0 && self.step > 0 { self.bar_line(); if !self.on { return; } } let r = &mut self.rng; let pat = if self.filling { &self.fill } else { &self.bars[self.bar % 4 / 3] }; let full = if self.drive > 0.7 { 2 } else if self.drive > 0.5 { 1 } else { 0 }; let sw = if s % 2 == 1 { self.swing / self.per } else { 0.0 }; let even8 = if self.family == 7 && s % 4 == 2 { self.swing * 2.0 / self.per } else { 0.0 };
        let at = self.step as f64 / self.per + if self.family == 7 { even8 } else { sw }; for h in pat { if h.at as usize != s || h.layer > full && !self.filling { continue; } if self.miss > 0.0 && r.u() < self.miss { continue; } let j = self.human * r.normal() * self.bpm / 60.0; self.due.push((at + j.max(-0.02), h.tone, h.vel * (0.45 + 0.55 * self.drive) * r.range(0.85, 1.05))); } }
    /// The next sample.
    pub fn next(&mut self) -> f32 {
        self.time += 1.0 / self.fs; if self.family == NOISE { if self.rng.u() < 3.0 / self.fs { let i = (self.rng.u() * NTONE as f64) as usize % NTONE; let v = self.rng.range(0.2, 1.0); let mut t = self.tones[i]; t.rise = if self.rng.u() < 0.5 { 0.1 } else { 0.002 }; t.decay *= self.rng.range(0.5, 4.0); self.voices.push(Voice::new(t, v, self.fs, &mut self.rng)); } }
        else if self.on { self.slip += (self.rng.u() - 0.5) * self.drift * 0.35 - self.slip * 0.5 / self.fs; self.bpm = self.home * (1.0 + (self.slip * 0.4).clamp(-0.12, 0.12)); self.beat += self.bpm / 60.0 / self.fs; while self.on && self.step as f64 / self.per <= self.beat + 0.03 { self.plan(); if self.on { self.step += 1; } }
            let mut i = 0; while i < self.due.len() { if self.due[i].0 <= self.beat { let (_, t, v) = self.due.swap_remove(i); let v = Voice::new(self.tones[t], v, self.fs, &mut self.rng); self.voices.push(v); } else { i += 1; } } }
        else { self.hold -= 1.0 / self.fs; if self.hold <= 0.0 { self.on = true; self.beat = libm::ceil(self.beat); let bars = (self.steps as f64 / self.per) as i64; let b = (self.beat as i64 + bars - 1).div_euclid(bars) * bars; self.beat = b as f64; self.step = b * self.per as i64; if self.bar < 1 { self.bar = 1; } let keep = self.wild; self.wild = 0.0; self.plan(); self.wild = keep; self.step += 1; if self.rng.u() < 0.4 { self.event(Event::Jump); } } }
        let want = if self.on || self.family == NOISE || self.hold > 1e8 { 1.0 } else { 0.0 }; self.duck += (want - self.duck) * 0.002; let fs = self.fs; let mut y = 0.0; let mut i = 0; while i < self.voices.len() { y += self.voices[i].go(fs, &mut self.rng); if self.voices[i].env < 1e-3 { self.voices.swap_remove(i); } else { i += 1; } }
        let h = if self.hiss > 0.0 { self.hiss * ((self.rng.next() >> 40) as f64 / 8388608.0 - 1.0) } else { 0.0 }; let y = y * self.duck * self.gain * 1.2; ((y / (1.0 + y.abs() * 0.6)) + h) as f32
    }
}
