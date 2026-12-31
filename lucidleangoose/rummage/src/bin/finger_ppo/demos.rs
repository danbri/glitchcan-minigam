//! Seed the replay bank from fresh independent-hand rollouts. No labels
//! or digit actions are taken from an arm network.
use super::*;

fn collect(w: &mut Worker, arm: &Brain, fingers: &Net) {
    for _ in 0..12 {
        let mut e = w.fresh();
        let mut tr = Trace::default();
        let mut pre = None;
        let mut held = 0;
        for _ in 0..150 {
            if pre.is_none() && distance(&e) < 0.095 {
                pre = Some(e.clone());
            }
            act(&mut e, arm, &mut tr, fingers);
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
                    w.checkpoint(e);
                }
                break;
            }
            if held == 32 {
                break;
            }
        }
    }
}

pub(super) fn bootstrap(workers: &mut [Worker], arm: &Brain, fingers: &Net) {
    std::thread::scope(|scope| {
        for w in workers.iter_mut() {
            scope.spawn(move || collect(w, arm, fingers));
        }
    });
    println!(
        "independent approaches_and_grips={} drops={}",
        workers.iter().map(|w| w.approaches.len()).sum::<usize>(),
        workers.iter().map(|w| w.bank.len()).sum::<usize>()
    );
}
