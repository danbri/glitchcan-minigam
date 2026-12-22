//! Checks of the 3D solver: free flight, momentum, energy, friction cone, resting objects, quiet standing and pushes. check3 [pushes only]
use rummage::d3::{body::*, math::*, world::*};
use std::sync::Arc;
fn case() -> Case { Case { rim: 0.66, near: 0.32, side: 0.12, width: 0.34, span: 0.34, depth: 0.25, core: [0.5, 0.5], turn: 0.4, strength: 1.0, mu: 0.8, junk: 2, push: [0.0; 2], when: 0, light: 1.0, seed: 3, steps: false, dull: 0.0, weary: -1.0 } }
fn momentum(s: &Sim) -> (V3, V3) { let mut l = [0.0; 3]; for b in 0..NB { let k = &s.model.links[b]; let r = &s.kin.r[b]; let c = s.place(b, k.c); let v = s.speed_at(b, c); let w = tmv(r, s.kin.vel[b].w); let h = mv(r, [w[0] * k.i[0], w[1] * k.i[1], w[2] * k.i[2]]); l = add(l, add(h, mul(cross(sub(c, s.kin.com), v), k.m))); } (mul(s.kin.vcom, MASS), l) }
fn main() {
    let m = Arc::new(ana()); println!("mass {:.3} kg, height of mass centre {:.3} m", m.links.iter().map(|l| l.m).sum::<f64>(), Sim::new(m.clone(), case()).kin.com[1]);
    // 1. Free flight, muscles active, tumbling.
    let mut s = Sim::new(m.clone(), case()); s.x[1] += 30.0; for d in 0..6 { s.qd[d] = [1.0, 2.0, 0.3, 0.5, 1.0, -0.7][d]; } s.kin(); let (p0, l0) = momentum(&s); let c0 = s.kin.com; let v0 = s.kin.vcom; let n = 240; let mut drive = [0.0; NM];
    for k in 0..n { for i in 0..NM { drive[i] = 0.15 * (0.05 * k as f64 + i as f64).sin(); } s.step(&drive, &[0.0; NJ]); }
    let (p, l) = momentum(&s); let t = n as f64 * DT; println!("free flight 1 s: momentum error {:.2e} N s of {:.0}; angular momentum error {:.3} of {:.2} N m s; mass centre error {:.2e} m", len(sub(p, add(p0, [0.0, -MASS * G * t, 0.0]))), len(p), len(sub(l, l0)), len(l0), len(sub(s.kin.com, add(add(c0, mul(v0, t)), [0.0, -0.5 * G * t * t, 0.0]))));
    // 2. Quiet standing for 20 s.
    let mut s = Sim::new(m.clone(), case()); let a = s.kin.com; let foot = s.kin.p[RFOOT]; let (mut far, mut gap, mut load) = (0f64, 0f64, 0.0); for _ in 0..4800 { s.step(&[0.0; NM], &[0.0; NJ]); far = far.max(len(sub(s.kin.com, a))); gap = gap.min(s.worst_gap()); load += s.push(RFOOT, GROUND) + s.push(LFOOT, GROUND); if s.fallen() { break; } }
    println!("standing 20 s: fallen {} at {:.1} s, mass centre moved {:.1} mm, foot moved {:.2} mm, mean ground force {:.1} N (weight {:.1}), deepest overlap {:.2} mm", s.fallen(), s.steps as f64 * DT, far * 1e3, len(sub(s.kin.p[RFOOT], foot)) * 1e3, load / s.steps as f64, MASS * G, gap * 1e3);
    println!("   objects: {:?}", s.objs.iter().map(|o| format!("{:.3?} |v| {:.1e}", o.x, len(o.v))).collect::<Vec<_>>());
    // 3. Pushes from eight directions.
    for size in [5.0, 8.0, 11.0, 14.0, 18.0, 22.0] { print!("push {size} N s:"); for d in 0..8 { let a = d as f64 * std::f64::consts::PI / 4.0; let mut c = case(); c.push = [size * a.cos(), size * a.sin()]; c.when = 240; c.near = 0.9; let mut s = Sim::new(m.clone(), c); let mut e = 0f64; let c0 = s.kin.com; while s.steps < 1440 && !s.fallen() { s.step(&[0.0; NM], &[0.0; NJ]); e = e.max(len(sub(s.kin.com, c0))); } print!(" {}{:.0}mm", if s.fallen() { "FALL " } else { "" }, e * 1e3); } println!(); }
    let t = std::time::Instant::now(); let mut s = Sim::new(m.clone(), case()); for _ in 0..12000 { s.step(&[0.0; NM], &[0.0; NJ]); } println!("{:.1} us for each step, {} contacts", t.elapsed().as_secs_f64() / 12000.0 * 1e6, s.contacts.len());
}
