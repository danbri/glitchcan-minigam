//! The tables of body 2 of Ana for the Anatomy panel, as JSON: cargo run --release --example anatomy > ../src/engine/ana/anatomy-table.json
use rummage::d3::{body::*, people::*};
fn main() {
    let m = person(&CAST[0]); let r = |x: f64| (x * 1e5).round() / 1e5;
    let links: Vec<_> = m.links.iter().map(|l| format!("[{},{}]", if l.parent == NONE { -1 } else { l.parent as i64 }, r(l.m))).collect();
    let hinges: Vec<_> = m.hinges.iter().zip(&m.pairs).map(|(h, p)| format!("[\"{}\",{},{},{},[{},{}],[{},{}]]", h.name, h.body, h.axis, h.sign, r(p.lim[0]), r(p.lim[1]), r(p.peak[0]), r(p.peak[1]))).collect();
    println!("{{\"links\":[{}],\n\"hinges\":[\n{}\n]}}", links.join(","), hinges.join(",\n"));
}
