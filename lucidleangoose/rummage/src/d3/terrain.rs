//! A rolling trail in solver metres. The studio draws these exact cross sections.
//! Piecewise planar so that the contact normal matches each rendered slope.
use super::math::V3;
pub const DX: f64 = 0.16;
pub const COUNT: usize = 100;
#[derive(Clone)]
pub struct Terrain(pub [f64; COUNT]);
impl Terrain {
    pub fn new(seed: u32) -> Self {
        use crate::sim::Rng;
        let mut rng = Rng(seed as u64 + 98871);
        let mut h = [0.; COUNT];
        for i in (2..COUNT - 3).step_by(3) {
            let grade = rng.range(0.005, 0.022)
                * if (i / 3 + seed as usize) % 2 == 0 {
                    1.
                } else {
                    -1.
                };
            h[i] = grade * 0.48;
            h[i + 1] = grade;
            h[i + 2] = grade * 0.64;
        }
        Self(h)
    }
    pub fn sample(&self, x: f64) -> (f64, V3) {
        let at = (x / DX).clamp(0., (COUNT - 1) as f64);
        let i = (at as usize).min(COUNT - 2);
        let dy = self.0[i + 1] - self.0[i];
        let slope = dy / DX;
        let y = 1. / (1. + slope * slope).sqrt();
        (self.0[i] + (at - i as f64) * dy, [-slope * y, y, 0.])
    }
}
impl super::world::Sim {
    #[inline]
    pub fn surface(&self, x: f64) -> (f64, V3) {
        self.terrain
            .as_ref()
            .map_or((0., [0., 1., 0.]), |g| g.sample(x))
    }
}
