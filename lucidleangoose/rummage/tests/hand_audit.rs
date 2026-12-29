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
            body::NM,
            eye,
            task::{draw, Cut, Env, Set},
        },
        sim::Rng,
    };
    use std::sync::Arc;

    let case = draw(Set::Practice, &mut Rng(613));
    let mut all = Env::new(&Arc::new(ana()), &Arc::new(eye::rays()), case, Cut::None);
    all.sim.tendon.independent = true;
    for j in HANDS[0].mcp {
        all.sim.tendon.want[j] = 0.3;
    }
    let mut external = all.clone();
    external.external_touch = true;
    let mut sensed = false;
    let u = [0.; NM];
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

#[test]
fn split_touch_distinguishes_own_digits_from_object_pressure() {
    use rummage::{
        d3::{
            eye,
            fingers::{observe, pressures},
            task::{draw, Cut, Env, Set},
            world::{CORE, DT},
        },
        sim::Rng,
    };
    use std::sync::Arc;
    let mut e = Env::new(
        &Arc::new(ana()),
        &Arc::new(eye::rays()),
        draw(Set::Practice, &mut Rng(37)),
        Cut::None,
    );
    e.step(&[0.; rummage::d3::body::NM], &[0.; NJ]);
    let mut sample = e.sim.contacts[0];
    let h = HANDS[0];
    sample.a = h.end[1];
    sample.b = h.tend;
    sample.lam[0] = 5. * DT / e.sim.model.dim.mass;
    let mut outside = sample;
    outside.a = CORE;
    outside.b = h.end[1];
    e.sim.contacts = vec![sample, outside];
    let p = pressures(&e.sim);
    assert_eq!(p[0], [0., 5., 0., 0., 5., 0.]);
    assert_eq!(p[1], [0., 5., 0., 0., 0., 0.]);
    let x = observe(&e);
    e.cut = Cut::Touch;
    let y = observe(&e);
    assert_eq!(x.iter().zip(y).filter(|(a, b)| **a != *b).count(), 3);
    e.cut = Cut::None;
    // Moving a hidden core without updating visual belief cannot inform the hand.
    e.sim.objs[0].x[0] += 1.;
    assert_eq!(observe(&e), x);
}

#[test]
fn independent_actions_recruit_tendons_without_grouped_commands() {
    use rummage::{
        d3::{
            body::{ana, HAND},
            brain::{Brain, Trace},
            eye,
            fingers::{clear, step, ACT},
            task::{draw, Cut, Env, Set},
        },
        sim::Rng,
    };
    use std::sync::Arc;
    let arm = Brain::load(include_bytes!(
        "../../docs/studies/rummage/people-policy.bin"
    ))
    .0
    .feels();
    let template = Env::new(
        &Arc::new(ana().with(arm.body())),
        &Arc::new(eye::rays()),
        draw(Set::Practice, &mut Rng(37)),
        Cut::None,
    );
    let mut rest = template.clone();
    step(&mut rest, &arm, &mut Trace::default(), &[0.; ACT]);
    assert_eq!(&rest.sent[HAND * 2..HAND * 2 + 6], &[0.; 6]);
    for i in 0..20 {
        let mut e = template.clone();
        let mut a = [0.; ACT];
        a[i] = 0.55;
        step(&mut e, &arm, &mut Trace::default(), &a);
        let p = &e.sim.tendon;
        assert!(p.independent);
        let neutral = &rest.sim.tendon.want;
        let j = HANDS[0].all()[3 + i];
        assert_eq!(
            p.want.iter().zip(neutral).filter(|(x, y)| x != y).count(),
            1
        );
        assert!(p.want[j] > neutral[j]);
        assert!(
            p.act[..34]
                .iter()
                .zip(&rest.sim.tendon.act)
                .any(|(x, y)| (x - y).abs() > 1e-7),
            "action {}",
            i
        );
        assert!(p.force.iter().all(|x| x.is_finite() && *x >= 0.));
        assert_eq!(&e.sent[HAND * 2..HAND * 2 + 6], &[0.; 6]);
        clear(&mut e.sim);
        assert!(!e.sim.tendon.independent);
        assert!(e.sim.tendon.want.iter().all(|x| *x == 0.));
    }
}

#[test]
fn randomising_core_preserves_density_and_standard_scene() {
    use rummage::{
        d3::{
            task::{draw, Set},
            world::Sim,
        },
        sim::Rng,
    };
    use std::sync::Arc;
    let model = Arc::new(ana());
    let mut case = draw(Set::Practice, &mut Rng(37));
    case.junk = 1;
    let base = Sim::new(model.clone(), case);
    let scale = 1.08;
    let bigger = Sim::with_core_scale(model.clone(), case, scale);
    let ordinary = Sim::with_core_scale(model, case, 1.);
    let core = &bigger.objs[0];
    assert_eq!(base.objs[0].x, ordinary.objs[0].x);
    assert_eq!(core.m, base.objs[0].m * scale.powi(3));
    assert_eq!(core.i, base.objs[0].i.map(|x| x * scale.powi(5)));
    for (a, b) in core.caps.iter().zip(&base.objs[0].caps) {
        assert_eq!(a.0, b.0.map(|x| x * scale));
        assert_eq!(a.1, b.1.map(|x| x * scale));
        assert_eq!(a.2, b.2 * scale);
    }
    assert_eq!(bigger.objs[1].caps, base.objs[1].caps);
}

#[test]
fn obsolete_arm_outputs_cannot_actuate_any_digit() {
    use rummage::{
        d3::{
            body::{HAND, NM},
            task::{draw, Set},
            world::Sim,
        },
        sim::Rng,
    };
    let baseline = Sim::new(
        std::sync::Arc::new(ana()),
        draw(Set::Practice, &mut Rng(42)),
    );
    for side in 0..2 {
        let mut rest = baseline.clone();
        let mut driven = baseline.clone();
        let mut u = [0.; NM];
        for j in HAND..HAND + 3 {
            u[2 * j + side] = 1.;
        }
        for _ in 0..48 {
            rest.step(&[0.; NM], &[0.; NJ]);
            driven.step(&u, &[0.; NJ]);
            assert_eq!(rest.q, driven.q);
            assert_eq!(rest.qd, driven.qd);
            assert_eq!(rest.tendon.act, driven.tendon.act);
        }
    }
}
