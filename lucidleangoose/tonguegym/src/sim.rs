//! The body: half of a soft 3D tongue (mirror symmetry about the midline), a jaw that turns about its joint, lips, a palate with teeth.
//! Units: cm, g, s; force in dyn (1 N = 1e5 dyn). x forward, y up, z to the side. L trials run side by side.
//! Solver: vertex block descent (Chen et al. 2024) on hexahedral cells, one volume constraint for each cell with a multiplier
//! (as in AVBD). Tetrahedra of this size with a volume constraint each would lock.
use crate::lanes::*;
pub const NS: usize = 11; // stations root to tip
pub const NR: usize = 4; // floor to surface
pub const NZ: usize = 3; // midline to side edge
pub const NN: usize = NS * NR * NZ;
pub const NE: usize = (NS - 1) * (NR - 1) * (NZ - 1);
#[allow(non_upper_case_globals)] pub const id: fn(usize, usize, usize) -> usize = |i, r, z| (i * NR + r) * NZ + z;
pub const DT: f32 = 0.01; // control step
pub const SUB: usize = 4;
pub const H: f32 = DT / SUB as f32;
pub const SWEEPS: usize = 6;
const N: f32 = 1e5;

// Tissue. Shear modulus = 2 C10, C10 = 1037 Pa; density 1000 kg/m3; mass damping 10 /s: Buchaillard, Perrier and Payan 2006,
// arXiv physics/0701285. The viscous time is chosen (their stiffness damping constant is much larger, 0.7 s).
pub const MU: f32 = 2.0 * 10370.0;
const RHO: f32 = 1.0;
const DRAG: f32 = 10.0;
/// 2 C20 / C10 (C20 = 486 Pa, same source): the tissue gets stiffer as it stretches. Taken at the start of each substep.
const STIFFEN: f32 = 2.0 * 486.0 / 1037.0;
const VISC: f32 = 0.006;
const BULK: f32 = 1.2e6;
/// Share of the volume error that goes into the multiplier, once for each substep. A full update in each sweep blew up.
const DUAL: f32 = 0.3;
const HOURGLASS: f32 = 0.35;
const G: f32 = 981.0;

// Midline shape at rest (chosen; cm): tongue surface and floor, half width at the surface and at the floor.
const SURF: [(f32, f32); NS] = [(1.45, -5.0), (1.35, -4.0), (1.35, -2.9), (1.45, -1.7), (1.85, -0.55), (2.65, 0.25), (3.6, 0.48), (4.45, 0.38), (5.2, 0.05), (5.8, -0.25), (6.3, -0.5)];
const FLOOR: [(f32, f32); NS] = [(2.5, -5.3), (2.9, -4.9), (3.3, -4.4), (3.7, -3.95), (4.1, -3.55), (4.5, -3.15), (4.85, -2.75), (5.15, -2.25), (5.4, -1.65), (5.85, -1.2), (6.25, -0.95)];
const WIDE: [(f32, f32); NS] = [(1.35, 1.2), (1.4, 1.3), (1.5, 1.4), (1.6, 1.4), (1.7, 1.4), (1.75, 1.4), (1.75, 1.3), (1.7, 1.2), (1.5, 1.1), (1.2, 1.0), (0.85, 0.75)];
/// How much each floor station moves with the jaw, and its support in dyn/cm for each node. The rest is the hyoid bone, fixed here.
const HELD: [(f32, f32); NS] = [(0.0, 1.2e5), (0.1, 6e4), (0.25, 5e4), (0.4, 5e4), (0.6, 6e4), (0.85, 1.5e5), (1.0, 6e5), (1.0, 1.5e5), (0.0, 0.0), (0.0, 0.0), (0.0, 0.0)];

// Hard parts (chosen; cm). Midline of the back wall of the throat, the soft and hard palate, the ridge and the upper teeth.
const WALL: [(f32, f32); 17] = [(0.0, -8.4), (0.0, -7.0), (0.0, -5.0), (0.0, -3.0), (0.0, -1.6), (0.1, -0.7), (0.45, 0.25), (1.05, 0.95), (1.9, 1.45), (2.8, 1.7), (3.7, 1.75), (4.6, 1.6), (5.4, 1.2), (5.95, 0.75), (6.3, 0.35), (6.65, -0.05), (9.0, -0.15)];
/// x or length along the wall -> half width of the airway, drop of the roof at that width. The sides of the palate come down to the molars.
const VAULT: [(f32, f32, f32); 17] = [(0.0, 0.8, 0.5), (1.4, 0.9, 0.5), (3.4, 1.4, 0.7), (5.4, 1.5, 0.7), (6.8, 1.6, 0.7), (7.7, 1.65, 0.7), (8.7, 1.7, 0.75), (9.6, 1.7, 0.70), (10.6, 1.7, 0.75), (11.5, 1.7, 0.9), (12.4, 1.65, 1.1), (13.3, 1.55, 1.1), (14.2, 1.4, 0.85), (14.9, 1.25, 0.55), (15.5, 1.1, 0.35), (16.0, 1.0, 0.25), (18.0, 1.0, 0.25)];
pub const HINGE: (f32, f32) = (-0.6, 3.6); // jaw joint: about 8 cm behind and 3.7 cm above the incisors
pub const LOWER_TEETH: (f32, f32) = (6.45, -0.25); // top of the lower incisors, inner side, teeth together
const JAW_I: f32 = 12_000.0; // g cm2, chosen: 0.2 kg at 7.7 cm
const JAW_MGR: f32 = 200.0 * G * 5.5;
const JAW_K: f32 = 1.0e6; // dyn cm / rad passive tissue
const JAW_C: f32 = 2.0e5;
const JAW_REST: f32 = 0.05;
const STOP: f32 = 3e8;
const CONTACT: f32 = 3e6; // dyn/cm for each node

// Lips: upper lip height, lower lip height (rides on the jaw), protrusion. Lumped, not soft (chosen).
const LIP_M: [f32; 3] = [8.0, 10.0, 14.0];
const LIP_K: [f32; 3] = [6e4, 6e4, 5e4];
const LIP_C: [f32; 3] = [800.0, 800.0, 900.0];

/// Muscles in antagonist pairs. Peak force in N for both sides together. Tongue: twice the capability factor in the table of arXiv physics/0701285
/// (GGp 29, GGm 26, GGa 12, styloglossus 24, hyoglossus 65, vertical 30, transverse 45, inferior 19, superior longitudinal 14),
/// mylohyoid 39; in the source the force is that factor times exp(..) - 1, so it is not the greatest force and the factor 2 is chosen; middle genioglossus shared between the front and back parts. Jaw, lips and strap muscles: chosen.
pub const NM: usize = 22;
/// Muscles 0 to 7 and 12 are strands in the 3D tissue; 8 to 11 and 13 act on the jaw, the lips and the hyoid bone; 14 to 21 act on the reduced
/// parts in air.rs (breath, larynx, velum).
pub const TISSUE: [usize; 9] = [0, 1, 2, 3, 4, 5, 6, 7, 12];
pub const NAMES: [&str; NM] = ["genioglossus, back part", "hyoglossus", "genioglossus, front part", "styloglossus", "superior longitudinal", "inferior longitudinal", "transverse", "vertical", "jaw closers", "jaw openers", "lip closer (orbicularis)", "lip openers", "mylohyoid and geniohyoid", "strap muscles", "breath in (diaphragm, outer ribs)", "breath out (belly, inner ribs)", "vocal folds open", "vocal folds close", "vocal folds long (cricothyroid)", "vocal folds short (thyroarytenoid)", "velum up (levator)", "velum down (palatoglossus)"];
pub const PEAK: [f32; NM] = [84.0, 130.0, 50.0, 48.0, 28.0, 38.0, 90.0, 60.0, 150.0, 70.0, 6.0, 4.0, 78.0, 40.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0];
const ARM: [f32; 2] = [2.6, 2.8]; // cm, jaw muscles
const JAW_L: [f32; 2] = [4.0, 4.5];
const LIP_L: [f32; 2] = [3.0, 3.0];
const VMAX: f32 = 8.0; // rest lengths each second
const RISE: f32 = 0.015; const FALL: f32 = 0.050; // activation, Thelen 2003
/// genial tubercle (jaw), styloid end for the styloglossus and the hyoid horn for the hyoglossus (fixed)
pub const GENIAL: (f32, f32) = (5.35, -2.75);
const HYOID: (f32, f32) = (2.2, -5.4);
const HYOID_M: f32 = 35.0; // g, with the larynx; chosen
const HYOID_K: f32 = 2.5e5; // dyn/cm, ten springs of 25 N/m: arXiv physics/0701285
const HYOID_C: f32 = 3.0e3;
const GENIO: f32 = 0.45; // share of muscle 12 that pulls the hyoid to the jaw (geniohyoid)
const STRAP: [f32; 2] = [0.1, -1.0]; const STRAP_L: f32 = 6.0;
const STYLOID: [f32; 3] = [-0.8, 2.6, 2.6];
const HORN: [f32; 3] = [1.6, -5.6, 1.6];

#[derive(Clone, Copy)] pub enum End { Node(usize), Jaw([f32; 3]), Fixed([f32; 3]), Hyoid([f32; 3]) }
#[derive(Clone, Copy)] pub struct Strand { pub a: End, pub b: usize, pub m: usize, pub peak: f32, pub l0: f32 }

fn curve(p: &[(f32, f32)], t: f32) -> (f32, f32) { // Catmull-Rom through the points, t in segments
    let n = p.len(); let i = (t.floor() as usize).min(n - 2); let u = t - i as f32; let g = |k: isize| p[k.clamp(0, n as isize - 1) as usize]; let i = i as isize;
    let (a, b, c, d) = (g(i - 1), g(i), g(i + 1), g(i + 2)); let f = |a: f32, b: f32, c: f32, d: f32| 0.5 * (2.0 * b + (c - a) * u + (2.0 * a - 5.0 * b + 4.0 * c - d) * u * u + (3.0 * b - a - 3.0 * c + d) * u * u * u);
    (f(a.0, b.0, c.0, d.0), f(a.1, b.1, c.1, d.1))
}
fn table(t: &[(f32, f32, f32)], u: f32) -> (f32, f32) { let u = u.clamp(t[0].0, t[t.len() - 1].0); for w in t.windows(2) { if u <= w[1].0 { let k = (u - w[0].0) / (w[1].0 - w[0].0); return (w[0].1 + k * (w[1].1 - w[0].1), w[0].2 + k * (w[1].2 - w[0].2)); } } (t[t.len() - 1].1, t[t.len() - 1].2) }

/// A line across the tract at one place: from the wall, along `d`, to the tongue.
#[derive(Clone, Copy, Debug)] pub struct Ray { pub p: (f32, f32), pub d: (f32, f32), pub u: f32, pub w: f32, pub drop: f32, pub lump: f32 }
const GX: usize = 112; const GY: usize = 136; const GS: f32 = 0.1; const G0: (f32, f32) = (-2.0, -9.0);

/// Everything that is the same for all trials.
pub struct Body {
    pub rest: Vec<[f32; 3]>, pub mass: Vec<f32>, pub hex: Vec<[usize; 8]>, pub b: Vec<[[f32; 3]; 8]>, pub vol: Vec<f32>, gam: Vec<[[f32; 8]; 4]>,
    pub strands: Vec<Strand>, node_hex: Vec<Vec<(usize, usize)>>, node_strand: Vec<Vec<(usize, usize)>>, pub floor: Vec<(usize, f32, f32)>, held: Vec<usize>,
    grid: Vec<[f32; 6]>, // distance to the midline wall, inward normal, length along the wall, half width, drop
    pub touch: Vec<usize>, pub rays: Vec<Ray>, pub l0: [f32; NM], pub line: Vec<(f32, f32)>,
}
fn cross(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
const CORNER: [[f32; 3]; 8] = [[-1., -1., -1.], [1., -1., -1.], [1., 1., -1.], [-1., 1., -1.], [-1., -1., 1.], [1., -1., 1.], [1., 1., 1.], [-1., 1., 1.]];
/// The lump of a changed palate: a smooth rise over the hard palate and the ridge.
fn lump(u: f32) -> f32 { let c = 12.6; let k = (u - c) / 2.9; if k.abs() >= 1.0 { 0.0 } else { 0.5 + 0.5 * libm::cosf(std::f32::consts::PI * k) } }
impl Body {
    pub fn new() -> Body {
        let mut rest = vec![[0f32; 3]; NN];
        for i in 0..NS { for r in 0..NR { for z in 0..NZ { let k = r as f32 / (NR - 1) as f32; let s = z as f32 / (NZ - 1) as f32; let (a, b) = (FLOOR[i], SURF[i]); let w = WIDE[i].1 + (WIDE[i].0 - WIDE[i].1) * k;
            // the surface falls a little to the side; the floor too
            let fall = 0.35 * s * s * (0.4 + 0.6 * k) * if i > 8 { 0.4 } else { 1.0 }; let (dx, dy) = (b.0 - a.0, b.1 - a.1); let l = (dx * dx + dy * dy).sqrt();
            rest[id(i, r, z)] = [a.0 + dx * k - dx / l * fall, a.1 + dy * k - dy / l * fall, w * s]; } } }
        let (mut hex, mut b, mut vol, mut gam) = (vec![], vec![], vec![], vec![]); let mut mass = vec![0f32; NN];
        for i in 0..NS - 1 { for r in 0..NR - 1 { for z in 0..NZ - 1 {
            // corners: xi along the tongue, eta towards the surface, zeta to the side
            let mut h = [0; 8]; for (k, c) in CORNER.iter().enumerate() { h[k] = id(i + (c[0] > 0.0) as usize, r + (c[1] > 0.0) as usize, z + (c[2] > 0.0) as usize); }
            let x: [[f32; 3]; 8] = std::array::from_fn(|k| rest[h[k]]);
            let j: [[f32; 3]; 3] = std::array::from_fn(|a| std::array::from_fn(|c| (0..8).map(|k| CORNER[k][a] * x[k][c]).sum::<f32>() / 8.0)); // dX/dxi
            let c0 = cross(j[1], j[2]); let det = j[0][0] * c0[0] + j[0][1] * c0[1] + j[0][2] * c0[2]; let (c1, c2) = (cross(j[2], j[0]), cross(j[0], j[1])); assert!(det.abs() > 1e-6);
            let bb: [[f32; 3]; 8] = std::array::from_fn(|k| std::array::from_fn(|c| (CORNER[k][0] * c0[c] + CORNER[k][1] * c1[c] + CORNER[k][2] * c2[c]) / (8.0 * det)));
            let v = 8.0 * det.abs(); for k in 0..8 { mass[h[k]] += RHO * v / 8.0; }
            let modes: [[f32; 8]; 4] = [std::array::from_fn(|k| CORNER[k][0] * CORNER[k][1]), std::array::from_fn(|k| CORNER[k][1] * CORNER[k][2]), std::array::from_fn(|k| CORNER[k][0] * CORNER[k][2]), std::array::from_fn(|k| CORNER[k][0] * CORNER[k][1] * CORNER[k][2])];
            let size = v.powf(1.0 / 3.0); let gg: [[f32; 8]; 4] = std::array::from_fn(|m| { let hx: [f32; 3] = std::array::from_fn(|c| (0..8).map(|k| modes[m][k] * x[k][c]).sum()); std::array::from_fn(|k| (modes[m][k] - (0..3).map(|c| hx[c] * bb[k][c]).sum::<f32>()) / (8f32.sqrt() * size)) });
            hex.push(h); b.push(bb); vol.push(v); gam.push(gg);
        } } }
        // muscles
        let mut strands = vec![]; let mut add = |m: usize, list: Vec<(End, usize, f32)>, rest: &Vec<[f32; 3]>| { let t: f32 = list.iter().map(|x| x.2).sum(); for (a, b, w) in list { let p = match a { End::Node(i) => rest[i], End::Jaw(p) | End::Fixed(p) | End::Hyoid(p) => p }; let q = rest[b]; let l0 = ((p[0] - q[0]).powi(2) + (p[1] - q[1]).powi(2) + (p[2] - q[2]).powi(2)).sqrt();
            strands.push(Strand { a, b, m, peak: 0.5 * PEAK[m] * N * w / t, l0 }); } };
        let side = |z: usize| [0.5, 1.0, 0.5][z]; let sp = [0.0, 0.25];
        // genioglossus: a fan from the genial tubercle to under the surface, near the midline
        let fan = |c: &[(usize, f32)]| { let mut v = vec![]; for &(i, w) in c { for z in 0..2 { v.push((End::Jaw([GENIAL.0, GENIAL.1, sp[z]]), id(i, NR - 2, z), 0.65 * w)); v.push((End::Jaw([GENIAL.0, GENIAL.1, sp[z]]), id(i, NR - 1, z), 0.35 * w)); } } v };
        add(0, fan(&[(0, 0.7), (1, 1.0), (2, 1.0), (3, 0.8)]), &rest);
        add(2, fan(&[(4, 0.4), (5, 0.9), (6, 1.0), (7, 0.9), (8, 0.4)]), &rest);
        // hyoglossus: from the hyoid horn up into the side of the body
        add(1, [(3, 0.8), (4, 1.0), (5, 1.0), (6, 0.8)].iter().flat_map(|&(i, w)| [(End::Hyoid(HORN), id(i, NR - 1, 2), 0.5 * w), (End::Hyoid(HORN), id(i, NR - 2, 2), 0.5 * w)]).collect(), &rest);
        // styloglossus: from the styloid into the side of the back and body
        add(3, [(3, 0.6), (4, 1.0), (5, 1.0), (6, 0.6)].iter().flat_map(|&(i, w)| [(End::Fixed(STYLOID), id(i, NR - 1, 2), 0.6 * w), (End::Fixed(STYLOID), id(i, NR - 2, 2), 0.4 * w)]).collect(), &rest);
        let along = |r: usize, a: usize, b: usize| { let mut v = vec![]; for i in a..b { for z in 0..NZ { v.push((End::Node(id(i, r, z)), id(i + 1, r, z), side(z))); } } v };
        add(4, along(NR - 1, 4, NS - 1), &rest);
        add(5, along(0, 5, NS - 1), &rest);
        // mylohyoid: a sling from the inner side of the jaw to the floor
        add(12, [(2, 0.7), (3, 1.0), (4, 1.0), (5, 1.0), (6, 0.7)].iter().flat_map(|&(i, w)| { let r = rest[id(i, 0, 0)]; let p = End::Jaw([r[0] + 0.3, r[1] + 1.9, 2.3]); [(p, id(i, 0, 0), 0.5 * w), (p, id(i, 0, 1), w)] }).collect(), &rest);
        let mut v = vec![]; for i in 1..NS { for r in 1..NR { for z in 0..NZ - 1 { v.push((End::Node(id(i, r, z)), id(i, r, z + 1), if r == NR - 1 { 0.7 } else { 1.0 })); } } } add(6, v, &rest);
        let mut v = vec![]; for i in 4..NS { for r in 0..NR - 1 { for z in 0..NZ { v.push((End::Node(id(i, r, z)), id(i, r + 1, z), side(z))); } } } add(7, v, &rest);
        // strands in series carry the same force: undo the split along each chain
        for s in strands.iter_mut() { s.peak *= match s.m { 4 => (NS - 5) as f32, 5 => (NS - 6) as f32, 6 => (NZ - 1) as f32, 7 => (NR - 1) as f32, _ => 1.0 }; }
        let mut l0 = [0f32; NM]; let mut ws = [0f32; NM]; for s in &strands { l0[s.m] += s.l0 * s.peak; ws[s.m] += s.peak; } for m in TISSUE { l0[m] /= ws[m]; } for m in 13..NM { l0[m] = 1.0; } l0[8] = JAW_L[0]; l0[9] = JAW_L[1]; l0[10] = LIP_L[0]; l0[11] = LIP_L[1];
        let mut node_hex = vec![vec![]; NN]; for (e, h) in hex.iter().enumerate() { for k in 0..8 { node_hex[h[k]].push((e, k)); } }
        let mut node_strand = vec![vec![]; NN]; for (i, s) in strands.iter().enumerate() { node_strand[s.b].push((i, 1)); if let End::Node(a) = s.a { node_strand[a].push((i, 0)); } }
        let mut floor = vec![]; let mut held = vec![usize::MAX; NN]; for i in 0..NS { if HELD[i].1 > 0.0 { for z in 0..NZ { held[id(i, 0, z)] = floor.len(); floor.push((id(i, 0, z), HELD[i].0, HELD[i].1 * if z == 0 { 0.5 } else { 1.0 })); } } }
        // wall table
        let mut line = vec![]; for k in 0..=(WALL.len() - 1) * 24 { line.push(curve(&WALL, k as f32 / 24.0)); } let mut run = vec![0f32]; for w in line.windows(2) { run.push(run.last().unwrap() + ((w[1].0 - w[0].0).powi(2) + (w[1].1 - w[0].1).powi(2)).sqrt()); }
        let mut grid = vec![[0f32; 6]; GX * GY];
        for iy in 0..GY { for ix in 0..GX { let p = (G0.0 + ix as f32 * GS, G0.1 + iy as f32 * GS); let mut best = (1e9f32, 0f32, (0f32, 0f32), 0f32);
            for (k, w) in line.windows(2).enumerate() { let (ex, ey) = (w[1].0 - w[0].0, w[1].1 - w[0].1); let l = ex * ex + ey * ey; let t = (((p.0 - w[0].0) * ex + (p.1 - w[0].1) * ey) / l).clamp(0.0, 1.0); let q = (w[0].0 + t * ex, w[0].1 + t * ey); let d = (p.0 - q.0).powi(2) + (p.1 - q.1).powi(2);
                if d < best.0 { let s = l.sqrt(); let nn = (ey / s, -ex / s); best = (d, (p.0 - q.0) * nn.0 + (p.1 - q.1) * nn.1, nn, run[k] + t * s); } }
            let (w, d) = table(&VAULT, best.3); let sd = best.0.sqrt() * best.1.signum(); grid[iy * GX + ix] = [sd, best.2 .0, best.2 .1, best.3, w, d]; } }
        let mut touch = vec![]; for i in 0..NS { for z in 0..NZ { touch.push(id(i, NR - 1, z)); } } touch.push(id(NS - 1, NR - 2, 0)); touch.push(id(NS - 1, NR - 2, 1));
        // lines across the tract: level in the throat, a fan round the bend, then upright
        let mut rays = vec![]; let c = (3.1f32, -2.2f32); let hit = |o: (f32, f32), d: (f32, f32)| { let mut out = None; for (k, w) in line.windows(2).enumerate() { let (ex, ey) = (w[1].0 - w[0].0, w[1].1 - w[0].1); let det = d.0 * -ey + ex * d.1; if det.abs() < 1e-9 { continue; } let (qx, qy) = (w[0].0 - o.0, w[0].1 - o.1); let t = (qx * -ey + ex * qy) / det; let s = (d.0 * qy - d.1 * qx) / det; if t > 0.0 && (0.0..=1.0).contains(&s) { out = Some((o.0 + d.0 * t, o.1 + d.1 * t, run[k] + s * (run[k + 1] - run[k]))); } } out };
        let mut put = |o: (f32, f32), d: (f32, f32)| if let Some((x, y, u)) = hit(o, d) { let (w, drop) = table(&VAULT, u); rays.push(Ray { p: (x, y), d: (-d.0, -d.1), u, w, drop, lump: lump(u) }); };
        let mut y = -5.2; while y < c.1 - 0.1 { put((3.0, y), (-1.0, 0.0)); y += 0.4; }
        for k in 0..=9 { let a = std::f32::consts::PI * (1.0 - 0.5 * k as f32 / 9.0); put(c, (libm::cosf(a), libm::sinf(a))); }
        let mut x = c.0 + 0.3; while x < 6.55 { put((x, -2.2), (0.0, 1.0)); x += 0.25; }
        Body { rest, mass, hex, b, vol, gam, strands, node_hex, node_strand, floor, held, grid, touch, rays, l0, line }
    }
    /// Half width of the airway, drop of its roof at that width, and share of the lump, at a length along the wall.
    pub fn side(&self, u: f32) -> (f32, f32, f32) { let (w, d) = table(&VAULT, u); (w, d, lump(u)) }
    /// distance to the wall, inward normal, length along the wall, half width, drop
    pub fn wall(&self, x: f32, y: f32) -> [f32; 6] {
        let fx = ((x - G0.0) / GS).clamp(0.0, GX as f32 - 1.001); let fy = ((y - G0.1) / GS).clamp(0.0, GY as f32 - 1.001); let (i, j) = (fx as usize, fy as usize); let (a, b) = (fx - i as f32, fy - j as f32); let k = j * GX + i;
        let (p, q, r, s) = (&self.grid[k], &self.grid[k + 1], &self.grid[k + GX], &self.grid[k + GX + 1]); std::array::from_fn(|c| (p[c] * (1.0 - a) + q[c] * a) * (1.0 - b) + (r[c] * (1.0 - a) + s[c] * a) * b)
    }
}

pub const NC: usize = NS * NZ + 2;
pub const NJ: usize = 6 * NZ + 9; // nodes that can meet the lower teeth or the floor of the mouth
#[derive(Clone)]
pub struct Sim<const L: usize> {
    pub x: Vec<V3<L>>, pub v: Vec<V3<L>>, x0: Vec<V3<L>>, y: Vec<V3<L>>, f: Vec<[V3<L>; 3]>, fdamp: Vec<[V3<L>; 3]>, hg: Vec<[V3<L>; 4]>, mu: Vec<F<L>>, pub lam: Vec<F<L>>,
    pub jaw: F<L>, pub jaw_v: F<L>, pub hy: [F<L>; 2], pub hy_v: [F<L>; 2], pub air: crate::air::Air<L>, pub lip: V3<L>, pub lip_v: V3<L>, pub act: [F<L>; NM], pub len: [F<L>; NM], pub speed: [F<L>; NM], pub load: [F<L>; NM],
    // strands: force at the start of the step, slope, length at the start, unit pull now
    t0: Vec<F<L>>, tk: Vec<F<L>>, tl: Vec<F<L>>, slen: Vec<F<L>>,
    pub cn: Vec<V3<L>>, pub cg: Vec<F<L>>, cx: Vec<V3<L>>, pub push: Vec<F<L>>, /// 1 while a wet film still joins the surfaces
    pub stuck: Vec<F<L>>, pub lip_stuck: F<L>, /// amount of saliva: 0 dry, 1 usual, 2 flooded; and water in the vocal folds, 0 dry to 1
    pub wet: F<L>, pub moist: F<L>, /// time left of a swallow, s
    pub swallow: F<L>, /// for the honesty check: with `audit` on, each substep adds the unbalanced force on the tongue (x, y) and the sum of the sizes of the outer forces
    pub audit: bool, /// film force that let go in this control step, dyn: the page makes a small smack from it
    pub snap: F<L>, pub resid: [F<L>; 2], pub gross: F<L>, slip: Vec<F<L>>, jg: Vec<F<L>>, pub jpush: Vec<F<L>>, jaw_y: F<L>, jaw_0: F<L>, pub net: V3<L>, pub deep: F<L>, /// greatest depth inside the lower teeth or the floor (with audit)
    pub deep_low: F<L>,
    /// for each trial: muscle strength, height of the lump on the palate (cm), least jaw angle that the bite block permits
    pub strength: F<L>, pub lump: F<L>, pub block: F<L>, pub lip_push: F<L>,
}
#[inline(always)] fn turn<const L: usize>(p: (f32, f32), s: F<L>, c: F<L>) -> (F<L>, F<L>) { let (x, y) = (p.0 - HINGE.0, p.1 - HINGE.1); (c * x + s * y + HINGE.0, c * y - s * x + HINGE.1) }
#[inline(always)] fn sc<const L: usize>(t: F<L>) -> (F<L>, F<L>) { let q = t * t; (t * (-q * (q * -(1.0 / 120.0) + 1.0 / 6.0) + 1.0), -q * (-q * (1.0 / 24.0) + 0.5) + 1.0) }
/// A point in the frame of the jaw.
#[inline(always)] fn back<const L: usize>(p: &V3<L>, s: F<L>, c: F<L>) -> (F<L>, F<L>) { let (x, y) = (p[0] - HINGE.0, p[1] - HINGE.1); (c * x - s * y + HINGE.0, s * x + c * y + HINGE.1) }
const BED: f32 = -1.95; // floor of the mouth under the blade
/// Stretch at which the film pulls hardest, and at which it breaks (cm).
const FILM_X: f32 = 0.01; const FILM_BREAK: f32 = 0.04;
/// Friction coefficient and greatest pull of the film for each contact node (dyn). All values are chosen: a usual wet mouth slides and hardly pulls, a
/// partly dry one rubs and sticks, a quite dry one rubs but has no film left, a flooded one slides and pulls a little.
pub fn wetness<const L: usize>(w: F<L>) -> (F<L>, F<L>) { let dry = (-w + 1.0).max(0.0); let mu = dry * dry * 0.55 + 0.05; let a = (w - 0.35) * (1.0 / 0.35); let peak = (-a * a + 1.0).max(0.0); let flood = (w - 1.0).max(0.0); let thin = (w * 10.0).min(1.0); (mu, (peak * 4.0e4 + flood * 4.0e3 + 3.0e3) * thin) }
fn floors() -> [(usize, u8); NJ] { let mut o = [(0, 0); NJ]; let mut k = 0; for i in NS - 2..NS { for r in 0..NR { if r == 0 { continue; } for z in 0..NZ { o[k] = (id(i, r, z), 0); k += 1; } } } for i in NS - 3..NS { for z in 0..NZ { o[k] = (id(i, 0, z), 1); k += 1; } } o }
impl<const L: usize> Sim<L> {
    pub fn new(b: &Body) -> Self {
        let z3 = [F::O; 3]; let mut s = Sim { x: vec![z3; NN], v: vec![z3; NN], x0: vec![z3; NN], y: vec![z3; NN], f: vec![[z3; 3]; NE], fdamp: vec![[z3; 3]; NE], hg: vec![[z3; 4]; NE], mu: vec![F::of(MU); NE], lam: vec![F::O; NE], jaw: F::of(JAW_REST), jaw_v: F::O, hy: [F::O; 2], hy_v: [F::O; 2], air: crate::air::Air::new(), lip: z3, lip_v: z3, act: [F::O; NM], len: [F::of(1.0); NM], speed: [F::O; NM], load: [F::O; NM],
            t0: vec![F::O; b.strands.len()], tk: vec![F::O; b.strands.len()], tl: vec![F::O; b.strands.len()], slen: vec![F::O; b.strands.len()], cn: vec![z3; NC], cg: vec![F::O; NC], cx: vec![z3; NC], push: vec![F::O; NC], stuck: vec![F::O; NC], lip_stuck: F::O, wet: F::of(1.0), moist: F::of(1.0), swallow: F::O, audit: false, snap: F::O, resid: [F::O; 2], gross: F::O, slip: vec![F::O; NC], jg: vec![F::O; NJ], jpush: vec![F::O; NJ], jaw_y: F::O, jaw_0: F::O, net: z3, deep: F::O, deep_low: F::O, strength: F::of(1.0), lump: F::O, block: F::O, lip_push: F::O };
        for i in 0..NN { for c in 0..3 { s.x[i][c] = F::of(b.rest[i][c]); } } s
    }
    /// Copy trial `j` of another set of trials into trial `k`.
    pub fn put(&mut self, k: usize, o: &Sim<1>) {
        macro_rules! v3 { ($($f:ident),*) => { $( for (a, b) in self.$f.iter_mut().zip(&o.$f) { for c in 0..3 { a[c].0[k] = b[c].0[0]; } } )* } } v3!(x, v);
        for (a, b) in self.lam.iter_mut().zip(&o.lam) { a.0[k] = b.0[0]; } self.jaw.0[k] = o.jaw.0[0]; self.jaw_v.0[k] = o.jaw_v.0[0]; for c in 0..3 { self.lip[c].0[k] = o.lip[c].0[0]; self.lip_v[c].0[k] = o.lip_v[c].0[0]; } for c in 0..2 { self.hy[c].0[k] = o.hy[c].0[0]; self.hy_v[c].0[k] = o.hy_v[c].0[0]; } self.air.put(k, &o.air);
        for m in 0..NM { self.act[m].0[k] = o.act[m].0[0]; self.len[m].0[k] = o.len[m].0[0]; self.speed[m].0[k] = o.speed[m].0[0]; self.load[m].0[k] = o.load[m].0[0]; } self.strength.0[k] = o.strength.0[0]; self.lump.0[k] = o.lump.0[0]; self.block.0[k] = o.block.0[0];
        for (a, b) in self.push.iter_mut().zip(&o.push) { a.0[k] = b.0[0]; } for (a, b) in self.stuck.iter_mut().zip(&o.stuck) { a.0[k] = b.0[0]; } self.lip_stuck.0[k] = o.lip_stuck.0[0]; self.wet.0[k] = o.wet.0[0]; self.moist.0[k] = o.moist.0[0]; self.swallow.0[k] = o.swallow.0[0]; self.deep.0[k] = 0.0; self.lip_push.0[k] = o.lip_push.0[0];
    }
    #[inline(always)] fn end(&self, e: End, s: F<L>, c: F<L>) -> V3<L> { match e { End::Node(i) => self.x[i], End::Fixed(p) => [F::of(p[0]), F::of(p[1]), F::of(p[2])], End::Hyoid(p) => [self.hy[0] + p[0], self.hy[1] + p[1], F::of(p[2])], End::Jaw(p) => { let q = turn((p[0], p[1]), s, c); [q.0, q.1, F::of(p[2])] } } }
    /// Height of the lip opening, cm; below zero the lips press.
    pub fn lip_gap(&self) -> F<L> { self.jaw * 7.3 + self.lip[0] - self.lip[1] + 0.45 }
    /// One control step. `u` is the excitation of each muscle, 0 to 1.
    pub fn step(&mut self, b: &Body, u: &[F<L>; NM]) { for c in 0..3 { self.net[c] = F::O; } self.snap = F::O; for _ in 0..SUB { self.sub(b, u); } self.water(); }
    /// Newton's law for the whole tongue at the end of a substep: mass times acceleration against gravity, drag and the outer forces, each computed again
    /// from the final positions. The forces inside the tongue cancel in pairs.
    fn check(&mut self, b: &Body, film: F<L>, film_k: F<L>, ih2: f32) {
        let abs = |x: F<L>| (x * x).sqrt(); let (s, c) = sc(self.jaw); let mut sum = [F::O; 2]; let mut gross = F::O;
        for i in 0..NN { for a in 0..2 { sum[a] += (self.x[i][a] - self.y[i][a]) * (b.mass[i] * ih2); } }
        let mut add = |f: [F<L>; 2]| { for a in 0..2 { sum[a] -= f[a]; gross += abs(f[a]); } };
        for (n, st) in b.strands.iter().enumerate() { if let End::Node(_) = st.a { continue; } let d = sub(&self.end(st.a, s, c), &self.x[st.b]); let l = (dot(&d, &d) + 1e-6).sqrt(); let p = (self.t0[n] + self.tk[n] * (l - self.tl[n])).max(0.0) / l; add([d[0] * p, d[1] * p]); }
        for &(i, w, k) in &b.floor { let r = b.rest[i]; let a = turn((r[0], r[1]), s * w, c * w + (1.0 - w)); add([(a.0 + self.hy[0] * (1.0 - w) - self.x[i][0]) * k, (a.1 + self.hy[1] * (1.0 - w) - self.x[i][1]) * k]); }
        for (k, &i) in b.touch.iter().enumerate() { let n = self.cn[k]; let g = self.cg[k] + dot(&n, &sub(&self.x[i], &self.cx[k])); let tug = self.stuck[k] * (g * film_k).max(0.0); let p = (-g).max(0.0) * CONTACT - (tug - film).pick(film, tug); let d = sub(&self.x[i], &self.x0[i]); let dn = dot(&d, &n); let q = self.slip[k]; add([n[0] * p - (d[0] - n[0] * dn) * q, n[1] * p - (d[1] - n[1] * dn) * q]); }
        for (k, (i, ty)) in floors().into_iter().enumerate() { let q = back(&self.x[i], s, c); let (n, g) = if ty == 0 { ((-c, s), (q.0 - LOWER_TEETH.0) * self.jg[k]) } else { ((s, c), -q.1 + BED) }; self.deep_low = (g - self.deep_low).pick(g, self.deep_low); let p = g.max(0.0) * CONTACT; add([n.0 * p, n.1 * p]); }
        for a in 0..2 { self.resid[a] += abs(sum[a]); } self.gross += gross;
    }
    /// Saliva flows in slowly; air through the mouth dries it, and air through the glottis dries the folds (less when it came by the nose). A swallow
    /// clears a flooded mouth and spreads what a dry one has. All rates are chosen.
    fn water(&mut self) {
        let abs = |x: F<L>| (x * x).sqrt(); let (m, g) = (abs(self.air.um), abs(self.air.ug)); let on = self.swallow.pick(F::of(1.0), F::O);
        let flow = (-self.wet + 1.6).max(0.0) * 0.005; self.wet = (self.wet + (flow - m * self.wet * 1.4e-5) * DT + on * ((-self.wet + 1.0).min(0.0) * 6.0 + (self.wet - 1.0).pick(F::O, F::of(0.33))) * DT).max(0.0).min(2.0);
        self.moist = (self.moist + ((-self.moist + 1.0) * 0.006 - (m + g * 0.3) * self.moist * 0.6e-5) * DT + on * (-self.moist + 1.0) * (0.4 * DT)).max(0.0).min(1.0); self.swallow = (self.swallow - DT).max(0.0);
    }
    fn sub(&mut self, b: &Body, u: &[F<L>; NM]) {
        let ih = 1.0 / H; let ih2 = ih * ih;
        for m in 0..NM { let d = u[m].max(0.0).min(1.0) - self.act[m]; let r = d.pick(F::of(H / RISE), F::of(H / FALL)); self.act[m] += d * r; }
        // prediction
        for i in 0..NN { self.x0[i] = self.x[i]; for c in 0..3 { let v = self.v[i][c] * (1.0 / (1.0 + DRAG * H)); self.y[i][c] = self.x[i][c] + v * H - if c == 1 { G * H * H } else { 0.0 }; self.x[i][c] += v * H; } }
        let (jaw0, lip0) = (self.jaw, self.lip); self.jaw_0 = jaw0; self.jaw_y = self.jaw + self.jaw_v * H; self.jaw = self.jaw_y; let hy0 = self.hy; let mut hy_y = self.hy; for c in 0..2 { hy_y[c] += self.hy_v[c] * H; self.hy[c] = hy_y[c]; } let mut lip_y = self.lip; for c in 0..3 { lip_y[c] += self.lip_v[c] * H; self.lip[c] = lip_y[c]; }
        // deformation at the start (for damping) and at the prediction
        for (e, h) in b.hex.iter().enumerate() { let mut f0 = [[F::O; 3]; 3]; let mut f1 = f0; let mut g = [[F::O; 3]; 4];
            for k in 0..8 { let (p, q) = (&self.x0[h[k]], &self.x[h[k]]); for r in 0..3 { for c in 0..3 { f0[r][c] += p[r] * b.b[e][k][c]; f1[r][c] += q[r] * b.b[e][k][c]; } for a in 0..4 { g[a][r] += q[r] * b.gam[e][a][k]; } } }
            let i1 = dot(&f0[0], &f0[0]) + dot(&f0[1], &f0[1]) + dot(&f0[2], &f0[2]) - 3.0; self.mu[e] = (i1.max(0.0) * STIFFEN + 1.0).min(8.0) * MU; self.f[e] = f1; self.fdamp[e] = f0; self.hg[e] = g; }
        // muscles
        let (s0, c0) = sc(jaw0); let mut len = [F::O; NM]; let mut vel = [F::O; NM]; let mut ws = [0f32; NM];
        for (i, s) in b.strands.iter().enumerate() {
            let a = match s.a { End::Node(k) => self.x0[k], End::Hyoid(p) => [hy0[0] + p[0], hy0[1] + p[1], F::of(p[2])], e => self.end(e, s0, c0) }; let d = sub(&self.x0[s.b], &a); let l = (dot(&d, &d) + 1e-6).sqrt(); let v = (l - self.slen[i]) * ih; let first = -self.slen[i] + 1e-9; let v = first.pick(F::O, v); self.slen[i] = l; self.tl[i] = l;
            let (t, k) = force(l * (1.0 / s.l0), v * (1.0 / (s.l0 * VMAX))); let p = self.act[s.m] * self.strength * s.peak; self.t0[i] = p * t; self.tk[i] = p * k * (ih / (s.l0 * VMAX)); len[s.m] += l * s.peak; vel[s.m] += v * s.peak; ws[s.m] += s.peak; }
        let mut load = [F::O; NM];
        // strap muscles and geniohyoid on the hyoid bone
        let sl = (self.hy[1] * -STRAP[1] + STRAP_L) * (1.0 / STRAP_L); let sv = (sl - self.len[13]) * ih; self.len[13] = sl; self.speed[13] = sv; let (st, sk) = force(sl, sv * (1.0 / VMAX)); let sp = self.act[13] * self.strength * (PEAK[13] * N); let strap = sp * st; let strap_k = sp * sk * (ih / (STRAP_L * VMAX)); load[13] = strap;
        let genio = self.act[12] * self.strength * (PEAK[12] * N * GENIO);
        for m in TISSUE { self.len[m] = len[m] * (1.0 / (ws[m] * b.l0[m])); self.speed[m] = vel[m] * (1.0 / (ws[m] * b.l0[m])); }
        let gap = self.lip_gap(); let lens = [(self.jaw * ARM[0] + JAW_L[0]) * (1.0 / JAW_L[0]), (-self.jaw * ARM[1] + JAW_L[1]) * (1.0 / JAW_L[1]), (gap * 0.4 - self.lip[2] * 0.6 + LIP_L[0]) * (1.0 / LIP_L[0]), ((self.lip[1] - self.lip[0]) * 0.4 + LIP_L[1]) * (1.0 / LIP_L[1])];
        let mut soft = [F::<L>::O; 2]; let mut tf = [F::O; 4]; let mut kf = [F::O; 4]; let l1 = [JAW_L[0], JAW_L[1], LIP_L[0], LIP_L[1]];
        for k in 0..4 { let m = 8 + k; let v = (lens[k] - self.len[m]) * ih; self.speed[m] = v; self.len[m] = lens[k]; let (t, g) = force(lens[k], v * (1.0 / VMAX)); let p = self.act[m] * self.strength * (PEAK[m] * N); tf[k] = p * t; kf[k] = p * g * (ih / (l1[k] * VMAX)); }
        // contact planes
        for (k, &i) in b.touch.iter().enumerate() { let mut n = [[0f32; L]; 3]; let mut g = [0f32; L]; for t in 0..L { let p = [self.x[i][0].0[t], self.x[i][1].0[t], self.x[i][2].0[t]]; let w = b.wall(p[0], p[1]); let q = p[2] / w[4]; let nz = -2.0 * w[5] * q / w[4]; let l = (w[1] * w[1] + w[2] * w[2] + nz * nz).sqrt(); n[0][t] = w[1] / l; n[1][t] = w[2] / l; n[2][t] = nz / l; g[t] = (w[0] - w[5] * q * q - self.lump.0[t] * lump(w[3])) / l; }
            self.cn[k] = [F(n[0]), F(n[1]), F(n[2])]; self.cg[k] = F(g); self.cx[k] = self.x[i]; }
        let (mu, film) = wetness(self.wet); let film_k = film * (1.0 / FILM_X);
        for k in 0..NC { let v = &self.v[b.touch[k]]; let vn = dot(v, &self.cn[k]); let t = [v[0] - self.cn[k][0] * vn, v[1] - self.cn[k][1] * vn, v[2] - self.cn[k][2] * vn]; self.slip[k] = mu * self.push[k].max(0.0) / ((dot(&t, &t) + 1.0).sqrt() * H); }
        let low = floors(); let (s1, c1) = sc(self.jaw);
        // nodes of the jaw contacts: 0 = lower teeth, push back; 1 = floor of the mouth, push up. The gate opens below the edge of the teeth.
        for (k, &(i, _)) in low.iter().enumerate() { self.jg[k] = ((-back(&self.x[i], s1, c1).1 + LOWER_TEETH.1) * 8.0).max(0.0).min(1.0); }
        let mut at = [None; NN]; for (k, &i) in b.touch.iter().enumerate() { at[i] = Some(k); } let mut lo = [[usize::MAX; 2]; NN]; for (k, &(i, t)) in low.iter().enumerate() { lo[i][t as usize] = k; }
        for sweep in 0..SWEEPS {
            let (s, c) = sc(self.jaw); 
            for q in 0..NN { let i = if sweep % 2 == 0 { q } else { NN - 1 - q }; let m = b.mass[i] * ih2; let mut f = [F::O; 3]; let mut h = [F::of(m), F::of(m), F::of(m), F::O, F::O, F::O]; // xx yy zz xy xz yz
                let x = self.x[i]; for c in 0..3 { f[c] = (self.y[i][c] - x[c]) * m; }
                for &(e, k) in &b.node_hex[i] { let fm = &self.f[e]; let fd = &self.fdamp[e]; let g = &b.b[e][k]; let v = b.vol[e]; let damp = VISC * ih; let mu0 = self.mu[e]; let mu = mu0 * v;
                    let cr = |a: &V3<L>, b: &V3<L>| [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
                    let co = [cr(&fm[1], &fm[2]), cr(&fm[2], &fm[0]), cr(&fm[0], &fm[1])]; let j = dot(&fm[0], &co[0]); let p = (self.lam[e] + (j - 1.0) * BULK - mu0) * v; let gg = g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
                    let mut q3 = [F::O; 3]; for r in 0..3 { let fb = fm[r][0] * g[0] + fm[r][1] * g[1] + fm[r][2] * g[2]; let fb0 = fd[r][0] * g[0] + fd[r][1] * g[1] + fd[r][2] * g[2]; q3[r] = co[r][0] * g[0] + co[r][1] * g[1] + co[r][2] * g[2]; f[r] -= fb * (mu * (1.0 + damp)) - fb0 * mu * damp + p * q3[r]; }
                    let hw = mu * (8.0 * HOURGLASS); let mut gs = 0.0; for a in 0..4 { let y = b.gam[e][a][k]; gs += y * y; for r in 0..3 { f[r] -= self.hg[e][a][r] * hw * y; } }
                    let kv = BULK * v; let d = mu * ((1.0 + damp) * gg) + hw * gs; h[0] += q3[0] * q3[0] * kv + d; h[1] += q3[1] * q3[1] * kv + d; h[2] += q3[2] * q3[2] * kv + d; h[3] += q3[0] * q3[1] * kv; h[4] += q3[0] * q3[2] * kv; h[5] += q3[1] * q3[2] * kv; }
                for &(n, side) in &b.node_strand[i] { let st = &b.strands[n]; let o = if side == 1 { self.end(st.a, s, c) } else { self.x[st.b] }; let d = sub(&o, &x); pull(&d, self.t0[n], self.tk[n], self.tl[n], &mut f, &mut h); }
                if b.held[i] != usize::MAX { let (_, w, k) = b.floor[b.held[i]]; let r = b.rest[i]; let a = turn((r[0], r[1]), s * w, c * w + (1.0 - w)); for (cc, t) in [(0, a.0 + self.hy[0] * (1.0 - w)), (1, a.1 + self.hy[1] * (1.0 - w)), (2, F::of(r[2]))] { f[cc] += (t - x[cc]) * k; h[cc] += F::of(k); } }
                // the film pulls, up to its limit, while the surfaces still meet; friction along the surface, from the push and the slip of the substep before
                if let Some(k) = at[i] { let n = self.cn[k]; let g = self.cg[k] + dot(&n, &sub(&x, &self.cx[k])); let tug = self.stuck[k] * (g * film_k).max(0.0); let over = tug - film; let tug = over.pick(film, tug); let k2 = g.pick(over.pick(F::O, self.stuck[k] * film_k), F::O);
                    for c in 0..3 { f[c] -= n[c] * tug; h[c] += n[c] * n[c] * k2; } h[3] += n[0] * n[1] * k2; h[4] += n[0] * n[2] * k2; h[5] += n[1] * n[2] * k2;
                    let d = sub(&x, &self.x0[i]); let dn = dot(&d, &n); let q = self.slip[k]; for c in 0..3 { f[c] -= (d[c] - n[c] * dn) * q; h[c] += (-n[c] * n[c] + 1.0) * q; } h[3] -= n[0] * n[1] * q; h[4] -= n[0] * n[2] * q; h[5] -= n[1] * n[2] * q; }
                let mid = i % NZ == 0;
                let solve = |f: &V3<L>, h: &[F<L>; 6]| if mid { let det = (h[0] * h[1] - h[3] * h[3]).inv(); [(f[0] * h[1] - f[1] * h[3]) * det, (f[1] * h[0] - f[0] * h[3]) * det, F::O] }
                    else { let (a, bb, cc) = (h[1] * h[2] - h[5] * h[5], h[4] * h[5] - h[3] * h[2], h[3] * h[5] - h[1] * h[4]); let det = (h[0] * a + h[3] * bb + h[4] * cc).inv(); [(a * f[0] + bb * f[1] + cc * f[2]) * det, (bb * f[0] + (h[0] * h[2] - h[4] * h[4]) * f[1] + (h[3] * h[4] - h[0] * h[5]) * f[2]) * det, (cc * f[0] + (h[3] * h[4] - h[0] * h[5]) * f[1] + (h[0] * h[1] - h[3] * h[3]) * f[2]) * det] };
                let mut dx = solve(&f, &h);
                // Contacts: the free step shows which walls it would cross; these walls push in a second solve. With the wall chosen from the place before the
                // step, the tip jumped 2 mm into the lower teeth at each second pass, and practice used it.
                let mut walls = [([F::<L>::O; 3], F::<L>::O, F::<L>::O); 3]; let mut nw = 0; let mut name = [(0usize, 0usize); 3];
                if let Some(k) = at[i] { let n = self.cn[k]; walls[nw] = (n, -(self.cg[k] + dot(&n, &sub(&x, &self.cx[k]))), F::of(CONTACT)); name[nw] = (0, k); nw += 1; }
                for ty in 0..2 { if lo[i][ty] == usize::MAX { continue; } let k = lo[i][ty]; let q = back(&x, s, c); walls[nw] = if ty == 0 { ([-c, s, F::O], q.0 - LOWER_TEETH.0, self.jg[k] * CONTACT) } else { ([s, c, F::O], -q.1 + BED, F::of(CONTACT)) }; name[nw] = (1, k); nw += 1; }
                if nw > 0 { for (n, g, k) in walls[..nw].iter_mut() { let on = *g - dot(n, &dx); *k = on.pick(*k, F::O); let p = *g * *k; for c in 0..3 { f[c] += n[c] * p; h[c] += n[c] * n[c] * *k; } h[3] += n[0] * n[1] * *k; h[4] += n[0] * n[2] * *k; h[5] += n[1] * n[2] * *k; }
                    dx = solve(&f, &h); for q in 0..nw { let (n, g, k) = &walls[q]; let p = ((*g - dot(n, &dx)) * *k).max(0.0); if name[q].0 == 0 { self.push[name[q].1] = p; } else { self.jpush[name[q].1] = p; } } }
                for c in 0..3 { self.x[i][c] += dx[c]; }
                for &(e, k) in &b.node_hex[i] { let g = &b.b[e][k]; for r in 0..3 { for c in 0..3 { self.f[e][r][c] += dx[r] * g[c]; } for a in 0..4 { self.hg[e][a][r] += dx[r] * b.gam[e][a][k]; } } }
            }
            if sweep == SWEEPS - 1 { for e in 0..NE { let fm = &self.f[e]; let j = fm[0][0] * (fm[1][1] * fm[2][2] - fm[1][2] * fm[2][1]) - fm[0][1] * (fm[1][0] * fm[2][2] - fm[1][2] * fm[2][0]) + fm[0][2] * (fm[1][0] * fm[2][1] - fm[1][1] * fm[2][0]); self.lam[e] = (self.lam[e] + (j - 1.0) * (BULK * DUAL)).max(-2e6).min(2e6); } }
            // jaw: both halves of the tongue act on it
            let (s, c) = sc(self.jaw); let lever = |p: (F<L>, F<L>)| (p.1 - HINGE.1, -(p.0 - HINGE.0)); // d(point)/d(angle)
            let mut t = (self.jaw_y - self.jaw) * (JAW_I * ih2) + c * JAW_MGR - (self.jaw - JAW_REST) * JAW_K - (self.jaw - jaw0) * (JAW_C * ih); let mut k = F::of(JAW_I * ih2 + JAW_K + JAW_C * ih);
            for &(i, w, kk) in &b.floor { if w == 0.0 { continue; } let r = b.rest[i]; let mut a = turn((r[0], r[1]), s * w, c * w + (1.0 - w)); a.0 += self.hy[0] * (1.0 - w); a.1 += self.hy[1] * (1.0 - w); let q = turn((r[0], r[1]), s, c); let d = lever(q); let (dx, dy) = (d.0 * w, d.1 * w); t += ((self.x[i][0] - a.0) * dx + (self.x[i][1] - a.1) * dy) * (2.0 * kk); k += (dx * dx + dy * dy) * (2.0 * kk); }
            for (n, st) in b.strands.iter().enumerate() { if let End::Jaw(_) = st.a { let a = self.end(st.a, s, c); let d = sub(&self.x[st.b], &a); let l = (dot(&d, &d) + 1e-6).sqrt(); let p = (self.t0[n] + self.tk[n] * (l - self.tl[n])).max(0.0) / l; let v = lever((a[0], a[1])); let r = d[0] * v.0 + d[1] * v.1; t += p * r * 2.0; k += p * (v.0 * v.0 + v.1 * v.1) * 2.0 + self.tk[n] * r * r / (l * l) * 2.0; } }
            for (n, &(i, ty)) in low.iter().enumerate() { let v = lever((self.x[i][0], self.x[i][1])); let r = if ty == 0 { c * v.0 - s * v.1 } else { -(s * v.0 + c * v.1) }; t += self.jpush[n] * r * 2.0; k += (self.jpush[n].pick(F::of(CONTACT), F::O)) * r * r * 2.0; }
            let dj = self.jaw - jaw0; let fc = (tf[0] + kf[0] * dj * ARM[0]).max(0.0); let fo = (tf[1] - kf[1] * dj * ARM[1]).max(0.0); t += fo * ARM[1] - fc * ARM[0]; k += kf[0] * (ARM[0] * ARM[0]) + kf[1] * (ARM[1] * ARM[1]);
            let least = self.block; let over = least - self.jaw; t += over.max(0.0) * STOP; k += over.pick(F::of(STOP), F::O); let over = self.jaw - 0.4; t -= over.max(0.0) * STOP; k += over.pick(F::of(STOP), F::O);
            // geniohyoid pulls the jaw to the hyoid and the hyoid to the jaw
            let ga = turn(GENIAL, s, c); let gd = (ga.0 - self.hy[0] - HYOID.0, ga.1 - self.hy[1] - HYOID.1); let gl = (gd.0 * gd.0 + gd.1 * gd.1 + 1e-4).sqrt(); let gp = genio / gl; { let v = lever(ga); t -= gp * (gd.0 * v.0 + gd.1 * v.1); k += gp * (v.0 * v.0 + v.1 * v.1); }
            self.jaw += t / k;
            // hyoid bone with the larynx
            let mut hf = [gp * gd.0 + (hy_y[0] - self.hy[0]) * (HYOID_M * ih2) - self.hy[0] * HYOID_K - (self.hy[0] - hy0[0]) * (HYOID_C * ih), gp * gd.1 + (hy_y[1] - self.hy[1]) * (HYOID_M * ih2) - self.hy[1] * HYOID_K - (self.hy[1] - hy0[1]) * (HYOID_C * ih + 0.0) - (strap + strap_k * (self.hy[1] - hy0[1])).max(0.0)]; let base = F::of(HYOID_M * ih2 + HYOID_K + HYOID_C * ih) + gp; let mut hk = [base, base + strap_k];
            for &(i, w, kk) in &b.floor { if w >= 1.0 { continue; } let r = b.rest[i]; let a = turn((r[0], r[1]), s * w, c * w + (1.0 - w)); let q = 1.0 - w; hf[0] += (self.x[i][0] - a.0 - self.hy[0] * q) * (2.0 * kk * q); hf[1] += (self.x[i][1] - a.1 - self.hy[1] * q) * (2.0 * kk * q); for c in 0..2 { hk[c] += F::of(2.0 * kk * q * q); } }
            for (n, st) in b.strands.iter().enumerate() { if let End::Hyoid(_) = st.a { let a = self.end(st.a, s, c); let d = sub(&self.x[st.b], &a); let l = (dot(&d, &d) + 1e-6).sqrt(); let p = (self.t0[n] + self.tk[n] * (l - self.tl[n])).max(0.0) / l; for c in 0..2 { hf[c] += d[c] * p * 2.0; hk[c] += (p + self.tk[n]) * 2.0; } } }
            for c in 0..2 { self.hy[c] += hf[c] / hk[c]; }
            // Lips: a free step, then the one push (or pull of the film) between the two lips that is correct at the end of the step, solved exactly.
            let close = tf[2]; let open = tf[3]; let far = (self.lip[2] - 1.0).max(0.0) + (self.lip[2] + 0.2).min(0.0); let vis = kf[2] * 0.2 + kf[3] * 0.2;
            let ff = [open * 0.5 - close * 0.5, close * 0.5 - open * 0.5, close * 0.4 - open * 0.15 - far * 4e5]; let kk = [F::O, F::O, (far * far * 1e9).min(4e5 + CONTACT)]; let mut give = F::O;
            for c in 0..3 { let q = self.lip[c]; let f = (lip_y[c] - q) * (LIP_M[c] * ih2) - q * LIP_K[c] - (q - lip0[c]) * (vis + LIP_C[c] * ih) + ff[c]; let k = vis + kk[c] + (LIP_M[c] * ih2 + LIP_K[c] + LIP_C[c] * ih); self.lip[c] += f / k; if c < 2 { give += F::of(1.0) / k; soft[c] = F::of(1.0) / k; } }
            let g = self.lip_gap(); let lf = film * 3.0; let press = (-g).max(0.0) / (give + 1.0 / CONTACT); let tug = self.lip_stuck * g.max(0.0) / (give + F::of(1.0) / (film_k * 3.0 + 1e-3)); let tug = (tug - lf).pick(lf, tug); self.lip_push = press - tug;
            self.lip[0] += self.lip_push * soft[0]; self.lip[1] -= self.lip_push * soft[1];
            if sweep == SWEEPS - 1 { load[8] = fc; load[9] = fo; load[10] = close; load[11] = open; }
        }
        if self.audit { self.check(b, film, film_k, ih2); }
        for i in 0..NN { for c in 0..3 { let v = (self.x[i][c] - self.x0[i][c]) * ih; self.net[c] += (v - self.v[i][c]) * (b.mass[i] / DT); self.v[i][c] = v; } }
        self.jaw_v = (self.jaw - jaw0) * ih; for c in 0..2 { self.hy_v[c] = (self.hy[c] - hy0[c]) * ih; } self.air.step(&self.act, self.strength); self.air.muscles(&mut self.len, &mut self.speed); for m in 14..NM { load[m] = self.act[m] * self.strength * N; } for c in 0..3 { self.lip_v[c] = (self.lip[c] - lip0[c]) * ih; }
        for (n, st) in b.strands.iter().enumerate() { let (s, c) = (s1, c1); let d = sub(&self.x[st.b], &self.end(st.a, s, c)); let l = (dot(&d, &d) + 1e-6).sqrt(); load[st.m] += (self.t0[n] + self.tk[n] * (l - self.tl[n])).max(0.0) * 2.0; }
        for m in 0..NM { self.load[m] = load[m] * (1.0 / (PEAK[m] * N * CHAIN[m])); }
        for k in 0..b.touch.len() { let g = self.cg[k] + dot(&self.cn[k], &sub(&self.x[b.touch[k]], &self.cx[k])); self.deep = (self.deep - g).pick(g, self.deep); let far = g - FILM_BREAK; let held = far.pick(F::O, self.stuck[k]); self.snap += (self.stuck[k] - held) * film; self.stuck[k] = (-g).pick(F::of(1.0), held); }
        let g = self.lip_gap(); let held = (g - FILM_BREAK).pick(F::O, self.lip_stuck); self.snap += (self.lip_stuck - held) * film * 3.0; self.lip_stuck = (-g).pick(F::of(1.0), held);
    }
    pub fn finite(&self, k: usize) -> bool { self.jaw.0[k].is_finite() && self.x.iter().all(|p| p.iter().all(|c| c.0[k].abs() < 30.0)) }
    /// True volume of the tongue (both halves), cm3, from six tetrahedra for each cell; and the least volume ratio of a cell.
    pub fn volume(&self, b: &Body, k: usize) -> (f32, f32) { let mut t = 0.0; let mut w = 9f32; for (e, h) in b.hex.iter().enumerate() { let p = |i: usize| [self.x[h[i]][0].0[k], self.x[h[i]][1].0[k], self.x[h[i]][2].0[k]]; let mut v = 0.0; for q in [[0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6], [0, 5, 1, 6]] { let o = p(q[0]); let d = |i: usize| { let a = p(q[i]); [a[0] - o[0], a[1] - o[1], a[2] - o[2]] }; let c = cross(d(2), d(3)); let a = d(1); v += (a[0] * c[0] + a[1] * c[1] + a[2] * c[2]) / 6.0; } let _ = e; t += v.abs(); let fm = &self.f[e]; let g = |r: usize, c: usize| fm[r][c].0[k]; w = w.min(g(0, 0) * (g(1, 1) * g(2, 2) - g(1, 2) * g(2, 1)) - g(0, 1) * (g(1, 0) * g(2, 2) - g(1, 2) * g(2, 0)) + g(0, 2) * (g(1, 0) * g(2, 1) - g(1, 1) * g(2, 0))); } (2.0 * t, w) }
}
/// Strands in series carry the same force; the load of a muscle is the mean along its chain.
const CHAIN: [f32; NM] = [1.0, 1.0, 1.0, 1.0, (NS - 5) as f32, (NS - 6) as f32, (NZ - 1) as f32, (NR - 1) as f32, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0];
/// Force of a fully active muscle at rest, as a share of its peak, for length l; and the slope with speed for speed v (stretch above 0).
#[inline(always)] fn force<const L: usize>(l: F<L>, v: F<L>) -> (F<L>, F<L>) {
    let e = (l - 1.0) * (1.0 / 0.55); let fl = (-e * e + 1.0).max(0.0); let v = v.max(-0.98).min(3.0);
    // Hill: (1 + v) / (1 - 4v) in shortening, 1 + v / (2 (v + 0.15)) in stretch, both written as 1 + k v. The force then uses the speed at the
    // end of the step. The tangent at the start of the step made strands flicker between pull and slack.
    let ks = F::of(5.0) / (-v * 4.0 + 1.0); let kl = F::of(0.5) / (v.max(0.0) + 0.1);
    (fl, fl * v.pick(kl, ks))
}
#[inline(always)] fn pull<const L: usize>(d: &V3<L>, t0: F<L>, tk: F<L>, tl: F<L>, f: &mut V3<L>, h: &mut [F<L>; 6]) {
    let l2 = dot(d, d) + 1e-6; let l = l2.sqrt(); let t = (t0 + tk * (l - tl)).max(0.0); let p = t / l; let on = t.pick(tk, F::O); let q = (on - p) / l2;
    for c in 0..3 { f[c] += d[c] * p; h[c] += d[c] * d[c] * q + p; } h[3] += d[0] * d[1] * q; h[4] += d[0] * d[2] * q; h[5] += d[1] * d[2] * q;
}

/// The airway of one trial.
#[derive(Clone, Debug)]
pub struct Tube { /// 44 equal sections from the glottis to the lips, cm2
    pub a: [f32; crate::sound::NA], pub cm: f32,
    /// area at each line across the tract, then the teeth and the lips
    pub at: Vec<f32>, /// midline height at each line
    pub gap: Vec<f32>, /// least area at the lips, in the front of the palate and at the back of it; and where the last two are (length along the wall)
    pub shut: [f32; 3], pub place: [f32; 2],
}
/// Limits between the front (ridge) and the back (velar) places, as length along the wall. /g/ from the middle of the soft palate to the back of
/// the hard palate; /d/ from the front third of the hard palate to the teeth.
pub const BACK: (f32, f32) = (9.0, 12.2);
pub const FRONT: (f32, f32) = (13.4, 15.9);
impl<const L: usize> Sim<L> {
    pub fn tube(&self, b: &Body, k: usize) -> Tube {
        const M: usize = 2 * (NS - 1) + 1; let mut line = [[(0f32, 0f32); M + 5]; NZ]; let mut zz = [[0f32; M + 5]; NZ];
        let (s, c) = (libm::sinf(self.jaw.0[k]), libm::cosf(self.jaw.0[k])); let spin = |p: (f32, f32)| { let (x, y) = (p.0 - HINGE.0, p.1 - HINGE.1); (c * x + s * y + HINGE.0, c * y - s * x + HINGE.1) }; let edge = spin(LOWER_TEETH);
        for z in 0..NZ { let g = |i: isize, c: usize| self.x[id(i.clamp(0, NS as isize - 1) as usize, NR - 1, z)][c].0[k];
            let first = (g(0, 0) + 0.3, -9.5); line[z][0] = first; zz[z][0] = g(0, 2);
            for q in 0..M { let i = (q / 2) as isize; let f = |c: usize| if q % 2 == 0 { g(i, c) } else { (9.0 * (g(i, c) + g(i + 1, c)) - g(i - 1, c) - g(i + 2, c)) / 16.0 }; line[z][q + 1] = (f(0), f(1)); zz[z][q + 1] = f(2); }
            let t = line[z][M]; let d = (edge.0 - t.0).max(0.0); let mid = 0.5 * (t.0 + edge.0.max(t.0 + 0.1)); line[z][M + 1] = (mid, t.1.min(edge.1) - 1.2 * (d / 1.5).min(1.0)); line[z][M + 2] = (edge.0.max(t.0 + 0.2), edge.1); line[z][M + 3] = (9.5, edge.1); line[z][M + 4] = (9.6, edge.1); for q in 1..5 { zz[z][M + q] = zz[z][M]; } }
        let lump = self.lump.0[k]; let mut at = vec![]; let mut gaps = vec![]; let mut mid = vec![]; let mut from = [0usize; NZ];
        for r in &b.rays { let mut d = [0f32; NZ]; let mut z = [0f32; NZ];
            for j in 0..NZ { let l = &line[j]; let side = |q: usize| r.d.0 * (l[q].1 - r.p.1) - r.d.1 * (l[q].0 - r.p.0); let mut q = from[j].saturating_sub(3); let mut a = side(q); let mut found = None;
                while q + 1 < M + 5 { let e = side(q + 1); if a * e <= 0.0 && a != e { let t = a / (a - e); let p = (l[q].0 + t * (l[q + 1].0 - l[q].0), l[q].1 + t * (l[q + 1].1 - l[q].1)); let dd = (p.0 - r.p.0) * r.d.0 + (p.1 - r.p.1) * r.d.1; if dd > -0.8 && dd < 7.0 { found = Some((dd, zz[j][q] + t * (zz[j][q + 1] - zz[j][q]), q)); break; } } a = e; q += 1; }
                match found { Some((dd, w, q)) => { d[j] = dd; z[j] = w; from[j] = q; } None => { d[j] = gaps.last().copied().unwrap_or(1.4); z[j] = r.w * j as f32 / 2.0; } } }
            z[1] = z[1].max(0.1); z[2] = z[2].max(z[1] + 0.1); let mut area = 0.0; const Q: usize = 8;
            for q in 0..Q { let w = r.w * (q as f32 + 0.5) / Q as f32; let e = w.min(z[2]); let h = d[0] * (e - z[1]) * (e - z[2]) / (z[1] * z[2]) + d[1] * e * (e - z[2]) / (z[1] * (z[1] - z[2])) + d[2] * e * (e - z[1]) / (z[2] * (z[2] - z[1])); area += (h - r.drop * (w / r.w) * (w / r.w) - lump * r.lump).max(0.0); }
            let g = (d[0] - lump * r.lump).max(0.0); at.push(2.0 * area * r.w / Q as f32); gaps.push(g); let h = lump * r.lump + 0.5 * g; mid.push((r.p.0 + r.d.0 * h, r.p.1 + r.d.1 * h)); }
        let zone = |lo: f32, hi: f32| { let mut m = (9f32, 0f32); for (r, a) in b.rays.iter().zip(&at) { if r.u >= lo && r.u <= hi && *a < m.0 { m = (*a, r.u); } } m }; let (front, back) = (zone(FRONT.0, FRONT.1), zone(BACK.0, BACK.1));
        // teeth and lips
        let bite = (self.jaw.0[k].max(0.0) * 7.3 + 0.3).min(3.0); let teeth = 2.4 * bite; let h = self.lip_gap().0[k]; let p = self.lip[2].0[k]; let wide = (3.4 - 2.1 * p.max(0.0)).max(0.7); let lips = 0.785 * h.max(0.0) * wide; at.push(teeth); at.push(lips); gaps.push(bite); gaps.push(h.max(0.0));
        // glottis to lips: a fixed larynx tube, then the lines, then 0.4 cm of teeth, then the lips
        let mut run = vec![(0.0, 0.25), (2.6 - 0.8 * self.hy[1].0[k], 0.36)]; let mut s = 3.5 - 0.8 * self.hy[1].0[k]; for (i, a) in at[..b.rays.len()].iter().enumerate() { if i > 0 { let (p, q) = (mid[i - 1], mid[i]); s += ((q.0 - p.0).powi(2) + (q.1 - p.1).powi(2)).sqrt(); } run.push((s, *a)); }
        run.push((s + 0.3, teeth)); run.push((s + 0.5, lips)); let cm = s + 0.5 + (0.9 + 0.8 * p).max(0.4); run.push((cm, lips));
        let mut a = [0f32; crate::sound::NA]; let mut j = 0; const K: usize = 4; let dx = cm / crate::sound::NA as f32;
        for (i, a) in a.iter_mut().enumerate() { let mut r = 0.0; for q in 0..K { let x = (i as f32 + (q as f32 + 0.5) / K as f32) * dx; while j + 2 < run.len() && run[j + 1].0 < x { j += 1; } let (u, v) = (run[j], run[j + 1]); let t = ((x - u.0) / (v.0 - u.0).max(1e-3)).clamp(0.0, 1.0); r += 1.0 / (u.1 + t * (v.1 - u.1)).max(0.004); } *a = K as f32 / r; }
        Tube { a, cm, at, gap: gaps, shut: [lips, front.0, back.0], place: [front.1, back.1] }
    }
}
