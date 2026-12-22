//! Prints random tubes and their formants for tools/check-sound.mjs.
use tonguegym::{lanes::Rng, sound::*};
fn main() { let mut r = Rng::new(5); for _ in 0..40 { let cm = r.range(14.0, 18.0); let mut k = [0f32; 6]; for x in k.iter_mut() { *x = r.range(-1.0, 1.0); } let a: [f32; NA] = std::array::from_fn(|i| { let u = i as f32 / NA as f32; let mut d = 1.6; for (j, q) in k.iter().enumerate() { d += 0.5 * q * libm::cosf((j + 1) as f32 * 3.14159 * u); } if u < 0.15 { d = 0.55; } d.max(0.12).powi(2) }); println!("{{\"cm\":{cm},\"a\":{a:?},\"f\":{:?}}}", formants(&a, cm)); } }
