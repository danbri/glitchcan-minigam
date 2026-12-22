//! Many trials of one network on fixed cases, for practice reports and tests.
use super::{body::*, brain::*, eye, math::*, task::*, world::*}; use crate::sim::Rng; use std::sync::Arc;
/// Bins: `Page` = the start settings of ana.html, seeds 1 to n. `Check` = the validation cases of train3 (first case 1,000,000). `Of` = any set from a first case.
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Bins { Page, Check, Of(Set, u64) }
impl Bins { pub fn case(self, i: usize) -> Case { let i = i as u64; match self { Bins::Page => { let mut c = draw(Set::Practice, &mut Rng(8_800_000_000 + (i + 1) * 7919)); c.rim = 0.67; c.strength = 1.0; c.junk = 1; c } Bins::Check => draw(Set::Practice, &mut Rng(1_000_000 + 7919 * i)), Bins::Of(s, b) => draw(s, &mut Rng(b + 100_000_000 * SETS.iter().position(|x| *x == s).unwrap() as u64 + 7919 * i)) } } }
/// miss: mean belief error of the core (mm) up to the first grip; aim: the same, level part only, when the hand first goes below the rim;
/// off: the level distance from hand to core at the first touch or at the deepest point before it (mm); tries: descents into the bin.
#[derive(Clone, Copy, Default, Debug)] pub struct End { pub won: bool, pub fell: bool, pub had: bool, pub t: usize, pub miss: f64, pub aim: f64, pub off: f64, pub tries: usize }
pub fn trial(m: &Arc<Model>, r: &Arc<Vec<V3>>, pi: &Brain, c: Case, cut: Cut, lack: Cut, tr: &mut Trace) -> End {
    let mut e = Env::new(m, r, c, cut); e.lack = lack; let (mut z, mut n, mut inside, mut low) = (End::default(), 0.0, false, 9.0); let mut felt = false;
    while !e.done { pi.act(&mut e, tr); let (b, k, g) = (e.believed_core(), e.sim.objs[0].x, e.sim.grip()); let level = |a: V3, b: V3| 1e3 * ((a[0] - b[0]).powi(2) + (a[2] - b[2]).powi(2)).sqrt();
        if !e.had { z.miss += 1e3 * len(sub(b, k)); n += 1.0; } if g[1] < c.rim && !inside { if z.tries == 0 { z.aim = level(b, k); } z.tries += 1; inside = true; } if g[1] > c.rim + 0.02 { inside = false; }
        if !felt && g[1] < low { low = g[1]; z.off = level(g, k); } felt |= [FINGER, FINGER2, THUMB, PALM].iter().any(|b| e.sim.push(*b, CORE) > 0.05); }
    z.miss /= f64::max(n, 1.0); z.won = e.won; z.fell = e.fell; z.had = e.had; z.t = e.t; z }
pub fn trials(m: &Arc<Model>, pi: &Brain, bins: Bins, n: usize, cut: Cut, lack: Cut, th: usize) -> Vec<End> { let r = Arc::new(eye::rays()); let mut v: Vec<(usize, End)> = std::thread::scope(|s| { let h: Vec<_> = (0..th).map(|w| { let r = &r; s.spawn(move || { let mut tr = Trace::default(); (w..n).step_by(th).map(|i| (i, trial(m, r, pi, bins.case(i), cut, lack, &mut tr))).collect::<Vec<_>>() }) }).collect(); h.into_iter().flat_map(|h| h.join().unwrap()).collect() }); v.sort_by_key(|x| x.0); v.into_iter().map(|x| x.1).collect() }
/// One line of figures.
pub fn tell(v: &[End]) -> String { let n = v.len() as f64; let c = |f: fn(&End) -> bool| 100.0 * v.iter().filter(|x| f(x)).count() as f64 / n; let a = |f: fn(&End) -> f64| v.iter().map(f).sum::<f64>() / n; format!("wins {:.1} % ({} of {}) | falls {:.1} % | grip {:.1} % | belief error {:.0} mm, level error at the rim {:.0} mm | hand to core {:.0} mm | descents {:.2}", c(|x| x.won), v.iter().filter(|x| x.won).count(), v.len(), c(|x| x.fell), c(|x| x.had), a(|x| x.miss), a(|x| x.aim), a(|x| x.off), a(|x| x.tries as f64)) }
