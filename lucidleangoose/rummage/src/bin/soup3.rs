//! The mean of the weights of networks that come from one start: soup3 <out.pi> <in.pi> <in.pi> ... Practice walks around a good place; the mean is nearer to its middle than the last step (docs/people-body/orchard-pick.md, "The mean of the walk"). Same sizes and same body version only.
use rummage::d3::brain::Brain;
fn main() { let a: Vec<String> = std::env::args().collect(); let all: Vec<_> = a[2..].iter().map(|f| Brain::load(&std::fs::read(f).unwrap())).collect(); let (mut b, y) = all[0].clone(); let mut w = vec![0f32; b.len()];
    for (o, _) in &all { assert!(o.len() == w.len() && o.body() == b.body(), "networks of other sizes or another body"); for (w, x) in w.iter_mut().zip(o.flat()) { *w += x / all.len() as f32; } }
    let far = |o: &Brain| o.flat().iter().zip(&w).map(|(a, b)| (a - b).powi(2)).sum::<f32>().sqrt(); for (f, (o, _)) in a[2..].iter().zip(&all) { println!("{f}: distance from the mean {:.3} (length of the weights {:.1})", far(o), w.iter().map(|x| x * x).sum::<f32>().sqrt()); }
    b.set(&w); std::fs::write(&a[1], b.save(&y)).unwrap(); }
