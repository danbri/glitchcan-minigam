//! Cross entropy search over the shared step reflex. Paired terrain within a
//! generation, separate course sets for ranking checkpoints and confirmation.
use rummage::{
    d3::{body::*, people::*, step::standing, trail::*, world::*},
    sim::Rng,
};
use std::{fs, sync::Arc, time::Instant};
fn parse<const N: usize>(s: &str) -> [f64; N] {
    let v: Vec<f64> = s
        .trim()
        .trim_matches(['[', ']'])
        .split(',')
        .map(|x| x.trim().parse().unwrap())
        .collect();
    assert!(v.iter().all(|x| x.is_finite()));
    v.try_into().unwrap()
}
#[derive(Clone, Copy, Default)]
struct Score {
    loss: f64,
    walk: f64,
    fast: f64,
    tilt: f64,
    drift: f64,
    slip: f64,
    stop: f64,
    fall: bool,
    steps: usize,
    flight: usize,
}
impl Score {
    fn line(&self, seed: u32) -> String {
        format!(
            "{seed} {:.5} {} {:.4} {:.4} {:.3} {:.3} {:.3} {:.3} {} {}\n",
            self.loss,
            self.fall as u8,
            self.walk,
            self.fast,
            self.tilt,
            self.drift,
            self.slip,
            self.stop,
            self.steps,
            self.flight
        )
    }
}
fn sprint() -> bool {
    static SPRINT: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *SPRINT.get_or_init(|| std::env::var("GAIT").as_deref() == Ok("sprint"))
}
fn sports(key: &str) -> [f64; 24] {
    let json = include_str!("../../../src/engine/ana/sports.json");
    // The existing sports checkpoint has a shorter array for shadowboxing.
    parse(
        json.split_once(&format!("\"{key}\""))
            .unwrap()
            .1
            .split_once('[')
            .unwrap()
            .1
            .split_once(']')
            .unwrap()
            .0,
    )
}
fn run(p: Gains, seed: u32, extra: usize) -> Score {
    let mut s = standing(Arc::new(person(&CAST[0]).with(2)), 1.);
    let walk = parse(include_str!("../../../src/engine/ana/walk.json"));
    let mut trial = Trail::new(&mut s, walk, seed);
    trial.gains = p;
    let (accel, fast, brake, end) = if sprint() {
        trial.sprint = Some(Sprint {
            run: sports("run"),
            brake: sports("brake"),
        });
        (BURST, BURST, COAST + extra, FINISH + extra)
    } else {
        (ACCEL, FAST, BRAKE, END)
    };
    let mut g = Score::default();
    let start = s.kin.com[0];
    let mut x = start;
    let mut sway = 0.;
    let mut last = s.kin.vcom;
    for i in 1..=end {
        trial.interval(&mut s, extra);
        if !s.finite() {
            return Score {
                loss: 100.,
                fall: true,
                ..Default::default()
            };
        }
        let c = s.kin.com;
        g.drift = g.drift.max(c[2].abs());
        g.tilt = g
            .tilt
            .max(s.kin.r[CHEST][1][1].clamp(-1., 1.).acos().to_degrees());
        for contact in &s.contacts {
            if contact.b == GROUND && [LFOOT, RFOOT].contains(&contact.a) && contact.lam[0] > 0. {
                let v = s.speed_at(contact.a, contact.pt);
                g.slip += v[0].hypot(v[2]) * contact.lam[0] / (G * MASS);
            }
        }
        sway += (s.kin.vcom[2] - last[2]).abs();
        last = s.kin.vcom;
        if i == accel {
            g.walk = (c[0] - start) / (accel as f64 * DT);
        }
        if i == fast {
            x = c[0];
        }
        if i == brake {
            g.fast = (c[0] - x) / ((brake - fast) as f64 * DT);
        }
        if i > end - 120 {
            g.stop = g.stop.max(last[0].hypot(last[2]));
        }
        if s.fallen() || c[1] - s.surface(c[0]).0 < 0.62 {
            g.fall = true;
            break;
        }
    }
    g.steps = trial.steps[1];
    g.flight = trial.flights;
    // Reward sustained progress only with actual alternating support. Require
    // upright recovery, with a large cost for any fall even after the finish.
    g.loss = if g.fall {
        20. + 10. * (end - s.steps) as f64 / end as f64
    } else {
        -12. * g.fast.min(1.8) - 0.14 * g.steps.min(15) as f64 - 0.45 * g.flight.min(10) as f64
            + 12. * (g.walk + 0.06 - g.fast).max(0.)
            + 3. * (3 - trial.steps[0].min(3)) as f64
            + 6. * g.drift
            + 0.10 * (g.tilt - 11.).max(0.)
            + 5. * g.slip
            + 6. * g.stop
            + 0.017 * sway
    };
    if sprint() {
        // A stumble after launch should still supply a learning signal.
        // Score the landing and the following two seconds, even after flight.
        if g.fall {
            g.loss = 35. + 16. * (end - s.steps) as f64 / end as f64 - 0.7 * g.flight.min(4) as f64;
        } else {
            g.loss +=
                6. * (3 - g.flight.min(3)) as f64 + 7. * (0.75 - g.fast).max(0.) + 5. * g.stop;
        }
    }
    g
}
fn batch(policies: &[Gains], seed: u32, n: usize, spans: &[usize]) -> Vec<Score> {
    let jobs = policies.len() * n;
    let mut result = vec![];
    for start in (0..jobs).step_by(4) {
        std::thread::scope(|s| {
            let handles: Vec<_> = (start..jobs.min(start + 4))
                .map(|i| {
                    s.spawn(move || {
                        run(
                            policies[i / n],
                            seed + (i % n) as u32,
                            spans[(i % n) % spans.len()],
                        )
                    })
                })
                .collect();
            result.extend(handles.into_iter().map(|h| h.join().unwrap()));
        });
    }
    result
}
fn check(p: Gains, seed: u32, n: usize) -> String {
    measure(p, seed, n, 0)
}
fn measure(p: Gains, seed: u32, n: usize, extra: usize) -> String {
    let mut txt =
        "seed loss fall walk_mps fast_mps peak_tilt_deg drift_m slip_m stop_mps steps flights\n"
            .to_string();
    for (i, g) in batch(&[p], seed, n, &[extra]).into_iter().enumerate() {
        txt += &g.line(seed + i as u32);
    }
    txt
}
fn train(out: &str, id: u32, secs: u64, initial: Gains) {
    let now = Instant::now();
    let base = 5000000 + 100000 * id;
    // Mix parity and duration independently. Odd and even course seeds
    // have opposite initial grades. Always include both over each distance.
    let spans: &[usize] = if sprint() {
        &[0, 0, 120, 120, 240, 240]
    } else {
        &[0, 0]
    };
    let ranking = if sprint() { 24 } else { 8 };
    let cost_of = |g: &Score| {
        if sprint() {
            g.loss
                + if g.fall {
                    18.
                } else {
                    12. * g.drift + 9. * g.slip + 8. * g.stop + 0.18 * (g.tilt - 12.).max(0.)
                }
        } else {
            g.loss
        }
    };
    let mut rng = Rng(base as u64 + 1);
    let mut mean = initial;
    let mut best = initial;
    let mut rank = f64::INFINITY;
    let mut log = String::new();
    let scale = [
        0.032, 0.062, 0.012, 0.015, 0.013, 0.4, 0.009, 0.009, 18., 0.29, 0.28, 0.19, 0.22, 14.,
    ];
    let low = [
        0.08, 0.25, 0.025, 0.03, 0.115, 1.1, -0.03, -0.04, 0., 0., -1.4, 0., 0., 0.,
    ];
    let high = [
        0.29, 0.64, 0.13, 0.12, 0.21, 4.2, 0.04, 0.035, 105., 1.6, 0.6, 1., 1., 90.,
    ];
    let (scale, low, high) = if sprint() {
        (
            [
                28., 0.31, 0.056, 0.036, 0.027, 0.047, 0.036, 0.034, 0.17, 0.024, 0.046, 0.14,
                0.05, 0.087,
            ],
            [
                120., -2., -0.26, -0.14, -0.14, -0.2, -0.16, -0.2, -0.9, -0.11, -0.26, -0.6, -0.18,
                -0.37,
            ],
            [
                280., 2., 0.26, 0.14, 0.14, 0.2, 0.16, 0.2, 0.9, 0.11, 0.26, 0.6, 0.18, 0.22,
            ],
        )
    } else {
        (scale, low, high)
    };
    for r in 0..128 {
        let width = (1. - (r % 20) as f64 / 25.) * if id % 2 == 1 { 0.52 } else { 1. };
        let width = if sprint() {
            width
                * match id % 3 {
                    0 => 0.65,
                    1 => 0.16,
                    _ => 0.35,
                }
        } else {
            width
        };
        let mut pop = vec![best, mean];
        for _ in 0..10 {
            pop.push(std::array::from_fn(|j| {
                (mean[j] + rng.normal() * width * scale[j]).clamp(low[j], high[j])
            }));
        }
        let n = spans.len();
        let grades = batch(&pop, base + n as u32 * r, n, spans);
        let mut order: Vec<_> = (0..pop.len()).collect();
        let cost = |i: usize| grades[i * n..(i + 1) * n].iter().map(cost_of).sum::<f64>();
        order.sort_by(|&a, &b| cost(a).total_cmp(&cost(b)));
        mean = std::array::from_fn(|j| order[..4].iter().map(|&i| pop[i][j]).sum::<f64>() / 4.);
        let candidates = if r == 0 {
            vec![initial, pop[order[0]], mean]
        } else {
            vec![pop[order[0]], mean]
        };
        for (&p, rows) in candidates
            .iter()
            .zip(batch(&candidates, 7100000 + 100 * id, ranking, spans).chunks(ranking))
        {
            let score = rows.iter().map(cost_of).sum::<f64>() / ranking as f64;
            if score < rank {
                rank = score;
                best = p;
                fs::write(format!("{out}/policy.json"), format!("{best:?}\n")).unwrap();
                log += &format!("{r} {rank} {best:?}\n");
                fs::write(format!("{out}/progress.txt"), &log).unwrap();
            }
        }
        eprintln!("round {} score {:.3}", r + 1, rank);
        if now.elapsed().as_secs() >= secs {
            break;
        }
    }
    if sprint() {
        for (name, p) in [("long", best), ("long-reference", initial)] {
            fs::write(format!("{out}/{name}.txt"), measure(p, 8100000, 64, 240)).unwrap();
        }
    }
    fs::write(format!("{out}/confirmation.txt"), check(best, 8100000, 64)).unwrap();
    fs::write(format!("{out}/reference.txt"), check(initial, 8100000, 64)).unwrap();
}
fn main() {
    let args: Vec<_> = std::env::args().collect();
    let p = match args[2].as_str() {
        "default" => START_GAINS,
        path => parse(&fs::read_to_string(path).unwrap()),
    };
    match args[1].as_str() {
        "train" => train(
            &args[3],
            args[4].parse().unwrap(),
            args[5].parse().unwrap(),
            p,
        ),
        "long" if sprint() => print!(
            "{}",
            measure(p, args[3].parse().unwrap(), args[4].parse().unwrap(), 240)
        ),
        "test" => print!(
            "{}",
            check(p, args[3].parse().unwrap(), args[4].parse().unwrap())
        ),
        _ => panic!("trail3 train POLICY OUT ID SECONDS | test/long POLICY FIRST COUNT"),
    }
}
