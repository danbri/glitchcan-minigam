//! Step reflex: when the moving mass centre will pass the edge of the feet, one foot steps to the place where the fall can stop.
//! The place is the predicted capture point of an inverted pendulum (xi = com + vcom / omega). All of it is torque requests to the
//! muscle pairs, as in the balance reflex; nothing is moved directly. Record: docs/people-body/ana-push.md
use super::{body::*, math::*, world::*};
use libm::{exp, sqrt};
pub const NP: usize = 22;
/// Values found by `step3` (cross-entropy search on pushes).
/// Tuned on CI, run 50964781278, seed 9 (docs/people-body/ci-practice.md).
pub const STEP: Gains = Gains { p: [0.0128, 0.3091, 0.0573, 0.0181, 1.6074, 3372.4157, 260.1349, 41.1514, 4.1550, 1985.5919, 394.0025, 82.7099, 35.1279, 0.8088, 0.5629, 0.0416, 0.4363, 51.8916, 0.0139, 115.7003, 0.7947, 0.0743] };
/// 0 the trigger acts this far inside the front and back edge of the feet (m), 1 swing time (s), 2 lift (m), 3 landing past the capture point (m), 4 gain on the capture point,
/// 5 6 swing foot stiffness and damping, 7 8 the same for its angle, 9 10 hip height stiffness and damping, 11 12 trunk stiffness and
/// damping, 13 longest step (m), 14 share of the swing reaction given to the standing leg, 15 shortest double support (s),
/// 16 share of leg inertia in the swing force, 17 stiffness of hip twist, 18 the trigger acts this far inside the side edge (m), 19 knee flexion of the swing leg (N m), 20 length of the
/// standing leg (m), 21 landing past the capture point to the side (m)
#[derive(Clone, Copy, Debug)] pub struct Gains { pub p: [f64; NP] }
#[derive(Clone, Copy, Debug, PartialEq)] pub enum Phase { Quiet, Swing, Double, Shift }
#[derive(Clone, Copy, Debug)] pub struct Stepper { pub g: Gains, pub phase: Phase, pub t: f64, /// 0 right, 1 left
    pub leg: usize, pub from: V3, pub to: V3, pub time: f64, pub steps: usize, pub tidy: bool, pub up: bool, /// wanted hip height; it rises slowly (m)
    pub tall: f64, calm: f64, /** she dances with steps of her own: after a reflex step she is free at once, and does not wait or put her feet back to the usual width */ pub free: bool, /** she decided this step herself (turn.rs): landing against home (forward, outward), turn */ pub led: bool, pub ask: [f64; 3], /** wanted yaw of the foot, and its yaw at the start */ pub yaw: f64, pub yaw0: f64 }
impl Stepper { pub fn new(g: Gains) -> Stepper { Stepper { g, phase: Phase::Quiet, t: 0.0, leg: 0, from: [0.0; 3], to: [0.0; 3], time: 0.3, steps: 0, tidy: false, up: false, tall: HIP_Y - 0.012, calm: 0.0, free: false, led: false, ask: [0.0; 3], yaw: 0.0, yaw0: 0.0 } } }
/// Longest leg while she dances with steps (m): 28 degrees at the knee. A longer leg gives longer slides and more reflex steps (measured 0.85 to 0.87).
const LONG: f64 = 0.877;
/// LEG=<m>: another longest leg, for tests. LEG=<start>,<end>: in practice (dance3) it changes from start to end; tests take the end.
pub fn legs() -> [f64; 2] { static L: std::sync::OnceLock<[f64; 2]> = std::sync::OnceLock::new(); *L.get_or_init(|| std::env::var("LEG").map_or([LONG; 2], |x| { let v: Vec<f64> = x.split(',').map(|x| x.parse().unwrap()).collect(); [v[0], v[v.len() - 1]] })) }
static NOW: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
pub fn set_leg(m: f64) { NOW.store(m.to_bits(), std::sync::atomic::Ordering::Relaxed); }
fn long() -> f64 { let n = NOW.load(std::sync::atomic::Ordering::Relaxed); if n == 0 { legs()[1] } else { f64::from_bits(n) } }
/// How much longer the standing leg may get in the middle of her own step, and between two steps (m): the knees get straight there, and bend for the take-off and the landing. RISE=<two numbers> for tests; zero: as before.
const HIGHER: [f64; 2] = [0.0, 0.0];
fn rise() -> [f64; 2] { static R: std::sync::OnceLock<[f64; 2]> = std::sync::OnceLock::new(); *R.get_or_init(|| std::env::var("RISE").map_or(HIGHER, |x| { let (a, b) = x.split_once(',').unwrap(); [a.parse().unwrap(), b.parse().unwrap()] })) }
impl Stepper { fn longer(&self) -> f64 { let r = rise(); match self.phase { Phase::Swing if self.led => { let s = libm::sin(std::f64::consts::PI * (self.t / self.time).min(1.0)); r[0] * s * s } Phase::Quiet => r[1] * (self.t / 0.2).min(1.0), _ => 0.0 } } }
/// While she dances: when a foot that swings is late and has no load, the hips go down so fast (m/s), so that it finds the floor. With a long leg and a straight knee it hung 2 cm above the floor for 0.3 s, and she tipped over the standing foot. YIELD=<m/s> for tests; zero: as before.
const GIVE: f64 = 0.0;
fn give() -> f64 { static G: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *G.get_or_init(|| std::env::var("YIELD").map_or(GIVE, |x| x.parse().unwrap())) }
/// Two more parts for the same fault, for tests. LAND=1: in the last half of her own step the hips stay low enough that the swinging leg reaches its place on the floor. OPEN=<N m>: a standing knee under 6 degrees gets this torque to bend it, because less force does not bend a locked knee.
fn part(name: &str) -> f64 { std::env::var(name).map_or(0.0, |x| x.parse().unwrap()) }
/// In a step the hip of the standing leg turns the body with at most this share of the moment that the friction of the standing foot can hold. On the ball of the foot that is only about 20 N m; more turned the foot by 30 to 50 degrees, and then she fell
/// (docs/people-body/dance.md, "The cause of the falls"). Only in dances with steps of her own. SPIN=<share> for tests; zero: no limit. FORE=<m>, for tests: how far in front of the middle of the standing foot she may be when the other foot leaves the floor.
const HELD: f64 = 0.8;
fn hold() -> f64 { static G: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *G.get_or_init(|| std::env::var("SPIN").map_or(HELD, |x| x.parse().unwrap())) }
fn fore() -> f64 { static G: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *G.get_or_init(|| { let x = part("FORE"); if x > 0.0 { x } else { 0.075 } }) }
/// A long step of her own takes this much more time for each metre over 8 cm: 17 cm in 0.23 s threw the body off its balance, and one long step in seven became a reflex step. SLOWER=<s/m> for tests; zero: as before.
const SLOWER: f64 = 0.0;
fn slower() -> f64 { static G: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *G.get_or_init(|| std::env::var("SLOWER").map_or(SLOWER, |x| x.parse().unwrap())) }
/// The page program has no environment: the picture job changes this line, as LONG.
const TOWARD: bool = false;
/// TOWARD=1, for tests: her own step counts as lost only when the capture point leaves the line to the landing place, not when it leaves the standing foot.
fn toward() -> bool { static G: std::sync::OnceLock<bool> = std::sync::OnceLock::new(); *G.get_or_init(|| std::env::var("TOWARD").map_or(TOWARD, |x| x.parse::<f64>().unwrap() > 0.0)) }
/// Her own foot may leave the floor only when the capture point is at least this far to the inside of the ankle of the standing foot (m). INSIDE=<m> for tests. As it was: 2 cm to the outside was allowed. In 168 dances 21 of 10771 steps began with less than 2 cm to the inside, and after 3 of them she fell.
const INSIDE: f64 = -0.02;
fn inside() -> f64 { static G: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *G.get_or_init(|| std::env::var("INSIDE").map_or(INSIDE, |x| x.parse().unwrap())) }
fn heel() -> f64 { static G: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *G.get_or_init(|| part("HEEL")) }
fn land() -> f64 { static G: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *G.get_or_init(|| part("LAND")) }
fn open() -> f64 { static G: std::sync::OnceLock<f64> = std::sync::OnceLock::new(); *G.get_or_init(|| part("OPEN")) }
/// Stiffness and damping of the height of the hips while she dances (N/m, N s/m): firm enough to follow a bend on each beat.
const FIRM: [f64; 2] = [7000.0, 900.0];
/// Share of her own step in which the foot only goes up.
const UP: f64 = 0.25;
/// From the wish for a step to the landing (s).
const ASKED: f64 = 0.42;
const FOOT: [usize; 2] = [RFOOT, LFOOT]; const LEGS: [usize; 2] = [RLEG, LLEG]; const SIDE: [f64; 2] = [1.0, -1.0];
const BACK: f64 = SOLE[0] + 0.012; const FRONT: f64 = SOLE[1] - 0.02; const HALF: f64 = SOLE_HALF - 0.008; const MIDX: f64 = 0.045; const GAP: f64 = 0.13; const STANCE: f64 = 0.172;
fn away(v: f64, lo: f64, hi: f64) -> f64 { if v < lo { v - lo } else if v > hi { v - hi } else { 0.0 } }
impl Sim {
    pub fn ankle(&self, n: usize) -> V3 { self.kin.p[FOOT[n]] }
    fn omega(&self) -> f64 { sqrt(G / (self.kin.com[1] - self.ankle(0)[1].min(self.ankle(1)[1]) + FLOOR).max(0.5)) }
    pub fn capture(&self) -> [f64; 2] { let w = self.omega(); let k = &self.kin; [k.com[0] + k.vcom[0] / w, k.com[2] + k.vcom[2] / w] }
    /// Nearest point to c that the given feet can press on, and the share of the right foot.
    fn press(&self, c: [f64; 2], on: [bool; 2]) -> ([f64; 2], f64) { self.press_in(c, on, 0.0, 0.0) }
    fn press_in(&self, c: [f64; 2], on: [bool; 2], ix: f64, iz: f64) -> ([f64; 2], f64) {
        let f = [self.ankle(0), self.ankle(1)]; let iz = iz.min(HALF); let within = |r: [f64; 2]| [r[0].clamp(BACK - MIDX + ix, FRONT - MIDX - ix), r[1].clamp(-HALF + iz, HALF - iz)];
        let mid = |n: usize| [f[n][0] + MIDX, f[n][2]];
        let w = if on[0] && on[1] { let (a, b) = (mid(1), mid(0)); let d = [b[0] - a[0], b[1] - a[1]]; (((c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]).max(1e-4)).clamp(0.0, 1.0) } else if on[0] { 1.0 } else { 0.0 };
        let base = [mid(1)[0] + w * (mid(0)[0] - mid(1)[0]), mid(1)[1] + w * (mid(0)[1] - mid(1)[1])]; let r = within([c[0] - base[0], c[1] - base[1]]); ([base[0] + r[0], base[1] + r[1]], w) }
    /// Where the foot of leg n must land, and how far that is from the place that would stop the fall.
    fn landing(&self, n: usize, left: f64, g: &Gains, tidy: bool) -> (V3, f64) {
        let o = 1 - n; let xi = self.capture(); let on = [o == 0, o == 1]; let s = self.ankle(o); let f = self.ankle(n);
        let (cop, _) = self.press([xi[0] + 0.5 * (xi[0] - s[0] - MIDX), xi[1] + 0.5 * (xi[1] - s[2])], on); let e = exp(self.omega() * left); let d = [(xi[0] - cop[0]) * e, (xi[1] - cop[1]) * e]; let l = sqrt(d[0] * d[0] + d[1] * d[1]).max(1e-6);
        let home = [s[0], s[2] + SIDE[n] * STANCE]; let reach = (cop[1] + d[1] - s[2]) * SIDE[n]; if tidy && (-0.05..STANCE + 0.03).contains(&reach) && (cop[0] + d[0] - s[0] - MIDX).abs() < 0.10 { return ([home[0], FLOOR, home[1]], 0.0); }
        let ideal = [cop[0] + d[0] * (1.0 + g.p[3] / l) - MIDX, cop[1] + d[1] * (1.0 + g.p[21] / l)];
        // Stay on the own side, inside the reach of the leg.
        let mut x = ideal[0]; let mut z = ideal[1]; z = if n == 0 { z.max(s[2] + GAP) } else { z.min(s[2] - GAP) }; let r = [x - s[0], z - s[2]]; let far = sqrt(r[0] * r[0] + r[1] * r[1]); if far > g.p[13] { x = s[0] + r[0] * g.p[13] / far; z = s[2] + r[1] * g.p[13] / far; }
        let miss = [away(ideal[0] - x, BACK - MIDX, FRONT - MIDX), away(ideal[1] - z, -HALF, HALF)]; let way = sqrt((x - f[0]).powi(2) + (z - f[2]).powi(2)); ([x, FLOOR, z], sqrt(miss[0] * miss[0] + miss[1] * miss[1]) + 0.15 * way + 0.4 * (self.share(n) - 0.75).max(0.0)) }
    /// Moment about the vertical that the friction under foot n can hold now (N m).
    pub fn grips(&self, n: usize) -> f64 { self.twist_held(n) }
    fn twist_held(&self, n: usize) -> f64 { let on = || self.contacts.iter().filter(|c| c.a == FOOT[n] && c.b == GROUND && c.lam[0] > 0.0); let mut s = [0.0; 3]; for c in on() { let l = c.lam[0] / DT; s = [s[0] + l, s[1] + l * c.pt[0], s[2] + l * c.pt[2]]; } if s[0] <= 0.0 { return 0.0; } on().map(|c| c.mu * c.lam[0] / DT * (c.pt[0] - s[1] / s[0]).hypot(c.pt[2] - s[2] / s[0])).sum() }
    /// Share of the ground force on foot n.
    fn share(&self, n: usize) -> f64 { let (mut a, mut b) = (0.0, 1.0); for c in self.contacts.iter().filter(|c| c.b == GROUND) { b += c.lam[0] / DT; if c.a == FOOT[n] { a += c.lam[0] / DT; } } a / b }
    fn outside_of(&self, s: usize) -> f64 { let xi = self.capture(); let (c, _) = self.press(xi, [s == 0, s == 1]); sqrt((xi[0] - c[0]).powi(2) + (xi[1] - c[1]).powi(2)) }
    /// How far the capture point is from the line between the standing foot and the place where the other foot will land (m). In a step it must go from the one to the other.
    fn off_line(&self, s: usize, to: V3) -> f64 { let xi = self.capture(); let (c, _) = self.press(xi, [s == 0, s == 1]); let e = [to[0] + MIDX - c[0], to[2] - c[1]]; let d = [xi[0] - c[0], xi[1] - c[1]]; let u = ((d[0] * e[0] + d[1] * e[1]) / (e[0] * e[0] + e[1] * e[1]).max(1e-6)).clamp(0.0, 1.0); sqrt((d[0] - u * e[0]).powi(2) + (d[1] - u * e[1]).powi(2)) }
    fn outside(&self, ix: f64, iz: f64) -> f64 { let xi = self.capture(); let (c, _) = self.press_in(xi, [true, true], ix, iz); sqrt((xi[0] - c[0]).powi(2) + (xi[1] - c[1]).powi(2)) }
    /// Quiet and safe enough for a step of her own.
    pub(super) fn stands(&self) -> bool { self.stepper.is_some_and(|s| self.outside(s.g.p[0], s.g.p[18]) <= 0.002) }
    /// Decide when and where to step. Called once for each solver step.
    pub fn plan(&mut self) {
        let Some(mut st) = self.stepper else { return }; let g = st.g; st.t += DT; let out = self.outside(0.0, 0.0); let near = self.outside(g.p[0], g.p[18]); let v = len(self.kin.vcom);
        let lift = |me: &Sim, st: &mut Stepper, n: usize, tidy: bool, time: f64| { st.phase = Phase::Swing; st.t = 0.0; st.leg = n; st.from = me.ankle(n); st.time = time; st.tidy = tidy; st.led = false; st.steps += 1; st.up = false; st.to = me.landing(n, time, &g, tidy).0; };
        let best = |me: &Sim| { let (a, b) = (me.landing(0, g.p[1], &g, false).1, me.landing(1, g.p[1], &g, false).1); if a <= b { 0 } else { 1 } };
        match st.phase {
            Phase::Quiet => if near > 0.002 { let n = best(self); lift(self, &mut st, n, false, g.p[1]); },
            Phase::Swing => { let n = st.leg; let left = st.time - st.t; if st.led && (if toward() { self.off_line(1 - n, st.to) } else { self.outside_of(1 - n) }) > 0.045 { st.led = false; } if !st.led && left > 0.22 * st.time { st.to = self.landing(n, left, &g, st.tidy).0; }
                let load: f64 = self.contacts.iter().filter(|c| c.a == FOOT[n] && c.b == GROUND).map(|c| c.lam[0]).sum::<f64>() / DT;
                if load < 10.0 && self.ankle(n)[1] > FLOOR + 0.004 { st.up = true; }
                if st.up && st.t > 0.6 * st.time && load > 30.0 || st.t > st.time + 0.3 { st.phase = Phase::Double; st.t = 0.0; st.calm = 0.0; } }
            Phase::Double if st.led => { if out > 0.002 && st.t > g.p[15] { let n = best(self); lift(self, &mut st, n, false, g.p[1]); } else if st.t > 0.06 { st.phase = Phase::Quiet; st.led = false; } }
            Phase::Double if st.free && out <= 0.002 && st.t > 0.10 => { st.phase = Phase::Quiet; st.steps = 0; }
            Phase::Double => { st.calm = if v < 0.06 && out < 0.001 { st.calm + DT } else { 0.0 };
                if out > 0.002 && st.t > g.p[15] { let n = best(self); lift(self, &mut st, n, false, g.p[1]); }
                else if st.calm > 0.35 { let d = sub(self.ankle(0), self.ankle(1)); if d[0].abs() < 0.05 && (d[2] - STANCE).abs() < 0.05 { st.phase = Phase::Quiet; st.steps = 0; } else { st.phase = Phase::Shift; st.t = 0.0; let c = self.kin.com; let far = |n: usize| (c[0] - self.ankle(n)[0] - MIDX).abs() + (c[2] - self.ankle(n)[2]).abs(); st.leg = if far(0) > far(1) { 0 } else { 1 }; } } }
            // Her own step: the weight goes over the other foot first; if that does not work in half a second, she stays.
            Phase::Shift if st.led => { let n = st.leg; let s = self.ankle(1 - n); let xi = self.capture(); let inner = (xi[1] - s[2]) * SIDE[n]; if out > 0.004 { let n = best(self); lift(self, &mut st, n, false, g.p[1]); } else if (xi[0] - s[0] - MIDX).abs() < fore() && inner > inside() && inner < 0.05 { let yaw = self.yaw_of(FOOT[1 - n]); st.phase = Phase::Swing; st.time = (ASKED - st.t).clamp(0.20, 0.36); /* a late start is a faster step, so that the foot lands the same time after the wish */ st.t = 0.0; st.from = self.ankle(n); st.tidy = false; st.up = false; st.yaw = yaw + st.ask[2]; st.yaw0 = self.yaw_of(FOOT[n]);
                let w = 0.5 * st.ask[2] + yaw; let d = super::turn::spin([st.ask[0], 0.0, SIDE[n] * (0.23 + st.ask[1])], w); st.to = [s[0] + d[0], FLOOR, s[2] + d[2]]; if slower() > 0.0 { let way = sqrt((st.to[0] - st.from[0]).powi(2) + (st.to[2] - st.from[2]).powi(2)); st.time = (st.time + slower() * (way - 0.08).max(0.0)).min(0.42); } } else if st.t > 0.5 { st.phase = Phase::Quiet; st.led = false; } }
            Phase::Shift => { let n = st.leg; if out > 0.002 { let n = best(self); lift(self, &mut st, n, false, g.p[1]); } else { let s = self.ankle(1 - n); let xi = self.capture(); let inner = (xi[1] - s[2]) * SIDE[n]; let wait = if st.t > 0.7 { 0.110 } else { 0.045 }; if (xi[0] - s[0] - MIDX).abs() < 0.075 && inner > -0.004 && inner < wait { lift(self, &mut st, n, true, 0.32); } else if st.t > 3.0 { st.phase = Phase::Double; st.t = 0.0; st.calm = 0.0; } } }
        }
        let on = if st.phase == Phase::Swing || st.phase == Phase::Shift { [st.leg == 1, st.leg == 0] } else { [true, true] }; let high = self.tall(on, if st.led || st.free { long() + st.longer() } else { g.p[20] }) - if st.free && st.phase == Phase::Swing { give() * (st.t - st.time).max(0.0) } else { 0.0 }; let high = if land() > 0.0 && st.free && st.phase == Phase::Swing && st.t > 0.5 * st.time { let n = st.leg; let hip = self.kin.p[RTHIGH + 3 * n]; let d = (hip[0] - st.to[0]).powi(2) + (hip[2] - st.to[2]).powi(2); high.min(FLOOR + sqrt((long() * long() - d).max(0.36))) } else { high }; let rate = if st.tidy || st.phase == Phase::Shift { 0.12 } else { 0.8 }; st.tall = high.min(if st.led || st.free { st.tall + 2.0 * DT } else { st.tall.min(self.x[1] + 0.03) + rate * DT });
        self.stepper = Some(st);
    }
    /// HEEL=1: when the heel of a loaded foot rises, the bend of the knees that she asks for goes away (all of it at 13 cm of the ankle, normal is 8 to 9), so that she stands up and the heel comes down. In 168 dances a loaded foot had its ankle over 14 cm in 0.02 % of the time, and after most of these moments she fell.
    fn heels(&self, on: [bool; 2], share: f64) -> f64 { if heel() == 0.0 { return 1.0; } let mut up = 0.0f64; for n in 0..2 { if on[n] && (if n == 0 { share } else { 1.0 - share }) > 0.15 { up = up.max(self.ankle(n)[1] - FLOOR); } } (1.0 - (up - 0.02) / 0.03).clamp(0.0, 1.0) }
    fn tall(&self, on: [bool; 2], leg: f64) -> f64 { let mut high = HIP_Y - 0.012; for n in 0..2 { if on[n] { let (hip, f) = (self.kin.p[RTHIGH + 3 * n], self.ankle(n)); let d = (hip[0] - f[0]).powi(2) + (hip[2] - f[2]).powi(2); high = high.min(f[1] + sqrt((leg * leg - d).max(0.36))); } } high }
    /// Torque requests of the legs while she steps, or stands with her feet apart.
    pub(super) fn step_legs(&self, st: &Stepper, t: &mut [f64; NJ]) {
        let g = &st.g.p; let k = &self.kin; let o = self.x; let w = self.omega(); let xi = self.capture(); let swing = st.phase == Phase::Swing; let on = if swing { [st.leg == 1, st.leg == 0] } else { [true, true] };
        let f = [self.ankle(0), self.ankle(1)]; let aim = if swing || st.phase == Phase::Shift { let s = f[1 - st.leg]; [s[0] + MIDX, s[2] + if swing && !st.tidy { 0.0 } else { SIDE[st.leg] * if st.led { -0.01 } else { 0.016 } }] } else { [0.5 * (f[0][0] + f[1][0]) + MIDX, 0.5 * (f[0][2] + f[1][2]) + if st.free && st.phase == Phase::Quiet { self.wish[0] } else { 0.0 }] };
        // In a slow shift of weight the wanted point moves over 1 s.
        let aim = if st.phase == Phase::Shift { let s = (st.t / if st.led { 0.15 } else { 1.0 }).min(1.0); let m = [0.5 * (f[0][0] + f[1][0]) + MIDX, 0.5 * (f[0][2] + f[1][2])]; [m[0] + s * (aim[0] - m[0]), m[1] + s * (aim[1] - m[1])] } else { aim };
        let (cop, share) = self.press([xi[0] + g[4] * (xi[0] - aim[0]), xi[1] + g[4] * (xi[1] - aim[1])], on);
        // Hip height that the standing legs can reach with a slightly bent knee.
        // In a step of her own she keeps the bend of the knees that she asks for, so that a bounce goes on through the step.
        let high = st.tall - if st.led || st.free { let k = STAND[1]; 0.79 * (libm::cos(0.5 * k) - libm::cos(0.5 * (k + self.wish[1].max(0.0) * self.heels(on, share)))) } else { 0.0 };
        let (stiff, damp) = if st.free { FIRM } else { [g[9], g[10]] }.into(); let fy = (MASS * G + stiff * (high - o[1]) - damp * self.qd[1]).clamp(0.3 * MASS * G, 1.8 * MASS * G); let h = G / (w * w); let force = [fy / h * (k.com[0] - cop[0]), fy, fy / h * (k.com[2] - cop[1])];
        let up = [k.r[0][0][1], k.r[0][1][1], k.r[0][2][1]]; let om = k.vel[0].w; let yaw = libm::atan2(-k.r[0][2][0], k.r[0][0][0]);
        let mut mw = [-g[11] * up[2] - g[12] * om[0], -g[11] * yaw - g[12] * om[1], g[11] * up[0] - g[12] * om[2]];
        if swing { let n = st.leg; let a = (st.t / st.time).min(1.0); let late = if st.led { UP } else { 0.0 }; let span = (1.0 - late) * st.time; let c = ((a - late) / (1.0 - late)).max(0.0); let s = c * c * c * (10.0 - 15.0 * c + 6.0 * c * c); let ds = 30.0 * c * c * (1.0 - c) * (1.0 - c) / span; let dds = if a < 1.0 { 60.0 * c * (1.0 - c) * (1.0 - 2.0 * c) / (span * span) } else { 0.0 }; // her own step goes up first, then to the side
            let way = sub(st.to, st.from); let (pi, late) = (std::f64::consts::PI, (st.t - st.time).max(0.0)); let mut p = add(st.from, mul(way, s)); let mut v = mul(way, ds); let mut acc = mul(way, dds);
            p[1] += g[2] * libm::sin(pi * a) - 0.02 * s - 0.5 * late; v[1] += if a < 1.0 { g[2] * pi / st.time * libm::cos(pi * a) } else { -0.4 }; acc[1] -= g[2] * (pi / st.time).powi(2) * libm::sin(pi * a);
            let vf = self.speed_at(FOOT[n], f[n]); let mut pull = [0.0; 3]; for i in 0..3 { pull[i] = (g[5] * (p[i] - f[n][i]) + g[6] * (v[i] - vf[i]) + g[16] * 8.0 * acc[i]).clamp(-500.0, 500.0); }
            let r = &k.r[FOOT[n]]; let fo = k.vel[FOOT[n]].w; let turn = [-g[7] * r[2][1] - g[8] * fo[0], g[7] * r[2][0] - g[8] * fo[1], g[7] * r[0][1] - g[8] * fo[2]];
            let turn = if st.led { let y = st.yaw0 + s * (st.yaw - st.yaw0) - self.yaw_of(FOOT[n]); [turn[0], g[7] * libm::sin(y) - g[8] * fo[1], turn[2]] } else { turn };
            let wr = Sf { n: cross(sub(f[n], o), pull), f: pull }; let l = LEGS[n]; for j in l..l + 6 { t[j] += k.s[j + 6].dot(wr) + dot(k.s[j + 6].w, turn) * if j - l == 4 || j - l == 5 { 1.0 } else { 0.0 }; }
            t[l + 2] += if st.led { let y = st.yaw0 + s * (st.yaw - st.yaw0) - self.yaw_of(FOOT[n]); g[17] * y * k.s[l + 8].w[1] } else { -g[17] * self.q[l + 2] } - 3.0 * self.qd[l + 8]; if a < 0.6 { t[l + 3] += g[19] * (1.0 - a / 0.6) * (1.1 - self.q[l + 3]).clamp(0.0, 1.0); } let back = cross(sub(f[n], o), pull); for i in 0..3 { mw[i] += g[14] * back[i]; } }
        let grip = if st.free { hold() } else if self.model.firm() { 1.0 } else { 0.0 }; if swing && grip > 0.0 { let most = grip * self.twist_held(1 - st.leg); mw[1] = mw[1].clamp(-most, most); }
        for n in 0..2 { if !on[n] { continue; } let l = LEGS[n]; let part = if n == 0 { share } else { 1.0 - share };
            let base = [f[1][0] + MIDX + share * (f[0][0] - f[1][0]), f[1][2] + share * (f[0][2] - f[1][2])]; let at = [f[n][0] + MIDX + cop[0] - base[0], f[n][1] - FLOOR, f[n][2] + cop[1] - base[1]];
            let gr = mul(force, part); let wr = Sf { n: cross(sub(at, o), gr), f: gr }; for j in l..l + 6 { t[j] -= k.s[j + 6].dot(wr); } for j in l..l + 3 { t[j] -= part * dot(k.s[j + 6].w, mw); }
            if !st.led { t[l + 2] += -g[17] * self.q[l + 2]; } for j in 0..6 { t[l + j] -= [4.0, 4.0, 3.0, 5.0, 3.0, 2.0][j] * self.qd[l + j + 6]; }
            if st.free && open() > 0.0 { t[l + 3] += open() * ((0.105 - self.q[l + 3]) / 0.105).clamp(0.0, 1.0); }
            // A foot with little load stays flat.
            if part < 0.3 { let r = &k.r[FOOT[n]]; t[l + 4] -= 25.0 * dot(k.s[l + 10].w, [r[2][1], 0.0, -r[0][1]]); t[l + 5] -= 25.0 * dot(k.s[l + 11].w, [r[2][1], 0.0, -r[0][1]]); } }
    }
}
