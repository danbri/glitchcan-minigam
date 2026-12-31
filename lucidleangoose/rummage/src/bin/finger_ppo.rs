//! Train the independent Bin policy against a frozen reach network. Each worker
//! alternates fresh starts with whole physical snapshots from failed grips.
use rummage::{
    d3::{
        body::*,
        brain::{Brain, Trace},
        eye,
        fingers::*,
        hand::HANDS,
        math::*,
        people::{person, CAST},
        task::{draw, Cut, Env, Set, LIMIT},
        world::CORE,
    },
    net::{Adam, Net, Tape},
    sim::Rng,
};
use std::{collections::VecDeque, fs, sync::Arc};
#[path = "finger_ppo/demos.rs"]
mod demos;
#[path = "finger_ppo/lift.rs"]
mod lift;
const FRESH: usize = 0;
const APPROACH: usize = 1;
const HELD: usize = 2;
const RECOVERY: usize = 3;
const PRE_SLIP: usize = 4;
const SOURCES: usize = 5;

// Hold up to half a second of consecutive opposed contact. The window is
// local to one ongoing rollout and never crosses a release or episode reset.
#[derive(Default)]
struct Window(VecDeque<Env>);
impl Window {
    fn record(&mut self, e: &Env) {
        if self.0.len() == 15 {
            self.0.pop_front();
        }
        self.0.push_back(e.clone());
    }
    fn take(&mut self, lifted: bool) -> Option<Env> {
        let before = if lifted && self.0.len() >= 4 {
            self.0.pop_front()
        } else {
            None
        };
        self.0.clear();
        before
    }
}
#[path = "train3/hand_cost.rs"]
#[allow(dead_code)]
mod hand_cost;
const T: usize = 64;
const GAMMA: f32 = 0.99;
const SIGMA: f32 = 0.115;
#[derive(Clone, Copy, PartialEq)]
enum Lesson {
    Original,
    Oppose,
    Precision,
    Contact,
}
impl Lesson {
    fn strict(self) -> bool {
        matches!(self, Self::Precision | Self::Contact)
    }
    // Contact adaptation changes only the first-layer rows driven by measured
    // external pressure. For the same unloaded observation, the actor output
    // must remain bit-identical, even after many updates.
    fn actor_rate(self, g: &mut [f32]) -> f32 {
        match self {
            Self::Contact => {
                g[..EXTERNAL * ARCH[1]].fill(0.);
                g[(EXTERNAL + 6) * ARCH[1]..].fill(0.);
                0.001
            }
            Self::Precision => 0.00006,
            _ => 0.00012,
        }
    }
    // Use exactly the same nonprivileged touch channels as the policy.
    // Reduce noise if the thumb and a finger both feel external pressure.
    fn noise(self, x: &[f32; OBS]) -> f32 {
        if !self.strict() {
            return SIGMA;
        }
        let pads = &x[EXTERNAL..EXTERNAL + 5];
        if pads[4] > 0.05 && pads[..4].iter().any(|&f| f > 0.05) {
            0.035
        } else {
            0.08
        }
    }
}

const WORKERS: usize = 4;
const BATCH: usize = 3;

#[derive(Default, Clone)]
struct History {
    held: usize,
    seeking: bool,
    best: usize,
    cleared: bool,
    retry_paid: bool,
    age: usize,
}
#[derive(Default)]
struct Counts {
    fresh: usize,
    practice: usize,
    replay: usize,
    loss: usize,
    retry: usize,
    retained: usize,
    falls: usize,
    starts: [usize; SOURCES],
    acquired: [usize; SOURCES],
    strict: [usize; SOURCES],
}
struct Episode {
    env: Env,
    history: History,
    tr: Trace,
    lift: Option<lift::Lift>,
    window: Window,
    source: usize,
    lesson: Lesson,
}
struct Worker {
    model: Arc<Model>,
    rays: Arc<Vec<V3>>,
    rng: Rng,
    refine: bool,
    lesson: Lesson,
    pre_slip: bool,
    saves: Vec<Env>,
    bank: Vec<Env>,
    approaches: Vec<Env>,
    active: Vec<Episode>,
    counts: Counts,
}

fn distance(e: &Env) -> f64 {
    len(sub(e.sim.grip(), e.sim.objs[0].x))
}
fn near(e: &Env) -> f64 {
    1. / (1. + (distance(e) / 0.10).powi(2))
}
fn bend(e: &Env) -> [f64; 4] {
    HANDS[0].pip.map(|j| e.sim.q[j].to_degrees().abs())
}
fn over(x: f64, limit: f64) -> f64 {
    ((x - limit) / limit).clamp(0., 1.).powi(2)
}

// PIP bend, dispersion and speed from ana-finger-reference.mjs. The pinch
// trace has a wider spread than a full grasp. Allow that coordination too.
fn prior(q: [f64; 4], old: [f64; 4], free: f64) -> f64 {
    let speed = 193.50 + (133.46 - 193.50) * free;
    let spread = 41.69 + (21.76 - 41.69) * free;
    let mut cost = 0.;
    for i in 0..4 {
        cost += 0.002 * over(30. * (q[i] - old[i]).abs(), speed) + 0.003 * free * over(q[i], 33.25);
    }
    let span = q.into_iter().fold(0., f64::max) - q.into_iter().fold(180., f64::min);
    cost + 0.005 * over(span, spread)
}

impl Episode {
    fn tick(&mut self, arm: &Brain, a: &[f32], c: &mut Counts) -> (f32, bool, bool) {
        let e = &mut self.env;
        let h = &mut self.history;
        let before = self.lift.as_ref().map(|_| lift::local(e));
        let old = bend(e);
        let act: [f64; 2*rummage::d3::hand::TENDONS_PER_HAND] = e.sim.tendon.act.as_slice().try_into().unwrap();
        let prev = near(e);
        let was = e.gripped();
        let approach = distance(e);
        // Match bin_step. Episode bookkeeping never resets the body on a miss.
        e.t = e.t.min(LIMIT - 1);
        step(e, arm, &mut self.tr, a);
        h.age += 1;
        if e.fell || !e.sim.finite() || e.left {
            c.falls += e.fell as usize;
            return (-3., true, false);
        }
        let grip = e.gripped();
        let d = distance(e);
        let lost = was && !grip;
        let missed = !grip && approach <= 0.12 && d > 0.12;
        let save = (lost || missed) && !h.seeking;
        if save {
            h.seeking = true;
            c.loss += 1;
        }
        let s = &e.sim;
        let mut finger = false;
        let mut thumb = false;
        for hit in &s.contacts {
            if hit.b == CORE && hit.lam[0] > 0. {
                match rummage::d3::hand::finger_or_thumb(hit.a) {
                    Some(0) => finger = true,
                    Some(1) => thumb = true,
                    _ => (),
                }
            }
        }
        let empty = if grip {
            0.
        } else {
            ((d - 0.065) / 0.12).clamp(0., 1.)
        };
        let q = bend(e);
        let tension = s.tendon.act[..28].iter().map(|x| x * x).sum::<f64>() / 28.;
        let mut reward = 0.65 * (GAMMA as f64 * near(e) - prev)
            + 0.007 * ((finger as u8 + thumb as u8) as f64)
            - 0.12 * e.pain
            - prior(q, old, empty)
            - 0.4 * hand_cost::cost(e, &act)
            - hand_cost::empty_pressure(e)
            - 0.045 * empty * tension;
        let lifted = grip && s.objs[0].x[1] > s.case.rim;
        let mut success = false;
        if let Some(ref mut lift) = self.lift {
            let (extra, held) = lift.score(e, before.unwrap(), was, grip, c, self.source);
            reward += extra;
            success = held;
        } else {
            if lost {
                reward -= 0.5;
            }
            if grip {
                reward += 0.03 + 0.18 * ((s.objs[0].x[1] - s.case.rim + 0.12) / 0.18).clamp(0., 1.);
            }
        }
        if grip {
            if h.seeking && !h.retry_paid && h.cleared {
                c.retry += 1;
                reward += 0.3;
                h.retry_paid = true;
            }
            h.seeking = false;
        } else if h.seeking && !h.cleared && s.right_self_force() < 3. && q.iter().all(|&x| x < 45.)
        {
            // One payment for releasing a missed attempt. A drop costs more.
            h.cleared = true;
            reward += 0.06;
        }

        if lifted {
            h.held += 1;
        } else {
            h.held = 0;
        }
        h.best = h.best.max(h.held);
        if h.held == 90 {
            // Oppose retains the previous above-rim milestone as shaping.
            // Precision pays only the stricter post-win bonus.
            if !self.lesson.strict() {
                reward += 2.;
            }
            c.retained += 1;
        }
        let end = if self.lift.is_some() {
            // Give misses time to recover. Allocate more of the budget to
            // acquisition than to waiting over an unreachable dropped core.
            let timeout = if self.source == FRESH { LIMIT } else { 180 };
            success || (h.age >= timeout && !e.won) || h.age >= timeout + 90
        } else {
            h.age >= LIMIT || h.best >= 90
        };
        (reward as f32, end, save)
    }
}

impl Worker {
    fn fresh(&mut self) -> Env {
        let mut case = draw(Set::Practice, &mut self.rng);
        case.steps = true;
        case.dull = 0.;
        case.weary = -1.;
        case.strength = 1.;
        case.rim = self.rng.range(0.60, 0.73);
        case.junk = (self.rng.next() % 3) as usize;
        let scale = if self.refine {
            self.rng.range(0.92, 1.08)
        } else {
            1.
        };
        let sim = rummage::d3::world::Sim::with_core_scale(self.model.clone(), case, scale);
        Env::from(sim, &self.rays, Cut::None)
    }
    fn start(&mut self) -> Episode {
        let mut source = FRESH;
        let replay = (!self.bank.is_empty() || !self.saves.is_empty())
            && self.rng.u()
                < if self.lesson != Lesson::Original {
                    0.15
                } else {
                    0.35
                };
        let env = if replay {
            source = RECOVERY;
            self.counts.replay += 1;
            let pool = if self.bank.is_empty() || (!self.saves.is_empty() && self.rng.u() < 0.5) {
                &self.saves
            } else {
                &self.bank
            };
            pool[self.rng.next() as usize % pool.len()].clone()
        } else if !self.approaches.is_empty() && self.rng.u() < 0.5 {
            source = APPROACH;
            self.counts.practice += 1;
            self.approaches[self.rng.next() as usize % self.approaches.len()].clone()
        } else {
            self.counts.fresh += 1;
            self.fresh()
        };
        if env.gripped() {
            source = if replay { PRE_SLIP } else { HELD };
        }
        self.counts.starts[source] += 1;
        Episode {
            lift: (self.lesson != Lesson::Original).then(lift::Lift::default),
            window: Window::default(),
            lesson: self.lesson,
            source,
            env,
            history: History {
                seeking: source == RECOVERY,
                ..Default::default()
            },
            tr: Trace::default(),
        }
    }
    fn checkpoint(&mut self, env: Env) {
        if self.bank.len() < 24 {
            self.bank.push(env);
        } else {
            self.bank[self.rng.next() as usize % 24] = env;
        }
    }
    fn roll(&mut self, arm: &Brain, pi: &Net, v: &Net) -> Vec<Row> {
        let mut rows = Vec::with_capacity(BATCH * T);
        let mut tape = Tape::default();
        let mut active = std::mem::take(&mut self.active);
        while active.len() < BATCH {
            active.push(self.start());
        }
        for ep in &mut active {
            let offset = rows.len();
            for _ in 0..T {
                let x = observe(&ep.env);
                pi.run(&x, &mut tape);
                let mean = tape.a.last().unwrap();
                let sigma = self.lesson.noise(&x);
                let a = std::array::from_fn(|i| mean[i] + sigma * self.rng.normal() as f32);
                let lp = logp(&a, mean, sigma);
                v.run(&x, &mut tape);
                let val = tape.a.last().unwrap()[0];
                // Preserve the complete physical state before a slip, including
                // object velocity and sensation. Never recurse into pre-slip replays.
                let capture = self.pre_slip && ep.source != PRE_SLIP;
                let lifted = ep.history.held >= 4;
                if capture && ep.env.gripped() {
                    ep.window.record(&ep.env);
                }
                let (r, end, save) = ep.tick(arm, &a, &mut self.counts);
                rows.push(Row {
                    x,
                    a,
                    lp,
                    sigma,
                    val,
                    r,
                    end,
                    adv: 0.,
                    target: 0.,
                });
                let before = if capture && !ep.env.gripped() {
                    ep.window.take(lifted)
                } else {
                    None
                };
                if save && !end && ep.source != PRE_SLIP {
                    self.checkpoint(ep.env.clone());
                    if let Some(snapshot) = before {
                        if self.saves.len() == 24 {
                            self.saves.remove(0);
                        }
                        self.saves.push(snapshot);
                    }
                }
                if end {
                    *ep = self.start();
                }
            }
            v.run(&observe(&ep.env), &mut tape);
            let mut next = tape.a.last().unwrap()[0];
            let mut gae = 0.;
            for row in rows[offset..].iter_mut().rev() {
                let g = if row.end { 0. } else { GAMMA };
                gae = row.r + g * (next + 0.95 * gae) - row.val;
                next = row.val;
                row.adv = gae;
                row.target = gae + next;
            }
        }
        self.active = active;
        rows
    }
}
struct Row {
    x: [f32; OBS],
    a: [f32; ACT],
    lp: f32,
    sigma: f32,
    val: f32,
    r: f32,
    end: bool,
    adv: f32,
    target: f32,
}
fn logp(a: &[f32; ACT], mean: &[f32], sigma: f32) -> f32 {
    -0.5 * a
        .iter()
        .zip(mean)
        .map(|(x, y)| ((x - y) / sigma).powi(2))
        .sum::<f32>()
}
fn update(
    rows: &mut [Row],
    pi: &mut Net,
    v: &mut Net,
    ap: &mut Adam,
    av: &mut Adam,
    rng: &mut Rng,
    lesson: Lesson,
) -> f32 {
    let n = rows.len() as f32;
    let m = rows.iter().map(|r| r.adv).sum::<f32>() / n;
    let sd = (rows.iter().map(|r| (r.adv - m).powi(2)).sum::<f32>() / n + 1e-8).sqrt();
    let mut tape = Tape::default();
    let mut kl = 0.;
    for epoch in 0..4 {
        for i in 1..rows.len() {
            rows.swap(i, rng.next() as usize % (i + 1));
        }
        kl = 0.;
        for chunk in rows.chunks(192) {
            let mut g = vec![0.; pi.w.len()];
            let mut gv = vec![0.; v.w.len()];
            let scale = 1. / chunk.len() as f32;
            for r in chunk {
                pi.run(&r.x, &mut tape);
                let y = tape.a.last().unwrap();
                let diff = logp(&r.a, y, r.sigma) - r.lp;
                let ratio = diff.exp();
                kl += ratio - 1. - diff;
                let adv = (r.adv - m) / sd;
                if !((adv > 0. && ratio > 1.2) || (adv < 0. && ratio < 0.8)) {
                    let grad: [f32; ACT] = std::array::from_fn(|i| {
                        scale * ratio * adv * (y[i] - r.a[i]) / (r.sigma * r.sigma)
                    });
                    pi.back(&tape, &grad, &mut g);
                }
                v.run(&r.x, &mut tape);
                let err = tape.a.last().unwrap()[0] - r.target;
                v.back(&tape, &[scale * err], &mut gv);
            }
            let rate = lesson.actor_rate(&mut g);
            ap.step(&mut pi.w, &g, rate, 1.);
            av.step(&mut v.w, &gv, 0.001, 1.);
        }
        if epoch > 0 && kl / n > 0.025 {
            break;
        }
    }
    kl / n
}
fn main() {
    let args: Vec<_> = std::env::args().collect();
    let out = &args[1];
    let seed = args[2].parse::<u64>().unwrap();
    let cycles = args[3].parse::<usize>().unwrap();
    assert!(cycles > 0);
    let mut rng = Rng(seed);
    let arm = Brain::load(&fs::read("docs/studies/rummage/people-policy.bin").unwrap())
        .0
        .feels();
    let mut pi = Net::new(&ARCH, 0.04, &mut rng);
    let mut v = Net::new(&[OBS, 64, 1], 0.2, &mut rng);
    if let Some(src) = args.get(4) {
        pi = Net::load(&fs::read(format!("{src}.pi")).unwrap()).0;
        v = Net::load(&fs::read(format!("{src}.vf")).unwrap()).0;
        assert_eq!(pi.n, ARCH);
        assert_eq!(v.n, [OBS, 64, 1]);
    }
    let mut ap = Adam::new(pi.w.len());
    let mut av = Adam::new(v.w.len());
    let model = Arc::new(person(&CAST[0]).with(arm.body()));
    let rays = Arc::new(eye::rays());
    let lesson = match std::env::var("PINCH").as_deref() {
        Err(_) | Ok("0") => Lesson::Original,
        Ok("1") => Lesson::Oppose,
        Ok("precision") => Lesson::Precision,
        Ok("contact") => {
            assert!(
                args.get(4).is_some(),
                "contact adaptation requires a saved hand policy"
            );
            Lesson::Contact
        }
        _ => panic!("expected PINCH=0, 1, precision or contact"),
    };
    let pre_slip = std::env::var("PRE_SLIP").as_deref() == Ok("1");
    assert!(!pre_slip || lesson == Lesson::Contact);
    let mut workers = (0..WORKERS)
        .map(|_| Worker {
            model: model.clone(),
            rays: rays.clone(),
            rng: Rng(rng.next()),
            lesson,
            refine: std::env::var("REFINE").as_deref() == Ok("1"),
            pre_slip,
            saves: vec![],
            bank: vec![],
            approaches: vec![],
            active: vec![],
            counts: Counts::default(),
        })
        .collect::<Vec<_>>();
    if std::env::var("DEMONSTRATIONS").as_deref() == Ok("1") {
        if args.get(4).is_none() { pi = policy().clone(); }
        demos::bootstrap(&mut workers, &arm, &pi);
        fs::write(format!("{out}.0000.pi"), pi.save(&[])).unwrap();
    }
    for it in 1..=cycles {
        let mut rows = std::thread::scope(|scope| {
            let (arm, pi, v) = (&arm, &pi, &v);
            let jobs: Vec<_> = workers
                .iter_mut()
                .map(|w| scope.spawn(move || w.roll(arm, pi, v)))
                .collect();
            jobs.into_iter()
                .flat_map(|job| job.join().unwrap())
                .collect::<Vec<_>>()
        });
        let kl = update(
            &mut rows, &mut pi, &mut v, &mut ap, &mut av, &mut rng, lesson,
        );
        assert!(kl.is_finite() && pi.w.iter().chain(&v.w).all(|x| x.is_finite()));
        if it % 10 == 0 || it == cycles || it == 1 {
            let sum = |f: fn(&Counts) -> usize| workers.iter().map(|w| f(&w.counts)).sum::<usize>();
            println!("update={it} steps={} kl={kl:.5} fresh={} practice={} replay={} miss_or_loss={} retry={} held90={} falls={}",it*rows.len(),sum(|x|x.fresh),sum(|x|x.practice),sum(|x|x.replay),sum(|x|x.loss),sum(|x|x.retry),sum(|x|x.retained),sum(|x|x.falls));
            if lesson != Lesson::Original {
                for (i, label) in ["fresh", "approach", "in_hand", "recovery", "pre_slip"]
                    .iter()
                    .enumerate()
                {
                    let totals = |f: fn(&Counts) -> [usize; SOURCES]| {
                        workers.iter().map(|w| f(&w.counts)[i]).sum::<usize>()
                    };
                    println!(
                        "{label} starts={} opposed4={} kept_after_win={}",
                        totals(|c| c.starts),
                        totals(|c| c.acquired),
                        totals(|c| c.strict)
                    );
                }
            }
            for (ext, net) in [("vf", &v), ("pi", &pi)] {
                let file = format!("{out}.{it:04}.{ext}");
                assert!(!std::path::Path::new(&file).exists());
                fs::write(&file, net.save(&[])).unwrap();
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn contact_adaptation_preserves_unloaded_output() {
        let mut net = Net::new(&ARCH, 0.5, &mut Rng(138));
        let mut ap = Adam::new(net.w.len());
        let original = net.clone();
        for _ in 0..10 {
            let mut g = vec![1.; net.w.len()];
            let lr = Lesson::Contact.actor_rate(&mut g);
            ap.step(&mut net.w, &g, lr, 1.);
        }
        let mut x = [0.1; OBS];
        x[EXTERNAL..EXTERNAL + 6].fill(0.);
        let output = |p: &Net, x: &[f32]| {
            let mut t = Tape::default();
            p.run(x, &mut t);
            t.a.pop().unwrap()
        };
        assert_eq!(output(&net, &x), output(&original, &x));
        x[EXTERNAL + 4] = 0.8;
        assert_ne!(output(&net, &x), output(&original, &x));
    }
    #[test]
    fn reduce_noise_only_after_two_external_contacts() {
        let mut x = [0.; OBS];
        x[EXTERNAL - 6] = 1.;
        x[EXTERNAL - 2] = 1.;
        assert_eq!(Lesson::Precision.noise(&x), 0.08);
        x[EXTERNAL] = 0.5;
        assert_eq!(Lesson::Precision.noise(&x), 0.08);
        x[EXTERNAL + 4] = 0.5;
        assert_eq!(Lesson::Precision.noise(&x), 0.035);
        assert_eq!(Lesson::Oppose.noise(&x), SIGMA);
        let mut a = [0.; ACT];
        a[0] = 0.035;
        assert_eq!(logp(&a, &[0.; ACT], 0.035), -0.5);
    }
    #[test]
    fn prior_allows_closing_for_grasp_and_charges_idle_curl_or_jumps() {
        let rest = [18., 24., 25., 31.];
        let hold = [65., 69., 71., 64.];
        assert_eq!(prior(rest, rest, 1.), 0.);
        assert_eq!(prior(hold, hold, 0.), 0.);
        assert!(prior(hold, hold, 1.) > 0.);
        assert!(prior(hold, rest, 0.) > 0.);
    }
    #[test]
    fn replay_state_keeps_the_body_and_restores_no_teacher() {
        let arm = Brain::load(include_bytes!(
            "../../../docs/studies/rummage/people-policy.bin"
        ))
        .0
        .feels();
        let model = Arc::new(ana().with(arm.body()));
        let mut w = Worker {
            model,
            rays: Arc::new(eye::rays()),
            rng: Rng(93),
            pre_slip: false,
            saves: vec![],
            bank: vec![],
            approaches: vec![],
            active: vec![],
            counts: Counts::default(),
            refine: false,
            lesson: Lesson::Original,
        };
        let mut e = w.fresh();
        // A short touch, or a loss before the lift, cannot seed this exercise.
        let mut window = Window::default();
        for _ in 0..3 {
            window.record(&e);
        }
        assert!(window.take(true).is_none());
        for _ in 0..15 {
            window.record(&e);
        }
        assert!(window.take(false).is_none());
        for t in 0..20 {
            e.t = t;
            window.record(&e);
        }
        assert_eq!(window.take(true).unwrap().t, 5);
        assert!(window.take(true).is_none());
        e.t = 0;
        arm.act(&mut e, &mut Trace::default());
        e.done = true;
        w.checkpoint(e.clone());
        let mut ep = loop {
            let candidate = w.start();
            if candidate.history.seeking {
                break candidate;
            }
        };
        assert_eq!(ep.env.sim.q, e.sim.q);
        assert_eq!(ep.env.sim.qd, e.sim.qd);
        assert_eq!(ep.env.sim.tendon.act, e.sim.tendon.act);
        assert_eq!(ep.env.sim.objs[0].x, e.sim.objs[0].x);
        assert_eq!(ep.env.belief, e.belief);
        let (_, end, _) = ep.tick(&arm, &[0.; ACT], &mut w.counts);
        assert!(!end);
        assert_eq!(ep.env.t, e.t + 1);
        assert!(ep.env.sim.tendon.independent);
    }
}
