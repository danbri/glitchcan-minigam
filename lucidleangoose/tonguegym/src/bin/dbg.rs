use tonguegym::{lanes::*, sim::*};
fn main() { let b = Body::new(); let mut s = Sim::<16>::new(&b); let mut u = [F::<16>::O; NM]; for k in 0..NM { u[k].0[k]=0.3; } 
 for t in 0..60 { s.step(&b,&u); if t%3==2 { print!("{t:3} "); for k in [0usize,2,5,7,9] { let mut m=(0.0f32,0); for (i,v) in s.v.iter().enumerate() { let a=v.iter().map(|c| c.0[k].abs()).fold(0.0,f32::max); if a>m.0 {m=(a,i);} } print!(" | {:.0} i{}r{}z{} jv {:.1} {:.2}", m.0, m.1/NZ/NR, m.1/NZ%NR, m.1%NZ, s.jaw_v.0[k], s.jaw.0[k]); } println!(); } } }
