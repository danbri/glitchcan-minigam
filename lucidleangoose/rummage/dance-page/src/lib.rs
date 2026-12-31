//! WebAssembly surface for docs/studies/dance/: a person (rummage::d3::dance) dances to raw sound. The page gives samples, chooses the person, the
//! style and the network, and can push. It cannot set a pose. The ears, the sense of the beat, the band and the body are the code of the practice.
use rummage::d3::turn::spin;
use rummage::{d3::{band::*, body::*, dance::*, ears::*, people::*, teach, world::*}, net::*, sim::Rng}; use std::sync::Arc;
struct App { d: Dancer, l: Listener, ears: Ears, down: bool, t: f64, rng: Rng, out: Vec<f32>, extra: f64, phrase: Phrase, /** samples a second, samples since the last step, time without any sound (s) */ rate: f64, got: usize, quiet: f64 }
static mut APP: Option<App> = None; static mut PI: Option<Net> = None; static mut MODEL: Option<Arc<Model>> = None; static mut BYTES: Vec<u8> = Vec::new(); static mut IN: Vec<f32> = Vec::new(); static mut BAND: Option<Band> = None; static mut SOUND: Vec<f32> = Vec::new(); static mut TAPE: Option<Tape> = None;
#[allow(static_mut_refs)] fn app() -> &'static mut App { unsafe { APP.as_mut().unwrap() } }
#[allow(static_mut_refs)] fn band() -> &'static mut Band { unsafe { BAND.as_mut().unwrap() } }
#[allow(static_mut_refs)] fn model() -> Arc<Model> { unsafe { MODEL.get_or_insert_with(|| Arc::new(ana())).clone() } }
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn d_room(n: usize) -> *mut u8 { unsafe { BYTES = vec![0; n]; BYTES.as_mut_ptr() } }
/// Read the network from the room. 1: its size is right.
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn d_learned() -> u32 { unsafe { let n = Net::load(&BYTES).0; let ok = fits(&n); if ok { if let Some(m) = &MODEL { if m.end != n.body { MODEL = Some(Arc::new((**m).clone().with(n.body))); APP = None; } } PI = Some(n); } ok as u32 } }
#[no_mangle] pub extern "C" fn d_who(n: usize) { unsafe { MODEL = Some(Arc::new(person(&CAST[n % CAST.len()]).with(PI.as_ref().map_or(0, |p| p.body)))); } }
#[no_mangle] pub extern "C" fn d_rest(b: usize, k: usize) -> f64 { model().links[b].rest[k] }
/// Stand up again. The hearing goes on.
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn d_new(seed: f64) { let mut rng = Rng(seed as u64 ^ 0xDA7); let old = unsafe { APP.take() }; let (l, ears, extra, z, rate) = match old { Some(a) => (a.l, a.ears, a.extra, a.d.wish, a.rate), None => (Listener::new(7, 0.02, 1, false), Ears::new(48000.0), 0.0, style(&mut rng), 48000.0) }; unsafe { APP = Some(App { d: Dancer::new(&model(), 1.0, 1, z), l, ears, down: false, t: 0.0, rng, out: vec![], extra, phrase: Phrase::default(), rate, got: 0, quiet: 0.0 }); } app().d.front = Some(0.0); /* the viewer */ }
/// New ears for a sound with fs samples each second; she forgets the beat.
#[no_mangle] pub extern "C" fn d_ears(fs: f64) { let a = app(); a.ears = Ears::new(fs); a.rate = fs; a.l = Listener::new(7, 0.02, 1, false); a.l.pulse.ahead = LATE + a.extra; }
/// How much later than the air the sound comes to the ears on this machine (s). She looks ahead by this time too.
#[no_mangle] pub extern "C" fn d_late(s: f64) { let a = app(); a.extra = s.clamp(-0.05, 0.3); a.l.pulse.ahead = LATE + a.extra; }
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn d_in(n: usize) -> *mut f32 { unsafe { if IN.len() < n { IN = vec![0.0; n]; } IN.as_mut_ptr() } }
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn d_hear(n: usize) -> u32 { app().got += n; let mut k = 0; for i in 0..n { k += take(unsafe { IN[i] }); } k }
/// One sample into the ears: 1 when they tell the nerve something new.
fn take(x: f32) -> u32 { let a = app(); if !a.ears.take(x) { return 0; } let (h, _) = a.l.hear(a.ears.now); let p = &a.l.pulse; if a.phrase.hear(&h, p) { a.d.wish = next_style(&mut a.rng, &a.d.wish); } 1 }
/// A new style drawn at random, or one number of it.
#[no_mangle] pub extern "C" fn d_style(seed: f64) { let d = &mut app().d; d.wish = next_style(&mut Rng(seed as u64), &d.wish); }
#[no_mangle] pub extern "C" fn d_like(i: usize, x: f64) { app().d.wish[i % NSTYLE] = x.clamp(0.0, 1.0); }
#[no_mangle] pub extern "C" fn d_liked(i: usize) -> f64 { app().d.wish[i % NSTYLE] }
#[no_mangle] pub extern "C" fn d_push(x: f64, z: f64) { let h = app().d.heading; let s = &mut app().d.sim; let d = s.model.dim; let j = d.mass * d.time(); let v = spin([x / j, 0.0, z / j], -h); s.ext = v; }
/// One control step (1/30 s x sqrt(len)). mode 0: the network. 1: reflexes only.
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn d_step(mode: u32) { let a = app(); if !a.d.sim.finite() { return; } a.t += a.d.dt(); let dt = a.d.dt(); a.quiet = if a.got == 0 { a.quiet + dt } else { 0.0 }; a.got = 0; if a.quiet > 0.4 { for _ in 0..(dt * a.rate) as usize { take(0.0); } } /* no sound comes: that is silence. Without this the last sound and the beat stood still in her ears after a stop, and she fell in 2 of 20 starts */ if !a.down && a.d.sim.fallen() { a.down = true; a.d.sim.drop(); }
    let mut act = [0f32; NDO]; let mut used = 33; if let (0, false, Some(p)) = (mode, a.down, unsafe { PI.as_ref() }) { let t = unsafe { TAPE.get_or_insert_with(Tape::default) }; let (ear, feel) = a.l.now(); a.d.tally(&feel); let mut o = [0f32; NIN]; a.d.sense(&ear, &feel, &mut o); think(p, &o, t); let y = t.a.last().unwrap(); act[..y.len()].copy_from_slice(y); used = y.len(); /* TEACH=<numbers> when it is built: the teacher of the lessons, for pictures of a test only; the public program has none */ if let Some(n) = option_env!("TEACH") { let mut p = [0f64; teach::NP]; for (a, b) in p.iter_mut().zip(n.split(',')) { *a = b.parse().unwrap(); } act = teach::show(&p, &act[..33], &feel, &a.d); used = NDO; } agree(p, &a.d.sim.model); } a.d.step(&act[..used], None); let p = &a.l.pulse; a.d.count(if p.sure > 0.35 { Some(p.beat) } else { None }); }
/// [0 time, 1 fell, 2 contacts, 3 finite, 4 inner pulse (beats), 5 its speed (beats/s), 6 how sure, 7 loudness, 8..14 hearing (3 levels, 3 onsets), 14 steps with a foot], from 24: 17 links x (place, rotation rows); from 228: 62 activations;
/// from 290: contacts x (place, force N), at most 40; from 450: 10 style numbers.
#[no_mangle] pub extern "C" fn d_state() -> *const f32 { let a = app(); let s = &a.d.sim; let p = &a.l.pulse; let mut o = vec![0f32; 460]; let hits: Vec<_> = s.contacts.iter().filter(|c| c.a < NB && c.b == GROUND && c.lam[0] / DT > 1.0).take(40).collect();
    let (ear, _) = a.l.now(); for (i, x) in [a.t, a.down as u8 as f64, hits.len() as f64, s.finite() as u8 as f64, p.beat, p.speed, p.sure, p.loud].into_iter().chain(ear.iter().map(|x| *x as f64)).chain([s.stepper.map_or(0, |s| s.steps) as f64]).enumerate() { o[i] = x as f32; }
    let mut n = 24; for b in 0..BB { for x in a.d.room(s.kin.p[b]) { o[n] = x as f32; n += 1; } let m = s.kin.r[b]; let c = [0, 1, 2].map(|k| spin([m[0][k], m[1][k], m[2][k]], a.d.heading)); for i in 0..3 { for x in [c[0][i], c[1][i], c[2][i]] { o[n] = x as f32; n += 1; } } } for &x in &s.act[..BM] { o[n] = x as f32; n += 1; } for h in hits { for x in a.d.room(h.pt).into_iter().chain([h.lam[0] / DT * s.model.dim.mass]) { o[n] = x as f32; n += 1; } } for i in 0..NSTYLE { o[450 + i] = a.d.style[i] as f32; }
    #[cfg(feature = "hands")]
    {
        let offset = o.len();
        rummage::d3::play::append_hands(s, &mut o);
        // The dancer turns relative to the room. Transform every link and
        // tendon point together so the inspector and the skin coincide.
        let (prefix, hand) = o.split_at_mut(offset);
        hand[..BB*12].copy_from_slice(&prefix[24..24+BB*12]);
        for b in BB..NB {
            let i = match b {
                0..=48 => 12*b, 49..=53 => 1002+12*(b-49),
                54..=55 => 1088+12*(b-54), 56..=57 => 1114+12*(b-56),
                _ => 1140+12*(b-58),
            };
            hand[i..i+3].copy_from_slice(&a.d.room(s.kin.p[b]).map(|x| x as f32));
            let m = s.kin.r[b];
            for j in 0..3 {
                let col = spin([m[0][j],m[1][j],m[2][j]], a.d.heading);
                for r in 0..3 { hand[i+3+3*r+j] = col[r] as f32; }
            }
        }
        for start in [1068,1078].into_iter().chain((1166..1246).step_by(10)) {
            for pt in hand[start+4..start+10].chunks_exact_mut(3) {
                let x = [pt[0] as f64, pt[1] as f64, pt[2] as f64];
                pt.copy_from_slice(&a.d.room(x).map(|v| v as f32));
            }
        }
        for line in hand[1264..1264+68*37].chunks_exact_mut(37) {
            let n = line[0] as usize;
            for pt in line[1..].chunks_exact_mut(3).take(n) {
                let x = [pt[0] as f64,pt[1] as f64,pt[2] as f64];
                pt.copy_from_slice(&a.d.room(x).map(|v| v as f32));
            }
        }
    }
    a.out = o;
    a.out.as_ptr()
}
/// The band: fs, family (band.rs), number of the track.
#[no_mangle] pub extern "C" fn b_new(fs: f64, family: u32, seed: f64) -> f64 { let mut b = Band::new(fs, family as u8, seed as u64); b.level(0.45); b.quiet_room(); b.wild = 0.0; b.drive = 0.9; let t = b.bpm; unsafe { BAND = Some(b); } t }
/// Make n samples. The truth of their start is in b_truth.
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn b_play(n: usize) -> *const f32 { let b = band(); unsafe { SOUND = (0..n).map(|_| b.next()).collect(); SOUND.as_ptr() } }
/// 0 beats so far, 1 beats per minute, 2 strength, 3 it plays, 4 number of events, 5 the last event.
#[no_mangle] pub extern "C" fn b_truth(k: u32) -> f64 { let b = band(); match k { 0 => b.beat, 1 => b.bpm, 2 => b.drive, 3 => b.on as u8 as f64, 4 => b.events.len() as f64, _ => b.events.last().map_or(-1.0, |e| e.1 as u8 as f64) } }
/// 0 tempo, 1 swing, 2 chance of a surprise at each bar, 3 missing hits, 4 strength, 5 drift of the tempo.
#[no_mangle] pub extern "C" fn b_set(k: u32, x: f64) { let b = band(); match k { 0 => b.tempo(x), 1 => b.swing = x.clamp(0.0, 0.33), 2 => b.wild = x, 3 => b.miss = x, 5 => b.drift = x, _ => b.drive = x.clamp(0.3, 1.0) } }
#[no_mangle] pub extern "C" fn b_event(k: u32) { band().event([Event::Jump, Event::Stop, Event::Fill, Event::Quiet, Event::Loud, Event::Drop][k as usize % 6]); }
/// New patterns, the same sounds and tempo.
#[no_mangle] pub extern "C" fn b_write() { band().write(); }
/// The sound of one drum (0 kick, 1 snare, 2 hat, 3 tom) for the pad: n samples.
#[allow(static_mut_refs)] #[no_mangle] pub extern "C" fn b_drum(fs: f64, k: usize, n: usize) -> *const f32 { let mut b = Band::new(fs, NOISE, 5); b.level(0.6); b.quiet_room(); b.on = false; b.family = 0; b.pause(); b.hit(k, 1.0); unsafe { SOUND = (0..n).map(|_| b.next()).collect(); SOUND.as_ptr() } }

#[cfg(feature = "paths")]
#[no_mangle]
pub extern "C" fn path_state() -> *const f64 { app().d.sim.paths.activation.as_ptr() }
#[cfg(feature = "paths")]
#[no_mangle]
pub extern "C" fn path_gain(i: usize, x: f64) { app().d.sim.paths.gain[i] = x.clamp(0.1, 2.); }


/// Called synchronously by the joint runtime after this skill is initialised.
#[cfg(feature="hands")]
pub fn with_sim<R>(f: impl FnOnce(&mut Sim) -> R) -> R {
    f(&mut app().d.sim)
}
