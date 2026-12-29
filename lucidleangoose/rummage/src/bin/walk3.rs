//! Episodic policy search with a cross-entropy update. Both starting legs use
//! the same policy. Loaded ankle travel is a conservative slip proxy during training.
use rummage::d3::{body::*, people::*, step::*, walk::*, world::*};
use std::sync::Arc;
fn trial(
    m: &Arc<Model>,
    p: Policy,
    first: usize,
    seconds: f64,
    push: [f64; 2],
    strength: f64,
    trace: bool,
) -> f64 {
    let case = Case {
        rim: 0.66,
        near: 40.0,
        side: 0.12,
        width: 0.34,
        span: 0.34,
        depth: 0.25,
        core: [0.5, 0.5],
        turn: 0.4,
        strength,
        mu: 0.8,
        junk: 0,
        push: [0.0; 2],
        when: usize::MAX,
        light: 1.0,
        seed: 3,
        steps: false,
        dull: 0.0,
        weary: -1.0,
    };
    let mut s = Sim::new(m.clone(), case);
    s.floor = true;
    s.stepper = Some(Stepper::new(STEP));
    s.q[ARM..ARM + 4].copy_from_slice(&HANG);
    s.q[NECK] = 0.06;
    s.ground();
    let mut w = Walker::new(p, first);
    let mut air = [0; 2];
    let mut last = 2;
    let mut steps = 0;
    let mut take = [s.ankle(0), s.ankle(1)];
    let mut slipped = 0.;
    let mut credit = 0.;
    let mut penalty = 0.;
    let mut time = 0.;
    for i in 0..(seconds / DT) as usize {
        let prev = [s.ankle(0), s.ankle(1)];
        if (336..360).contains(&i) {
            s.ext = [push[0] / 24., 0., push[1] / 24.];
        }
        w.tick(&mut s, true);
        if !s.finite() {
            return -100.;
        }
        if s.fallen() || s.stepper.is_none() || s.kin.com[2].abs() > 0.45 || s.kin.com[1] < 0.78 {
            break;
        }
        time += DT;
        for n in 0..2 {
            let a = s.ankle(n);
            let foot = [RFOOT, LFOOT][n];
            let load = s.push(foot, GROUND);
            if load < 10. {
                if air[n] == 0 {
                    take[n] = prev[n];
                }
                air[n] += 1;
            } else if load > 30. {
                if air[n] >= 12 && a[0] - take[n][0] > 0.045 && last != n {
                    steps += 1;
                    last = n;
                    credit += (a[0] - take[n][0]).min(0.32);
                }
                air[n] = 0;
                if load > 120. {
                    slipped += (a[0] - prev[n][0]).hypot(a[2] - prev[n][2]);
                }
            }
        }
        penalty += DT
            * (1.3 * s.kin.com[2].abs()
                + 0.6 * s.kin.vcom[2].abs()
                + 0.3 * s.kin.vcom[1].abs()
                + 0.3 * s.yaw_of(0).abs());
        if trace && i % 48 == 0 {
            let st = s.stepper.unwrap();
            println!(
                "{:.1} {:?} {} {} com {:.2?} feet {:.3?} {:.3?}",
                time,
                st.phase,
                st.leg,
                st.led,
                s.kin.com,
                s.ankle(0),
                s.ankle(1)
            );
        }
    }
    let x = s.ankle(0)[0].min(s.ankle(1)[0]).min(s.kin.com[0]);
    let score = 0.3*time + 7.0 * x.min(credit) + 0.55 * steps as f64 + credit
        - penalty
        - 1.5 * slipped
        - if time < seconds - DT { 1.5 } else { 0. };
    if trace {
        println!("time {time:.2} steps {steps} progress {x:.3} slip {slipped:.3} score {score:.3}");
    }
    score
}
const LO: Policy = [
    0.07, 0.12, 0.45, 0.018, 0.55, 900., 90., 10., 1., 20., -0.02, -0.2, 0., -1., -0.07, -0.07,
    -0.07,
];
const HI: Policy = [
    0.26, 0.26, 0.95, 0.09, 2.5, 5200., 450., 90., 10., 190., 0.1, 0.5, 1.3, 1., 0.022, 0.07, 0.07,
];
fn main() {
    let m = Arc::new(person(&CAST[0]).with(2));
    let args: Vec<_> = std::env::args().collect();
    let mut mean = START;
    if let Ok(t) = std::env::var("POLICY") {
        for (x, v) in mean
            .iter_mut()
            .zip(t.trim_matches(&['[', ']'][..]).split(','))
        {
            *x = v.trim().parse().unwrap();
        }
    }
    if args.len() == 1 {
        for n in 0..2 {
            trial(&m, mean, n, 12., [0.; 2], 1., true);
        }
        return;
    }
    let mut rng = rummage::sim::Rng(73891);
    let mut dev: Policy = std::array::from_fn(|i| (HI[i] - LO[i]) * 0.105);
    for generation in 0..args[1].parse().unwrap() {
        let seconds = if generation < 10 {
            3.5
        } else if generation < 30 {
            5.
        } else {
            9.
        };
        let noise = if generation < 22 { 0. } else { 1. };
        let push = [noise * rng.range(-4., 4.), noise * rng.range(-4., 4.)];
        let strength = 1. + noise * rng.range(-0.05, 0.05);
        let mut pop: Vec<_> = (0..14)
            .map(|k| {
                let p = if k == 0 {
                    mean
                } else {
                    std::array::from_fn(|i| (mean[i] + dev[i] * rng.normal()).clamp(LO[i], HI[i]))
                };
                let a = trial(&m, p, 0, seconds, push, strength, false);
                let b = trial(&m, p, 1, seconds, [-push[0], -push[1]], strength, false);
                (0.5 * a.min(b) + 0.25 * (a + b), p)
            })
            .collect();
        pop.sort_by(|a, b| b.0.total_cmp(&a.0));
        println!("{generation} {:.3} {:?}", pop[0].0, pop[0].1);
        for i in 0..N {
            let avg = pop[..4].iter().map(|x| x.1[i]).sum::<f64>() / 4.;
            let sd = (pop[..4].iter().map(|x| (x.1[i] - avg).powi(2)).sum::<f64>() / 4.).sqrt();
            dev[i] = 0.4 * dev[i] + 0.6 * sd + 0.004 * (HI[i] - LO[i]);
            mean[i] = 0.3 * mean[i] + 0.7 * avg;
        }
    }
}
