//! Checks of the body version: body3 <old .pi without a version>. An old file means hard ends; the version lives through save and load; a network on the wrong body stops; the soft end works and only near the end.
use rummage::{d3::{body::*, brain::*, comfort, eye, task::*, world::*}, sim::Rng}; use std::sync::Arc;
fn main() { let a: Vec<String> = std::env::args().collect(); let bytes = std::fs::read(&a[1]).unwrap(); let (pi, x) = Brain::load(&bytes); let mut bad = 0; let mut say = |ok: bool, s: &str| { println!("{s}: {}", if ok { "ok" } else { "WRONG" }); bad += !ok as i32; };
    say(pi.body() == HARD_END, "a file without a version means hard ends"); let (hard, soft) = (Arc::new(ana()), Arc::new(ana().with(SOFT_END))); let r = Arc::new(eye::rays());
    let again = Brain::load(&pi.save(&x)).0; let first = pi.save(&x); say(again.save(&x) == first && !first.windows(4).any(|w| w == b"BODY"), "a network of the hard body is saved without a version, as before");
    let mut new = pi.clone(); new.main.body = SOFT_END; let (back, y) = Brain::load(&new.save(&x)); say(back.body() == SOFT_END && y == x && back.flat() == pi.flat(), "the version SOFT_END and all weights live through save and load");
    let n = rummage::net::Net::load(&new.main.save(&[])).0; say(n.body == SOFT_END, "the same for a plain network (the dance)");
    // A wrong body stops the whole program, so each case runs as its own program: body3 <file> <network body> <body>
    if let (Some(p), Some(b)) = (a.get(2), a.get(3)) { let (p, b): (u32, u32) = (p.parse().unwrap(), b.parse().unwrap()); let mut n = pi.clone(); n.main.body = p; let mut e = Env::new(&Arc::new(ana().with(b)), &r, draw(Set::Practice, &mut Rng(5)), Cut::None); let mut t = Trace::default(); for _ in 0..30 { n.act(&mut e, &mut t); } return; }
    let go = |p: &str, b: &str| std::process::Command::new(std::env::current_exe().unwrap()).args([&a[1], p, b]).stderr(std::process::Stdio::null()).stdout(std::process::Stdio::null()).status().unwrap().success();
    say(go("0", "0") && go("1", "1"), "each network runs on its own body"); say(!go("0", "1") && !go("1", "0"), "a network on the wrong body stops"); say(!go("0", "7"), "an unknown version stops");
    // The wrist is driven to its end with full muscle: the soft end stops it earlier.
    let far = |m: &Arc<Model>, j: usize, s: usize| { let mut s0 = Sim::new(m.clone(), draw(Set::Practice, &mut Rng(5))); let mut u = [0.0; NM]; u[2 * j + s] = 0.6; let mut top = 0.0f64; for _ in 0..240 { s0.step(&u, &[0.0; NJ]); top = top.max(comfort::away(&s0.model, &s0.q)[j].abs()); } (top, s0.finite()) };
    for (name, j) in [("forearm turn", ARM + 4), ("wrist bend", ARM + 5), ("wrist side", ARM + 6), ("elbow", ARM + 3)] { for s in 0..2 { let (h, k) = (far(&hard, j, s), far(&soft, j, s)); say(k.0 <= h.0 + 0.02 && h.1 && k.1, &format!("{name}, muscle {s} at 60 %: greatest share of the range {:.2} hard, {:.2} soft", h.0, k.0)); } }
    std::process::exit((bad > 0) as i32); }
