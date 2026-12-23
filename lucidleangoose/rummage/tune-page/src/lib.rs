//! WebAssembly surface of the music (rummage::d3::tune) for the app: src/engine/ana/sound.js. The truth of the beat goes only to the display, never to
//! the dancer. It is a file of its own, so that dance.wasm (body, ears, band) stays as it is. Record: docs/people-body/dance-music.md
use rummage::d3::{book::STYLES, tune::*};
static mut TUNE: Option<Tune> = None; static mut OUT: Vec<f32> = Vec::new();
#[allow(static_mut_refs)] fn tune() -> &'static mut Tune { unsafe { TUNE.as_mut().unwrap() } }
fn which(style: i32) -> usize { if style < 0 { ANY } else { style as usize } }
/// A song: samples each second, style (-1: a new one for each song), number. Returns its tempo.
#[no_mangle] pub extern "C" fn t_new(fs: f64, style: i32, seed: f64) -> f64 { let t = Tune::new(fs, which(style), seed as u64); let b = t.bpm; unsafe { TUNE = Some(t); } b }
/// Go over to another song at the next bar.
#[no_mangle] pub extern "C" fn t_go(style: i32) { tune().go(which(style)); }
/// Make n samples: n for the left side, then n for the right side.
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn t_play(n: usize) -> *const f32 { let t = tune(); unsafe { OUT.resize(2 * n, 0.0); for i in 0..n { let [a, b] = t.both(); OUT[i] = a; OUT[n + i] = b; } OUT.as_ptr() } }
/// 0 beats so far, 1 beats a minute, 2 strength, 3 it plays, 4 number of surprises, 5 style, 6 section (0 intro, groove, lift, break, build, drop, bridge, 7 outro), 7 key.
#[no_mangle] pub extern "C" fn t_truth(k: u32) -> f64 { let t = tune(); match k { 0 => t.beat, 1 => t.bpm, 2 => t.drive, 3 => t.on as u8 as f64, 4 => t.events.len() as f64, 5 => t.style() as f64, 6 => t.place().0 as u8 as f64, _ => t.key().0 as f64 } }
/// 0 tempo, 1 swing, 2 chance of a surprise in each four bars.
#[no_mangle] pub extern "C" fn t_set(k: u32, x: f64) { let t = tune(); match k { 0 => t.tempo(x), 1 => t.swing(x), _ => t.wild = x.clamp(0.0, 1.0) } }
/// 0 tempo, 1 stop, 2 fill, 3 few parts, 4 all parts, 5 drums alone, 6 a breath, 7 half speed, 8 a higher key.
#[no_mangle] pub extern "C" fn t_event(k: u32) { tune().event([Turn::Jump, Turn::Stop, Turn::Fill, Turn::Quiet, Turn::Loud, Turn::Drop, Turn::Breath, Turn::Half, Turn::Up][k as usize % 9]); }
#[no_mangle] pub extern "C" fn t_styles() -> u32 { STYLES.len() as u32 }
