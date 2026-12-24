//! One number for the sound and the beat of all families of band.rs except the grooves: compare it before and after a change of that file. bandsame
use rummage::d3::band::*;
fn main() { let mut h = 0xcbf29ce484222325u64; let mut add = |x: u64| { h = (h ^ x).wrapping_mul(0x100000001b3); }; for f in (0..18).chain([NOISE]) { for seed in 0..4u64 { let mut b = Band::new(16000.0, f, 1000 + 77 * seed); b.wild = 0.3; for _ in 0..16000 * 12 { add(b.next().to_bits() as u64); add(b.beat.to_bits()); } } } println!("band {h:016x}"); }
