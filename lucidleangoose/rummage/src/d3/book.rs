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
const SUBBASS: Patch = Patch { osc: Osc::Saw, sub: 0.6, a: 0.004, d: 0.5, s: 0.55, r: 0.05, cut: 560.0, track: 0.5, env: 2.5, fd: 0.15, q: 1.2, steep: true, drive: 2.4, amp: 0.76, wide: 0.0, rev: 0.0, ..PLAIN };
const ORGANBASS: Patch = Patch { osc: Osc::Add([(1.0, 1.0, 0.7), (2.0, 0.8, 0.40), (3.0, 0.6, 0.24), (4.0, 0.42, 0.16), (6.0, 0.22, 0.09)]), a: 0.003, d: 0.6, s: 0.35, r: 0.05, drive: 2.2, amp: 0.88, wide: 0.0, rev: 0.0, ..PLAIN };
const EP: Patch = Patch { osc: Osc::Fm(2.2, 0.6, 14.0, 0.22, 0.05), a: 0.002, d: 1.3, s: 0.0, r: 0.14, drive: 0.4, hp: 120.0, amp: 0.30, wide: 0.5, rev: 0.16, dly: 0.06, cho: 0.55, ..PLAIN };
const STAB: Patch = Patch { osc: Osc::Saw, many: 3, det: 9.0, a: 0.003, d: 0.24, s: 0.12, r: 0.12, cut: 1300.0, track: 0.3, env: 2.1, fd: 0.16, q: 0.9, steep: true, hp: 170.0, amp: 0.21, wide: 0.5, rev: 0.24, dly: 0.20, cho: 0.4, ..PLAIN };
const ORGAN: Patch = Patch { osc: Osc::Add([(1.0, 0.7, 0.0), (2.0, 0.55, 0.0), (3.0, 0.4, 0.10), (4.0, 0.25, 0.0), (6.0, 0.12, 0.06)]), a: 0.003, d: 0.5, s: 0.7, r: 0.05, drive: 0.6, hp: 150.0, amp: 0.20, wide: 0.4, rev: 0.18, dly: 0.05, cho: 0.5, ..PLAIN };
const PAD1: Patch = Patch { osc: Osc::Saw, many: 3, det: 13.0, a: 0.45, d: 2.0, s: 0.8, r: 0.8, cut: 1600.0, track: 0.3, env: 0.0, q: 0.6, steep: true, hp: 220.0, amp: 0.06, wide: 0.8, rev: 0.40, cho: 0.8, ..PLAIN };
const FLUTE: Patch = Patch { osc: Osc::Add([(1.0, 1.0, 0.0), (2.0, 0.28, 0.0), (3.0, 0.14, 0.0), (4.0, 0.05, 0.0), (5.0, 0.03, 0.0)]), noise: 0.035, a: 0.028, d: 0.6, s: 0.75, r: 0.14, vib: 9.0, hp: 250.0, amp: 0.17, wide: 0.0, rev: 0.32, dly: 0.24, cho: 0.15, ..PLAIN };
const SOFTLEAD: Patch = Patch { osc: Osc::Pulse(0.32), many: 2, det: 7.0, a: 0.006, d: 0.5, s: 0.55, r: 0.12, cut: 2300.0, track: 0.6, env: 1.3, fd: 0.22, q: 0.9, vib: 8.0, glide: 0.018, hp: 220.0, amp: 0.125, wide: 0.0, rev: 0.24, dly: 0.28, cho: 0.25, ..PLAIN };
const BELL: Patch = Patch { osc: Osc::Fm(1.1, 0.30, 4.0, 0.22, 0.09), a: 0.002, d: 0.75, s: 0.0, r: 0.25, hp: 250.0, amp: 0.27, wide: 0.2, rev: 0.30, dly: 0.30, cho: 0.2, ..PLAIN };
const PLUCK: Patch = Patch { osc: Osc::Saw, many: 2, det: 8.0, a: 0.002, d: 0.20, s: 0.0, r: 0.10, cut: 1000.0, track: 0.5, env: 2.6, fd: 0.09, q: 1.2, steep: true, hp: 200.0, amp: 0.19, wide: 0.7, rev: 0.16, dly: 0.30, cho: 0.2, ..PLAIN };

const CHIME: Patch = Patch { amp: 0.46, d: 0.45, wide: 0.7, ..BELL };

// ---------- house ----------
pub use Kind::*; pub use Mel::*; use K::*;
pub const G: u32 = KICK | BACK | HATS;
static HOUSE: Book = Book {
    name: "House", bpm: [119.0, 125.0], per: 4, swing: [0.06, 0.20], lag: [0.0, 3.0, -2.0, 2.0, 5.0, 4.0, 6.0], duck: 0.55, gain: 1.0,
    kits: &[Kit { kick: [48.0, 175.0, 0.030, 0.150, 0.8, 1.1], snare: [190.0, 0.5, 0.55, 0.10, 1700.0], hat: [0.030, 0.150, 7400.0], mix: [0.55, 0.52, 0.72, 0.56, 0.50, 0.62, 0.26, 0.26, 0.10, 0.26] }, Kit { kick: [52.0, 210.0, 0.024, 0.125, 1.0, 1.5], snare: [205.0, 0.45, 0.6, 0.09, 1900.0], hat: [0.024, 0.120, 8000.0], mix: [0.53, 0.52, 0.72, 0.58, 0.50, 0.64, 0.28, 0.24, 0.09, 0.26] }],
    grooves: &[
        Groove { kick: "9...9...9...9...|9...9...9...9..4", snare: ".......2........|.......2.2.....3", clap: "....8.......8...", hat: "4.2.4.2.4.2.4.23", open: "..7...7...7...7.", shaker: "4253425342534253", rim: "...5..5....5..4.|...5..5...5...5.", perc: &[(Hit::Conga, 1.0, -0.35, "......7..6......|......7..6...6.."), (Hit::Conga, 1.34, 0.3, "..3........4..5.|..3.....3..4..5."), (Hit::Slap, 1.0, 0.1, "....5.......5...")] },
        Groove { kick: "9...9...9...9...", snare: "..........2.....|...2......2..2..", clap: "....8.......8...|....8.......8..3", hat: "42.342.342.342.3", open: "..7...7...7...6.", shaker: "3.523.523.523.52", rim: "5..5..5...5..5..|5..5..5...5.5...", perc: &[(Hit::Conga, 1.0, -0.4, "...6......65....|...6......6..5.."), (Hit::Conga, 1.5, 0.35, ".4......4.......|.4......4......4"), (Hit::Block, 1.0, 0.5, "..............5.|..........5...5.")] },
    ],
    bass: &["..r-..r-..r-..o-|..r-..r-..f-s-o-", "r-..r-.o..r-..s.|r-..r-.o..f-s.a.", "r-.r..r-..r.o.s.|r-.r..r-..f.s.a.", "..r-.rr...o-..r.|..r-.rr...s-f.a."],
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
        &[sec(Intro, 8, KICK | HATS | COMP | PERC, [0.18, 0.75], false, No), sec(Groove, 8, G | BASS | COMP | PERC, [0.7, 0.9], false, No), sec(Groove, 8, G | BASS | COMP | PERC | TOP, [0.9, 1.0], false, Call), sec(Lift, 8, G | BASS | COMP | PERC | ARP | TOP, [1.0, 1.0], true, Both), sec(Break, 8, COMP | PAD | ARP, [1.0, 0.7], false, Call), sec(Build, 4, KICK | BACK | COMP | PAD | ARP, [0.35, 1.5], true, Bits), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.2], false, Full), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP, [1.2, 1.3], false, High), sec(Bridge, 8, KICK | HATS | PERC | BASS | ARP, [0.8, 1.0], true, No), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.2], false, Both), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP | PAD, [1.2, 1.3], true, High), sec(Outro, 8, KICK | BACK | HATS | PERC | BASS, [0.8, 0.3], false, No)],
        &[sec(Intro, 4, KICK | COMP | PERC, [0.25, 0.6], false, No), sec(Intro, 4, KICK | HATS | COMP | PERC | BASS, [0.6, 0.9], false, No), sec(Groove, 8, G | BASS | COMP | PERC, [0.9, 1.0], false, Call), sec(Groove, 8, G | BASS | PERC | ARP | TOP, [1.0, 1.0], false, No), sec(Lift, 8, G | BASS | COMP | PERC | TOP | PAD, [1.0, 1.2], true, Full), sec(Bridge, 8, KICK | HATS | PERC | BASS, [0.7, 0.7], false, Call), sec(Build, 8, KICK | BACK | COMP | ARP | PAD, [0.3, 1.5], true, Bits), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP, [1.2, 1.2], false, Full), sec(Drop, 8, G | BASS | COMP | PERC | TOP | PAD, [1.2, 1.3], true, High), sec(Break, 8, PAD | COMP | HATS, [0.8, 0.6], false, Both), sec(Build, 4, KICK | BACK | COMP | PAD, [0.35, 1.5], true, Bits), sec(Drop, 8, G | BASS | COMP | PERC | TOP | ARP | PAD, [1.3, 1.3], false, High), sec(Outro, 8, KICK | BACK | HATS | PERC | BASS, [0.8, 0.3], false, No)],
    ],
    basses: &[SUBBASS, ORGANBASS], comps: &[EP, STAB, ORGAN], pads: &[PAD1], leads: &[SOFTLEAD, FLUTE], answers: &[BELL, EP], arps: &[PLUCK, CHIME],
};
pub static STYLES: &[&Book] = &[&HOUSE];
