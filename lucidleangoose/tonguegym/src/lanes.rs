//! `F<L>`: one number for each of L trials that run side by side. The compiler turns the loops into SIMD. With L = 1 (the page)
//! the arithmetic is the same.
use std::ops::*;
#[derive(Clone, Copy, Debug, PartialEq)]
#[repr(align(32))]
pub struct F<const L: usize>(pub [f32; L]);
macro_rules! op { ($t:ident, $f:ident, $ta:ident, $fa:ident, $o:tt) => {
    impl<const L: usize> $t for F<L> { type Output = Self; #[inline(always)] fn $f(mut self, b: Self) -> Self { for i in 0..L { self.0[i] = self.0[i] $o b.0[i]; } self } }
    impl<const L: usize> $t<f32> for F<L> { type Output = Self; #[inline(always)] fn $f(mut self, b: f32) -> Self { for i in 0..L { self.0[i] = self.0[i] $o b; } self } }
    impl<const L: usize> $ta for F<L> { #[inline(always)] fn $fa(&mut self, b: Self) { *self = *self $o b; } } } }
op!(Add, add, AddAssign, add_assign, +);
op!(Sub, sub, SubAssign, sub_assign, -);
op!(Mul, mul, MulAssign, mul_assign, *);
op!(Div, div, DivAssign, div_assign, /);
impl<const L: usize> Neg for F<L> { type Output = Self; #[inline(always)] fn neg(mut self) -> Self { for i in 0..L { self.0[i] = -self.0[i]; } self } }
impl<const L: usize> F<L> {
    pub const O: Self = F([0.0; L]);
    #[inline(always)] pub fn of(x: f32) -> Self { F([x; L]) }
    #[inline(always)] pub fn max(mut self, b: f32) -> Self { for i in 0..L { self.0[i] = if self.0[i] > b { self.0[i] } else { b }; } self }
    #[inline(always)] pub fn min(mut self, b: f32) -> Self { for i in 0..L { self.0[i] = if self.0[i] < b { self.0[i] } else { b }; } self }
    #[inline(always)] pub fn sqrt(mut self) -> Self { for i in 0..L { self.0[i] = self.0[i].sqrt(); } self }
    #[inline(always)] pub fn inv(mut self) -> Self { for i in 0..L { self.0[i] = 1.0 / self.0[i]; } self }
    /// a where self > 0, else b
    #[inline(always)] pub fn pick(mut self, a: Self, b: Self) -> Self { for i in 0..L { self.0[i] = if self.0[i] > 0.0 { a.0[i] } else { b.0[i] }; } self }
}
pub type V3<const L: usize> = [F<L>; 3];
#[inline(always)] pub fn sub<const L: usize>(a: &V3<L>, b: &V3<L>) -> V3<L> { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
#[inline(always)] pub fn dot<const L: usize>(a: &V3<L>, b: &V3<L>) -> F<L> { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }

/// xorshift64*, the same as in rummage
#[derive(Clone)]
pub struct Rng(pub u64);
impl Rng {
    pub fn new(s: u64) -> Rng { let mut r = Rng(s.wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ 0x1234_5678_9ABC_DEF1); for _ in 0..4 { r.next(); } r }
    pub fn next(&mut self) -> u64 { if self.0 == 0 { self.0 = 1; } self.0 ^= self.0 >> 12; self.0 ^= self.0 << 25; self.0 ^= self.0 >> 27; self.0.wrapping_mul(0x2545F4914F6CDD1D) }
    pub fn u(&mut self) -> f32 { ((self.next() >> 40) as f32) / 16_777_216.0 }
    pub fn range(&mut self, a: f32, b: f32) -> f32 { a + (b - a) * self.u() }
    pub fn below(&mut self, n: usize) -> usize { ((self.next() >> 33) as usize) % n }
    pub fn normal(&mut self) -> f32 { let a = self.u().max(1e-7) as f64; let b = self.u() as f64; (libm::sqrt(-2.0 * libm::log(a)) * libm::cos(std::f64::consts::TAU * b)) as f32 }
}
