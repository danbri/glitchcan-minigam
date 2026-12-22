//! What each part of her sight gives. exameyes3 <policy .pi> [threads] [cases] [nocolour, narrow or coarse: the eyes that this network practised with]. The page bins and the validation cases, then one part of sight removed at a time.
//! Not the final test cases (exam3).
use rummage::d3::{body::*, brain::*, task::*, trial::*}; use std::{sync::Arc, time::Instant};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let pi = Brain::load(&std::fs::read(&a[1]).unwrap()).0; let th: usize = a.get(2).map_or(1, |x| x.parse().unwrap()); let n: usize = a.get(3).map_or(400, |x| x.parse().unwrap()); let m = Arc::new(ana()); let lack = match a.get(4).map(|x| x.as_str()) { Some("nocolour") => Cut::Red, Some("narrow") => Cut::Wide, Some("coarse") => Cut::Fine, _ => Cut::None };
    println!("{} | sight: {}", a[1], if pi.sight.is_none() { "two old images" } else if pi.old { "both" } else { "wide retina" });
    let t = Instant::now(); let v = trials(&m, &pi, Bins::Page, 80, Cut::None, lack, th); let steps: usize = v.iter().map(|x| x.t).sum(); println!("page, 80 bins: {}\n  {:.0} us for one control step, {:.0} times real time on one thread", tell(&v), t.elapsed().as_secs_f64() * 1e6 * th as f64 / steps as f64, steps as f64 / 30.0 / t.elapsed().as_secs_f64() / th as f64);
    println!("page, next 400 bins: {}", tell(&trials(&m, &pi, Bins::Page, 480, Cut::None, lack, th)[80..]));
    for s in [Set::Practice, Set::Height, Set::Place, Set::Strength, Set::All, Set::Push, Set::Shape] { println!("{s:?}: {}", tell(&trials(&m, &pi, Bins::Of(s, 2_000_000_000), n, Cut::None, lack, th))); }
    for c in [Cut::Sight, Cut::Red, Cut::Dim, Cut::Wide, Cut::Fine, Cut::Flat] { if pi.sight.is_none() && matches!(c, Cut::Wide | Cut::Fine | Cut::Flat) { continue; } println!("Practice without {}: {}", match c { Cut::Sight => "sight", Cut::Red => "colour (red pop and reflex too)", Cut::Dim => "80 % of the light", Cut::Wide => "the field beyond 25 degrees", Cut::Fine => "detail inside 12 degrees", _ => "choice of patches" }, tell(&trials(&m, &pi, Bins::Of(Set::Practice, 2_000_000_000), n, c, lack, th))); }
}
