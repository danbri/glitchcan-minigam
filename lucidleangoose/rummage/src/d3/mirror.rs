//! Left and right: the mirror image of senses, drives and the numbers of a judge, for every learner in this crate. One trial then also gives its mirror image (docs/people-body/dance.md, "Noise and mirror").
//! A map is a list: number i of the image is `sign[i] * x[from[i]] + add[i]`. Turned twice it must give the first values again (`twice`).
//! THE BODY IS NOT QUITE ITS OWN IMAGE: her right arm has a forearm turn, a wrist and fingers, her left arm ends in one stiff piece. These six joints keep their side. The map of a task belongs to the task: a thing with a side
//! (the hand that takes an apple) must not be mirrored.
use super::{body::*, dance::*, ears::NHEAR, world::Sim};
#[derive(Clone, Debug, Default, PartialEq)] pub struct Mirror { pub from: Vec<u16>, pub sign: Vec<f32>, pub add: Vec<f32> }
impl Mirror {
    pub fn len(&self) -> usize { self.from.len() } pub fn is_empty(&self) -> bool { self.from.is_empty() }
    /// One number: its place in the first values, counted from the start of this map.
    pub fn put(&mut self, from: usize, sign: f32) -> &mut Self { self.from.push(from as u16); self.sign.push(sign); self.add.push(0.0); self }
    /// n numbers that are the same in the image.
    pub fn same(&mut self, n: usize) -> &mut Self { self.signs(&vec![1.0; n]) }
    /// Numbers that keep their place, each with its sign.
    pub fn signs(&mut self, s: &[f32]) -> &mut Self { let a = self.len(); for (i, s) in s.iter().enumerate() { self.put(a + i, *s); } self }
    /// Two blocks, right and left, that change places; each number of a block with its sign.
    pub fn swap(&mut self, s: &[f32]) -> &mut Self { let (a, n) = (self.len(), s.len()); for (i, s) in s.iter().enumerate() { self.put(a + n + i, *s); } for (i, s) in s.iter().enumerate() { self.put(a + i, *s); } self }
    /// Sectors of a circle: sector i has its middle at i, so it goes to -i.
    pub fn circle(&mut self, n: usize) -> &mut Self { let a = self.len(); for i in 0..n { self.put(a + (n - i) % n, 1.0); } self }
    /// Another map behind this one.
    pub fn join(&mut self, o: &Mirror) -> &mut Self { let a = self.len(); for i in 0..o.len() { self.put(a + o.from[i] as usize, o.sign[i]); } let l = self.len(); self.add[l - o.len()..].copy_from_slice(&o.add); self }
    pub fn turn(&self, x: &[f32], y: &mut [f32]) { assert!(x.len() == self.len() && y.len() == self.len()); for i in 0..y.len() { y[i] = self.sign[i] * x[self.from[i] as usize] + self.add[i]; } }
    pub fn of(&self, x: &[f32]) -> Vec<f32> { let mut y = vec![0.0; x.len()]; self.turn(x, &mut y); y }
    /// The largest error after two turns, over all numbers.
    pub fn twice(&self, x: &[f32]) -> f32 { self.of(&self.of(x)).iter().zip(x).map(|(a, b)| (a - b).abs()).fold(0.0, f32::max) }
}
/// The joint on the other side, and the sign of its angle. The left arm has no joints for the six of the right hand and forearm: these stay.
pub fn joint(j: usize) -> (usize, f32) { match j { 1 | 2 => (j, -1.0), ARM..=6 => (j + LARM - ARM, 1.0), LARM..=16 => (j + ARM - LARM, 1.0), RLEG..=22 => (j + LLEG - RLEG, 1.0), LLEG..=28 => (j + RLEG - LLEG, 1.0), 30 => (30, -1.0), _ => (j, 1.0) } }
/// For each joint a number with its sign (an angle, a speed, a wish for a torque).
pub fn joints() -> Mirror { let mut m = Mirror::default(); for j in 0..BJ { let (o, s) = joint(j); m.put(o, s); } m }
/// Lengths of the first muscle of each joint. At a joint of the middle the length of the first muscle in the image is the length of its opponent: minus the change from the middle, so a constant comes in.
pub fn lengths(s: &Sim, scale: f32) -> Mirror { let mut m = joints(); for j in [1, 2, 30] { m.add[j] = 2.0 * scale * middle(s, j) as f32; } m }
fn middle(s: &Sim, j: usize) -> f64 { let mut s = s.clone(); s.q[j] = 0.0; s.ground(); s.len[2 * j] - 1.0 }
/// For each muscle a number that is not an angle (a force, a capacity): at a joint of the middle the two muscles change places.
pub fn muscles() -> Mirror { let mut m = Mirror::default(); for j in 0..BJ { let (o, s) = joint(j); for k in 0..2 { m.put(2 * o + if s < 0.0 { 1 - k } else { k }, 1.0); } } m }
/// A place or a speed: forward, up, to her right. A rate of turn is the other way round: `TURN`.
pub const PLACE: [f32; 3] = [1.0, 1.0, -1.0]; pub const TURN: [f32; 3] = [-1.0, -1.0, 1.0];
/// The dancer: her senses (`Dancer::sense`), in the same order.
pub fn senses(s: &Sim) -> Mirror { let mut m = Mirror::default(); let frame = |m: &mut Mirror| { m.signs(&[1.0, -1.0]).signs(&TURN).signs(&[-1.0]); };
    m.join(&lengths(s, 3.0)).join(&joints()).join(&muscles()).swap(&[1.0; 4]); frame(&mut m); frame(&mut m); m.same(1).signs(&PLACE).signs(&PLACE).swap(&PLACE).signs(&[1.0, -1.0, -1.0]);
    let limbs = |m: &mut Mirror| { m.swap(&[1.0]).same(1).swap(&[1.0]); }; limbs(&mut m); limbs(&mut m); assert_eq!(m.len(), NSEE); m.same(NHEAR + NFEEL + NSTYLE).signs(&[-1.0, -1.0, 1.0]);
    m.circle(12); for _ in 0..3 { m.circle(4); } m.circle(12).circle(12).swap(&[1.0; 6]).swap(&[1.0]); { let a = m.len(); for foot in 0..2 { for c in [0, 1, 2, 3, 5, 4] { m.put(a + 6 * (1 - foot) + c, 1.0); } } } m.same(4).swap(&[1.0; 4]).signs(&[-1.0; 6]).signs(&[1.0, -1.0]); assert_eq!(m.len(), NBLIND); m.signs(&[-1.0, 1.0]).same(2); assert_eq!(m.len(), NIN); m }
/// All that the judge sees (`Env::critic`): her senses, then the motions against the true beat, the size of the motions and the mean posture, the kind of dance.
pub fn critic(s: &Sim) -> Mirror { let mut m = senses(s); let n = 2 * NR4; for f in [1.0, -1.0, -1.0, -1.0, -1.0, 1.0, -1.0] { m.signs(&vec![f; n]); } let hand: Vec<f32> = PLACE.iter().flat_map(|f| vec![*f; n]).collect(); m.swap(&hand).same(12); m.same(7).swap(&[1.0; 3]).same(2).swap(&[1.0]).swap(&[1.0]).same(3).same(NKIND + 1).swap(&[1.0]); assert_eq!(m.len(), NCRIT); m }
/// Her drives (NDO numbers): muscles, three stiffnesses, the wish for the weight and the knees, a step now, its way (outward counts from the foot, a turn does not).
pub fn drives() -> Mirror { let mut m = Mirror::default(); for j in PAIRS { let (o, s) = joint(j); m.put(PAIRS.iter().position(|p| *p == o).unwrap(), s); } m.same(3).signs(&[-1.0, 1.0, 1.0, 1.0, 1.0, -1.0]); assert_eq!(m.len(), NDO); m }
#[cfg(test)] mod tests { use super::*; use crate::{d3::people::*, sim::Rng}; use std::sync::Arc;
    #[test] fn turned_twice_gives_the_first_values() { let s = Dancer::new(&Arc::new(person(&CAST[0])), 1.0, 1, [0.5; NSTYLE]).sim; let mut r = Rng(7); for (n, m) in [("senses", senses(&s)), ("judge", critic(&s)), ("drives", drives()), ("joints", joints()), ("muscles", muscles()), ("lengths", lengths(&s, 1.0))] {
        for i in 0..m.len() { let f = m.from[i] as usize; assert_eq!(m.from[f] as usize, i, "{n} {i}"); assert_eq!(m.sign[f], m.sign[i], "{n} {i}"); assert!((m.sign[i] * m.add[f] + m.add[i]).abs() < 1e-6, "{n} {i}"); } for _ in 0..100 { let x: Vec<f32> = (0..m.len()).map(|_| r.normal() as f32).collect(); assert!(m.twice(&x) < 1e-6, "{n}"); } } }
}
