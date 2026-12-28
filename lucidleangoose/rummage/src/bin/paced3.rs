//! Fit small feedback gains over the existing stretch policy on paired episodes.
use rummage::{
    d3::{
        people::*,
        step::standing,
        stretch::{cues::*, *},
    },
    sim::Rng,
};
use std::sync::Arc;

fn array<const N: usize>(s: &str) -> [f64; N] {
    s.trim()
        .trim_matches(['[', ']'])
        .split(',')
        .map(|x| x.trim().parse().unwrap())
        .collect::<Vec<_>>()
        .try_into()
        .unwrap()
}
fn trial(seed: u32, kind: usize, kg: f64, level: u32, p: Gains, cut: u32) -> Option<Grade> {
    let mut m = person(&CAST[0]).with(2);
    load(&mut m, kg);
    let mut s = standing(Arc::new(m), 1.);
    let mut lesson = Lesson::new(&s, kind, level, seed, false);
    lesson.p = array(include_str!("../../../src/engine/ana/stretch.json"));
    lesson.paced(seed, cut).gains = p;
    while lesson.reps == 0 {
        lesson.step(&mut s);
        if !s.finite() || s.fallen() || (s.kin.vcom[1] < -0.35 && s.kin.com[1] < 0.9048153167669428)
        {
            return None;
        }
    }
    Some(lesson.last)
}
fn loss(g: Option<Grade>) -> f64 {
    let Some(g) = g else { return 100. };
    g.cost / g.ticks as f64
        + 0.32 * (g.accel2 / (g.ticks / 8) as f64).min(20.)
        + 0.6 * (1. - g.held.min(120) as f64 / 120.)
        + 0.5 * (1. - g.settled.min(90) as f64 / 90.)
        + 6. * (0.49 - g.extent).max(0.)
        + 10. * g.drift
        + if g.passed { 0. } else { 1. }
}
fn train(rounds: u32, seed: u32) -> Gains {
    let mut rng = Rng(seed as u64);
    let mut mean = [0.; 5];
    let mut best = mean;
    for round in 0..rounds {
        let level = (1 + 4 * round / rounds).min(4);
        let kg = rng.range(0.1, 0.25 + 0.15 * level as f64);
        let first = seed + round * 7;
        let scale = 1. - 0.7 * round as f64 / rounds as f64;
        let mut pop = vec![mean, best];
        for _ in 0..10 {
            pop.push(std::array::from_fn(|i| {
                (mean[i] + SCALE_CUE[i] * scale * rng.normal())
                    .clamp(-3. * SCALE_CUE[i], 3. * SCALE_CUE[i])
            }));
        }
        let mut scored = std::thread::scope(|a| {
            let jobs = pop
                .chunks(3)
                .map(|group| {
                    a.spawn(move || {
                        group
                            .iter()
                            .map(|&p| {
                                let score: f64 = (0..3)
                                    .map(|k| loss(trial(first + k as u32, k, kg, level, p, 0)))
                                    .sum();
                                (score, p)
                            })
                            .collect::<Vec<_>>()
                    })
                })
                .collect::<Vec<_>>();
            jobs.into_iter()
                .flat_map(|j| j.join().unwrap())
                .collect::<Vec<_>>()
        });
        scored.sort_by(|a, b| a.0.total_cmp(&b.0));
        best = scored[0].1;
        mean = std::array::from_fn(|i| scored[..4].iter().map(|(_, p)| p[i]).sum::<f64>() / 4.);
        eprintln!("round={round} loss={:.4} mean={mean:?}", scored[0].0);
    }
    mean
}
fn main() {
    let a: Vec<_> = std::env::args().collect();
    let n = a[2].parse::<u32>().unwrap();
    let first = a[3].parse::<u32>().unwrap();
    if a[1] == "train" {
        println!("{:?}", train(n, first));
        return;
    }
    let p: Gains = array(&std::fs::read_to_string(&a[1]).unwrap());
    let cuts: Vec<u32> = a[4].split(',').map(|x| x.parse().unwrap()).collect();
    std::thread::scope(|scope| {
        for worker in 0..4 {
            let cuts = &cuts;
            scope.spawn(move||{
                for i in (worker..n).step_by(4) {
                    let seed=first+i;
                    let kg=[0.,0.35,0.7,1.][(i/3%4) as usize];
                    let kind=(i%3) as usize;
                    let level=3+(i%2);
                    for &cut in cuts {
                        let g=trial(seed,kind,kg,level,if cut==32 {[0.;5]} else {p},cut);
                        let cost=loss(g);
                        let v=g.unwrap_or_default();
                        let acc=(v.accel2/(v.ticks/8).max(1) as f64).sqrt();
                        println!("{seed} {kind} {kg} {level} {cut} {} {} {} {:.5} {:.5} {:.5} {:.5} {:.5}",g.is_none() as u8,v.passed as u8,v.pace_error,v.extent,v.drift,v.wrist.to_degrees(),acc,cost);
                    }
                }
            });
        }
    });
}
