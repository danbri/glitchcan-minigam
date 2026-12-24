//! Steps that she decides herself, and turning on the spot. DESIGNED: the way of the foot through the air and the balance on one leg are the step reflex of `step.rs`.
//! The network decides when, which foot, where it lands and how far it turns. The reflexes know only one forward direction, so the whole body is turned back to it, as a map that turns with the
//! walker: nothing moves in the room. Record: docs/people-body/dance.md
use super::{math::*, step::*, world::*};
fn about(p: V3, o: V3, c: f64, s: f64) -> V3 { let d = sub(p, o); [o[0] + c * d[0] + s * d[2], p[1], o[2] - s * d[0] + c * d[2]] }
/// Turn a direction by `a` about the vertical (positive to her left).
pub fn spin(v: V3, a: f64) -> V3 { about(v, [0.0; 3], libm::cos(a), libm::sin(a)) }
impl Sim {
    /// Yaw of a link (rad), positive to her left.
    pub fn yaw_of(&self, b: usize) -> f64 { let r = &self.kin.r[b]; libm::atan2(-r[2][0], r[0][0]) }
    /// Turn the map: the whole body and its contacts by `a` about the vertical line through `o`.
    pub fn reframe(&mut self, a: f64, o: V3) { let (c, s) = (libm::cos(a), libm::sin(a)); self.x = about(self.x, o, c, s); for k in [0, 3] { let v = spin([self.qd[k], self.qd[k + 1], self.qd[k + 2]], a); for i in 0..3 { self.qd[k + i] = v[i]; } }
        let (h, z) = (libm::cos(0.5 * a), libm::sin(0.5 * a)); let q = self.quat; self.quat = [h * q[0] - z * q[2], h * q[1] + z * q[3], h * q[2] + z * q[0], h * q[3] - z * q[1]];
        self.turn_contacts(|p| about(p, o, c, s), |v| spin(v, a)); if let Some(st) = &mut self.stepper { st.from = about(st.from, o, c, s); st.to = about(st.to, o, c, s); st.yaw += a; st.yaw0 += a; } self.kin(); }
    /// Ask for a step with foot `n` (0 right): landing place against its home beside the other foot (forward, outward; m) and turn against the other foot (rad, positive to her left). Nothing happens while a step runs.
    pub fn ask_step(&mut self, n: usize, way: [f64; 2], turn: f64) -> bool { let ok = self.stands(); let Some(st) = &mut self.stepper else { return false }; if st.phase != Phase::Quiet || !ok { return false; } st.phase = Phase::Shift; st.led = true; st.t = 0.0; st.leg = n; st.ask = [way[0], way[1], turn]; true }
}
#[cfg(test)] mod tests { use super::*; use crate::d3::{dance::*, people::*};
    #[test] fn a_turned_map_changes_nothing_in_the_room() { let m = std::sync::Arc::new(person(&CAST[0])); let mut a = Dancer::new(&m, 1.0, 1, [0.5; NSTYLE]).sim; for _ in 0..100 { a.step(&[0.0; crate::d3::body::NM], &[0.0; crate::d3::body::NJ]); } let c = a.kin.com; let h = a.yaw_of(0); let v = a.kin.vcom; a.reframe(0.7, [0.0; 3]); assert!((a.yaw_of(0) - h - 0.7).abs() < 1e-9); let d = spin(c, 0.7); assert!(len(sub(a.kin.com, d)) < 1e-9); assert!(len(sub(a.kin.vcom, spin(v, 0.7))) < 1e-9); a.reframe(-0.7, [0.0; 3]); assert!(len(sub(a.kin.com, c)) < 1e-9); } }
