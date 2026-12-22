//! Tube areas -> formants. A port of geckopeach/src/transfer.js `responseAt` and `formantsCPU` (oral tube, velum closed, lateral
//! port closed) at geckopeach commit 6d503066ad7aafff3a89cdafe448067751a56ef4, for the constants of tract-core.js `ACOUSTIC` at that
//! commit. `tools/check-sound.mjs` compares the two on random tubes.
use crate::lanes::F;
/// Tube sections. The section length changes with the tract length, so the same wave model has a rate of its own (`rate`).
pub const NA: usize = 44;
const C: f32 = 35000.0;
/// The audio rate at which one section is one wave step.
pub fn rate(cm: f32) -> f32 { C / (2.0 * cm / NA as f32) }
const PI: f32 = std::f32::consts::PI;
#[inline(always)] fn sincos<const K: usize>(x: [f32; K]) -> (F<K>, F<K>) { let mut s = F::O; let mut c = F::O; for i in 0..K { s.0[i] = libm::sinf(x[i]); c.0[i] = libm::cosf(x[i]); } (s, c) }
/// |H(f)| at K frequencies.
pub fn response<const K: usize>(a: &[f32; NA], f: [f32; K], fs: f32) -> F<K> {
    let n = NA; let dx = C / (2.0 * fs);
    let mut th = [0f32; K]; let mut t2 = th; for i in 0..K { th[i] = PI * f[i] / fs; t2[i] = 2.0 * th[i]; }
    let (zi, zr) = sincos(th); let (wi, wr) = sincos(t2); // z and, with 1/w = cos - j sin, the parts of w = z^2
    let gi: [f32; NA] = std::array::from_fn(|i| 0.999 * libm::expf(-0.003 * dx / (a[i].max(0.0) / PI).sqrt().max(0.05)));
    // lip radiation
    let l = 8.0 * a[n - 1].max(1e-4).sqrt() / (3.0 * libm::powf(PI, 1.5) * C); let r = 128.0 / (9.0 * PI * PI); let k = 2.0 * fs * l; let d0 = k * (r + 1.0) + r;
    let (b0, b1, a1) = ((k * (r - 1.0) - r) / d0, (-k * (r - 1.0) - r) / d0, (-k * (r + 1.0) + r) / d0);
    let div = |nr: F<K>, ni: F<K>, dr: F<K>, di: F<K>| { let d = dr * dr + di * di; ((nr * dr + ni * di) / d, (ni * dr - nr * di) / d) };
    let (rlr, rli) = div(wr * b1 + b0, -wi * b1, wr * a1 + 1.0, -wi * a1);
    // piriform side branch (0.6 cm^2)
    let sp = 2usize.max((n as f32 * 0.14).round() as usize); let m2 = 2 * 1usize.max((n as f32 * 0.13).round() as usize);
    let mut tm = th; for x in tm.iter_mut() { *x *= m2 as f32; } let (ms, mc) = sincos(tm); let mag = libm::powf(0.999, m2 as f32); let (gr0, gi0) = (mc * mag, -ms * mag);
    // yielding walls
    let c = fs * 1.5 / 1000.0; let (w0, w1, v1) = (c / (1.0 + c), -c / (1.0 + c), (1.0 - c) / (1.0 + c));
    let (qr, qi) = div(wr * w1 + w0, -wi * w1, wr * v1 + 1.0, -wi * v1); let (wgr, wgi) = (qr * wr + qi * wi, qi * wr - qr * wi);
    let v = (n as f32 * 0.4).round() as usize;
    let side = |gr: F<K>, gi: F<K>| { let er = gr + 1.0; let ee = er * er + gi * gi; ((gr * er + gi * gi) / ee, (gi * er - gr * gi) / ee) };
    let (s0r, s0i) = side(gr0, gi0); let (swr, swi) = side(wgr, wgi);
    let mut rr = F::of(1.0); let mut ri = F::O; let g = gi[n - 1]; let mut lr = (zr * rlr + zi * rli) * g; let mut li = (zr * rli - zi * rlr) * g;
    for i in (1..n).rev() {
        let (p, b) = (a[i - 1], a[i]); let zrr = (zr * rr - zi * ri) / gi[i]; let zri = (zr * ri + zi * rr) / gi[i];
        let wall = i % 3 == 0 && i != v && i != sp; let (pr, pi, tr, ti);
        if i == sp || wall {
            let (sa, qr, qi) = if wall { let m = ((p + b) / 2.0).max(1.0); (0.7 * 1.14e-3 * C * 2.0 * (PI * m).sqrt() * 3.0 * dx / 1000.0, swr, swi) } else { (0.6, s0r, s0i) };
            let jr = zrr + lr; let ji = zri + li; let sr = jr * qr - ji * qi; let si = jr * qi + ji * qr; let h = (p + b + sa) / 2.0;
            pr = (jr * h - lr * b - sr * sa) / p; pi = (ji * h - li * b - si * sa) / p; tr = jr - pr; ti = ji - pi;
        } else {
            let k = (p - b) / (p + b); pr = (zrr + lr * k) / (1.0 + k); pi = (zri + li * k) / (1.0 + k); tr = pr * k + lr * (1.0 - k); ti = pi * k + li * (1.0 - k);
        }
        let gp = gi[i - 1]; lr = (zr * tr + zi * ti) * gp; li = (zr * ti - zi * tr) * gp; rr = pr; ri = pi;
    }
    let sr = (zr * rr - zi * ri) / gi[0] - lr * 0.9; let si = (zr * ri + zi * rr) / gi[0] - li * 0.9; let or = -rlr + 1.0;
    ((or * or + rli * rli) / (sr * sr + si * si)).sqrt() * a[n - 1]
}
/// The first three peaks of |H|: a coarse sweep, then a fine look at each peak. Areas are kept at 0.004 cm^2 or more.
pub fn formants(areas: &[f32; NA], cm: f32) -> [f32; 3] {
    let mut a = *areas; for x in a.iter_mut() { *x = x.max(0.004); } let fs = rate(cm);
    const S: f32 = 30.0; const B: usize = 8; let mut m = [0f32; 16 * B];
    for b in 0..B { let r = response::<16>(&a, std::array::from_fn(|i| 100.0 + S * (b * 16 + i) as f32), fs); m[b * 16..b * 16 + 16].copy_from_slice(&r.0); }
    let mut out = [3900.0; 3]; let mut k = 0;
    for i in 1..m.len() - 1 { if m[i] > m[i - 1] && m[i] >= m[i + 1] {
        let f0 = 100.0 + S * i as f32; let r = response::<8>(&a, std::array::from_fn(|j| f0 + 10.0 * (j as f32 - 3.5)), fs).0; let mut b = 1; for j in 1..7 { if r[j] > r[b] { b = j; } }
        let (x, y, z) = (libm::logf(r[b - 1]), libm::logf(r[b]), libm::logf(r[b + 1])); let d = x - 2.0 * y + z; let o = if d < 0.0 { (0.5 * (x - z) / d).clamp(-1.0, 1.0) } else { 0.0 };
        out[k] = f0 + 10.0 * (b as f32 - 3.5 + o); k += 1; if k == 3 { break; } } }
    out
}
