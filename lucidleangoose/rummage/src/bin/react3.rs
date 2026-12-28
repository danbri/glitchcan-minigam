//! Learn a shared bilateral response from light, body feedback and recent commands.
use rummage::{
    d3::{body::*, hand::HANDS, motor::*, people::*, step::standing, stretch, walk},
    sim::Rng,
};
use std::sync::Arc;
fn trial(p: Weights, seed: u64, side: usize, context: usize, blind: bool) -> [f64; 8] {
    let mut r = Rng(seed);
    let mut m = person(&CAST[0]).with(2);
    stretch::cues::load(&mut m, r.range(0., 0.55));
    let mut s = standing(Arc::new(m), 1.);
    let mut w = walk::Walker::new(walk::START, 0);
    let mut lesson = stretch::Lesson::new(&s, context % 3, 2, seed as u32, true);
    lesson.p = read(include_str!("../../../src/engine/ana/stretch.json"));
    // The judge runs an identical body without the visual signal. It never
    // sends a joint, velocity, target or weight to the tested policy.
    let mut reference = s.clone();
    let mut control = stretch::Lesson::new(&reference, context % 3, 2, seed as u32, true);
    control.p = lesson.p;
    let mut quiet = walk::Walker::new(walk::START, 0);
    let mut a = Reaction::new(s.mid_feet(), p);
    a.blind = blind;
    s.motor.reaction = Some(Box::new(a));
    let onset = r.range(60., 130.) as usize;
    let mut cost = 0.;
    let mut seen = 999;
    let mut moved = 999;
    let mut reach = 0f64;
    let mut wrist = 0f64;
    let mut wrong = 0f64;
    let mut peak = 0f64;
    let mut previous = 0.;

    let mut fall = 0.;
    for t in 0..onset + 344 {
        let h = HANDS[side];
        let a = s.motor.reaction.as_mut().unwrap();
        a.lights.active = (t >= onset && t < onset + 136).then_some(side);
        if context == 0 {
            quiet.tick(&mut reference, false);
            w.tick(&mut s, false)
        } else {
            control.step(&mut reference);
            lesson.step(&mut s)
        }
        assert!(reference.finite() && !reference.fallen());
        if s.fallen() || !s.finite() {
            cost += 100.;
            fall = 1.;
            break;
        }
        if t < onset {
            continue;
        }
        let k = t - onset;
        let a = s.motor.reaction.as_ref().unwrap();
        if a.seen[side] > 0. {
            seen = seen.min(k);
        }
        let v = s.speed_at(h.palm, s.kin.p[h.palm]);
        let extra = |i: usize| {
            let shoulder = [UPPER, LUPPER][i];
            let wrist = HANDS[i].palm;
            (s.kin.p[wrist][0] - s.kin.p[shoulder][0])
                - (reference.kin.p[wrist][0] - reference.kin.p[shoulder][0])
        };
        let delta = extra(side);
        let other = extra(1 - side).abs();
        if delta > 0.05 {
            moved = moved.min(k);
        }
        let bend = s.q[h.bend].hypot(s.q[h.side]);
        wrist = wrist.max(bend);
        if k < 136 {
            reach = reach.max(delta);
            wrong = wrong.max(other);
            cost += 0.08 * (0.24 - delta).max(0.) + 0.012 * (other - 0.08).max(0.);
        }
        if k > 280 {
            cost += 0.05 * delta.abs();
        }
        if k % 8 == 0 {
            cost += 0.001 * (previous - v[0]).powi(2) * 100.;
            previous = v[0];
        }
        peak = peak.max(rummage::d3::math::len(v));
        cost += 0.08 * (bend - 0.28).max(0.) + 0.035 * (v[0].abs() - 2.7).max(0.);
    }
    cost += 3. * (0.24 - reach).max(0.) + moved.min(136) as f64 * 0.013;
    [
        cost,
        seen as f64,
        moved as f64,
        reach,
        wrong,
        wrist.to_degrees(),
        peak,
        fall,
    ]
}
fn read<const N: usize>(s: &str) -> [f64; N] {
    s.trim()
        .trim_matches(['[', ']'])
        .split(',')
        .map(|x| x.trim().parse().unwrap())
        .collect::<Vec<_>>()
        .try_into()
        .unwrap()
}
fn main() {
    let a: Vec<_> = std::env::args().collect();
    let n = a[2].parse::<usize>().unwrap();
    let first = a[3].parse::<u64>().unwrap();
    if a[1] != "train" {
        let p = if a[1] == "start" {
            START
        } else {
            read(&std::fs::read_to_string(&a[1]).unwrap())
        };
        std::thread::scope(|q| {
            for worker in 0..4 {
                q.spawn(move || {
                    for i in (worker..n).step_by(4) {
                        for side in 0..2 {
                            for blind in [false, true] {
                                let seed = first + i as u64;
                                let ctx = i % 4;
                                let v = trial(p, seed, side, ctx, blind);
                                println!(
                                    "{seed} {side} {ctx} {} {}",
                                    blind as u8,
                                    v.map(|x| format!("{x:.5}")).join(" ")
                                );
                            }
                        }
                    }
                });
            }
        });
        return;
    }
    let mut r = Rng(first);
    let mut mean = if let Some(start) = a.get(4) {
        read(&std::fs::read_to_string(start).unwrap())
    } else {
        START
    };
    let mut best = mean;
    for round in 0..n {
        let mut pop = vec![mean, best];
        for _ in 0..10 {
            let mut p = mean;
            for (i, d) in [
                0.36, 0.27, 0.04, 0.5, 0.5, 0.29, 0.3, 0.04, 0.5, 0.5, 0.022, 0.046,
            ]
            .into_iter()
            .enumerate()
            {
                p[i] += r.normal() * d * (1. - 0.74 * round as f64 / n as f64);
            }
            p[10] = p[10].clamp(0.025, 0.15);
            p[11] = p[11].clamp(0.05, 0.25);
            p[2] = p[2].max(0.05);
            p[7] = p[7].max(0.05);
            pop.push(p);
        }
        let mut scores = std::thread::scope(|q| {
            let jobs = pop
                .chunks(3)
                .map(|c| {
                    q.spawn(move || {
                        c.iter()
                            .map(|&p| {
                                let mut cost = 0.;
                                for side in 0..2 {
                                    for ctx in [0, 1 + round % 2] {
                                        cost += trial(p, first + round as u64, side, ctx, false)[0];
                                    }
                                }
                                (cost, p)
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
        mean = std::array::from_fn(|i| scores[..4].iter().map(|x| x.1[i]).sum::<f64>() / 4.);
        eprintln!("{round} {:.4} {mean:?}", scores[0].0);
    }
    println!("{mean:?}");
}
