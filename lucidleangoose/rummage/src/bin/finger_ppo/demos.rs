//! Bootstrap from the original solver only during successful approaches.
//! The demonstration label is reconstructed from requested tendon loading.
//! No joint target or teacher network is used by the digit policy at runtime.
use super::*;
use rummage::d3::hand::DIGIT_DAMPING;
type Example = ([f32; OBS], [f32; ACT]);

fn label(e: &Env) -> [f32; ACT] {
    let s = &e.sim;
    let mut moments = [0.; NJ];
    for (i, t) in s.model.tendons[..34].iter().enumerate() {
        let mut arms = [(0, 0.); 8];
        let (_, n) = t.at(&s.q, &mut arms);
        let fl = (1. - ((s.tendon.len[i] - 1.) / 0.62).powi(2)).max(0.05);
        for &(j, r) in &arms[..n] {
            moments[j] += t.peak * fl * r * s.tendon.ask[i] * s.know.max(0.3);
        }
    }
    let mut y = [0.; ACT];
    for (i, &j) in HANDS[0].all()[3..].iter().enumerate() {
        let active = moments[j] + DIGIT_DAMPING[i % 4] * s.qd[j + 6];
        y[i] = (active / scale(i)).clamp(-0.92, 0.92).atanh() as f32;
    }
    y
}

fn collect(w: &mut Worker, arm: &Brain) -> Vec<Example> {
    let mut data = vec![];
    for _ in 0..12 {
        let mut e = w.fresh();
        let mut tr = Trace::default();
        let mut seq = vec![];
        let mut pre = None;
        let mut held = 0;
        for _ in 0..150 {
            if pre.is_none() && distance(&e) < 0.095 {
                pre = Some(e.clone());
            }
            let x = observe(&e);
            arm.act(&mut e, &mut tr);
            if e.fell || !e.sim.finite() {
                break;
            }
            if e.gripped() {
                held += 1;
                if held == 4 {
                    if let Some(s) = pre.take() {
                        w.approaches.push(s);
                    }
                    w.approaches.push(e.clone());
                }
            } else if held > 0 {
                if held >= 4 {
                    w.checkpoint(e.clone());
                }
                break;
            }
            // Drop high internal pressure examples, including any empty fist.
            if e.sim.right_self_force() < 8. {
                seq.push((x, label(&e)));
            }
            if held == 32 {
                break;
            }
        }
        if held >= 4 {
            data.extend(seq);
        }
    }
    data
}

pub(super) fn bootstrap(
    workers: &mut [Worker],
    arm: &Brain,
    pi: &mut Net,
    rng: &mut Rng,
    fit: bool,
) {
    let mut data = std::thread::scope(|scope| {
        let jobs: Vec<_> = workers
            .iter_mut()
            .map(|w| scope.spawn(move || collect(w, arm)))
            .collect();
        jobs.into_iter()
            .flat_map(|j| j.join().unwrap())
            .collect::<Vec<_>>()
    });
    println!(
        "examples={} approaches_and_grips={} drops={}",
        data.len(),
        workers.iter().map(|w| w.approaches.len()).sum::<usize>(),
        workers.iter().map(|w| w.bank.len()).sum::<usize>()
    );
    assert!(!data.is_empty());
    if !fit {
        return;
    }
    let mut opt = Adam::new(pi.w.len());
    let mut tape = Tape::default();
    let epochs = if workers[0].refine { 80 } else { 50 };
    for epoch in 1..=epochs {
        if epoch == 51 || epoch == 66 {
            // Query the teacher at the student's own contact states. The
            // teacher takes one step in a private copy, never in the rollout.
            let extra = std::thread::scope(|scope| {
                let learner = &*pi;
                let jobs: Vec<_> = workers
                    .iter_mut()
                    .map(|w| scope.spawn(move || relabel(w, arm, learner)))
                    .collect();
                jobs.into_iter()
                    .flat_map(|j| j.join().unwrap())
                    .collect::<Vec<_>>()
            });
            println!("epoch={epoch} relabelled={}", extra.len());
            data.extend(extra);
        }
        for i in 1..data.len() {
            data.swap(i, rng.next() as usize % (i + 1));
        }
        let mut mse = 0.;
        for batch in data.chunks(64) {
            let mut g = vec![0.; pi.w.len()];
            for (x, y) in batch {
                pi.run(x, &mut tape);
                let pred = tape.a.last().unwrap();
                let delta: [f32; ACT] = std::array::from_fn(|i| {
                    mse += (pred[i] - y[i]).powi(2);
                    (pred[i] - y[i]) / batch.len() as f32
                });
                pi.back(&tape, &delta, &mut g);
            }
            opt.step(&mut pi.w, &g, 0.001, 1.);
        }
        if epoch == 1 || epoch == epochs {
            println!("epoch={epoch} mse={:.5}", mse / (data.len() * ACT) as f32);
        }
    }
}

fn relabel(w: &mut Worker, arm: &Brain, pi: &Net) -> Vec<Example> {
    let mut data = vec![];
    for _ in 0..6 {
        let mut e = w.fresh();
        let mut tr = Trace::default();
        for i in 0..95 {
            if i % 3 == 0 || distance(&e) < 0.10 {
                let mut copy = e.clone();
                clear(&mut copy.sim);
                arm.act(&mut copy, &mut Trace::default());
                if !copy.fell
                    && copy.sim.finite()
                    && copy.sim.right_self_force() < 8.
                    && (distance(&copy) < 0.14 || i < 30 || copy.gripped())
                {
                    data.push((observe(&e), label(&copy)));
                }
            }
            act(&mut e, arm, &mut tr, pi);
            if e.fell || !e.sim.finite() {
                break;
            }
        }
    }
    data
}
