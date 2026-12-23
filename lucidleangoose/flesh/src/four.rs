//! Four numbers side by side: SIMD in WebAssembly, plain loops elsewhere. The arithmetic is the same.
use std::ops::*;
#[cfg(target_arch = "wasm32")] mod raw {
    use core::arch::wasm32::*;
    pub type R = v128;
    macro_rules! two { ($($n:ident $f:ident),*) => { $(#[inline(always)] pub fn $n(a: R, b: R) -> R { $f(a, b) })* } }
    two!(add f32x4_add, sub f32x4_sub, mul f32x4_mul, div f32x4_div, max f32x4_pmax);
    #[inline(always)] pub fn of(a: f32) -> R { f32x4_splat(a) }
    #[inline(always)] pub fn sqrt(a: R) -> R { f32x4_sqrt(a) }
    #[inline(always)] pub fn pick(c: R, a: R, b: R) -> R { v128_bitselect(a, b, f32x4_gt(c, f32x4_splat(0.0))) }
    #[inline(always)] pub fn some(a: R) -> bool { v128_any_true(f32x4_gt(a, f32x4_splat(0.0))) }
    #[inline(always)] pub fn get(p: &[f32; 4]) -> R { unsafe { v128_load(p.as_ptr() as *const v128) } }
    #[inline(always)] pub fn put(p: &mut [f32; 4], a: R) { unsafe { v128_store(p.as_mut_ptr() as *mut v128, a) } }
    #[inline(always)] pub fn turn(m: [R; 4]) -> [R; 4] {
        let (a, b) = (i32x4_shuffle::<0, 4, 1, 5>(m[0], m[1]), i32x4_shuffle::<2, 6, 3, 7>(m[0], m[1])); let (c, d) = (i32x4_shuffle::<0, 4, 1, 5>(m[2], m[3]), i32x4_shuffle::<2, 6, 3, 7>(m[2], m[3]));
        [i64x2_shuffle::<0, 2>(a, c), i64x2_shuffle::<1, 3>(a, c), i64x2_shuffle::<0, 2>(b, d), i64x2_shuffle::<1, 3>(b, d)] }
}
#[cfg(not(target_arch = "wasm32"))] mod raw {
    pub type R = [f32; 4]; use std::array::from_fn;
    macro_rules! two { ($($n:ident $o:tt),*) => { $(#[inline(always)] pub fn $n(a: R, b: R) -> R { from_fn(|i| a[i] $o b[i]) })* } }
    two!(add +, sub -, mul *, div /);
    #[inline(always)] pub fn max(a: R, b: R) -> R { from_fn(|i| if a[i] < b[i] { b[i] } else { a[i] }) }
    #[inline(always)] pub fn of(a: f32) -> R { [a; 4] }
    #[inline(always)] pub fn sqrt(a: R) -> R { a.map(f32::sqrt) }
    #[inline(always)] pub fn pick(c: R, a: R, b: R) -> R { from_fn(|i| if c[i] > 0.0 { a[i] } else { b[i] }) }
    #[inline(always)] pub fn some(a: R) -> bool { a.iter().any(|x| *x > 0.0) }
    #[inline(always)] pub fn get(p: &[f32; 4]) -> R { *p }
    #[inline(always)] pub fn put(p: &mut [f32; 4], a: R) { *p = a }
    #[inline(always)] pub fn turn(m: [R; 4]) -> [R; 4] { from_fn(|i| from_fn(|j| m[j][i])) }
}
#[derive(Clone, Copy)] pub struct Q(raw::R);
macro_rules! op { ($($t:ident $f:ident $g:ident),*) => { $(impl $t for Q { type Output = Q; #[inline(always)] fn $f(self, b: Q) -> Q { Q(raw::$g(self.0, b.0)) } })* } }
op!(Add add add, Sub sub sub, Mul mul mul, Div div div);
impl Q {
    #[inline(always)] pub fn of(a: f32) -> Q { Q(raw::of(a)) }
    #[inline(always)] pub fn get(p: &[f32; 4]) -> Q { Q(raw::get(p)) }
    #[inline(always)] pub fn put(self, p: &mut [f32; 4]) { raw::put(p, self.0) }
    #[inline(always)] pub fn max(self, b: f32) -> Q { Q(raw::max(self.0, raw::of(b))) }
    #[inline(always)] pub fn sqrt(self) -> Q { Q(raw::sqrt(self.0)) }
    /// a where self > 0, else b
    #[inline(always)] pub fn pick(self, a: Q, b: Q) -> Q { Q(raw::pick(self.0, a.0, b.0)) }
    #[inline(always)] pub fn some(self) -> bool { raw::some(self.0) }
    /// Rows to columns.
    #[inline(always)] pub fn turn(m: [Q; 4]) -> [Q; 4] { raw::turn(m.map(|q| q.0)).map(Q) }
}
pub type V3 = [Q; 3];
#[inline(always)] pub fn sub(a: &V3, b: &V3) -> V3 { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
#[inline(always)] pub fn dot(a: &V3, b: &V3) -> Q { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
#[inline(always)] pub fn cross(a: &V3, b: &V3) -> V3 { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
