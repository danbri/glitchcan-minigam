// Run with cargo test --features hands --test hand_audit
#![cfg(feature = "hands")]
use rummage::d3::{
    body::{ana, NJ},
    hand::{HANDS, LIMIT},
    human,
};
use std::collections::HashSet;

#[test]
fn bilateral_hinges_stops_and_ligaments() {
    let model = ana();
    let [r, l] = HANDS;
    assert_eq!(
        HANDS
            .iter()
            .flat_map(|h| h.all())
            .collect::<HashSet<_>>()
            .len(),
        46
    );
    let mut q = [0.; NJ];
    for (i, (a, b)) in r.all().into_iter().zip(l.all()).enumerate() {
        let (x, y) = (&model.hinges[a], &model.hinges[b]);
        assert_eq!(x.axis, y.axis);
        // Axes of rotation are axial vectors under reflection in Z.
        assert_eq!(x.sign, if x.axis == 2 { y.sign } else { -y.sign });
        for j in [a, b] {
            let p = model.pairs[j];
            assert_eq!(p.lim, [LIMIT[i].0.to_radians(), LIMIT[i].1.to_radians()]);
            assert!(p.stop > 0. && p.damp > 0.);
            q[j] = 0.8 * p.lim[1];
        }
    }
    for (a, b) in r.all().into_iter().zip(l.all()) {
        assert_eq!(human::range(&model, &q, a), human::range(&model, &q, b));
    }
    for h in HANDS {
        for j in h.spread.into_iter().chain([h.side]) {
            let (lo, hi) = human::range(&model, &q, j);
            assert!(lo > model.pairs[j].lim[0] && hi < model.pairs[j].lim[1]);
        }
        for f in 0..4 {
            let tie = model
                .ties
                .iter()
                .find(|t| t.a == h.pip[f] && t.b == h.dip[f])
                .unwrap();
            assert_eq!((tie.share, tie.free), (0.85, 14f64.to_radians()));
            assert!(tie.k > 0.);
        }
    }
}

#[test]
fn every_tendon_pulls_only_its_hand_and_matches_excursion() {
    let model = ana();
    assert_eq!(model.tendons.len(), 68);
    for (side, h) in HANDS.iter().enumerate() {
        let mut counts = [0; 6];
        let mut signs = [[false; 2]; NJ];
        let mut q = [0.; NJ];
        for j in h.all() {
            q[j] = model.pairs[j].lim[1] * 0.45;
        }
        for t in model.tendons.iter().filter(|t| t.hand == side) {
            counts[t.digit] += 1;
            let mut arms = [(0, 0.); 8];
            let (_, n) = t.at(&q, &mut arms);
            assert!(n > 0 && t.peak > 0. && t.fibre > 0.);
            let mut mapped = [0.; NJ];
            for &(j, arm) in &arms[..n] {
                let axis = h
                    .all()
                    .iter()
                    .position(|&x| x == j)
                    .expect("contralateral tendon");
                assert!(
                    axis < 3 || (axis - 3) / 4 == t.digit,
                    "wrong digit for {}",
                    t.name
                );
                mapped[j] += arm;
                if arm != 0. {
                    signs[j][(arm > 0.) as usize] = true;
                }
            }
            // Include unlisted hinges to catch an undeclared coupling or pulley.
            for j in 0..NJ {
                let excursion = |delta| {
                    let mut pose = q;
                    pose[j] += delta;
                    t.at(&pose, &mut [(0, 0.); 8]).0
                };
                let derivative = (excursion(1e-6) - excursion(-1e-6)) / 2e-6;
                assert!(
                    (mapped[j] - derivative).abs() < 1e-9,
                    "{} at hinge {j}",
                    t.name
                );
            }
        }
        assert_eq!(counts, [5, 5, 5, 5, 8, 6]);
        for j in h.all() {
            assert_eq!(signs[j], [true, true], "missing antagonist at hinge {j}");
        }
    }
}

#[test]
fn self_pressure_excludes_the_core_other_hand_and_arm() {
    use rummage::d3::{
        hand::same_right_hand,
        world::{CORE, GROUND},
    };
    let [r, l] = HANDS;
    for b in r.segments() {
        for a in r.segments() {
            assert!(same_right_hand(a, b));
        }
        for a in l.segments().into_iter().chain([CORE, GROUND, r.fore]) {
            assert!(!same_right_hand(a, b) && !same_right_hand(b, a));
        }
    }
}

#[test]
fn external_touch_changes_only_the_observation_for_identical_motor_commands() {
    use rummage::{
        d3::{
            body::{HAND, NM},
            eye,
            task::{draw, Cut, Env, Set},
        },
        sim::Rng,
    };
    use std::sync::Arc;

    let case = draw(Set::Practice, &mut Rng(613));
    let mut all = Env::new(&Arc::new(ana()), &Arc::new(eye::rays()), case, Cut::None);
    let mut external = all.clone();
    external.external_touch = true;
    let mut sensed = false;
    let mut u = [0.; NM];
    for j in HAND..HAND + 3 {
        u[2 * j] = 0.65;
    }
    for _ in 0..32 {
        all.step(&u, &[0.; NJ]);
        external.step(&u, &[0.; NJ]);
        sensed |= all.touch[..7] != external.touch[..7];
        assert_eq!(all.sim.q, external.sim.q);
        assert_eq!(all.sim.qd, external.sim.qd);
        assert_eq!(all.sim.tendon.act, external.sim.tendon.act);
        assert_eq!(all.sim.right_self_force(), external.sim.right_self_force());
    }
    assert!(sensed, "exercise an actual self-contact");
}
