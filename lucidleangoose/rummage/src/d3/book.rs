//! The style book of `tune.rs`: rhythm templates, bass lines, chord rhythms, progressions, sounds and forms. Only data. All of it was written for this
//! project from the general habits of each style; no line is taken from a recording or a known melody. Record: docs/people-body/dance-music.md
//!
//! Patterns: one character for each step, `|` only for the eye. Digits 1 to 9 are strength, `-` holds the note, `.` is a rest.
//! Bass letters: r root, l root one octave lower, o octave, f fifth, s seventh, t third, a the step under the next root, b the step above it.
use super::synth::{Hit, Kit, Osc, Patch, PLAIN};
/// A chord: distance of its root from the tonic, and its kind.
pub type Chord = (i32, K);
#[derive(Clone, Copy, Debug, PartialEq)] pub enum K { M7, M9, J7, J9, D9, Sus, M6, J6, Alt, Maj, Min }
impl K {
    /// Four upper tones (over the root in the bass).
    pub fn tones(self) -> [i32; 4] { match self { K::M7 => [0, 3, 7, 10], K::M9 => [3, 7, 10, 14], K::J7 => [0, 4, 7, 11], K::J9 => [4, 7, 11, 14], K::D9 => [4, 7, 10, 14], K::Sus => [5, 7, 10, 14], K::M6 => [0, 3, 7, 9], K::J6 => [0, 4, 7, 9], K::Alt => [4, 8, 10, 15], K::Maj => [0, 4, 7, 12], K::Min => [0, 3, 7, 12] } }
}
pub struct Prog { pub minor: bool, pub a: &'static [Chord], pub b: &'static [Chord] }
/// Rhythm of the drums, two bars or one.
pub struct Groove { pub kick: &'static str, pub snare: &'static str, pub clap: &'static str, pub hat: &'static str, pub open: &'static str, pub shaker: &'static str, pub rim: &'static str, /** hit, pitch factor, place left to right, pattern */ pub perc: &'static [(Hit, f32, f32, &'static str)] }
pub const REST: &str = "................";
// Layers of a section.
pub const KICK: u32 = 1; pub const BACK: u32 = 2; pub const HATS: u32 = 4; pub const PERC: u32 = 8; pub const BASS: u32 = 16; pub const COMP: u32 = 32; pub const PAD: u32 = 64; pub const ARP: u32 = 128; pub const TOP: u32 = 256;
#[derive(Clone, Copy, Debug, PartialEq)] pub enum Kind { Intro, Groove, Lift, Break, Build, Drop, Bridge, Outro }
#[derive(Clone, Copy, Debug, PartialEq)] pub enum Mel { No, Call, Both, Full, High, Bits }
#[derive(Clone, Copy, Debug)] pub struct Sec { pub kind: Kind, pub bars: usize, pub lay: u32, /** brightness of the chords, start and end */ pub lp: [f32; 2], pub b: bool, pub mel: Mel }
pub const fn sec(kind: Kind, bars: usize, lay: u32, lp: [f32; 2], b: bool, mel: Mel) -> Sec { Sec { kind, bars, lay, lp, b, mel } }
pub struct Book {
    pub name: &'static str, pub bpm: [f64; 2], /** steps in a beat */ pub per: usize, pub swing: [f64; 2],
    /// Late (plus) or early (minus), ms: kick, snare and clap, hats, percussion, bass, chords, melody.
    pub lag: [f64; 7], pub duck: f32, pub kits: &'static [Kit], pub grooves: &'static [Groove], pub bass: &'static [&'static str], pub comp: &'static [&'static str], pub arp: &'static [&'static str], pub cells: &'static [&'static str], pub progs: &'static [Prog], pub forms: &'static [&'static [Sec]],
    pub basses: &'static [Patch], pub comps: &'static [Patch], pub pads: &'static [Patch], pub leads: &'static [Patch], pub answers: &'static [Patch], pub arps: &'static [Patch], /** kicks at half speed: the backbeat is every second beat of the slow count */ pub gain: f32,
}

// ---------- sounds ----------
const SUBBASS: Patch = Patch { osc: Osc::Saw, sub: 0.42, a: 0.004, d: 0.5, s: 0.55, r: 0.05, cut: 560.0, track: 0.5, env: 2.5, fd: 0.15, q: 1.2, steep: true, drive: 2.4, amp: 0.76, wide: 0.0, rev: 0.0, ..PLAIN };
const ORGANBASS: Patch = Patch { osc: Osc::Add([(1.0, 0.75, 0.7), (2.0, 0.8, 0.40), (3.0, 0.6, 0.24), (4.0, 0.42, 0.16), (6.0, 0.22, 0.09)]), a: 0.003, d: 0.6, s: 0.35, r: 0.05, drive: 2.2, amp: 0.80, wide: 0.0, rev: 0.0, ..PLAIN };
const EP: Patch = Patch { osc: Osc::Tine(1.5, 0.45, 0.20, 0.11), det: 2.2, a: 0.002, d: 1.5, s: 0.0, r: 0.13, drive: 0.5, hp: 110.0, amp: 0.24, wide: 0.5, rev: 0.14, dly: 0.05, cho: 0.45, ..PLAIN };
const STAB: Patch = Patch { osc: Osc::Saw, many: 3, det: 9.0, a: 0.003, d: 0.24, s: 0.12, r: 0.12, cut: 1300.0, track: 0.3, env: 2.1, fd: 0.16, q: 0.9, steep: true, hp: 170.0, amp: 0.21, wide: 0.5, rev: 0.24, dly: 0.20, cho: 0.4, ..PLAIN };
const ORGAN: Patch = Patch { osc: Osc::Add([(1.0, 0.7, 0.0), (2.0, 0.55, 0.0), (3.0, 0.4, 0.10), (4.0, 0.25, 0.0), (6.0, 0.12, 0.06)]), a: 0.003, d: 0.5, s: 0.7, r: 0.05, drive: 0.6, hp: 150.0, amp: 0.20, wide: 0.4, rev: 0.18, dly: 0.05, cho: 0.5, ..PLAIN };
const PAD1: Patch = Patch { osc: Osc::Saw, many: 3, det: 13.0, a: 0.45, d: 2.0, s: 0.8, r: 0.8, cut: 1600.0, track: 0.3, env: 0.0, q: 0.6, steep: true, hp: 220.0, amp: 0.06, wide: 0.8, rev: 0.40, cho: 0.8, ..PLAIN };
const FLUTE: Patch = Patch { osc: Osc::Add([(1.0, 1.0, 0.0), (2.0, 0.28, 0.0), (3.0, 0.14, 0.0), (4.0, 0.05, 0.0), (5.0, 0.03, 0.0)]), noise: 0.035, a: 0.028, d: 0.6, s: 0.75, r: 0.14, vib: 9.0, hp: 250.0, amp: 0.17, wide: 0.0, rev: 0.32, dly: 0.24, cho: 0.15, ..PLAIN };
const SOFTLEAD: Patch = Patch { osc: Osc::Pulse(0.32), many: 2, det: 7.0, a: 0.006, d: 0.5, s: 0.55, r: 0.12, cut: 2300.0, track: 0.6, env: 1.3, fd: 0.22, q: 0.9, vib: 8.0, glide: 0.018, hp: 220.0, amp: 0.125, wide: 0.0, rev: 0.24, dly: 0.28, cho: 0.25, ..PLAIN };
const BELL: Patch = Patch { osc: Osc::Fm(1.1, 0.30, 4.0, 0.22, 0.09), a: 0.002, d: 0.75, s: 0.0, r: 0.25, hp: 250.0, amp: 0.27, wide: 0.2, rev: 0.30, dly: 0.30, cho: 0.2, ..PLAIN };
const PLUCK: Patch = Patch { osc: Osc::Saw, many: 2, det: 8.0, a: 0.002, d: 0.20, s: 0.0, r: 0.10, cut: 1000.0, track: 0.5, env: 2.6, fd: 0.09, q: 1.2, steep: true, hp: 200.0, amp: 0.27, wide: 0.7, rev: 0.16, dly: 0.30, cho: 0.2, ..PLAIN };

const CHIME: Patch = Patch { amp: 0.18, d: 0.45, wide: 0.7, ..BELL };

// ---------- house ----------
pub use Kind::*; pub use Mel::*; use K::*;
pub const G: u32 = KICK | BACK | HATS;
static HOUSE: Book = Book {
    name: "House", bpm: [119.0, 125.0], per: 4, swing: [0.06, 0.20], lag: [0.0, 3.0, -2.0, 2.0, 5.0, 4.0, 6.0], duck: 0.55, gain: 1.0,
    kits: &[Kit { kick: [48.0, 175.0, 0.030, 0.150, 0.8, 1.1], snare: [190.0, 0.5, 0.55, 0.10, 1700.0], hat: [0.030, 0.150, 7400.0], mix: [0.55, 0.52, 0.72, 0.56, 0.50, 0.62, 0.26, 0.26, 0.10, 0.26], room: 1.0 }, Kit { kick: [52.0, 210.0, 0.024, 0.125, 1.0, 1.5], snare: [205.0, 0.45, 0.6, 0.09, 1900.0], hat: [0.024, 0.120, 8000.0], mix: [0.53, 0.52, 0.72, 0.58, 0.50, 0.64, 0.28, 0.24, 0.09, 0.26], room: 1.0 }],
    grooves: &[
        Groove { kick: "9...9...9...9...|9...9...9...9..4", snare: ".......2........|.......2.2.....3", clap: "....8.......8...", hat: "4.2.4.2.4.2.4.23", open: "..7...7...7...7.", shaker: "4253425342534253", rim: "...5..5....5..4.|...5..5...5...5.", perc: &[(Hit::Conga, 1.0, -0.35, "......7..6......|......7..6...6.."), (Hit::Conga, 1.34, 0.3, "..3........4..5.|..3.....3..4..5."), (Hit::Slap, 1.0, 0.1, "....5.......5...")] },
        Groove { kick: "9...9...9...9...", snare: "..........2.....|...2......2..2..", clap: "....8.......8...|....8.......8..3", hat: "42.342.342.342.3", open: "..7...7...7...6.", shaker: "3.523.523.523.52", rim: "5..5..5...5..5..|5..5..5...5.5...", perc: &[(Hit::Conga, 1.0, -0.4, "...6......65....|...6......6..5.."), (Hit::Conga, 1.5, 0.35, ".4......4.......|.4......4......4"), (Hit::Block, 1.0, 0.5, "..............5.|..........5...5.")] },
    ],
    bass: &["r.o-..o-r.o-..o-|r.o-..o-r.f-s-o-", "r-..r-.o..r-..s.|r-..r-.o..f-s.a.", "r-.r..r-..r.o.s.|r-.r..r-..f.s.a.", "r.r-.rr.r.o-..r.|r.r-.rr.l.s-f.a."],
    comp: &["7-.6-..5-..6-...|..7-..5-.6-.4-..", "7--..6-...5--...|7--..6-..6-..5-.", "..7-..6-..7-..5-|..7-..6-.6-..7-.", "...7-..6-...6-..|...7-..6-..5-.6-"],
    arp: &["0.2..3.1..2.3.1.", "3..2..1.3..2..0.", "0.3.1.2.0.3.1.32", "..02..13..02..31"],
    cells: &["..6-7--5--6-----|..6-7--5--8-----", "7--6--8---6-5---|........5-6-7-5-", "6-6---7-..5-6---|....6-7--5------", "8-----6-7--5--6-|7-------..5-6---", "....6-7-8---6---|5--6--7-----....", "7---..7-6-5---6-|..7---5-6-------"],
    progs: &[
        Prog { minor: true, a: &[(0, M9), (0, M9), (8, J9), (7, M7)], b: &[(5, M9), (7, M7), (8, J9), (10, Sus)] },
        Prog { minor: true, a: &[(8, J9), (7, M7), (0, M9), (0, M9)], b: &[(5, M9), (5, M9), (0, M9), (10, D9)] },
        Prog { minor: true, a: &[(0, M9), (5, D9), (0, M9), (5, D9)], b: &[(8, J9), (10, D9), (0, M9), (3, J9)] },
        Prog { minor: true, a: &[(5, M9), (10, D9), (3, J9), (0, M9)], b: &[(8, J9), (7, Alt), (0, M9), (0, M9)] },
        Prog { minor: false, a: &[(5, J9), (4, M7), (2, M9), (7, Sus)], b: &[(9, M9), (2, D9), (5, J9), (7, Sus)] },
    ],
    forms: &[
        &[sec(Intro, 8, KICK | HATS | COMP | PERC, [0.18, 0.75], false, No), sec(Groove, 8, G | BASS | COMP | PERC, [0.7, 0.9], false, No), sec(Groove, 8, G | BASS | COMP | PERC | TOP, [0.9, 1.0], false, Call), sec(Lift, 8, G | BASS | COMP | PERC | ARP | TOP, [1.0, 1.0], true, Both), sec(Break, 8, COMP | PAD | ARP, [1.0, 0.7], false, Call), sec(Build, 4, KICK | BACK | COMP | PAD | ARP, [0.35, 1.5], true, Bits), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.2], false, Full), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP, [1.2, 1.3], false, High), sec(Bridge, 8, G | PERC | BASS | ARP, [0.8, 1.0], true, No), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.2], false, Both), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP | PAD, [1.2, 1.3], true, High), sec(Outro, 8, KICK | BACK | HATS | PERC | BASS, [0.8, 0.3], false, No)],
        &[sec(Intro, 4, KICK | COMP | PERC, [0.25, 0.6], false, No), sec(Intro, 4, KICK | HATS | COMP | PERC | BASS, [0.6, 0.9], false, No), sec(Groove, 8, G | BASS | COMP | PERC, [0.9, 1.0], false, Call), sec(Groove, 8, G | BASS | PERC | ARP | TOP, [1.0, 1.0], false, No), sec(Lift, 8, G | BASS | COMP | PERC | TOP | PAD, [1.0, 1.2], true, Full), sec(Bridge, 8, G | PERC | BASS, [0.7, 0.7], false, Call), sec(Build, 8, KICK | BACK | COMP | ARP | PAD, [0.3, 1.5], true, Bits), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP, [1.2, 1.2], false, Full), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.3], true, High), sec(Break, 8, PAD | COMP | HATS, [0.8, 0.6], false, Both), sec(Build, 4, KICK | BACK | COMP | PAD, [0.35, 1.5], true, Bits), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP | PAD, [1.3, 1.3], false, High), sec(Outro, 8, KICK | BACK | HATS | PERC | BASS, [0.8, 0.3], false, No)],
    ],
    basses: &[SUBBASS, ORGANBASS], comps: &[EP, STAB, ORGAN], pads: &[PAD1], leads: &[SOFTLEAD, FLUTE], answers: &[BELL, EP], arps: &[PLUCK, CHIME],
};
// ---------- sounds of the other styles (first settings; to be tuned) ----------
const NONE: [(f32, f32, f32); 5] = [(1.0, 0.0, 0.0); 5];
const FINGER: Patch = Patch { osc: Osc::Pulse(0.42), sub: 0.4, a: 0.003, d: 0.34, s: 0.25, r: 0.04, cut: 420.0, track: 0.5, env: 2.6, fd: 0.10, q: 1.1, steep: true, drive: 2.0, amp: 0.80, wide: 0.0, rev: 0.0, ..PLAIN };
const THUMB: Patch = Patch { osc: Osc::Thumb(0.45, 0.994, 0.62), sub: 0.16, a: 0.001, d: 0.42, s: 0.22, r: 0.035, cut: 2300.0, track: 0.2, env: 1.7, fd: 0.07, q: 0.9, drive: 2.6, hp: 32.0, amp: 1.05, wide: 0.0, rev: 0.0, ..PLAIN };
const ROUND: Patch = Patch { osc: Osc::Add([(1.0, 0.9, 0.0), (2.0, 0.5, 0.5), (3.0, 0.42, 0.35), (5.0, 0.22, 0.18), (8.0, 0.12, 0.07)]), a: 0.005, d: 1.2, s: 0.6, r: 0.07, drive: 2.0, amp: 0.62, wide: 0.0, rev: 0.0, ..PLAIN };
const REESE: Patch = Patch { osc: Osc::Saw, many: 2, det: 16.0, sub: 0.6, a: 0.008, d: 1.5, s: 0.8, r: 0.06, cut: 620.0, track: 0.4, env: 0.8, fd: 0.5, q: 0.9, steep: true, drive: 1.8, amp: 0.48, wide: 0.0, rev: 0.0, ..PLAIN };
const CHANK: Patch = Patch { osc: Osc::Pluck(0.75, 0.955), a: 0.001, d: 0.16, s: 0.0, r: 0.03, cut: 1500.0, track: 0.2, env: 1.3, fd: 0.05, q: 1.3, hp: 380.0, amp: 1.05, wide: 0.25, rev: 0.10, cho: 0.25, ..PLAIN };
const NYLON: Patch = Patch { osc: Osc::Pluck(0.5, 0.988), a: 0.001, d: 0.7, s: 0.0, r: 0.10, hp: 160.0, amp: 0.72, wide: 0.3, rev: 0.16, cho: 0.15, ..PLAIN };
const CLAV: Patch = Patch { osc: Osc::Pulse(0.18), a: 0.001, d: 0.22, s: 0.0, r: 0.03, cut: 1500.0, track: 0.4, env: 2.0, fd: 0.07, q: 1.6, hp: 220.0, amp: 0.22, wide: 0.4, rev: 0.08, cho: 0.2, ..PLAIN };
const BRASS: Patch = Patch { osc: Osc::Saw, many: 3, det: 7.0, a: 0.022, d: 0.5, s: 0.65, r: 0.07, cut: 1200.0, track: 0.4, env: 1.4, fd: 0.18, q: 0.8, steep: true, vib: 5.0, hp: 220.0, amp: 0.19, wide: 0.2, rev: 0.22, dly: 0.08, cho: 0.2, ..PLAIN };
const STRINGS: Patch = Patch { osc: Osc::Saw, many: 3, det: 11.0, a: 0.12, d: 1.5, s: 0.85, r: 0.35, cut: 3200.0, track: 0.3, q: 0.6, vib: 5.0, hp: 320.0, amp: 0.05, wide: 0.9, rev: 0.36, cho: 0.7, ..PLAIN };
const MARIMBA: Patch = Patch { osc: Osc::Add([(1.0, 1.0, 0.24), (3.93, 0.30, 0.07), (9.2, 0.10, 0.025), NONE[3], NONE[4]]), a: 0.002, d: 0.6, s: 0.0, r: 0.15, hp: 150.0, amp: 0.32, wide: 0.7, rev: 0.20, dly: 0.10, ..PLAIN };

// ---------- funk ----------
static FUNK: Book = Book {
    name: "Funk", bpm: [99.0, 108.0], per: 4, swing: [0.05, 0.14], lag: [0.0, 5.0, -1.0, 2.0, 3.0, 0.0, 6.0], duck: 0.22, gain: 1.15,
    kits: &[Kit { kick: [55.0, 190.0, 0.020, 0.095, 0.9, 1.0], snare: [212.0, 0.75, 0.60, 0.085, 1050.0], hat: [0.032, 0.17, 7000.0], mix: [0.62, 0.72, 0.40, 0.50, 0.44, 0.50, 0.24, 0.28, 0.09, 0.26], room: 0.3 }],
    grooves: &[
        Groove { kick: "9..5....8.6.....|9..5...58.6.....", snare: "....9..2.2..9..2|....9..2.2..9.23", clap: REST, hat: "7354735473547354", open: "..............6.", shaker: "5253525352535253", rim: REST, perc: &[(Hit::Conga, 1.0, -0.4, "......5.......56"), (Hit::Slap, 1.0, 0.3, "..4.....4...4...")] },
        Groove { kick: "9.6.....8.5..5..|9.6....58.5.....", snare: "....9.2..2.29...|....9.2..2.29..4", clap: "....4.......4...", hat: "8.5.8.5.8.5.8.54", open: "......5.........", shaker: "4354435443544354", rim: REST, perc: &[(Hit::Bell, 1.0, 0.35, "5...5...5...5..."), (Hit::Conga, 1.2, -0.35, "...5..5....5..5.")] },
    ],
    bass: &["r-.or..so..rr.fa|r-.or..sf..sr.oa", "r..or-..r.o.r.f.|r..or-..r.f.r.a.", "r-..r.o.r.f.r.o.|r-..r.o.s.f.r.a."],
    comp: &["8...7.5.8...7.35|8...7.5.8..37...", "8..4..4.8..4..4.|8..4..4.8..47...", "8...6.4.7..4....|8...6.4.7...6.4."], arp: &["0..2..3.1..2..3.", "3.2...1.3.2.0..."],
    cells: &["7.6.7--...5-6---|..6-7-5-6-------", "..7-..7-6-5-6---|....5-6-7-8-6---", "8---..6-7-5-....|8---..6-5---....", "....7-7-8--6--5-|7-------........"],
    progs: &[Prog { minor: true, a: &[(0, M9), (0, M9), (5, D9), (5, D9)], b: &[(8, J9), (7, Alt), (0, M9), (0, M9)] }, Prog { minor: true, a: &[(0, M7), (5, D9), (0, M7), (5, D9)], b: &[(3, J9), (5, D9), (8, J9), (7, Alt)] }, Prog { minor: false, a: &[(0, D9), (0, D9), (5, D9), (0, D9)], b: &[(5, D9), (5, D9), (2, M9), (7, Sus)] }],
    forms: &[&[sec(Intro, 4, KICK | BACK | HATS | PERC | COMP, [0.8, 1.0], false, No), sec(Groove, 8, G | BASS | COMP | PERC, [1.0, 1.0], false, No), sec(Groove, 8, G | BASS | COMP | PERC | TOP, [1.0, 1.1], false, Both), sec(Lift, 8, G | BASS | COMP | PERC | TOP | PAD, [1.1, 1.2], true, Full), sec(Groove, 8, G | BASS | ARP | PERC, [1.0, 1.0], false, Call), sec(Break, 8, HATS | PERC | COMP | BASS, [0.8, 1.0], false, No), sec(Build, 4, KICK | BACK | COMP | BASS, [0.6, 1.3], true, Bits), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP, [1.2, 1.2], false, Full), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.3], true, High), sec(Bridge, 8, G | PERC | BASS, [1.0, 1.0], false, Call), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP, [1.2, 1.3], false, Both), sec(Outro, 4, G | PERC | BASS, [0.9, 0.6], false, No)]],
    basses: &[THUMB], comps: &[EP, CLAV, CHANK], pads: &[STRINGS, PAD1], leads: &[BRASS, SOFTLEAD], answers: &[BRASS, ORGAN], arps: &[CLAV, CHANK],
};
// ---------- disco ----------
static DISCO: Book = Book {
    name: "Disco", bpm: [113.0, 120.0], per: 4, swing: [0.0, 0.08], lag: [0.0, 2.0, -2.0, 0.0, 2.0, 1.0, 4.0], duck: 0.32, gain: 1.05,
    kits: &[Kit { kick: [52.0, 180.0, 0.022, 0.105, 0.8, 1.0], snare: [195.0, 0.5, 0.65, 0.11, 1600.0], hat: [0.030, 0.19, 7200.0], mix: [0.60, 0.60, 0.42, 0.44, 0.48, 0.56, 0.22, 0.26, 0.07, 0.28], room: 1.0 }],
    grooves: &[
        Groove { kick: "9...9...9...9...", snare: "....8.......8...|....8.......8.23", clap: "....7.......7...", hat: "6.3.6.3.6.3.6.34", open: "..8...8...8...8.", shaker: "4263426342634263", rim: REST, perc: &[(Hit::Conga, 1.0, -0.4, "......5...5...55"), (Hit::Conga, 1.34, 0.35, "...4..4....4....")] },
        Groove { kick: "9...9...9...9...|9...9...9...9..5", snare: "....8..2....8...|....8..2.2..8...", clap: "....6.......6...", hat: "5253525352535253", open: "..8...8...8...7.", shaker: "2.6.2.6.2.6.2.6.", rim: REST, perc: &[(Hit::Bell, 1.2, 0.4, "4..4..4...4.4...")] },
    ],
    bass: &["r.o.r.o.r.o.r.oo|r.o.r.o.f.s.o.a.", "r-.or.o.r-.or.o.|r-.or.o.f.s.t.a.", "r.oor.o.r.oor.s.|r.oor.o.f.f.s.a."],
    comp: &["7.4.6.457.4.6.45", "7--...6-7-5-....|7--...6-7-5-..5-", "7-5-6-5-7-5-6-5-"], arp: &["0123321001233210", "3..2..1.0..1..2."],
    cells: &["7---6-5-6---5-..|7---6-8-7-------", "..5-6-7-8---7-6-|7-------........", "6-7-8--6--......|6-7-8--7--......", "8--7--6-....5-6-|7--6--5-........"],
    progs: &[Prog { minor: true, a: &[(0, M9), (5, D9), (10, J9), (3, J9)], b: &[(8, J9), (10, D9), (0, M9), (0, M9)] }, Prog { minor: true, a: &[(8, J9), (10, D9), (7, M7), (0, M9)], b: &[(5, M9), (10, D9), (3, J9), (7, Alt)] }, Prog { minor: false, a: &[(0, J9), (9, M9), (2, M9), (7, Sus)], b: &[(5, J9), (4, M7), (2, M9), (7, D9)] }],
    forms: &[&[sec(Intro, 4, KICK | HATS | COMP | PERC, [0.7, 1.0], false, No), sec(Intro, 4, G | COMP | PERC | BASS, [0.9, 1.0], false, No), sec(Groove, 8, G | BASS | COMP | PERC | PAD, [1.0, 1.0], false, Call), sec(Lift, 8, G | BASS | COMP | PERC | TOP | PAD, [1.1, 1.2], true, Full), sec(Groove, 8, G | BASS | COMP | PERC | ARP, [1.0, 1.1], false, Both), sec(Break, 8, HATS | PERC | PAD | COMP, [1.0, 0.8], true, Call), sec(Build, 4, KICK | BACK | COMP | PAD | BASS, [0.5, 1.4], true, Bits), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.2], false, Full), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD | ARP, [1.2, 1.3], true, High), sec(Bridge, 8, G | PERC | BASS, [1.0, 1.0], false, No), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.3], false, High), sec(Outro, 8, G | PERC | BASS, [0.9, 0.5], false, No)]],
    basses: &[FINGER, SUBBASS], comps: &[CHANK, EP], pads: &[STRINGS], leads: &[BRASS, FLUTE], answers: &[FLUTE, BELL], arps: &[PLUCK, CLAV],
};
// ---------- dembow ----------
static DEMBOW: Book = Book {
    name: "Dembow", bpm: [90.0, 98.0], per: 4, swing: [0.0, 0.04], lag: [0.0, 0.0, 0.0, 2.0, 2.0, 2.0, 5.0], duck: 0.40, gain: 0.86,
    kits: &[Kit { kick: [50.0, 200.0, 0.028, 0.170, 1.0, 1.6], snare: [225.0, 0.6, 0.55, 0.07, 2000.0], hat: [0.022, 0.13, 8200.0], mix: [0.60, 0.70, 0.46, 0.46, 0.40, 0.46, 0.34, 0.26, 0.08, 0.24], room: 1.0 }],
    grooves: &[
        Groove { kick: "9...8...9...8...", snare: "...8..8....8..8.", clap: "......3.......3.", hat: "..5...5...5...5.", open: REST, shaker: "4.5.4.5.4.5.4.5.", rim: "...4..4....4..4.", perc: &[(Hit::Conga, 1.0, -0.4, "..........5..5..|......5...5..5.5")] },
        Groove { kick: "9...8...9...8...|9...8...9...8..5", snare: "...8..8....8..8.|...8..8....8..86", clap: REST, hat: "5.3.5.3.5.3.5.33", open: "..............5.", shaker: "3454345434543454", rim: REST, perc: &[(Hit::Block, 1.0, 0.4, "4.....4...4.....")] },
    ],
    bass: &["r--r..r-r--r..o.|r--r..r-r--f..a.", "r--...r-r--.....|r--...r-r--s..a.", "r--r--r-r--r--f-"],
    comp: &["7--...6-7--...6-", "7..6..6.7..6..6.", "7--6--6-7--6--5-"], arp: &["0..1..2.3..2..1.", "0.2.3.2.1.2.3.2."],
    cells: &["7--6--7-8--7--6-|7--6--5-........", "..7-7-6-7--6--5-|6-------........", "8--7--6---..6-7-|6--5--6---......", "6--6--7-6--5--..|6--6--8-7--6--.."],
    progs: &[Prog { minor: true, a: &[(0, Min), (8, Maj), (3, Maj), (10, Maj)], b: &[(5, Min), (0, Min), (8, Maj), (7, Min)] }, Prog { minor: true, a: &[(8, J7), (10, Maj), (0, M7), (0, M7)], b: &[(5, M7), (10, Maj), (3, J7), (7, M7)] }],
    forms: &[&[sec(Intro, 4, COMP | ARP | HATS, [0.4, 0.8], false, No), sec(Intro, 4, KICK | HATS | COMP | ARP, [0.8, 1.0], false, No), sec(Groove, 8, G | BASS | COMP, [1.0, 1.0], false, Call), sec(Groove, 8, G | BASS | COMP | PERC | TOP, [1.0, 1.1], false, Both), sec(Lift, 8, G | BASS | PAD | ARP | TOP, [1.1, 1.1], true, Full), sec(Break, 4, PAD | COMP, [0.9, 0.7], false, Call), sec(Build, 4, KICK | BACK | COMP | PAD, [0.4, 1.4], true, Bits), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP, [1.2, 1.2], false, Full), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.3], true, High), sec(Bridge, 8, G | PERC | BASS, [1.0, 1.0], false, Call), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP, [1.2, 1.2], false, High), sec(Outro, 4, G | PERC | BASS, [0.8, 0.5], false, No)]],
    basses: &[ROUND, SUBBASS], comps: &[NYLON, PLUCK, STAB], pads: &[PAD1], leads: &[SOFTLEAD, FLUTE], answers: &[BELL, MARIMBA], arps: &[MARIMBA, PLUCK],
};
// ---------- hip-hop ----------
static HIPHOP: Book = Book {
    name: "Hip-hop", bpm: [84.0, 94.0], per: 4, swing: [0.14, 0.27], lag: [0.0, 12.0, 2.0, 6.0, 6.0, 9.0, 12.0], duck: 0.28, gain: 1.0,
    kits: &[Kit { kick: [48.0, 165.0, 0.026, 0.165, 0.9, 1.8], snare: [180.0, 0.6, 0.7, 0.13, 1300.0], hat: [0.036, 0.18, 6600.0], mix: [0.66, 0.78, 0.44, 0.44, 0.38, 0.40, 0.30, 0.26, 0.07, 0.22], room: 1.0 }],
    grooves: &[
        Groove { kick: "9......5..8.....|9..5......8..5..", snare: "....9.......9...|....9..2....9..3", clap: "....4.......4...", hat: "7.5.7.5.7.5.7.53", open: "..............4.", shaker: "4.5.4.5.4.5.4.5.", rim: "..........4.....|......4.........", perc: &[(Hit::Conga, 0.9, -0.4, ".......4..4.....")] },
        Groove { kick: "9.5....8.......5|9.5....8..6.....", snare: "....9.......9...|....9..2.2..9...", clap: REST, hat: "7.4.7.457.4.7.4.", open: "......4.........", shaker: "3.5.3.5.3.5.3.5.", rim: REST, perc: &[(Hit::Block, 0.8, 0.4, "...4......4.....")] },
    ],
    bass: &["r---...r..r-..s.|r--f....s-..f-a.", "r-----..r-r-....|r-----..f-s-..a.", "r--.r..o..r-....|r--.r..s..f-..a."],
    comp: &["7----...6---....|7----.5-..6---..", "7---------..5---", "7-6-..6---....5-|7-6-..6---......"], arp: &["3...2..1..0...1.", "0..2....3..1...."],
    cells: &["..7--5-6--......|..7--5-8----....", "7---..6-5---....|........5-6-7---", "....6-7--6-5----|....6-7--8-6----"],
    progs: &[Prog { minor: true, a: &[(0, M9), (5, M9), (8, J9), (7, Alt)], b: &[(5, M9), (10, D9), (3, J9), (8, J9)] }, Prog { minor: true, a: &[(8, J9), (7, Alt), (0, M9), (3, D9)], b: &[(5, M9), (7, Alt), (0, M9), (0, M9)] }, Prog { minor: false, a: &[(2, M9), (7, D9), (0, J9), (9, Alt)], b: &[(5, J9), (4, M7), (2, M9), (7, Sus)] }],
    forms: &[&[sec(Intro, 4, COMP | HATS, [0.4, 0.9], false, No), sec(Groove, 8, G | BASS | COMP, [1.0, 1.0], false, No), sec(Groove, 8, G | BASS | COMP | PERC | TOP, [1.0, 1.0], false, Both), sec(Lift, 8, G | BASS | COMP | PAD | PERC, [1.0, 1.1], true, Full), sec(Break, 4, COMP | PAD, [0.9, 0.6], false, Call), sec(Drop, 8, G | BASS | COMP | ARP | TOP | PERC, [1.1, 1.1], false, Both), sec(Bridge, 4, G | BASS, [1.0, 1.0], false, No), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.1, 1.2], true, Full), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP, [1.1, 1.2], false, High), sec(Outro, 4, G | COMP, [0.8, 0.4], false, No)]],
    basses: &[ROUND], comps: &[EP, NYLON], pads: &[PAD1], leads: &[FLUTE, SOFTLEAD], answers: &[BELL, EP], arps: &[CHIME, NYLON],
};
// ---------- twelve-eight, from West African bell and drum practice in general ----------
static AFRO: Book = Book {
    name: "Twelve-eight", bpm: [104.0, 116.0], per: 3, swing: [0.0, 0.0], lag: [0.0, 1.0, 0.0, 2.0, 3.0, 2.0, 5.0], duck: 0.25, gain: 1.0,
    kits: &[Kit { kick: [52.0, 170.0, 0.024, 0.120, 0.7, 1.0], snare: [230.0, 0.6, 0.4, 0.06, 2200.0], hat: [0.028, 0.14, 7600.0], mix: [0.62, 0.50, 0.44, 0.40, 0.36, 0.60, 0.36, 0.40, 0.13, 0.22], room: 1.0 }],
    grooves: &[
        Groove { kick: "9..7..9..7..|9..7..9..7.5", snare: "............", clap: "...7.....7..", hat: "5.35.35.35.3", open: REST3, shaker: "735735735735", rim: "............", perc: &[(Hit::Bell, 1.0, 0.35, "8.5.58.5.6.5"), (Hit::Conga, 1.0, -0.4, "..4.45..4.45"), (Hit::Conga, 1.34, 0.2, "5..4..5..4..|5..4..5..445"), (Hit::Slap, 1.0, -0.1, "5.....5.....")] },
        Groove { kick: "9..7..9..7..", snare: "..2..2..2..2", clap: "...7.....7..", hat: "6..6..6..6.4", open: "..5..5..5..5", shaker: "634634634634", rim: "5.5..5.5..5.", perc: &[(Hit::Bell, 1.2, 0.35, "8.4.4.84.4.4"), (Hit::Conga, 0.9, -0.4, "....45....45|....45.4.455"), (Hit::Tom, 1.3, 0.3, "......5..5..")] },
    ],
    bass: &["r-.r.or-.f..|r-.r.or-.f.a", "r--r.or--f.o|r--r.os--f.a", "r..r..r.of.s|r..r..r.of.a"],
    comp: &["7.56.57.56.5", "7..6.57..6.5", "7-.5-.6-.5-."], arp: &["0.21.23.12.1", "0.12.13.21.2", "3.12.13.21.0"],
    cells: &["7-.6-.7-8---|6-.5-.6-----", "..7-6-7--6--|..7-6-5-----", "8--7-6-5-6--|7-----......", "6-76--8--7--|6-75--6-----"],
    progs: &[Prog { minor: false, a: &[(0, J6), (5, J7), (0, J6), (7, Sus)], b: &[(9, M7), (5, J7), (2, M7), (7, Sus)] }, Prog { minor: true, a: &[(0, M7), (0, M7), (10, Maj), (5, D9)], b: &[(3, J7), (10, Maj), (5, M7), (0, M7)] }],
    forms: &[&[sec(Intro, 4, PERC | HATS | KICK | ARP, [0.8, 1.0], false, No), sec(Groove, 8, G | BASS | PERC | ARP, [1.0, 1.0], false, No), sec(Groove, 8, G | BASS | COMP | PERC | TOP, [1.0, 1.0], false, Both), sec(Lift, 8, G | BASS | COMP | PERC | TOP | ARP, [1.1, 1.1], true, Full), sec(Break, 8, PERC | ARP | PAD, [1.0, 0.8], false, Call), sec(Build, 4, KICK | BACK | COMP | ARP | PERC, [0.6, 1.3], true, Bits), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP, [1.2, 1.2], false, Full), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.2], true, High), sec(Bridge, 8, G | PERC | BASS, [1.0, 1.0], false, No), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP | PAD, [1.2, 1.3], false, Both), sec(Outro, 4, G | PERC | BASS, [0.9, 0.6], false, No)]],
    basses: &[ROUND, FINGER], comps: &[NYLON, ORGAN], pads: &[PAD1], leads: &[FLUTE, BRASS], answers: &[MARIMBA, BRASS], arps: &[MARIMBA, NYLON],
};
const REST3: &str = "............";
// ---------- drum and bass; the slow count is half of the tempo ----------
static ROLLER: Book = Book {
    name: "Drum and bass", bpm: [168.0, 174.0], per: 4, swing: [0.0, 0.06], lag: [0.0, 1.0, -1.0, 1.0, 2.0, 3.0, 6.0], duck: 0.30, gain: 0.94,
    kits: &[Kit { kick: [54.0, 210.0, 0.018, 0.085, 1.0, 1.5], snare: [215.0, 0.6, 0.7, 0.10, 1800.0], hat: [0.024, 0.11, 7800.0], mix: [0.62, 0.74, 0.36, 0.44, 0.38, 0.44, 0.24, 0.24, 0.07, 0.24], room: 1.0 }],
    grooves: &[
        Groove { kick: "9.........8.....|9.....5...8.....", snare: "....9..2.2..9...|....9..2.2..9..2", clap: REST, hat: "7.4.7.4.7.4.7.43", open: "..............5.", shaker: "4.6.4.6.4.6.4.6.", rim: REST, perc: &[(Hit::Rim, 1.0, 0.3, "......4....4....")] },
        Groove { kick: "9.6.......8.....|9.6.......8..5..", snare: "....9..3.2..9..2|....9..2.3..9.32", clap: REST, hat: "7.5.7.5.7.5.7.5.", open: "......5.........", shaker: "3.6.3.6.3.6.3.6.", rim: REST, perc: &[(Hit::Conga, 1.3, -0.3, "...4..4......4..")] },
    ],
    bass: &["r---------..r-..|r-----..s---f-a.", "r-----r-..r-..o-|r-----r-..s-..a.", "r--------------.|f-------s-----a."],
    comp: &["7-------........", "7-----..6-------", "..6-......5-....|..6-......5-..5-"], arp: &["0...2...3...1...", "0..2..3..2..1..2"],
    cells: &["8-------6---7---|5-------........", "....6---7---8---|7---------------", "7-----6---5-----|6---------......"],
    progs: &[Prog { minor: true, a: &[(0, M9), (0, M9), (8, J9), (8, J9)], b: &[(5, M9), (5, M9), (3, J9), (10, Sus)] }, Prog { minor: true, a: &[(8, J9), (8, J9), (10, Sus), (0, M9)], b: &[(5, M9), (7, M7), (8, J9), (8, J9)] }],
    forms: &[&[sec(Intro, 8, HATS | PAD | COMP | KICK, [0.4, 0.9], false, No), sec(Groove, 8, G | PAD | COMP, [0.9, 1.0], false, Call), sec(Drop, 8, G | BASS | COMP | TOP, [1.0, 1.0], false, No), sec(Drop, 8, G | BASS | COMP | TOP | PERC | ARP, [1.1, 1.1], false, Both), sec(Lift, 8, G | BASS | PAD | TOP | PERC, [1.1, 1.2], true, Full), sec(Lift, 8, G | BASS | PAD | TOP | ARP, [1.1, 1.2], true, High), sec(Break, 16, PAD | COMP | ARP, [1.0, 0.7], false, Both), sec(Build, 8, KICK | BACK | COMP | PAD, [0.4, 1.4], true, Bits), sec(Drop, 8, G | BASS | COMP | TOP | PERC, [1.2, 1.2], false, Full), sec(Drop, 8, G | BASS | COMP | TOP | ARP | PAD, [1.2, 1.3], true, High), sec(Bridge, 8, G | BASS | PERC, [1.0, 1.0], false, Call), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.3], false, High), sec(Outro, 8, G | PERC, [0.8, 0.4], false, No)]],
    basses: &[REESE], comps: &[EP, STAB], pads: &[PAD1, STRINGS], leads: &[FLUTE, SOFTLEAD], answers: &[BELL], arps: &[CHIME, PLUCK],
};
pub static STYLES: &[&Book] = &[&HOUSE, &FUNK, &DISCO, &DEMBOW, &HIPHOP, &AFRO, &ROLLER];
#[cfg(test)]
mod tests { use super::*;
    /// Every pattern has whole bars, and every rhythm cell has two bars.
    #[test] fn patterns() { for b in STYLES { let n = 4 * b.per; let whole = |p: &str| { let k = p.bytes().filter(|c| *c != b'|').count(); assert!(k > 0 && k % n == 0, "{}: {p} has {k} steps", b.name); assert!(!p.contains(' '), "{}: {p}", b.name); k / n }; for g in b.grooves { for p in [g.kick, g.snare, g.clap, g.hat, g.open, g.shaker, g.rim] { whole(p); } for p in g.perc { whole(p.3); } } for p in b.bass.iter().chain(b.comp).chain(b.arp) { whole(p); } for p in b.cells { assert_eq!(whole(p), 2, "{}: {p}", b.name); } for f in b.forms { let bars: usize = f.iter().map(|s| s.bars).sum(); let secs = bars as f64 * 240.0 / b.bpm[0]; println!("{} {bars} bars, {secs:.0} s", b.name); } } }
}
