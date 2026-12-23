//! Music for the page: songs composed and played in code while they are heard. A song has a key, two chord progressions with voice leading, a bass line,
//! a short motif that returns in changed forms, a groove from the style book (`book.rs`) and a form of sections. The sounds are in `synth.rs`.
//! Same use as `band.rs` (samples out; `beat`, `bpm`, `on` are the truth for the display and the judge). Record: docs/people-body/dance-music.md
use super::{book::*, synth::*};
use crate::sim::Rng;
/// Parts, for the bus and for `solo`.
pub const DRUMS: usize = 0; pub const LOW: usize = 1; pub const CHORDS: usize = 2; pub const LONG: usize = 3; pub const LEAD: usize = 4; pub const REPLY: usize = 5; pub const RIFF: usize = 6;
const BUS: [usize; 7] = [0, 1, 2, 2, 3, 3, 2];
pub const PARTS: [&str; 7] = ["drums", "bass", "chords", "pad", "lead", "answer", "riff"];
/// Any style: a new one for each song.
pub const ANY: usize = usize::MAX;
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Turn { /** another tempo */ Jump, /** silence for a bar */ Stop, Fill, /** four bars with few parts */ Quiet, /** all parts */ Loud, /** one bar of drums alone, then all */ Drop, /** silence for two beats */ Breath, /** four bars with the backbeat at half speed */ Half, /** two semitones up */ Up }
/// A note of the melody in the eight-bar phrase.
#[derive(Clone, Copy, Debug)] struct Note { at: usize, len: usize, vel: f32, midi: i32, deg: i32, who: usize }
struct Song { style: usize, key: i32, bpm: f64, swing: f64, minor: bool, kit: Kit, groove: [usize; 2], prog: usize, voic: [Vec<[i32; 4]>; 2], bass: [usize; 2], comp: [usize; 2], arp: usize, form: &'static [Sec], tune: [Vec<Note>; 2], patch: [Patch; 7], turn: f64 }
enum What { Hit(Hit, f32, f32, f32), Note(usize, f32, f32, f64, f32), Tempo(f64), Quiet(bool) }
struct Ev { at: f64, what: What }
pub struct Tune {
    fs: f32, rng: Rng, want: usize, song: Song, next: Option<Song>, /** section, bar in the section, bars so far */ s: usize, b: usize, pub bars: usize, from: f64, due: Vec<Ev>, inner: f64, step: f64, glide: f64, home: f64, held: bool,
    voices: Vec<Voice>, drums: Vec<Drum>, sends: Sends, room: Room, echo: Echo, chorus: Chorus, limit: Limit, lp: [[Svf; 2]; 2], clean: [Svf; 2], side: Svf, duck: f32, ducked: f32, bright: [f32; 3], loose: f64, cut: f32, plays: bool, buf: [Buf; 2], n: usize,
    /** level of the output */ pub level: f32, /** only this part (a bit for each) */ pub solo: u32, /** chance of a surprise in each four bars */ pub wild: f64, twist: Option<(Turn, usize)>, asked: Option<Turn>, skip: bool, stay: f64,
    /// Truth: beats so far, beats a minute, strength, and whether it plays.
    pub beat: f64, pub bpm: f64, pub drive: f64, pub on: bool, pub time: f64, pub events: Vec<(f64, Turn)>, /** seconds, name of the section, bar */ pub story: Vec<(f64, String)>,
}
fn chars(p: &str) -> Vec<u8> { p.bytes().filter(|c| *c != b'|').collect() }
fn vel(c: u8) -> f32 { if c.is_ascii_digit() && c > b'0' { (c - b'0') as f32 / 9.0 } else { 0.0 } }
fn pick(r: &mut Rng, n: usize) -> usize { (r.u() * n as f64) as usize % n.max(1) }
/// Pentatonic scales, and the place of a degree in them.
fn scale(minor: bool, d: i32) -> i32 { let s = if minor { [0, 3, 5, 7, 10] } else { [0, 2, 4, 7, 9] }; 12 * d.div_euclid(5) + s[d.rem_euclid(5) as usize] }
/// The nearest tone of the chord.
fn snap(m: i32, key: i32, c: Chord) -> i32 { let mut best = (99, m); for t in c.1.tones().into_iter().chain([0]) { let pc = key + c.0 + t; let d = (m - pc).rem_euclid(12); for x in [m - d, m - d + 12] { let e = (x - m).abs() * 2 + (x < m) as i32; if e < best.0 { best = (e, x); } } } best.1 }
/// The chord at a step of the bar; a progression lasts four bars.
fn chord(p: &[Chord], bar: usize, s: usize, steps: usize) -> usize { let n = p.len(); ((bar % 4) * n + s * n / steps) / 4 }
/// Chord tones close to the chord before: smallest total movement, no thick low notes, inside a comfortable range.
fn voices(p: &[Chord], key: i32) -> Vec<[i32; 4]> {
    let mut last = [57, 61, 64, 69]; let mut out = vec![];
    for pass in 0..2 { out.clear(); for c in p { let t = c.1.tones().map(|x| (key + c.0 + x).rem_euclid(12)); let mut best = (1e9, last);
        for m in 0..16 { let mut v = [0, 1, 2, 3].map(|k| { let low = 54 + (t[k] - 54i32).rem_euclid(12); low + 12 * (m >> k & 1) }); v.sort(); let move_: i32 = v.iter().zip(&last).map(|(a, b)| (a - b).abs()).sum(); let mut e = move_ as f64 + if pass == 0 { 0.0 } else { 0.0 }; for k in 0..3 { let g = v[k + 1] - v[k]; if g < 2 { e += 5.0; } if g < 3 && v[k] < 60 { e += 5.0; } if g > 9 { e += 3.0; } } e += 0.7 * (v[3] - 71).max(0) as f64 + 0.7 * (57 - v[0]).max(0) as f64 + 0.15 * ((v[0] + v[3]) as f64 / 2.0 - 64.0).abs(); if e < best.0 { best = (e, v); } }
        last = best.1; out.push(best.1); } } out }
/// Notes of a rhythm cell: start, length, strength.
fn cell(p: &str) -> Vec<(usize, usize, f32)> { let c = chars(p); (0..c.len()).filter(|i| vel(c[*i]) > 0.0).map(|i| (i, 1 + c[i + 1..].iter().take_while(|x| **x == b'-').count(), vel(c[i]))).collect() }

/// Write the melody of eight bars: motif, answer, motif moved, ending. Many motifs are drawn and a small critic keeps the best.
fn melody(r: &mut Rng, bk: &Book, minor: bool, key: i32, p: &[Chord], kin: Option<&[Note]>) -> Vec<Note> {
    let steps = 4 * bk.per; let base = { let k = 72 + (key - 72i32).rem_euclid(12); if k > 79 { k - 12 } else { k } };
    let sound = |d: i32, at: usize, len: usize| { let m = base + scale(minor, d); let strong = at % (2 * bk.per) == 0 || len * 2 > bk.per * 2; let c = p[chord(p, at / steps, at % steps, steps)]; if strong { snap(m, key, c) } else { m } };
    let mut best = (-1e9, vec![], vec![]);
    for _ in 0..160 {
        let ca = cell(bk.cells[pick(r, bk.cells.len())]); let cb = cell(bk.cells[pick(r, bk.cells.len())]); let mut d = pick(r, 5) as i32; let arch = r.u() * 2.0 - 1.0;
        let line = |cells: &Vec<(usize, usize, f32)>, d: &mut i32, off: usize, who: usize, arch: f64, r: &mut Rng| { let n = cells.len(); cells.iter().enumerate().map(|(i, (at, len, v))| { if i > 0 { let up = if (i as f64) < 0.55 * n as f64 { 0.5 + 0.3 * arch } else { 0.45 - 0.25 * arch }; let size = { let u = r.u(); if u < 0.17 { 0 } else if u < 0.75 { 1 } else { 2 } }; *d += if r.u() < up { size } else { -size }; if *d > 6 { *d -= 2; } if *d < -2 { *d += 2; } } Note { at: off + at, len: *len, vel: *v, midi: sound(*d, off + at, *len), deg: *d, who } }).collect::<Vec<Note>>() };
        let mut a = line(&ca, &mut d, 0, LEAD, arch, r);
        // The second melody of a song keeps the rhythm of the first.
        if let Some(k) = kin { a = k.iter().filter(|n| n.at < 2 * steps).map(|n| { let d = 2 - n.deg + pick(r, 3) as i32; Note { deg: d, midi: sound(d, n.at, n.len), ..*n } }).collect(); }
        else if r.u() < 0.6 { // a hook of one bar, twice; the second time it ends in another way
            let mut v: Vec<Note> = a.iter().filter(|n| n.at < steps).copied().collect(); let n = v.len(); if let Some(x) = v.last_mut() { x.len = x.len.min(steps - x.at); } let turn = [1, 2, -1, -2][pick(r, 4)]; for i in 0..n { let x = v[i]; let d = x.deg + if i + 2 > n { turn } else { 0 }; let at = x.at + steps; v.push(Note { at, deg: d, midi: sound(d, at, x.len), ..x }); } if n > 2 { a = v; } }
        d = a.last().map_or(2, |n| n.deg) - 1; let b = line(&cb, &mut d, 2 * steps, REPLY, -0.6, r);
        // critic
        let mut e = 0.0; for w in [&a, &b] { for x in w.windows(2) { let j = (x[1].midi - x[0].midi).abs(); e -= if j > 9 { 4.0 } else if j > 5 { 1.0 } else if j == 0 { 0.6 } else { -0.4 }; } for x in w.windows(3) { let (i, j) = (x[1].midi - x[0].midi, x[2].midi - x[1].midi); if i.abs() > 4 && i * j > 0 { e -= 1.5; } if i == 0 && j == 0 { e -= 1.5; } }
            let (lo, hi) = (w.iter().map(|n| n.midi).min().unwrap(), w.iter().map(|n| n.midi).max().unwrap()); let span = hi - lo; e -= if span < 5 { 4.0 } else if span > 14 { 3.0 } else { 0.0 }; if w.iter().filter(|n| n.midi == hi).count() == 1 { e += 1.5; } }
        let kinds = { let mut v: Vec<i32> = a.iter().map(|n| n.midi).collect(); v.sort(); v.dedup(); v.len() }; e += if (3..=5).contains(&kinds) { 2.0 } else { -1.0 }; e -= 0.4 * (a.len() as f64 - 7.0).abs();
        let end = b.last().unwrap(); if snap(end.midi, key, p[chord(p, 3, steps - 1, steps)]) == end.midi { e += 1.0; } if end.midi < b[0].midi { e += 0.7; }
        if e > best.0 { best = (e, a, b); }
    }
    let (_, a, b) = best; let mut v = a.clone(); v.extend(&b); let up = if r.u() < 0.5 { 1 } else { -1 }; let n = a.len();
    // The motif again, its second half moved by one step of the scale.
    for (i, x) in a.iter().enumerate() { let d = x.deg + if i * 2 >= n { up } else { 0 }; let at = x.at + 4 * steps; v.push(Note { at, deg: d, midi: sound(d, at, x.len), ..*x }); }
    // The ending: the rhythm of the answer, down to a long tonic or fifth.
    let goal = if minor || r.u() < 0.6 { 0 } else { 3 }; let m = b.len(); for (i, x) in b.iter().enumerate() { let at = x.at + 4 * steps; if i + 1 == m { let k = base + scale(minor, goal); v.push(Note { at, len: x.len.max(bk.per * 2).min(8 * steps - at), deg: goal, midi: snap(k, key, p[chord(p, 7, steps - 1, steps)]), ..*x }); } else { let d = x.deg + ((goal - x.deg) as f64 * i as f64 / m as f64) as i32; v.push(Note { at, deg: d, midi: sound(d, at, x.len), ..*x }); } }
    v }

impl Song {
    fn write(r: &mut Rng, style: usize, near: Option<(i32, bool)>) -> Song {
        let bk = STYLES[style]; let prog = pick(r, bk.progs.len()); let p = &bk.progs[prog];
        // The next song starts in a key that shares most notes with this one.
        let key = match near { None => pick(r, 12) as i32, Some((k, m)) => { let k = k + [0, 5, 7][pick(r, 3)]; if m && !p.minor { k + 3 } else if !m && p.minor { k + 9 } else { k } } }.rem_euclid(12);
        let one = |r: &mut Rng, v: &[Patch]| v[pick(r, v.len())]; let two = |r: &mut Rng, n: usize| { let a = pick(r, n); [a, if n > 1 { (a + 1 + pick(r, n - 1)) % n } else { a }] };
        let first = melody(r, bk, p.minor, key, p.a, None); let second = melody(r, bk, p.minor, key, p.b, Some(&first));
        let patch = [PLAIN, one(r, bk.basses), one(r, bk.comps), one(r, bk.pads), one(r, bk.leads), one(r, bk.answers), one(r, bk.arps)];
        // The kick is in tune: tonic or fifth, near 49 Hz.
        let mut kit = bk.kits[pick(r, bk.kits.len())]; let low = (28..=35).filter(|m| [0, 7].contains(&(m - key).rem_euclid(12))).min_by_key(|m| (m - 31i32).abs()); if let Some(m) = low { kit.kick[0] = hertz(m as f32); }
        Song { style, key, bpm: libm::round(r.range(bk.bpm[0], bk.bpm[1])), swing: r.range(bk.swing[0], bk.swing[1]), minor: p.minor, kit, groove: two(r, bk.grooves.len()), prog, voic: [voices(p.a, key), voices(p.b, key)], bass: two(r, bk.bass.len()), comp: two(r, bk.comp.len()), arp: pick(r, bk.arp.len()), form: bk.forms[pick(r, bk.forms.len())], tune: [first, second], patch, turn: r.u() }
    }
    fn book(&self) -> &'static Book { STYLES[self.style] }
    fn chords(&self, b: bool) -> &'static [Chord] { let p = &self.book().progs[self.prog]; if b { p.b } else { p.a } }
}
impl Tune {
    /// `style`: a number of `STYLES`, or `ANY`. The same seed gives the same music on all machines.
    pub fn new(fs: f64, style: usize, seed: u64) -> Tune {
        let mut rng = Rng(seed ^ 0x7E4E); for _ in 0..3 { rng.next(); } let f = fs as f32; let st = if style == ANY { pick(&mut rng, STYLES.len()) } else { style % STYLES.len() }; let song = Song::write(&mut rng, st, None); let bpm = song.bpm; let flat = Svf::at(18000.0, 0.7, f);
        Tune { fs: f, rng, want: style, song, next: None, s: 0, b: 0, bars: 0, from: 0.0, due: vec![], inner: -0.12, step: 0.0, glide: 0.0, home: bpm, held: false, voices: vec![], drums: vec![], sends: Sends { bus: [[ZERO; 2]; 4], rev: ZERO, dly: ZERO, cho: ZERO }, room: Room::new(f, 1.15), echo: Echo::new(f), chorus: Chorus::new(f), limit: Limit::new(0.82), lp: [[flat; 2]; 2], clean: [Svf::at(27.0, 0.7, f); 2], side: Svf::at(140.0, 0.7, f), duck: 9.0, ducked: 1.0, bright: [1.0, 1.0, 0.0], loose: 0.0, cut: 1.0, plays: true, buf: [ZERO; 2], n: BLOCK, level: 1.0, solo: !0, wild: 0.0, twist: None, asked: None, skip: false, stay: -1.0, beat: 0.0, bpm, drive: 0.8, on: true, time: 0.0, events: vec![], story: vec![] }
    }
    pub fn style(&self) -> usize { self.song.style }
    pub fn key(&self) -> (i32, bool) { (self.song.key, self.song.minor) }
    pub fn place(&self) -> (Kind, usize, usize) { let s = self.sec(); (s.kind, self.s, self.b) }
    /// The notes on paper: chords, bass, chord rhythm, and the two melodies (lead / answer), one line for each bar.
    pub fn score(&self) -> String { let s = &self.song; let bk = s.book(); let steps = 4 * bk.per; let name = |m: i32| format!("{}{}", ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"][m.rem_euclid(12) as usize], m / 12 - 1); let mut o = format!("{} in {} {}, {} BPM, swing {:.2}\n", bk.name, name(s.key + 60), if s.minor { "minor" } else { "major" }, s.bpm, s.swing);
        for (w, b) in [("A", false), ("B", true)] { o += &format!("{w} chords:"); for (c, v) in s.chords(b).iter().zip(&s.voic[b as usize]) { o += &format!(" {}{:?} [{}]", name(s.key + c.0 + 60).trim_end_matches(char::is_numeric), c.1, v.map(name).join(" ")); } o += &format!("\n  comp {}\n  bass {}\n", bk.comp[s.comp[b as usize]], bk.bass[s.bass[b as usize]]); for bar in 0..8 { o += &format!("  bar {}:", bar + 1); for n in s.tune[b as usize].iter().filter(|n| n.at / steps == bar) { o += &format!(" {}{}@{}x{}", if n.who == REPLY { "~" } else { "" }, name(n.midi), n.at % steps, n.len); } o += "\n"; } } o }
    /// Tempo of this song from now on.
    pub fn tempo(&mut self, bpm: f64) { self.home = bpm.clamp(50.0, 200.0); self.bpm = self.home; self.glide = 0.0; self.held = true; }
    pub fn swing(&mut self, x: f64) { self.song.swing = x.clamp(0.0, 0.33); }
    pub fn event(&mut self, e: Turn) { self.asked = Some(e); }
    /// Go over to another song at the next bar. `style` as in `new`.
    pub fn go(&mut self, style: usize) { self.want = style; self.next = None; self.skip = true; }
    fn sec(&self) -> Sec { self.song.form[self.s.min(self.song.form.len() - 1)] }
    fn hit(&mut self, at: f64, lane: usize, h: Hit, v: f32, x: f32, pan: f32) { if v <= 0.0 { return; } let j = self.loose + 0.0012 * self.rng.normal(); let at = at + (self.song.book().lag[lane] * 1e-3 + j) * self.bpm / 60.0; let v = v * (1.0 + 0.05 * self.rng.normal() as f32); self.due.push(Ev { at, what: What::Hit(h, v, x, pan) }); }
    fn note(&mut self, at: f64, lane: usize, part: usize, midi: i32, v: f32, beats: f64, pan: f32) { let j = self.loose + 0.0015 * self.rng.normal(); let at = at + (self.song.book().lag[lane] * 1e-3 + j) * self.bpm / 60.0; let v = v * (1.0 + 0.04 * self.rng.normal() as f32); self.due.push(Ev { at, what: What::Note(part, midi as f32, v, beats, pan) }); }
    fn compose(&mut self) -> Song { let style = if self.want == ANY { let n = STYLES.len(); if n > 1 { (self.song.style + 1 + pick(&mut self.rng, n - 1)) % n } else { 0 } } else { self.want % STYLES.len() }; Song::write(&mut self.rng, style, Some((self.song.key, self.song.minor))) }
    /// Write all events of the next bar.
    fn plan(&mut self) {
        let mut pickup = false; let t0 = self.from;
        if self.skip || self.s >= self.song.form.len() { // the next song starts here
            let new = match self.next.take() { Some(s) => s, None => self.compose() }; let to = if self.held && !self.skip { new.bpm } else { new.bpm }; self.song = new; self.s = 0; self.b = 0; self.skip = false; self.held = false; self.home = to; self.twist = None; self.due.push(Ev { at: t0, what: What::Tempo(to) }); pickup = true; }
        let bk = self.song.book(); let steps = 4 * bk.per; let per = bk.per as f64; let sec = self.sec(); let (b, last) = (self.b, self.b + 1 == sec.bars); let song_end = self.s + 1 == self.song.form.len(); let first = b == 0;
        if first { self.story.push((self.time, format!("{} {:?} {} bars{}", bk.name, sec.kind, sec.bars, if sec.b { ", second chords" } else { "" }))); }
        if song_end && b == 0 && self.next.is_none() { self.next = Some(self.compose()); }
        // The tempo of the next song comes slowly, when it is near.
        if song_end && b + 4 >= sec.bars { let to = self.next.as_ref().unwrap().bpm; let r = to / self.home; if (0.86..1.17).contains(&r) { let left = (sec.bars - b) as f64; self.due.push(Ev { at: t0, what: What::Tempo(-(self.bpm + (to - self.bpm) / left)) }); } }
        // Surprises: asked by a button, or by chance at the start of four bars.
        if let Some((_, n)) = &mut self.twist { if *n <= 1 { self.twist = None; } else { *n -= 1; } }
        let mut turn = self.asked.take(); if turn.is_none() && self.twist.is_none() && self.bars > 7 && self.bars % 4 == 0 && !song_end && !matches!(sec.kind, Break | Build) && self.rng.u() < self.wild { turn = Some([Turn::Breath, Turn::Stop, Turn::Quiet, Turn::Drop, Turn::Half, Turn::Jump, Turn::Up, Turn::Breath][pick(&mut self.rng, 8)]); }
        if let Some(e) = turn { self.events.push((self.time, e)); match e {
            Turn::Jump => { let mut k = self.rng.range(0.84, 1.18); if (k - 1.0f64).abs() < 0.06 { k = if k < 1.0 { 0.91 } else { 1.1 }; } let to = (self.home * k).clamp(self.song.bpm * 0.84, self.song.bpm * 1.18); self.home = to; self.due.push(Ev { at: t0, what: What::Tempo(to) }); self.twist = Some((e, 1)); }
            Turn::Quiet | Turn::Half | Turn::Loud => self.twist = Some((e, 4)), Turn::Drop => self.twist = Some((e, 1)), Turn::Up => { self.song.key += 2; let p = &bk.progs[self.song.prog]; self.song.voic = [voices(p.a, self.song.key), voices(p.b, self.song.key)]; for t in &mut self.song.tune { for n in t.iter_mut() { n.midi += 2; } } } _ => self.twist = Some((e, 1)) } }
        let tw = self.twist.map(|t| t.0); let mut lay = sec.lay; let mut mel = sec.mel;
        match tw { Some(Turn::Quiet) => { lay &= KICK | HATS | BASS | ARP; mel = No; } Some(Turn::Loud) => lay |= G | BASS | COMP | PERC | TOP, Some(Turn::Drop) => { lay = KICK | BACK | HATS | PERC; mel = No; } _ => {} }
        self.drive = (lay.count_ones() as f64 / 8.0 + if lay & KICK != 0 { 0.2 } else { 0.0 } + if mel != No { 0.1 } else { 0.0 }).min(1.0);
        let u0 = b as f32 / sec.bars as f32; let u1 = (b + 1) as f32 / sec.bars as f32; let l = |u: f32| sec.lp[0] + (sec.lp[1] - sec.lp[0]) * u; self.bright = [l(u0), l(u1), 0.0];
        // Silence: from the second beat for a bar, or for the last two beats.
        let hush = match tw { Some(Turn::Stop) => Some((1.0, 4.0)), Some(Turn::Breath) => Some((2.0, 4.0)), _ if sec.kind == Build && last => Some((if self.song.turn < 0.5 { 3.0 } else { 2.0 }, 4.0)), _ => None };
        let sw = self.song.swing; let when = move |s: usize| { t0 + (s as f64 + if per as usize % 2 == 0 && s % 2 == 1 { sw } else { 0.0 }) / per };
        let mark = self.due.len(); let bar2 = b % 8; let end8 = last || bar2 == 7; let end4 = b % 4 == 3;
        // ---- drums
        let g = &bk.grooves[self.song.groove[(matches!(sec.kind, Bridge | Lift) || b >= 8) as usize]]; let at = |p: &str, s: usize| { let c = chars(p); let k = c.len() / steps; c[(b % k.max(1)) * steps + s] };
        let loud = match sec.kind { Intro | Outro => 0.9, Drop => 1.05, _ => 1.0 }; let fill = if tw == Some(Turn::Fill) || pickup && false { 1 + pick(&mut self.rng, 4) } else if end8 && lay & BACK != 0 && sec.kind != Build { 1 + pick(&mut self.rng, 5) } else if end4 && lay & BACK != 0 && self.rng.u() < 0.55 { 6 } else { 0 };
        let clear = match fill { 1 | 5 => steps - bk.per, 2 | 3 | 4 => steps - 2 * bk.per, _ => steps }; let half = tw == Some(Turn::Half);
        for s in 0..steps {
            let t = when(s); let beat = s % bk.per == 0;
            if lay & KICK != 0 && s < clear.max(if fill == 1 { 0 } else { steps * (fill != 5 && fill != 3) as usize }) { let mut v = vel(at(g.kick, s)); if sec.kind == Build && b + 2 >= sec.bars && !beat { v = 0.0; } if half && s % (2 * steps / 4) != 0 { v *= (s == 3 * steps / 8) as u8 as f32 * 0.8; } self.hit(t, 0, Hit::Kick, v * loud, 1.0, 0.0); }
            if lay & BACK != 0 && sec.kind != Build && s < clear { let (mut c, mut n) = (vel(at(g.clap, s)), vel(at(g.snare, s))); if half { c = if s == steps / 2 { 0.95 } else { 0.0 }; n = 0.0; } self.hit(t, 1, Hit::Clap, c * loud, 1.0, 0.0); self.hit(t, 1, Hit::Snare, n * loud, 1.0, 0.04); }
            if lay & HATS != 0 && s < clear + bk.per / 2 { let v = vel(at(g.hat, s)); self.hit(t, 2, Hit::Hat, v, 1.0, 0.18); let intro = sec.kind == Intro && b < sec.bars / 2; if !intro { self.hit(t, 2, Hit::Open, vel(at(g.open, s)), 1.0, 0.18); } }
            if lay & TOP != 0 { self.hit(t, 2, Hit::Shaker, vel(at(g.shaker, s)), 1.0, -0.4); if self.song.turn > 0.5 && sec.kind == Drop && beat { self.hit(t, 2, Hit::Ride, 0.55, 1.0, -0.25); } }
            if lay & PERC != 0 && !(sec.kind == Intro && b < sec.bars / 2) { if !matches!(sec.kind, Intro) { self.hit(t, 3, Hit::Rim, vel(at(g.rim, s)), 1.0, -0.2); } for (h, x, pan, p) in g.perc { self.hit(t, 3, *h, vel(at(p, s)), *x, *pan); } }
        }
        let e = bk.per; match fill {
            1 => for i in 0..e { self.hit(when(steps - e + i), 1, Hit::Snare, 0.35 + 0.5 * i as f32 / e as f32, 1.0, 0.0); },
            2 => for (i, x) in [1.6, 1.6, 1.25, 1.25, 1.0, 0.8].into_iter().enumerate() { self.hit(when(steps - 2 * e + [0, 1, e / 2 + 1, e, e + 1, e + e / 2 + 1][i].min(2 * e - 1)), 3, Hit::Tom, 0.6 + 0.06 * i as f32, x, 0.5 - 0.2 * i as f32); },
            3 => for i in [0, e - 1, e + e / 2, 2 * e - 1] { self.hit(when(steps - 2 * e + i), 1, Hit::Clap, 0.6 + 0.04 * i as f32, 1.0, 0.0); self.hit(when(steps - 2 * e + i), 0, Hit::Kick, 0.6, 1.0, 0.0); },
            4 => for i in 0..2 * e { let v = 0.25 + 0.5 * i as f32 / (2 * e) as f32; self.hit(when(steps - 2 * e + i), 1, if i % 3 == 0 { Hit::Snare } else { Hit::Rim }, v, 1.0, 0.0); },
            5 => { self.hit(when(steps - e), 1, Hit::Clap, 0.8, 1.0, 0.0); self.hit(when(steps - e / 2), 2, Hit::Open, 0.9, 1.0, 0.2); }
            6 => for i in [e / 2, e - 1] { self.hit(when(steps - e + i), 1, Hit::Snare, 0.4, 1.0, 0.0); }, _ => {} }
        if sec.kind == Build { let n = if last { 1 } else if b + 2 >= sec.bars { 1 } else { e / 2 }; for s in (0..steps).step_by(n.max(1)) { let u = (b as f32 + s as f32 / steps as f32) / sec.bars as f32; self.hit(when(s), 1, Hit::Snare, (0.18 + 0.55 * u) * if s % e == 0 { 1.0 } else { 0.75 }, 1.0, 0.0); } if first { let secs = (sec.bars as f64 * 4.0 - 0.9) * 60.0 / self.bpm; self.hit(t0, 0, Hit::Riser, 1.0, secs as f32, 0.0); } }
        if first && self.bars > 0 && !matches!(sec.kind, Build) && !(sec.kind == Outro) { self.hit(t0, 2, Hit::Crash, if sec.kind == Drop { 0.9 } else { 0.55 }, 1.0, -0.3); if matches!(sec.kind, Drop | Break) { self.hit(t0, 0, Hit::Boom, if sec.kind == Drop { 0.6 } else { 0.9 }, 1.0, 0.0); } }
        if last && sec.kind == Break { self.hit(t0, 0, Hit::Riser, 0.6, (3.8 * 60.0 / self.bpm) as f32, 0.0); }
        // ---- chords and bass
        let pr = self.song.chords(sec.b); let key = self.song.key; let at_chord = |bar: usize, s: usize| chord(pr, bar, s, steps);
        if lay & BASS != 0 { let c = chars(bk.bass[self.song.bass[(sec.kind == Bridge || sec.kind == Lift) as usize]]); let k = c.len() / steps; let off = (b % k) * steps; let low = |r: i32| 33 + (key + r - 33).rem_euclid(12);
            for s in 0..steps { let x = c[off + s]; if x == b'.' || x == b'-' || s >= clear && fill == 3 { continue; } let len = 1 + c[off + s + 1..off + steps].iter().take_while(|x| **x == b'-').count(); let ch = pr[at_chord(b, s)]; let root = low(ch.0); let next = low(pr[at_chord(b + 1, 0)].0); let up = ch.1.tones();
                let third = up.iter().map(|t| t.rem_euclid(12)).find(|t| *t == 3 || *t == 4).unwrap_or(5); let sev = up.iter().map(|t| t.rem_euclid(12)).find(|t| (9..12).contains(t)).unwrap_or(12);
                let m = match x { b'r' => root, b'l' => root - 12, b'o' => root + 12, b'f' => if root > 38 { root - 5 } else { root + 7 }, b's' => if root > 36 { root + sev - 12 } else { root + sev }, b't' => root + third, b'a' => next - 1, b'b' => next + 2, _ => root };
                let v = if s % (2 * e) == 0 { 1.0 } else if s % e == 0 { 0.95 } else { 0.76 }; self.note(when(s), 4, LOW, m, v, (len as f64 - 0.25) / per, 0.0); } }
        let vo = &self.song.voic[sec.b as usize]; let vo: Vec<[i32; 4]> = vo.clone();
        if lay & COMP != 0 { let c = chars(bk.comp[self.song.comp[sec.b as usize]]); let k = c.len() / steps; let off = (b % k) * steps; let wide = self.song.patch[CHORDS].wide;
            if sec.kind == Break { let v = vo[at_chord(b, 0)]; for (i, m) in v.into_iter().enumerate() { self.note(t0 + 0.03 * i as f64, 5, CHORDS, m, 0.6, 3.6, wide * (i as f32 - 1.5) / 1.5); } }
            else { for s in 0..steps { let v = vel(c[off + s]); if v == 0.0 { continue; } let len = 1 + c[off + s + 1..off + steps].iter().take_while(|x| **x == b'-').count(); // a chord on the last step belongs to the next bar
                let ch = if s + 1 == steps { vo[at_chord(b + 1, 0)] } else { vo[at_chord(b, s)] }; for (i, m) in ch.into_iter().enumerate() { self.note(when(s) + 0.004 * i as f64, 5, CHORDS, m, v * (0.85 + 0.05 * i as f32), (len as f64 - 0.3) / per, wide * (i as f32 - 1.5) / 1.5); } } } }
        if lay & PAD != 0 { let n = pr.len(); let mut s = 0; while s < steps { let i = at_chord(b, s); let len = (steps * 4 / n).min(steps - s); for (k, m) in vo[i].into_iter().enumerate() { self.note(when(s), 5, LONG, m, 0.7, len as f64 / per - 0.05, 0.8 * (k as f32 - 1.5) / 1.5); } s += len; } }
        if lay & ARP != 0 { let c = chars(bk.arp[self.song.arp]); let k = c.len() / steps; let off = (b % k) * steps; for s in 0..steps { let x = c[off + s]; if !x.is_ascii_digit() { continue; } let v = vo[at_chord(b, s)]; let i = (x - b'0') as usize; let m = v[i % 4] + 12 * (i as i32 / 4) + if v[0] < 60 { 12 } else { 0 }; let g = if s % (2 * e) == 0 { 0.85 } else { 0.62 }; self.note(when(s), 5, RIFF, m, g, 0.9 / per, if s % 2 == 0 { -0.45 } else { 0.45 }); } }
        // ---- melody
        if mel != No { let t = self.song.tune[sec.b as usize].clone(); let bar = b % 8;
            if mel == Bits { let m: Vec<Note> = t.iter().filter(|n| n.at < 2 * steps).take(3).copied().collect(); let top = m.iter().map(|n| n.midi).max().unwrap_or(99); let gap = if b * 2 < sec.bars { 2 * e } else { e }; let up = 12 * (b * 2 >= sec.bars && top <= 80) as i32; for s in (0..steps).step_by(gap) { let n = m[(s / gap) % m.len()]; let c = pr[at_chord(b, s)]; self.note(when(s), 6, LEAD, snap(n.midi, key, c) + up, 0.55 + 0.3 * b as f32 / sec.bars as f32, 0.6 * gap as f64 / per, 0.0); } }
            else { let top = t.iter().map(|n| n.midi).max().unwrap_or(99); for (i, n) in t.iter().enumerate() { if n.at / steps != bar { continue; } let s = n.at % steps; let reply = n.who == REPLY; if mel == Call && reply { continue; } let who = if matches!(mel, Full | High) { LEAD } else { n.who }; let mut m = n.midi; if mel == High && top <= 79 { m += 12; }
                let beats = (n.len as f64 - 0.2) / per; let v = n.vel; let pan = if who == LEAD { 0.06 } else { -0.3 };
                // from the second time on, small changes: a grace note, a note that is left out
                let r = self.rng.u(); if self.bars > 24 && r < 0.10 && i > 0 && n.len < 3 && s % (2 * e) != 0 { continue; } if self.bars > 16 && r > 0.88 && n.len > 2 { self.note(when(s) - 0.5 / per, 6, who, base_below(m, key, self.song.minor), v * 0.55, 0.4 / per, pan); }
                self.note(when(s), 6, who, m, v, beats, pan); if matches!(mel, Full | High) && reply { let c = pr[at_chord(b, s)]; let mut h = snap(m - 4, key, c); if h >= m - 1 { h = snap(m - 7, key, c); } self.note(when(s), 6, REPLY, h, v * 0.7, beats, -0.35); } } } }
        // ---- silences, and the hit before them
        if let Some((x, y)) = hush { let (x, y) = (t0 + x, t0 + y); let riser = sec.kind == Build; let mut i = mark; while i < self.due.len() { if self.due[i].at > x - 0.03 && self.due[i].at < y - 0.06 { self.due.swap_remove(i); } else { i += 1; } } if !riser { self.hit(x - 1e-3, 0, Hit::Kick, 1.0, 1.0, 0.0); self.hit(x, 1, Hit::Clap, 0.8, 1.0, 0.0); let v = vo[at_chord(b, 0)]; for (k, m) in v.into_iter().enumerate() { self.note(x, 5, CHORDS, m, 0.95, 0.3, 0.3 * (k as f32 - 1.5)); } }
            if y - x > 2.5 { self.due.push(Ev { at: x + 0.2, what: What::Quiet(true) }); self.due.push(Ev { at: y - 0.02, what: What::Quiet(false) }); } for i in 0..e / 2 { self.hit(y - 0.5 + 0.5 * i as f64 / (e / 2) as f64, 1, Hit::Snare, 0.5 + 0.2 * i as f32, 1.0, 0.0); } }
        self.loose = 0.85 * self.loose + 0.0012 * self.rng.normal(); self.from += 4.0; self.bars += 1; self.b += 1; if self.b >= sec.bars { self.b = 0; self.s += 1; if self.s < self.song.form.len() { } }
        let _ = (&mut self.stay, &mut self.cut);
    }
    fn block(&mut self) {
        let fs = self.fs; while self.from - 0.45 <= self.inner { self.plan(); }
        self.step = self.bpm / 60.0 * BLOCK as f64 / fs as f64; self.inner += self.step;
        let mut i = 0; while i < self.due.len() { if self.due[i].at > self.inner { i += 1; continue; } match self.due.swap_remove(i).what {
            What::Tempo(x) => { if x > 0.0 { self.bpm = x; self.glide = 0.0; } else if !self.held { self.glide = -x; self.home = -x; } } What::Quiet(q) => self.plays = !q,
            What::Hit(h, v, x, pan) => { if self.solo & 1 == 0 { if h == Hit::Kick { self.duck = 0.0; } continue; } if h == Hit::Kick { self.duck = 0.0; } if matches!(h, Hit::Hat | Hit::Open) { for d in &mut self.drums { if d.hit == Hit::Open { d.choke(); } } } let kit = self.song.kit; let d = Drum::new(h, v, x, pan, kit, fs, &mut self.rng); if self.drums.len() < 28 { self.drums.push(d); } }
            What::Note(part, m, v, beats, pan) => { if self.solo >> part & 1 == 0 { continue; } let p = self.song.patch[part]; let mut from = None; if matches!(part, LOW | LEAD | REPLY) { for x in &mut self.voices { if x.slot == part && !(part == REPLY) { from = Some(x.pitch()); x.stop(0.012); } } } let secs = (beats * 60.0 / self.bpm) as f32; let v = Voice::new(p, part, BUS[part], m, v, secs, pan, if p.glide > 0.0 { from } else { None }, fs, &mut self.rng); if self.voices.len() > 40 { self.voices.swap_remove(0); } self.voices.push(v); } } }
        if self.glide > 0.0 { self.bpm += (self.glide - self.bpm) * 0.0008; }
        let u = 1.0 - ((self.from - self.inner) / 4.0).clamp(0.0, 1.0) as f32; let bright = (self.bright[0] + (self.bright[1] - self.bright[0]) * u).max(0.05);
        let s = &mut self.sends; s.bus = [[ZERO; 2]; 4]; s.rev = ZERO; s.dly = ZERO; s.cho = ZERO;
        for v in &mut self.voices { v.run(s, if matches!(v.slot, CHORDS | LONG | RIFF) { bright } else { 1.0 }, fs); } self.voices.retain(|v| !v.done);
        for d in &mut self.drums { d.run(s, fs); } self.drums.retain(|d| !d.done);
        // the music gives way to the kick
        let deep = self.song.book().duck; let x = (self.duck / 0.23).min(1.0); self.duck += BLOCK as f32 / fs; let to = 1.0 - deep * (1.0 - x) * (1.0 - x); let was = self.ducked; self.ducked += (to - was).clamp(-0.12, 0.05); let (g0, dg) = (was, (self.ducked - was) / BLOCK as f32);
        let mut o = [ZERO; 2]; let mut wet = [ZERO; 2]; { let (a, b) = wet.split_at_mut(1); self.chorus.run(&s.cho, &mut a[0], &mut b[0], fs); let beat = 60.0 * fs / self.bpm as f32; let mut back = [ZERO; 2]; { let (c, d) = back.split_at_mut(1); self.echo.run(&s.dly, 0.75 * beat, &mut c[0], &mut d[0]); } for n in 0..BLOCK { a[0][n] += back[0][n]; b[0][n] += back[1][n]; s.rev[n] += 0.10 * (back[0][n] + back[1][n]); } self.room.run(&s.rev, &mut a[0], &mut b[0]); }
        // the whole chord bus opens and closes with the form
        let c = (900.0 * libm::exp2f(4.2 * (bright - 0.25))).min(17000.0); for k in 0..2 { self.lp[k][0].set(c, 0.75, fs); }
        for k in 0..2 { for n in 0..BLOCK { let g = g0 + dg * n as f32; let soft = 0.5 + 0.5 * g; let y = self.lp[k][0].go(s.bus[2][k][n]).0; let drums = warm(1.15 * s.bus[0][k][n]) / 1.08; o[k][n] = drums + g * g * s.bus[1][k][n] + g * y + soft * s.bus[3][k][n] + soft * wet[k][n]; } }
        let gain = 0.95 * self.level * self.song.book().gain; for n in 0..BLOCK { let (a, b) = (self.clean[0].go(o[0][n]).2, self.clean[1].go(o[1][n]).2); let m = 0.5 * (a + b); let d = self.side.go(0.5 * (a - b)).2; o[0][n] = gain * (m + d); o[1][n] = gain * (m - d); }
        self.buf = self.limit.run(o, fs); self.n = 0; self.on = self.plays;
    }
    /// The next sample, left and right.
    #[inline] pub fn both(&mut self) -> [f32; 2] { if self.n >= BLOCK { self.block(); } let o = [self.buf[0][self.n], self.buf[1][self.n]]; self.n += 1; self.time += 1.0 / self.fs as f64; self.beat = self.inner - self.step * (1.0 + AHEAD as f64 - self.n as f64 / BLOCK as f64); o }
    /// The next sample as one channel, as `Band::next`.
    pub fn next(&mut self) -> f32 { let [a, b] = self.both(); 0.5 * (a + b) }
}
/// The note of the scale just under m, for a grace note.
fn base_below(m: i32, key: i32, minor: bool) -> i32 { (1..5).map(|d| m - d).find(|x| (0..5).any(|k| (scale(minor, k) + key - x).rem_euclid(12) == 0)).unwrap_or(m - 2) }
