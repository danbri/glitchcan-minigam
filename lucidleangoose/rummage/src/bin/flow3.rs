//! Joint CEM search across paced reaches and mixed movement circuits.
//! Keep one evolving balance and sensory state through transitions.
use rummage::{
    d3::{
        people::*,
        step::standing,
        stretch::{cues::*, *},
    },
    sim::Rng,
};
use std::sync::Arc;
const N: usize = 19 + circuit::EXTRA;
type Joint = [f64; N];
fn policy(path: &str) -> Joint {
    let mut p = base();
    let v = if path == "current" {
        parse(include_str!("../../../src/engine/ana/flow.json"))
    } else {
        parse(&std::fs::read_to_string(path).unwrap())
    };
    assert!((v.len() == 19 || v.len() == N) && v.iter().all(|x| x.is_finite()));
    p[..v.len()].copy_from_slice(&v);
    p
}
fn parse(s: &str) -> Vec<f64> {
    s.trim()
        .trim_matches(['[', ']'])
        .split(',')
        .map(|x| x.trim().parse().unwrap())
        .collect()
}
fn base() -> Joint {
    let mut p = [0.; N];
    p[19..].copy_from_slice(&circuit::DEFAULT);
    p[..13].copy_from_slice(&parse(include_str!("../../../src/engine/ana/stretch.json")));
    p[13..18].copy_from_slice(&parse(include_str!("../../../src/engine/ana/paced.json")));
    p
}

#[derive(Clone, Copy)]
struct Case {
    seed: u32,
    kg: f64,
    level: u32,
    cut: u32,
    sensed: bool,
    first: usize,
    count: usize,
    circuit: bool,
}
#[derive(Clone, Copy)]
struct Rep {
    g: Grade,
    kind: usize,
    start: usize,
    reach: usize,
    acc: f64,
}
impl Rep {
    fn loss(self) -> f64 {
        let g = self.g;
        if self.kind >= circuit::DANCE {
            let movement = match self.kind {
                circuit::WALK => 10. * (0.22 - g.progress).max(0.),
                circuit::DANCE => g.support.iter().map(|x| 10. * (0.65 - x).max(0.)).sum(),
                _ => 0.,
            };
            return movement
                + g.cycles
                    .iter()
                    .map(|&v| 2usize.saturating_sub(v) as f64)
                    .sum::<f64>()
                + 0.04 * self.acc
                + g.wrist
                + g.cost / g.ticks as f64
                + if g.passed { 0. } else { 5. };
        }
        let recovery = if matches!(self.kind, circuit::RIGHT | circuit::LEFT) {
            let i = self.kind - circuit::RIGHT;
            (0.66 - g.support[i]).max(0.) * 10. + g.recovery.unwrap_or(480) as f64 / 240.
        } else {
            0.
        };
        recovery
            + g.cost / g.ticks as f64
            + 0.35 * self.acc.powi(2)
            + 0.6 * (1. - g.held.min(120) as f64 / 120.)
            + 0.5 * (1. - g.settled.min(90) as f64 / 90.)
            + 12. * (0.49 - g.extent).max(0.)
            + 10. * g.drift
            + g.wrist
            + (self.start as f64 + self.start.saturating_sub(60) as f64) / 90.
            + self.reach as f64 / 360.
            + if g.passed { 0. } else { 5. }
    }
}
fn flow(c: Case, p: Joint, quick: bool) -> Option<Vec<Rep>> {
    let mut m = person(&CAST[0]).with(2);
    load(&mut m, c.kg);
    let mut s = standing(Arc::new(m), 1.);
    let mut l = Lesson::new(&s, 3, c.level, c.seed, c.sensed);
    l.p.copy_from_slice(&p[..13]);
    let coach = l.paced(c.seed, c.cut);
    coach.gains.copy_from_slice(&p[13..18]);
    coach.response = quick.then_some(p[18]);
    if c.circuit {
        let walk = parse(include_str!("../../../src/engine/ana/walk.json"))
            .try_into()
            .unwrap();
        l.circuit(&s, walk, c.first).copy_from_slice(&p[19..]);
    }
    let mut reps = Vec::new();
    for kind in 0..c.count {
        while l.reps == kind {
            l.step(&mut s);
            if !s.finite()
                || s.fallen()
                || (s.kin.vcom[1] < -0.35 && s.kin.com[1] < 0.9048153167669428)
            {
                return None;
            }
        }
        let g = l.last;
        reps.push(Rep {
            kind: (kind + c.first) % 8,
            g,
            start: g.response_ticks.unwrap_or(720),
            reach: g.reach_ticks.unwrap_or(720),
            acc: (g.accel2 / (g.ticks / 8) as f64).sqrt(),
        });
    }
    Some(reps)
}
fn train(n: u32, seed: u32, init: Option<Joint>, smooth: f64) -> Joint {
    let mixed = init.is_some();
    let mut rng = Rng(seed as u64);
    let mut mean = init.unwrap_or_else(base);
    let mut best = mean;
    let mut scales = [0.; N];
    scales[..13].copy_from_slice(&SCALE);
    scales[13..18].copy_from_slice(&SCALE_CUE);
    scales[18] = 7.;
    if mixed {
        scales[19..].copy_from_slice(&[19., 0.26, 0.038, 0.08, 0.46, 0.45, 0.5, 0.25]);
    }
    let reference_policy = if mixed { policy("current") } else { base() };
    for r in 0..n {
        let (first, count) = if mixed {
            // Include real post-walk landings and several whole uninterrupted trials.
            [
                (0, 3),
                (3, 2),
                (5, 3),
                (7, 2),
                (0, 3),
                (3, 2),
                (5, 4),
                (0, 8),
            ][(r % 8) as usize]
        } else {
            (0, 3)
        };
        let level = (2 + 3 * r / n).min(4);
        let case = Case {
            seed: seed + r,
            kg: rng.range(0., 1.),
            level,
            cut: 0,
            sensed: if mixed { r % 5 != 3 } else { r % 4 != 3 },
            first,
            count,
            circuit: mixed,
        };
        // Use the same sensory release, load, taps, perturbations and hold rule.
        // One reference rollout for the whole population. Discourage
        // exceeding the required speed at the expense of a rougher lift.
        let reference = flow(case, reference_policy, true);
        let mut pop = vec![mean, best];
        for _ in 0..10 {
            let scale = (0.18 - 0.13 * r as f64 / n as f64) * if mixed { 0.40 } else { 1. };
            let mut p = std::array::from_fn(|i| mean[i] + scale * scales[i] * rng.normal());
            p[18] = p[18].clamp(0., 10.);
            p[11] = p[11].clamp(0.65, 1.2);
            if mixed {
                for (x, (lo, hi)) in p[19..].iter_mut().zip([
                    (0., 24.),
                    (0.20, 0.75),
                    (0.022, 0.068),
                    (-0.08, 0.16),
                    (0.48, 1.05),
                    (0.5, 1.25),
                    (0.9, 1.85),
                    (0.8, 1.18),
                ]) {
                    *x = x.clamp(lo, hi);
                }
            }
            pop.push(p);
        }
        let mut scores = std::thread::scope(|scope| {
            let jobs = pop
                .chunks(3)
                .map(|group| {
                    let reference = reference.as_ref();
                    scope.spawn(move || {
                        group
                            .iter()
                            .map(|&p| {
                                let score = flow(case, p, true).map_or(300., |v| {
                                    let mut loss = v.iter().map(|x| x.loss()).sum::<f64>();
                                    if let Some(refs) = reference {
                                        for (x, old) in v.iter().zip(refs) {
                                            if mixed {
                                                if x.kind < circuit::DANCE {
                                                    loss += x.start.saturating_sub(60) as f64 / 17.;
                                                    loss += smooth * (x.acc - old.acc).max(0.);
                                                } else {
                                                    loss += 1.5 * (x.acc - old.acc).max(0.);
                                                }
                                            } else {
                                                loss += 14. * (x.acc - 0.98 * old.acc).max(0.);
                                            }
                                            loss +=
                                                90. * (old.g.extent - x.g.extent - 0.002).max(0.);
                                        }
                                    }
                                    loss
                                });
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
        scores.sort_by(|a, b| a.0.total_cmp(&b.0));
        best = scores[0].1;
        mean = std::array::from_fn(|i| scores[..4].iter().map(|(_, p)| p[i]).sum::<f64>() / 4.);
        eprintln!(
            "round={r} loss={:.4} lead={:.3} onset={:.3}",
            scores[0].0, mean[18], mean[19]
        );
    }
    mean
}
fn main() {
    let a: Vec<_> = std::env::args().collect();
    let n: u32 = a[2].parse().unwrap();
    let seed: u32 = a[3].parse().unwrap();
    if a[1] == "practice" {
        println!(
            "{:?}",
            train(
                n,
                seed,
                Some(policy(a.get(4).map_or("current", String::as_str))),
                a.get(5).map_or(25., |x| x.parse().unwrap())
            )
        );
        return;
    }
    if a[1] == "train" {
        println!("{:?}", &train(n, seed, None, 0.)[..19]);
        return;
    }
    let p = match a[1].as_str() {
        "base" | "early" => base(),
        path => policy(path),
    };
    let cut = a.get(4).map_or(0, |v| v.parse().unwrap());
    let quick = a[1] != "base";
    let circuit = a.get(5).is_some_and(|s| s == "circuit");
    let count = if circuit {
        8 * a.get(6).map_or(1, |n| n.parse::<usize>().unwrap())
    } else {
        3
    };
    println!("seed kg level sensed kind fall pass start_ticks reach_ticks extent_m wrist_deg drift_m acc_rms depth_m loss recovery_ticks right_load left_load right_cycles left_cycles progress_m");
    std::thread::scope(|scope| {
        for worker in 0..4 {
            scope.spawn(move || {
                for i in (worker..n).step_by(4) {
                    let c = Case {
                        seed: seed + i,
                        kg: [0., 0.35, 0.7, 1.][(i % 4) as usize],
                        level: 4 - (i / 4 % 2),
                        cut,
                        sensed: i / 8 % 2 == 0, first:0,count,circuit,
                    };
                    if let Some(v) = flow(c, p, quick) {
                        for (k, x) in v.iter().enumerate() {
                            let g = x.g;
                            println!(
                                "{} {} {} {} {k} 0 {} {} {} {:.5} {:.3} {:.5} {:.4} {:.5} {:.6} {} {:.4} {:.4} {} {} {:.4}",
                                c.seed,
                                c.kg,
                                c.level,
                                c.sensed as u8,
                                g.passed as u8,
                                x.start,
                                x.reach,
                                g.extent,
                                g.wrist.to_degrees(),
                                g.drift,
                                x.acc,
                                g.depth,
                                x.loss(),g.recovery.unwrap_or(0),g.support[0],g.support[1],g.cycles[0],g.cycles[1],g.progress
                            );
                        }
                    } else {
                        println!(
                            "{} {} {} {} -1 1 0 720 720 0 0 0 0 0 300 0 0 0 0 0 0",
                            c.seed, c.kg, c.level, c.sensed as u8
                        );
                    }
                }
            });
        }
    });
}
