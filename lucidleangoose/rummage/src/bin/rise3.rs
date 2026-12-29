//! Paired policy search. Start each population from identical complete
//! post-impact solver states, including contact caches and motor memory.
use rummage::{
    d3::{body::*, drill::Drill, people::*, rise::*, step::standing, world::*},
    sim::Rng,
};
use std::{fs, sync::Arc, time::Instant};
fn parse<const M: usize>(s: &str) -> [f64; M] {
    let a: Vec<f64> = s
        .trim()
        .trim_matches(['[', ']'])
        .split(',')
        .map(|x| x.trim().parse().unwrap())
        .collect();
    assert!(a.iter().all(|x| x.is_finite()));
    a.try_into().unwrap()
}
fn policy(path: &str) -> Policy {
    if path == "start" {
        [0.; N]
    } else {
        parse(&fs::read_to_string(path).unwrap())
    }
}
#[derive(Clone, Copy, Debug)]
struct Case {
    seed: u64,
    dir: usize,
    varied: bool,
}
impl Case {
    fn fall(self) -> Sim {
        let mut r = Rng(self.seed + 127);
        let mut p = CAST[0];
        let mut strength = 1.;
        if self.varied {
            p.name = "recovery practice";
            p.mass *= r.range(0.97, 1.03);
            p.shape[0] += r.range(-5., 5.);
            for x in &mut p.shape[1..] {
                *x *= r.range(0.99, 1.01);
            }
            strength = r.range(0.97, 1.03);
        }
        let model = Arc::new(person(&p).with(2));
        let mut d = Drill::new();
        d.brace = parse(
            include_str!("../../../src/engine/ana/sports.json")
                .split_once('[')
                .unwrap()
                .1
                .split_once(']')
                .unwrap()
                .0,
        );
        let (x, z) = [(-1., 0.), (1., 0.), (0., -1.), (0., 1.)][self.dir];
        let size = if self.seed == 0 {
            100.
        } else {
            r.range(92., 122.)
        };
        let cross = if self.seed == 0 {
            0.
        } else {
            r.range(-1.5, 1.5)
        };
        for j in 0..6 {
            let mut s = standing(model.clone(), strength);
            for i in 0..1200 {
                if j >= 3 && i == 144 {
                    s.drop();
                }
                if (144..168).contains(&i) {
                    let impulse = size + j as f64 * 18.;
                    s.ext = [
                        (x * impulse - z * cross) / 24.,
                        0.,
                        (z * impulse + x * cross) / 24.,
                    ];
                }
                d.prepare(&mut s);
                d.step(&mut s);
                if s.tumble.is_none() && s.fallen() {
                    s.drop();
                }
                if s.tumble.is_some_and(|f| f.down >= SETTLE) && s.kin.com[1] < 0.4 && s.finite() {
                    return s;
                }
            }
        }
        panic!("failed to induce a physical fall {self:?}")
    }
}
#[derive(Default, Clone, Copy)]
struct Grade {
    score: f64,
    peak: f64,
    loaded: f64,
    held: usize,
    supported: usize,
    head: f64,
    stable: bool,
    up: bool,
}
fn replay(start: &Sim, p: Policy, trace: bool) -> Grade {
    let mut s = start.clone();
    s.motor.recovery = Some(Box::new(Recovery::new(p)));
    let mut g = Grade::default();
    let mut total = 0.;
    let mut impact = 0.;
    let mut smooth = 0.;
    let mut loaded = 0;
    let mut last = s.kin.vcom;
    for i in 0..LIMIT {
        if !s.recover_tick() {
            break;
        }
        if !s.finite() {
            return Grade {
                score: -100.,
                ..Default::default()
            };
        }
        let a = Support::read(&s);
        let r = s.motor.recovery.as_ref().unwrap();
        let foot = ((a.feet[0] + a.feet[1]) / 500.).clamp(0., 1.);
        let up = a.up.max(0.);
        let aligned = (1. - a.offset / 0.7).max(0.);
        let high = a.height.min(1.);
        let supported = foot * aligned * up * high;
        g.peak = g.peak.max(high);
        g.loaded = g.loaded.max(supported);
        if a.hip > 0.14
            && a.height > 0.31
            && a.up > 0.72
            && a.speed < 0.45
            && a.offset < 0.45
            && a.feet.iter().all(|f| *f > 35.)
        {
            loaded += 1;
            g.supported = g.supported.max(loaded);
        } else {
            loaded = 0;
        }
        let head = s.push(HEAD, GROUND);
        g.head = g.head.max(head);
        impact += DT * (head - 80.).max(0.);
        smooth += rummage::d3::math::len(rummage::d3::math::sub(last, s.kin.vcom));
        last = s.kin.vcom;
        g.held = g.held.max(r.held);
        g.up |= r.standing;
        total += DT
            * (1.3 * high
                + up * high
                + 3. * supported
                + 0.6 * up * aligned
                + 0.15 * foot * up
                + if a.stable() { 3. } else { 0. });
        if trace && i % 48 == 0 {
            println!(
                "t {:.1} height {:.2} hip {:.2} up {:.2} offset {:.2} feet {:.0} {:.0} held {}",
                i as f64 * DT,
                a.height,
                a.hip,
                a.up,
                a.offset,
                a.feet[0],
                a.feet[1],
                r.held
            );
        }
        if r.finished {
            break;
        }
    }
    // A full second in balance, then another second under the ordinary reflex.
    let mut stable = g.held >= HOLD;
    if stable {
        for _ in 0..HOLD {
            let tone = rummage::d3::dance::upright(&s, rummage::d3::walk::HANG);
            s.step(&[0.; NM], &tone);
            if !s.finite() || !Support::read(&s).stable() {
                stable = false;
                break;
            }
        }
    }
    g.stable = stable && g.head < 600.;
    g.score =
        total + 4. * g.peak + 5. * g.loaded + g.held as f64 / 30. + if g.stable { 32. } else { 0. }
            - 0.018 * impact
            - 0.001 * (g.head - 200.).max(0.)
            - 0.012 * smooth;
    g
}
fn evaluate(p: &[Policy], cases: &[Sim]) -> Vec<Grade> {
    let mut out = vec![];
    let n = cases.len();
    for k in (0..p.len() * n).step_by(4) {
        std::thread::scope(|sc| {
            let jobs: Vec<_> = (k..(k + 4).min(p.len() * n))
                .map(|i| sc.spawn(move || replay(&cases[i % n], p[i / n], false)))
                .collect();
            out.extend(jobs.into_iter().map(|j| j.join().unwrap()));
        });
    }
    out
}
fn report(p: Policy, start: u64, n: usize, varied: bool) -> String {
    let mut text =
        "seed dir varied score peak_m load held_ticks head_N balance stable\n".to_string();
    for i in 0..n {
        let c = Case {
            seed: start + i as u64,
            dir: i % 4,
            varied,
        };
        let g = replay(&c.fall(), p, false);
        text += &format!(
            "{} {} {} {:.4} {:.4} {:.4} {} {:.1} {} {}\n",
            c.seed,
            c.dir,
            varied as u8,
            g.score,
            g.peak,
            g.loaded,
            g.held,
            g.head,
            g.up as u8,
            g.stable as u8
        );
    }
    text
}
fn train(out: &str, id: u64, seconds: u64, initial: Policy) {
    let clock = Instant::now();
    let base = 100000 * id;
    let mut rng = Rng(base + 17);
    let mut best = initial;
    let mut mean = best;
    let mut varied = false;
    let mut history = String::new();
    let direction = [0, 0, 1, 0, 2, 3][(id as usize - 1) % 6];
    let fixed = |j| {
        Case {
            seed: 2000000 + id * 100 + j,
            dir: direction,
            varied: false,
        }
        .fall()
    };
    let mut validation: Vec<_> = (0..4).map(fixed).collect();
    let mut rank = f64::NEG_INFINITY;
    let mut successes = 0;
    let mut basic = 0;
    let competent = |g: &&Grade| g.supported >= 72 && g.head < 600.;
    for r in 0.. {
        let primary = Case {
            seed: base + r + 5,
            dir: direction,
            varied,
        }
        .fall();
        let mut trials = vec![primary];
        if varied || r % 4 == 3 {
            trials.push(
                Case {
                    seed: base + 50000 + r,
                    dir: (r as usize / 4) % 4,
                    varied,
                }
                .fall(),
            );
        }
        let sigma = (1. - 0.75 * (r % 40) as f64 / 40.) * if id > 6 { 0.56 } else { 1. };
        let mut pop = vec![best, mean];
        let scale = [0.11, 0.25, 0.34, 0.32, 0.21, 0.52, 0.28, 0.19, 0.14];
        for _ in 0..10 {
            let focus = if rng.u() < 0.5 {
                (rng.u() * STAGES as f64) as usize
            } else {
                STAGES
            };
            pop.push(std::array::from_fn(|i| {
                let j = i % WIDTH;
                let limit = 3. * scale[j];
                if focus != STAGES && focus != i / WIDTH {
                    mean[i]
                } else {
                    (mean[i] + sigma * scale[j] * rng.normal()).clamp(-limit, limit)
                }
            }));
        }
        let grades = evaluate(&pop, &trials);
        let cost = |i: usize| {
            grades[i * trials.len()..(i + 1) * trials.len()]
                .iter()
                .map(|g| g.score)
                .sum::<f64>()
        };
        let mut order: Vec<_> = (0..pop.len()).collect();
        order.sort_by(|&a, &b| cost(b).total_cmp(&cost(a)));
        mean = std::array::from_fn(|j| order[..4].iter().map(|&i| pop[i][j]).sum::<f64>() / 4.);
        let candidate = pop[order[0]];
        let mut test = vec![candidate, mean];
        if rank == f64::NEG_INFINITY {
            test.push(best);
        }
        for (&p, rows) in test
            .iter()
            .zip(evaluate(&test, &validation).chunks(validation.len()))
        {
            let score = rows.iter().map(|g| g.score).sum::<f64>() / rows.len() as f64;
            let count = rows.iter().filter(|g| g.stable).count();
            if (count, score) > (successes, rank) {
                rank = score;
                successes = count;
                basic = rows.iter().filter(competent).count();
                best = p;
                fs::write(format!("{out}/policy.json"), format!("{best:?}\n")).unwrap();
                history += &format!(
                    "{r} {} {direction} {varied} {rank} {count}/{} {p:?}\n",
                    clock.elapsed().as_secs(),
                    rows.len()
                );
                fs::write(format!("{out}/history.txt"), &history).unwrap();
            }
        }
        if !varied && basic >= 3 {
            let check: Vec<_> = (0..4).map(|j| fixed(4000000 + r * 4 + j)).collect();
            if evaluate(&[best], &check).iter().filter(competent).count() >= 3 {
                varied = true;
                fs::write(format!("{out}/competence.json"), format!("{best:?}\n")).unwrap();
                validation.extend((0..4).map(|j| {
                    Case {
                        seed: 3000000 + 100 * id + j,
                        dir: direction,
                        varied: true,
                    }
                    .fall()
                }));
                rank = f64::NEG_INFINITY;
                successes = 0;
            }
        }
        if r % 40 == 39 || r % 10 == 9 && successes > 0 {
            mean = best;
        }
        if r % 10 == 0 {
            eprintln!(
                "generation {r}, supported {basic}, stable {successes}/{}, score {rank}, varied {varied}",
                validation.len()
            );
        }
        if clock.elapsed().as_secs() >= seconds {
            break;
        }
    }
    fs::write(
        format!("{out}/held-out.txt"),
        report(best, 7400000, 24, false),
    )
    .unwrap();
    fs::write(
        format!("{out}/reference.txt"),
        report(initial, 7400000, 24, false),
    )
    .unwrap();
    if varied {
        fs::write(format!("{out}/varied.txt"), report(best, 7500000, 24, true)).unwrap();
    }
}
fn main() {
    let a: Vec<_> = std::env::args().collect();
    let p = policy(&a[2]);
    match a[1].as_str(){
 "train"=>train(&a[3],a[4].parse().unwrap(),a[5].parse().unwrap(),p),
 "test"=>print!("{}",report(p,a[3].parse().unwrap(),a[4].parse().unwrap(),a.get(5).is_some_and(|v|v=="varied"))),
 "trace"=>{let s=Case{seed:0,dir:a[3].parse().unwrap(),varied:false}.fall();
 let g=replay(&s,p,true);println!("score {} held {} head {} stable {}",g.score,g.held,g.head,g.stable);}
 _=>panic!("rise3 train POLICY OUT ID SECONDS | test POLICY FIRST COUNT [varied] | trace POLICY DIRECTION")
 }
}
