// Blackbird (Turdus merula) phrases: low fluting whistles, then a quiet, fast, high twitter.
// A seed gives one bird with a repertoire of motifs; each singing of a motif differs slightly.
import { rng } from './syrinx.js';

export const PITCH_SETS = {
  bird: null,
  pentatonic: [0, 2, 4, 7, 9],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  harmonic: [0, 2.04, 3.86, 5.51, 7.02, 8.41, 9.69, 10.88], // partials 8 to 15
};
const ROOT = 1567.98; // G6

export function snap(f, set) {
  if (!set) return f;
  const st = 12 * Math.log2(f / ROOT), oct = Math.floor(st / 12);
  let best = 0, gap = Infinity;
  for (let o = oct - 1; o <= oct + 1; o++) for (const s of set) { const v = o * 12 + s; if (Math.abs(v - st) < gap) { gap = Math.abs(v - st); best = v; } }
  return ROOT * 2 ** (best / 12);
}

export function makeBird(seed) {
  const r = rng(seed * 7919 + 13), between = (a, b) => a + (b - a) * r(), pick = (a) => a[r() * a.length | 0];
  const base = between(1750, 2050);
  const motifs = Array.from({ length: 10 }, () => {
    const notes = [], count = 3 + (r() * 4 | 0);
    let f = base * between(0.9, 1.35), t = 0;
    for (let i = 0; i < count; i++) {
      const kind = pick(['flat', 'arch', 'down', 'up', 'step', 'warble', 'warble']);
      const d = kind === 'flat' ? between(0.09, 0.24) : kind === 'step' ? between(0.16, 0.34) : kind === 'warble' ? between(0.2, 0.38) : between(0.08, 0.2);
      const to = Math.min(2900, Math.max(1450, f * 2 ** (between(-6, 6) / 12)));
      notes.push({ kind, t, d, f, to, a: between(0.65, 1), rich: between(0.25, 0.55), rate: between(27, 57), depth: between(0.04, 0.16) });
      t += d + (r() < 0.3 ? between(0.008, 0.02) : between(0.03, 0.11));
      f = Math.min(2800, Math.max(1500, (r() < 0.35 ? f : to) * 2 ** (between(-5, 5) / 12)));
    }
    const twitter = [], n = r() < 0.15 ? 0 : 4 + (r() * 9 | 0);
    let tf = between(4200, 6500); t += between(0, 0.05);
    for (let i = 0; i < n; i++) {
      const d = between(0.018, 0.065);
      if (i && r() < 0.35) twitter.push({ ...twitter[i - 1], t });       // repeats in pairs
      else twitter.push({ t, d, f: tf, mid: tf * between(0.85, 1.3), to: tf * between(0.6, 1.15), a: between(0.12, 0.34), rough: r() < 0.45 ? between(0.1, 0.5) : 0.02, ratio: r() < 0.4 ? between(0.55, 0.85) : 0 });
      t += twitter[i].d + between(0.006, 0.035);
      tf = Math.min(8200, Math.max(3200, tf * between(0.72, 1.35)));
    }
    // A rattle of very fast falling sweeps, as the recordings show at some phrase ends.
    if (r() < 0.35) { const k = 4 + (r() * 5 | 0), top = between(7000, 9500), gap = between(0.024, 0.042); for (let i = 0; i < k; i++) { twitter.push({ t, d: 0.013, f: top, mid: top * 0.62, to: top * 0.3, a: 0.3, rough: 0.05, ratio: 0 }); t += gap; } }
    return { notes, twitter };
  });
  let last = -1, turn = rng(seed * 104729 + 5);
  const choose = () => { let i; do i = turn() * motifs.length | 0; while (i === last); return last = i; };

  /** Notes for one singing of motif i. */
  function sing(i, { variation = 0.4, twitter = 0.6, pitchSet = 'bird', take = 1 } = {}) {
    const v = rng(seed * 31 + i * 977 + take * 6151), g = () => (v() + v() + v() - 1.5) * variation, set = PITCH_SETS[pitchSet];
    const notes = [], m = motifs[i], stretch = 1 + 0.06 * g();
    const from = variation > 0.3 && v() < variation * 0.25 && m.notes.length > 3 ? 1 : 0;  // may drop the first note
    const shift = m.notes[from].t;
    for (const n of m.notes.slice(from)) {
      const tune = set ? 1 : 2 ** (0.5 * g() / 12), f = snap(n.f, set) * tune, to = snap(n.to, set) * tune, d = n.d * (1 + 0.1 * g());
      const scoop = 2 ** ((-0.7 + g()) / 12), fall = 2 ** ((-0.9 + g()) / 12);
      const shape = {
        flat: [[0, f * scoop], [0.18, f], [0.8, f * 0.998], [1, f * fall]],
        arch: [[0, f * 0.9], [0.45, f * 1.03], [1, f * 0.88]],
        down: [[0, f * 1.04], [0.2, f], [1, Math.min(to, f) * 0.94]],
        up: [[0, Math.min(f, to) * 0.96], [0.75, Math.max(f, to)], [1, Math.max(f, to) * 0.99]],
        step: [[0, f * scoop], [0.12, f], [0.46, f], [0.56, to], [0.88, to], [1, to * fall]],
        warble: [[0, f * scoop], [0.2, f], [1, (f + to) / 2]],
      }[n.kind];
      notes.push({ t: (n.t - shift) * stretch + 0.004 * g(), d, f: shape, a: n.a * (1 + 0.2 * g()), rich: n.rich, rough: 0.01, attack: 0.014, release: 0.03,
        env: n.kind === 'step' ? [[0, 0.8], [0.3, 1], [0.51, 0.55], [0.65, 0.95], [1, 0.8]] : [[0, 0.75], [0.4, 1], [1, 0.7]],
        warble: n.kind === 'warble' ? { rate: n.rate, depth: n.depth } : undefined });
    }
    const keep = Math.round(m.twitter.length * (1 - 0.5 * variation * v()));
    if (twitter > 0) for (const n of m.twitter.slice(0, keep)) {
      const k = 2 ** (g() / 12);
      notes.push({ t: (n.t - shift) * stretch + 0.003 * g(), d: n.d, f: [[0, n.f * k], [0.4, n.mid * k], [1, n.to * k]], a: n.a * twitter * 1.6 * (1 + 0.3 * g()), rich: 0.5, rough: n.rough, attack: 0.004, release: 0.008, second: n.ratio ? { ratio: n.ratio, a: 0.6 } : undefined });
    }
    for (const n of notes) n.t = Math.max(0, n.t) + 0.01;
    return notes;
  }
  return { motifs, choose, sing };
}

/** A bird that uses gestures measured in a real recording (gestures.json). */
export function makeMeasuredBird(data, seed) {
  const turn = rng(seed * 104729 + 5); let last = -1;
  const choose = () => { let i; do i = turn() * data.length | 0; while (i === last); return last = i; };
  function sing(i, { variation = 0.4, twitter = 0.6, pitchSet = 'bird', take = 1 } = {}) {
    const v = rng(seed * 31 + i * 977 + take * 6151), g = () => (v() + v() + v() - 1.5) * variation, set = PITCH_SETS[pitchSet];
    let source = data[i].notes;
    // With much variation, sing the opening of one phrase and the ending of another.
    if (v() < (variation - 0.3) * 0.9) {
      const other = data[v() * data.length | 0].notes, cut = source[source.length * 0.55 | 0].t, cut2 = other[other.length * 0.55 | 0].t;
      source = [...source.filter((n) => n.t < cut), ...other.filter((n) => n.t >= cut2).map((n) => ({ ...n, t: n.t - cut2 + cut + 0.05 }))];
    }
    const stretch = 1 + 0.12 * g(), key = set ? 1 : 2 ** (1.2 * g() / 12), notes = [];
    for (const n of source) {
      const frames = n.p[n.p.length - 1][0], d = frames * 0.0025 * stretch + 0.014, mid = [...n.p].sort((a, b) => a[1] - b[1])[n.p.length >> 1][1], high = mid > 3300;
      if (high && twitter <= 0) continue;
      const tune = set && !high ? snap(mid, set) / mid : key * 2 ** (0.35 * g() / 12);
      const at = (k) => (0.006 + k * 0.0025 * stretch) / d, lift = high ? 0.5 + 0.9 * twitter : 1;
      const f = n.p.map(([k, hz]) => [at(k), hz * tune]), env = n.p.map(([k, , db]) => [at(k), 10 ** (db / 20)]);
      notes.push({ t: Math.max(0, n.t * stretch + 0.004 * g()) + 0.01, d, f, env, a: lift * (1 + 0.15 * g()), rich: 0.4, rough: high ? 0.05 : 0.01, attack: 0.007, release: 0.016,
        warble: n.w && { rate: n.w[0] * (1 + 0.1 * g()), depth: n.w[1] } });
    }
    return notes;
  }
  return { choose, sing };
}
