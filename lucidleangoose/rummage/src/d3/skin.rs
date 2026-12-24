//! Touch on the whole body: which part of her skin is pressed, and how hard. For falling, lying, getting up, and later for furniture: any contact counts, with the ground, with a thing, or with herself.
//! docs/people-body/fall-well.md, "What she must feel". The feet have their own sense (eight points of the soles, task.rs) and are not here.
use super::{body::*, math::*, world::*};
pub const PLACES: [&str; 19] = ["right hand", "left hand", "right forearm", "left forearm", "right elbow", "left elbow", "right shoulder and upper arm", "left shoulder and upper arm", "right knee", "left knee", "right shin", "left shin", "right thigh", "left thigh", "seat", "belly and front of the hips", "back", "chest", "head"];
pub const TOUCHES: usize = PLACES.len();
/// The place on the skin of a point `p` on link `b`, in the frame of the link. Links 5 to 7 are the digits of the right hand; the left hand is a part of the left forearm link.
pub fn place(b: usize, p: V3) -> Option<usize> { Some(match b { PALM | FINGER | FINGER2 | THUMB => 0, FORE => if p[1] > -0.06 { 4 } else { 2 }, 9 => if p[1] < -0.235 { 1 } else if p[1] > -0.06 { 5 } else { 3 }, UPPER => if p[1] < -0.24 { 4 } else { 6 }, LUPPER => if p[1] < -0.24 { 5 } else { 7 },
    RTHIGH => if p[1] < -0.38 { 8 } else { 12 }, 13 => if p[1] < -0.38 { 9 } else { 13 }, 11 => if p[1] > -0.06 { 8 } else { 10 }, 14 => if p[1] > -0.06 { 9 } else { 11 }, PELVIS => if p[0] < 0.03 { 14 } else { 15 }, CHEST => if p[0] < 0.0 { 16 } else { 17 }, HEAD => 18, _ => return None }) }
impl Sim {
    /// Force on each place now (N in the units of the body), without noise or delay: the caller adds those of her other senses.
    pub fn skin(&self) -> [f64; TOUCHES] { let mut o = [0.0; TOUCHES]; for c in &self.contacts { let f = c.lam[0] / DT; if f <= 0.0 { continue; } for b in [c.a, c.b] { if b < BB { if let Some(k) = place(b, tmv(&self.kin.r[b], sub(c.pt, self.kin.p[b]))) { o[k] += f; } } } } o }
}
#[cfg(test)] mod tests { use super::*; use std::sync::Arc;
    /// She lies still after a fall: the places carry her weight together, less what the feet carry.
    #[test] fn the_skin_carries_her_when_she_lies() { let c = Case { rim: 0.66, near: 40.0, side: 0.12, width: 0.34, span: 0.34, depth: 0.25, core: [0.5; 2], turn: 0.0, strength: 1.0, mu: 0.8, junk: 0, push: [-80.0, 0.0], when: 24, light: 1.0, seed: 5, steps: false, dull: 0.0, weary: -1.0 };
        let mut s = Sim::new(Arc::new(ana().with(FIRM_FEET + FLESH)), c); s.asleep = true; for _ in 0..240 * 9 { s.step(&[0.0; NM], &[0.0; NJ]); if s.fallen() { s.drop(); } } assert!(s.fallen() && s.finite());
        let up: f64 = s.contacts.iter().filter(|c| c.b == GROUND).map(|c| c.lam[0] / DT).sum(); assert!((up / (MASS * G) - 1.0).abs() < 0.05, "ground force {up}"); let own: f64 = s.contacts.iter().filter(|c| c.b < NB).map(|c| c.lam[0] / DT).sum(); let feet: f64 = s.contacts.iter().filter(|c| c.b == GROUND && (c.a == RFOOT || c.a == LFOOT)).map(|c| c.lam[0] / DT).sum();
        let all: f64 = s.skin().iter().sum(); assert!(all >= up - feet - 1.0 && all <= up - feet + 2.0 * own + 1.0, "skin {all}, ground {up}, feet {feet}, herself {own}"); }
}
