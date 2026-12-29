//! Episodic cross-entropy policy search. See docs/people-body/ana-stretches.md.
use rummage::{
    d3::{body::*, people::*, step::standing, stretch::*},
    sim::Rng,
};
use std::sync::Arc;
type Body = Arc<Model>;

fn trial(m: &Body, p: Policy, kind: usize, level: u32, seed: u32, sensed: bool) -> Vec<Grade> {
    let mut s = standing(m.clone(), 1.);
    let mut l = Lesson::new(&s, kind, level, seed, sensed);
    l.p = p;
    let mut grades = vec![];
    while l.reps < if kind == 3 { 3 } else { 1 } {
        l.step(&mut s);
        // Treat the onset of early bracing (sports.json fall[0]) as failure.
        if !s.finite() || s.fallen() || (s.kin.vcom[1] < -0.35 && s.kin.com[1] < 0.9048153167669428)
        {
            break;
        }
        if l.reps > grades.len() {
            grades.push(l.last);
        }
    }
    grades
}
fn loss(m: &Body, p: Policy, level: u32, seed: u32, acceleration: f64) -> f64 {
    (0..3)
        .map(|kind| {
            let Some(g) = trial(m, p, kind, level, seed + kind as u32, false).pop() else {
                return 100.;
            };
            g.cost / g.ticks as f64
                // Penalise wrist acceleration even on a successful hold.
                + acceleration * (g.accel2 / (g.ticks / 8) as f64).min(20.)
                + 0.4 * (1. - (g.held.min(120) as f64 / 120.))
                + 0.4 * (1. - (g.settled.min(90) as f64 / 90.))
                + if g.passed { 0. } else { 0.6 }
        })
        .sum()
}

fn train(m: &Body, rounds: u32, acceleration: f64) -> Policy {
    let mut rng = Rng(217);
    let mut mean = START;
    let mut best = START;
    for generation in 0..rounds {
        let level = (4 * generation / rounds).min(3);
        let seed = 50 * generation;
        let mut pop = vec![best, mean];
        for _ in 0..10 {
            let mut p = mean;
            for j in 0..p.len() {
                p[j] += SCALE[j] * rng.normal() * (1. - 0.72 * generation as f64 / rounds as f64);
            }
            for (j, lo, hi) in [
                (0, 1.25, 1.85),
                (1, 1.25, 1.85),
                (2, 20., 90.),
                (3, 1.5, 8.),
                (4, 0.04, 0.35),
                (5, -0.45, 0.45),
                (6, 0.2, 0.8),
                (9, 0., 60.),
                (10, 0., 60.),
                (11, 0.5, 1.8),
                (12, -0.19, 0.1),
            ] {
                p[j] = p[j].clamp(lo, hi);
            }
            pop.push(p);
        }
        let mut scored: Vec<_> = std::thread::scope(|a| {
            let workers: Vec<_> = pop
                .chunks(3)
                .map(|chunk| {
                    a.spawn(move || {
                        chunk
                            .iter()
                            .map(|&p| (loss(m, p, level, seed, acceleration), p))
                            .collect::<Vec<_>>()
                    })
                })
                .collect();
            workers
                .into_iter()
                .flat_map(|h| h.join().unwrap())
                .collect()
        });
        scored.sort_by(|a, b| a.0.total_cmp(&b.0));
        best = scored[0].1;
        for j in 0..mean.len() {
            mean[j] = scored[..4].iter().map(|x| x.1[j]).sum::<f64>() / 4.;
        }
        eprintln!(
            "round {} level {} loss {:.4} {:?}",
            generation + 1,
            level,
            scored[0].0,
            best
        );
    }
    best
}

fn main() {
    let args: Vec<_> = std::env::args().collect();
    if args.len() < 3 {
        eprintln!(
            "usage: stretch3 train ROUNDS [ACCEL_WEIGHT] | stretch3 baseline|POLICY.json TRIALS [FIRST_SEED]"
        );
        std::process::exit(2);
    }
    let m = Arc::new(person(&CAST[0]).with(2));
    if args[1] == "train" {
        let weight: f64 = args.get(3).map_or(1.2, |v| v.parse().unwrap());
        assert!(weight.is_finite() && weight >= 0.);
        println!("{:?}", train(&m, args[2].parse().unwrap(), weight));
        return;
    }
    let p = if args[1] == "baseline" {
        START
    } else {
        std::fs::read_to_string(&args[1])
            .unwrap()
            .trim()
            .trim_matches(['[', ']'])
            .split(',')
            .map(|x| x.trim().parse().unwrap())
            .collect::<Vec<f64>>()
            .try_into()
            .unwrap()
    };
    let count: u32 = args[2].parse().unwrap();
    let first: u32 = args.get(3).map_or(90000, |v| v.parse().unwrap());
    std::thread::scope(|a| {
        for level in [0, 1, 2, 3, 4] {
            let m = &m;
            a.spawn(move || {
                for kind in 0..4 {
                    for i in 0..if level == 0 { 1 } else { count } {
                        let seed = first + level * 1000 + i;
                        let out = trial(m, p, kind, level, seed, kind == 3);
                        for j in 0..if kind == 3 { 3 } else { 1 } {
                            if let Some(g) = out.get(j) {
                                let passed = g.passed as u8;
                                let cost = g.cost / g.ticks as f64;
                                let wrist = g.wrist.to_degrees();
                                let rms = (g.accel2 / (g.ticks / 8) as f64).sqrt();
                                println!(
                                    "{level} {kind} {seed} {j} {passed} {cost:.3} {:.3} {:.3} {wrist:.3} {:.3} {rms:.3} {} {}",
                                    g.extent, g.depth, g.drift, g.held, g.settled
                                );
                            } else {
                                println!("{level} {kind} {seed} {j} fall");
                                break;
                            }
                        }
                    }
                }
            });
        }
    });
}
