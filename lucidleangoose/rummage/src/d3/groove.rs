//! Grooves made by chance: lessons for the learned ears only (family 25 of band.rs), never on the page and never for the dancer. Twenty written kinds of music were too few: the network learned the habits of
//! these kinds and was worse than the plain clock on other kinds. Here each track is a kind of its own: a few parts, each with its own sort of pattern and its own voice, over a part that shows the beat.
//! Written from general rules (metre, pulses, even spacing), not from the families that wait for the final test. Record: docs/people-body/dance.md, "The learned ears, third round".
use crate::sim::Rng;
/// Strength of a step in the bar, 0 to 3: first beat, other beats, half beats, the rest.
fn rank(i: usize, n: usize, per: usize) -> usize { if i == 0 || per == 4 && n == 16 && i == 8 { 0 } else if i % per == 0 { 1 } else if per == 4 && i % 2 == 0 { 2 } else { 3 } }
/// `n` steps in a bar, `per` steps in a beat. `low` drums or bass, `mid`, `high`: numbers of voices. h(step, voice, strength, layer)
pub fn write(r: &mut Rng, n: usize, per: usize, again: &mut Option<u64>, v: [&[usize]; 3], h: &mut dyn FnMut(usize, usize, f64, u8)) {
    // Both bars of a track have the same parts; only the free notes are drawn again.
    let own = r.next(); let seed = *again.get_or_insert(own); let mut p = Rng(seed); let mut free = Rng(own ^ 0x61); let any = |r: &mut Rng, k: usize| (r.u() * k as f64) as usize % k;
    let low = v[0][any(&mut p, v[0].len())]; let mid = v[1][any(&mut p, v[1].len())]; let beats = n / per; let plain = p.range(0.4, 1.0); let mut h = |i: usize, v: usize, vel: f64, layer: u8| h(i, v, if layer == 9 { vel * plain } else { vel }, layer % 9); // the beat is often not the loudest part
    match any(&mut p, 5) { // the part that shows the beat
        0 => for b in 0..beats { h(b * per, low, 1.0, 9); },
        1 => for b in 0..beats { h(b * per, if b % 2 == 0 { low } else { mid }, 1.0, 9); },
        2 => { h(0, low, 1.0, 9); for b in 1..beats { h(b * per, mid, 0.75, 9); } }
        3 => { h(0, low, 1.0, 9); for b in 1..beats { if p.u() < 0.6 { h(b * per, if p.u() < 0.5 { low } else { mid }, 0.8, 9); } } let hi = v[2][any(&mut p, v[2].len())]; for b in 0..beats { h(b * per, hi, 0.8, 9); } }
        _ => { let k = 3 + any(&mut p, 3); for i in 0..k { h(i * n / k, mid, 0.7, 9); } h(0, low, 1.0, 9); for b in 1..beats { if p.u() < 0.75 { h(b * per, low, 0.7, 9); } } } }
    let parts = 1 + any(&mut p, 5); for k in 0..parts { let layer = [0, 1, 1, 2, 2][k]; let set = v[[2, 1, 2, 0, 2][any(&mut p, 5)]]; let one = set[any(&mut p, set.len())]; let many = p.u() < 0.4; let loud = p.range(0.35, 1.2); let mut tone = |f: &mut Rng| if many { set[(f.u() * set.len() as f64) as usize % set.len()] } else { one };
        match any(&mut p, 4) {
            0 => { let every = [1, 2, per, 2 * per][any(&mut p, 4)]; let from = if p.u() < 0.45 { every / 2 } else { 0 }; for i in (from..n).step_by(every) { h(i, tone(&mut free), loud * if i % per == 0 { 1.0 } else { 0.7 }, layer); } } // a pulse, on or between the beats
            1 => { let c = 2 + any(&mut p, n / 2); let turn = if p.u() < 0.5 { 0 } else { any(&mut p, n) }; for i in 0..c { h((i * n / c + turn) % n, tone(&mut free), loud, layer); } } // even spacing, turned
            2 => { let w = [0.9, 0.65, 0.4, 0.2]; let more = p.range(0.5, 1.5); for i in 0..n { if free.u() < w[rank(i, n, per)] * more { h(i, tone(&mut free), loud * free.range(0.7, 1.1), layer); } } } // more hits on strong places
            _ => { let fixed: Vec<usize> = (0..n).filter(|_| p.u() < 0.35).collect(); for i in fixed { h(i, tone(&mut free), loud, layer); } } } } // a figure without order that comes again in each bar
}
