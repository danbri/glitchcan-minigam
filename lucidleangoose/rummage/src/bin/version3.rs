//! Writes another body version into a network file, to test the network on that body. version3 <in.pi> <out.pi> <version>. 0 hard ends, 1 soft ends, 2 hard ends and firm feet, 3 soft ends and firm feet (src/d3/body.rs). Only a file that passes the tests goes to a page.
use rummage::d3::brain::Brain;
fn main() { let a: Vec<String> = std::env::args().collect(); let (mut b, y) = Brain::load(&std::fs::read(&a[1]).unwrap()); let old = b.main.body; b.main.body = a[3].parse().unwrap(); std::fs::write(&a[2], b.save(&y)).unwrap(); println!("{} was version {old}, now {}", a[2], b.main.body); }
