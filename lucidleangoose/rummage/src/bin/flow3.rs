//! Joint CEM search across continuous three-move flows. One policy per body,
//! one evolving balance and sensory state across all three exercises.
use rummage::{
    d3::{
        body::{LUPPER, UPPER},
        hand::HANDS,
        people::*,
        step::standing,
        stretch::{cues::*, *},
    },
    sim::Rng,
};
use std::sync::Arc;
type Joint = [f64; 19];
fn parse(s: &str) -> Vec<f64> {
    s.trim()
        .trim_matches(['[', ']'])
        .split(',')
        .map(|x| x.trim().parse().unwrap())
        .collect()
}
fn base() -> Joint {
    let mut p = [0.; 19];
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
}
#[derive(Clone, Copy)]
struct Rep {
    g: Grade,
    start: usize,
    reach: usize,
    acc: f64,
}
impl Rep {
    fn loss(self) -> f64 {
        let g = self.g;
        g.cost / g.ticks as f64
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
fn flow(c: Case, p: Joint, quick: bool) -> Option<[Rep; 3]> {
    let mut m = person(&CAST[0]).with(2);
    load(&mut m, c.kg);
    let mut s = standing(Arc::new(m), 1.);
    let mut l = Lesson::new(&s, 3, c.level, c.seed, c.sensed);
    l.p.copy_from_slice(&p[..13]);
    let coach = l.paced(c.seed, c.cut);
    coach.gains.copy_from_slice(&p[13..18]);
    coach.response = quick.then_some(p[18]);
    let mut reps = Vec::new();
    for kind in 0..3 {
        let cue = l.coach.as_ref().unwrap().second_pulse();
        let axis = if kind == 0 { 2 } else { 0 };
        let pos = |k: &rummage::d3::world::Sim| {
            [UPPER, LUPPER].map(|j| {
                let i = (j == LUPPER) as usize;
                let sign = if kind == 0 && i == 1 { -1. } else { 1. };
                sign * (k.kin.p[HANDS[i].palm][axis] - k.kin.p[j][axis])
            })
        };
        let mut origin = [0.; 2];
        let (mut start, mut reach) = (usize::MAX, usize::MAX);
        let mut tick = 0;
        while l.reps == kind {
            if tick == cue {
                origin = pos(&s);
            }
            l.step(&mut s);
            tick += 1;
            if !s.finite()
                || s.fallen()
                || (s.kin.vcom[1] < -0.35 && s.kin.com[1] < 0.9048153167669428)
            {
                return None;
            }
            if tick > cue && l.phase != 4 && l.phase <= 1 {
                let a = pos(&s);
                if (a[0] - origin[0]).min(a[1] - origin[1]) >= 0.05 {
                    start = start.min(tick - cue);
                }
                if a[0].min(a[1]) >= 0.35 {
                    reach = reach.min(tick - cue);
                }
            }
        }
        let g = l.last;
        reps.push(Rep {
            g,
            start: start.min(720),
            reach: reach.min(720),
            acc: (g.accel2 / (g.ticks / 8) as f64).sqrt(),
        });
    }
    reps.try_into().ok()
}
fn train(n: u32, seed: u32) -> Joint {
    let mut rng = Rng(seed as u64);
    let mut mean = base();
    let mut best = mean;
    let mut scales = [0.; 19];
    scales[..13].copy_from_slice(&SCALE);
    scales[13..18].copy_from_slice(&SCALE_CUE);
    scales[18] = 7.;
    for r in 0..n {
        let level = (2 + 3 * r / n).min(4);
        let case = Case {
            seed: seed + r,
            kg: rng.range(0., 1.),
            level,
            cut: 0,
            sensed: r % 4 != 3,
        };
        let mut pop = vec![mean, best];
        for _ in 0..10 {
            let scale = 0.18 - 0.13 * r as f64 / n as f64;
            let mut p = std::array::from_fn(|i| mean[i] + scale * scales[i] * rng.normal());
            p[18] = p[18].clamp(0., 10.);
            p[11] = p[11].clamp(0.65, 1.2);
            pop.push(p);
        }
        let mut scores = std::thread::scope(|scope| {
            let jobs = pop
                .chunks(3)
                .map(|group| {
                    scope.spawn(move || {
                        group
                            .iter()
                            .map(|&p| {
                                let score = flow(case, p, true)
                                    .map_or(300., |v| v.iter().map(|x| x.loss()).sum::<f64>());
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
        eprintln!("round={r} loss={:.4} lead={:.3}", scores[0].0, mean[18]);
    }
    mean
}
fn main() {
    let a: Vec<_> = std::env::args().collect();
    let n: u32 = a[2].parse().unwrap();
    let seed: u32 = a[3].parse().unwrap();
    if a[1] == "train" {
        println!("{:?}", train(n, seed));
        return;
    }
    let p = match a[1].as_str() {
        "base" | "early" => base(),
        path => parse(&std::fs::read_to_string(path).unwrap())
            .try_into()
            .unwrap(),
    };
    let cut = a.get(4).map_or(0, |v| v.parse().unwrap());
    let quick = a[1] != "base";
    println!("seed kg level sensed kind fall pass start_ticks reach_ticks extent_m wrist_deg drift_m acc_rms depth_m loss");
    std::thread::scope(|scope| {
        for worker in 0..4 {
            scope.spawn(move || {
                for i in (worker..n).step_by(4) {
                    let c = Case {
                        seed: seed + i,
                        kg: [0., 0.35, 0.7, 1.][(i % 4) as usize],
                        level: 4 - (i / 4 % 2),
                        cut,
                        sensed: i / 8 % 2 == 0,
                    };
                    if let Some(v) = flow(c, p, quick) {
                        for (k, x) in v.iter().enumerate() {
                            let g = x.g;
                            println!(
                                "{} {} {} {} {k} 0 {} {} {} {:.5} {:.3} {:.5} {:.4} {:.5} {:.6}",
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
                                x.loss()
                            );
                        }
                    } else {
                        println!(
                            "{} {} {} {} -1 1 0 720 720 0 0 0 0 0 300",
                            c.seed, c.kg, c.level, c.sensed as u8
                        );
                    }
                }
            });
        }
    });
}
