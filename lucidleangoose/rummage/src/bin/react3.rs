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
// Two cues, one body. The unlit twin supplies measurements to the judge only.
// Both onset displacement and the previous cue's leftover motion are measured.
fn pair(p: Weights, seed: u64, side: usize, switch: bool) -> ([f64; 10], f64) {
    let mut r = Rng(seed);
    let mut m = person(&CAST[0]).with(2);
    stretch::cues::load(&mut m, r.range(0., 0.55));
    let mut s = standing(Arc::new(m), 1.);
    let mut control = s.clone();
    let mut w = walk::Walker::new(walk::START, 0);
    let mut quiet = walk::Walker::new(walk::START, 0);
    let a = Reaction::new(s.mid_feet(), p);
    let mut masked = a.clone();
    masked.blind = true;
    s.motor.reaction = Some(Box::new(a));
    control.motor.reaction = Some(Box::new(masked));
    let first = r.range(60., 130.) as usize;
    let second = first + r.range(420., 600.) as usize;
    let next = side ^ usize::from(switch);
    let mut peak = [0f64; 2];
    let mut moved = [136usize; 2];
    let mut initial = 0.;
    let mut carry = 0.;
    let mut bend = 0f64;
    let mut accel = 0.;
    let mut samples = 0.;
    let mut previous = [0.; 2];
    let mut positions = [[[0.; 3]; 2]; 2];
    let mut peak_accel = 0f64;
    let mut wrong = 0f64;
    let mut seen = [false; 2];
    for t in 0..second + 300 {
        let i = usize::from(t >= second);
        let active = [first, second][i];
        let hand = [side, next][i];
        let cue = (active..active + 136).contains(&t).then_some(hand);
        for body in [&mut s, &mut control] {
            body.motor.reaction.as_mut().unwrap().lights.active = cue;
        }
        w.tick(&mut s, false);
        quiet.tick(&mut control, false);
        assert!(control.finite() && !control.fallen());
        if s.fallen() || !s.finite() {
            return ([1000., 136., 136., 0., 0., 0., 180., 100., 1., 1.], 100.);
        }
        let delta = |j: usize| {
            let wrist = HANDS[j].palm;
            let shoulder = [UPPER, LUPPER][j];
            (s.kin.p[wrist][0] - s.kin.p[shoulder][0])
                - (control.kin.p[wrist][0] - control.kin.p[shoulder][0])
        };
        for (j, h) in HANDS.iter().enumerate() {
            bend = bend.max(s.q[h.bend].hypot(s.q[h.side]).to_degrees());
            if t % 8 == 0 {
                let v = s.speed_at(h.palm, s.kin.p[h.palm])[0];
                accel += ((v - previous[j]) * 30.).powi(2);
                // Match the continuous judge's 30 Hz second differences in
                // three dimensions, including the return between cues.
                let now = s.kin.p[h.palm];
                let [older, last] = positions[j];
                if t >= 16 {
                    let d = (0..3).map(|i| (now[i] - 2. * last[i] + older[i]).powi(2));
                    peak_accel = peak_accel.max(900. * d.sum::<f64>().sqrt());
                }
                positions[j] = [last, now];
                samples += 1.;
                previous[j] = v;
            }
        }
        if t == second {
            carry = delta(side).abs();
            initial = delta(next);
        }
        if cue.is_some() {
            let d = delta(hand) - initial;
            seen[i] |= s.motor.reaction.as_ref().unwrap().seen[hand] > 0.;
            if seen[i] && d > 0.05 {
                moved[i] = moved[i].min(t - active);
            }
            peak[i] = peak[i].max(d);
            if i == 0 {
                wrong = wrong.max(delta(1 - hand).abs());
            }
        }
    }
    let rms = (accel / samples).sqrt();
    let loss = 0.04 * moved[0] as f64
        + 0.1 * moved[1] as f64
        + 14. * carry
        + 28. * (0.23 - peak[0]).max(0.)
        + 22. * (0.20 - peak[1]).max(0.)
        + 1.5 * (bend - 17.).max(0.)
        + 0.45 * rms
        + 15. * wrong;
    (
        [
            loss,
            moved[0] as f64,
            moved[1] as f64,
            peak[0],
            peak[1],
            carry,
            bend,
            rms,
            wrong,
            0.,
        ],
        peak_accel,
    )
}

// Old studio checkpoints have no learned sensory traces.
fn weights(path: &str) -> Weights {
    let data = std::fs::read_to_string(path).unwrap();
    let mut p = START;
    if data.split(',').count() == 12 {
        p[..12].copy_from_slice(&read::<12>(&data));
    } else if data.split(',').count() == 18 {
        p[..18].copy_from_slice(&read::<18>(&data));
    } else if data.split(',').count() == 20 {
        p[..20].copy_from_slice(&read::<20>(&data));
    } else {
        p = read(&data);
    }
    assert!(p[18] >= 0. && (0.0..=1.0).contains(&p[19]));
    assert!((0.0..=1.0).contains(&p[20]));
    assert!(p.iter().all(|x| x.is_finite()) && p[10] > 0. && p[11] > 0.);
    p
}

// Pair by load, cue order, side and timing. The reference is used only
// after each rollout, never as an observation or muscle command.
fn regret(
    (v, peak): ([f64; 10], f64),
    (b, base): ([f64; 10], f64),
    switch: bool,
    caution: f64,
) -> f64 {
    let delay = if switch {
        (v[2] - b[2]).max(0.)
    } else {
        (v[2] - 58.).max(0.)
    };
    let short = (b[3] - v[3]).max(0.) + (b[4] - v[4]).max(0.);
    let rough = (v[7] - b[7]).max(0.);
    let bend = (v[6] - b[6] - 0.08).max(0.);
    0.10 * delay
        + 0.018 * v[2]
        + 0.025 * (v[1] - b[1]).max(0.)
        + 2. * v[5]
        + 0.8 * (0.17 - v[4]).max(0.)
        + 20. * v[8]
        + caution * (16. * short + 2.8 * rough + 0.45 * bend + 0.55 * (peak - 1.02 * base).max(0.))
        + 500. * v[9]
}

// Matching loads, perturbations and exercise phase. Reward additional travel
// over the uncued exercise without letting a rapid movement erase its range.
fn exercise_loss(v: [f64; 8], reference: [f64; 8]) -> f64 {
    let range = (reference[3] - v[3]).max(0.);
    let margin = (0.065 - v[3]).clamp(0., 0.045);
    let lost = reference[3] > 0.05 && v[3] <= 0.05;
    24. * range
        + 18. * margin
        + if lost { 0.7 } else { 0. }
        + 0.02 * (v[2].min(136.) - reference[2].min(136.)).max(0.)
        + 0.5 * (v[5] - reference[5] - 0.1).max(0.)
        + 500. * v[7]
}

fn main() {
    let a: Vec<_> = std::env::args().collect();
    let n = a[2].parse::<usize>().unwrap();
    let first = a[3].parse::<u64>().unwrap();
    let recover = a[1] == "recover";
    if a[1] == "pairs" {
        let p = weights(&a[4]);
        std::thread::scope(|q| {
            for worker in 0..4 {
                q.spawn(move || {
                    for i in (worker..n).step_by(4) {
                        let seed = first + i as u64;
                        for side in 0..2 {
                            for switch in [false, true] {
                                let (v, _) = pair(p, seed, side, switch);
                                println!(
                                    "{seed} {side} {} {}",
                                    switch as u8,
                                    v.map(|x| format!("{x:.6}")).join(" ")
                                );
                            }
                        }
                    }
                });
            }
        });
        return;
    }
    if !recover && a[1] != "train" {
        let p = if a[1] == "start" {
            START
        } else {
            weights(&a[1])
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
        weights(start)
    } else {
        START
    };
    let mut best = mean;
    let live = weights(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../src/engine/ana/react.json"
    ));
    let caution = a.get(6).map_or(1., |v| v.parse::<f64>().unwrap());
    let scale = a.get(7).map_or(1., |v| v.parse::<f64>().unwrap());
    for round in 0..n {
        let seed = first + round as u64;
        let reference = if recover {
            [
                pair(live, seed, 0, false),
                pair(live, seed, 1, false),
                pair(live, seed, round % 2, true),
            ]
        } else {
            [([0.; 10], 0.); 3]
        };
        // Vary the arm independently of the exercise. Chair and forward
        // reach get more practice because the arms are already in motion.
        let context = [2, 1, 2, 1, 3, 2, 1, 0][round % 8];
        let side = (round / 8 + round) % 2;
        let single = if recover {
            trial(live, seed, side, context, false)
        } else {
            [0.; 8]
        };
        let mut pop = vec![mean, best];
        for _ in 0..10 {
            let mut p = mean;
            for (i, d) in [
                0.36, 0.27, 0.04, 0.5, 0.5, 0.29, 0.3, 0.04, 0.5, 0.5, 0.022, 0.046, 0.075, 0.09,
                0.16, 0.18, 1.2, 1.4, 2.5, 0.065,
            ]
            .into_iter()
            .enumerate()
            {
                if !recover && i >= 12 {
                    break;
                }
                let step = if recover && i < 10 { 0.42 } else { 1.0 };
                p[i] += r.normal() * d * step * scale * (1. - 0.74 * round as f64 / n as f64);
            }
            p[10] = p[10].clamp(if recover { 0.018 } else { 0.025 }, 0.15);
            p[11] = p[11].clamp(if recover { 0.015 } else { 0.05 }, 0.25);
            p[2] = p[2].max(0.05);
            p[7] = p[7].max(0.05);
            if recover {
                p[18] = p[18].clamp(0., 40.);
                p[19] = p[19].clamp(0.2, 0.85);
                for v in &mut p[12..16] {
                    *v = v.clamp(-1.5, 1.5);
                }
                for v in &mut p[16..18] {
                    *v = v.clamp(-10., 10.);
                }
            }
            pop.push(p);
        }
        let mut scores = std::thread::scope(|q| {
            let jobs = pop
                .chunks(3)
                .map(|c| {
                    q.spawn(move || {
                        c.iter()
                            .map(|&p| {
                                if recover {
                                    let cost = regret(
                                        pair(p, seed, 0, false),
                                        reference[0],
                                        false,
                                        caution,
                                    ) + regret(
                                        pair(p, seed, 1, false),
                                        reference[1],
                                        false,
                                        caution,
                                    ) + regret(
                                        pair(p, seed, round % 2, true),
                                        reference[2],
                                        true,
                                        caution,
                                    );
                                    let task = trial(p, seed, side, context, false);
                                    return (cost + exercise_loss(task, single), p);
                                }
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
        if recover {
            if let Some(dir) = a.get(5) {
                std::fs::write(
                    format!("{dir}/round-{round:03}.json"),
                    format!("{mean:?}\n"),
                )
                .unwrap();
            }
        }
        eprintln!("{round} {:.4} {mean:?}", scores[0].0);
    }
    println!("{mean:?}");
}
