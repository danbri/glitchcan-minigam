// Bird recording -> notes a person can play. Pure JavaScript, no DOM (page and check.mjs use it).
// Method, sources and limits: ../../docs/birdsong-notation-20270101.md

const log2 = Math.log2, midiOf = (hz) => 69 + 12 * log2(hz / 440);
export const hzOf = (m) => 440 * 2 ** ((m - 69) / 12);

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let s = 2; s <= n; s <<= 1) { const h = s / 2; for (let k = 0; k < h; k++) { const a = -2 * Math.PI * k / s, c = Math.cos(a), d = Math.sin(a); for (let i = k; i < n; i += s) { const j = i + h, r = re[j] * c - im[j] * d, q = re[j] * d + im[j] * c; re[j] = re[i] - r; im[j] = im[i] - q; re[i] += r; im[i] += q; } } }
}

export function spectrogram(x, sr, { win = 512, size = 2048, hop = 240, top = 11000 } = {}) {
  const bins = Math.min(size / 2, Math.ceil(top / sr * size)), T = Math.max(1, Math.floor(x.length / hop)), P = new Float32Array(T * bins);
  const w = Float32Array.from({ length: win }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / win)), re = new Float64Array(size), im = new Float64Array(size);
  for (let t = 0; t < T; t++) {
    const s = t * hop - win / 2; re.fill(0); im.fill(0);
    for (let i = 0; i < win; i++) re[i] = (x[s + i] || 0) * w[i];
    fft(re, im);
    for (let k = 0; k < bins; k++) P[t * bins + k] = 10 * Math.log10(re[k] ** 2 + im[k] ** 2 + 1e-12);
  }
  return { P, T, bins, df: sr / size, dt: hop / sr };
}

const quantile = (a, q) => { const s = Float32Array.from(a).sort(); return s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))]; };

/** Follow the strongest singer. Returns per-frame pitch (MIDI, fractional), level (dB) and voiced flags. */
export function track(x, sr, { lo = 350, hi = 10000, sensitivity = 0.5 } = {}) {
  let s = spectrogram(x, sr), r = follow(s, lo, hi, sensitivity);
  // Low voices (owls, pigeons, cuckoo) need a longer window for a sharp pitch.
  const voiced = r.pitch.filter((_, i) => r.on[i]);
  if (voiced.length && quantile(voiced, 0.5) < midiOf(1300)) { s = spectrogram(x, sr, { win: 1536, size: 4096 }); r = follow(s, lo, hi, sensitivity); }
  return { ...r, dt: s.dt, spec: s };
}

function follow({ P, T, bins, df, dt }, lo, hi, sensitivity) {
  const a = Math.max(2, Math.floor(lo / df)), b = Math.min(bins - 2, Math.ceil(hi / df));
  // Steady background in each band: the 30th percentile over time.
  const floor = new Float32Array(bins), col = new Float32Array(Math.ceil(T / 4));
  for (let k = a - 1; k <= b + 1; k++) { for (let i = 0; i < col.length; i++) col[i] = P[Math.min(T - 1, i * 4) * bins + k]; floor[k] = quantile(col, 0.3); }
  let peak = -200; for (let t = 0; t < T; t++) for (let k = a; k <= b; k++) { const v = P[t * bins + k]; if (v > floor[k] + 12 && v > peak) peak = v; }
  const range = 20 + 16 * sensitivity, K = 4, recent = new Float32Array(bins).fill(-300), fall = dt * 1000 * 0.065; // echo mask: a woodland echo falls about this fast, dB per ms
  const cand = [];
  for (let t = 0; t < T; t++) {
    const o = t * bins, list = [];
    for (let k = a; k <= b; k++) {
      const v = P[o + k]; recent[k] = Math.max(recent[k] - fall, v);
      if (v < P[o + k - 1] || v <= P[o + k + 1] || v < peak - range || v < floor[k] + 10) continue;
      let m = v; for (let j = -3; j <= 3; j++) m = Math.max(m, recent[k + j] || -300);
      if (v < m - 6) continue;                                   // quieter than what this band just held: an echo
      // a harmonic of something louder that sounds now or has just stopped
      let under = -300; for (const h of [2, 3, 4]) { const c = Math.round(k / h); if (c >= a) for (let j = -1; j <= 1; j++) under = Math.max(under, recent[c + j]); }
      if (v < under - 9) continue;
      const d = 0.5 * (P[o + k - 1] - P[o + k + 1]) / (P[o + k - 1] - 2 * v + P[o + k + 1]);
      // When a tone one octave or a twelfth below is nearly as strong, this is its harmonic.
      let root = -300; for (const h of [2, 3]) { const c = Math.round(k / h); if (c >= a) for (let j = -1; j <= 1; j++) root = Math.max(root, P[o + c + j]); }
      list.push({ p: midiOf((k + d) * df), v, e: v - peak + range + 0.25 * Math.min(40, v - floor[k]) - (root > v - 12 ? 16 : 0) });
    }
    list.sort((p, q) => q.v - p.v); cand.push(list.slice(0, K));
  }
  // Best path through the candidates; state K = silence.
  const cost = (d) => Math.min(16, Math.max(0, Math.abs(d) - 0.5) * 2.2), back = [], REST = 9;
  let prev = new Float64Array(K + 1).fill(-1e9); prev[K] = 0;
  for (let t = 0; t < T; t++) {
    const now = new Float64Array(K + 1).fill(-1e9), from = new Uint8Array(K + 1), c = cand[t], q = t ? cand[t - 1] : [];
    for (let i = 0; i < c.length; i++) for (let j = 0; j <= K; j++) { if (prev[j] < -1e8) continue; const g = prev[j] + c[i].e - (j === K ? 5 : cost(c[i].p - q[j].p)); if (g > now[i]) { now[i] = g; from[i] = j; } }
    for (let j = 0; j <= K; j++) { const g = prev[j] + REST - (j === K ? 0 : 2); if (g > now[K]) { now[K] = g; from[K] = j; } }
    back.push(from); prev = now;
  }
  const pitch = new Float32Array(T), level = new Float32Array(T).fill(-200), on = new Uint8Array(T);
  let st = prev.indexOf(Math.max(...prev));
  for (let t = T - 1; t >= 0; t--) { if (st < K) { const c = cand[t][st]; pitch[t] = c.p; level[t] = c.v - peak; on[t] = 1; } st = back[t][st]; }
  return { pitch, level, on };
}

/** Frames -> sung events: { t, d, level, kind:'note'|'trill', points:[{t, p}] } in real seconds and real pitch. */
export function segment({ pitch, level, on, dt }) {
  const runs = []; let s = -1, top = -300;
  const close = (e) => { if (s >= 0 && e - s >= 2) runs.push([s, e]); s = -1; };
  for (let t = 0; t <= on.length; t++) {
    if (t === on.length || !on[t]) { close(t); continue; }
    if (s >= 0) {
      const jump = Math.abs(pitch[t] - pitch[t - 1]);
      if (jump > 2.5) { close(t); s = t; top = level[t]; continue; }
      // a clear dip, then a rise: a repeated note
      if (t - s >= 4 && t + 2 < on.length && on[t + 2] && level[t] < top - 7 && level[t + 2] > level[t] + 3) { close(t); s = t; top = level[t]; continue; }
      top = Math.max(top, level[t]);
      if (level[t] < top - 14) { close(t); continue; }
    } else { s = t; top = level[t]; }
  }
  // A gap of 10 ms or less at one pitch is echo beating, not a new note.
  for (let i = runs.length - 1; i > 0; i--) if ((runs[i][0] - runs[i - 1][1]) * dt <= 0.0101 && Math.abs(pitch[runs[i][0]] - pitch[runs[i - 1][1] - 1]) < 0.7) { for (let t = runs[i - 1][1]; t < runs[i][0]; t++) { pitch[t] = pitch[runs[i][0]]; level[t] = Math.max(level[t], level[runs[i][0]] - 8); } runs[i - 1][1] = runs[i][1]; runs.splice(i, 1); }
  const out = [];
  for (let [a, b] of runs) {
    let best = -300; for (let t = a; t < b; t++) best = Math.max(best, level[t]);
    while (b - a > 2 && level[b - 1] < best - 11) b--; while (b - a > 2 && level[a] < best - 14) a++;
    const p = Array.from(pitch.slice(a, b)), d = (b - a) * dt, spread = quantile(p, 0.9) - quantile(p, 0.1);
    // turning points of the curve, ignoring movement under 0.8 semitone
    const turns = zigzag(p, 0.8), e = { t: a * dt, d, level: best };
    const swings = turns.length - 2, rate = swings / 2 / d;
    if (swings >= 4 && rate > 9) { out.push({ ...e, kind: 'trill', rate, points: [{ t: 0, p: quantile(p, 0.15) }], upper: quantile(p, 0.85) }); continue; }
    if (spread < 1.3) { out.push({ ...e, kind: 'note', points: [{ t: 0, p: quantile(p, 0.5) }] }); continue; }
    out.push({ ...e, kind: 'note', points: steps(p, dt) });
  }
  // Echoes and splinters: short or quiet, soon after a louder note that held the same pitch.
  return out.filter((e, i) => !out.slice(Math.max(0, i - 6), i).some((f) => {
    const since = e.t - f.t - f.d, near = (q) => f.points.some((r) => Math.abs(r.p - q.p) < 1.2) || (f.upper && q.p > f.points[0].p - 1 && q.p < f.upper + 1);
    return since < 0.35 && e.points.every(near) && e.level < f.level - 5 - 20 * Math.max(0, since - 0.1) && (e.d < f.d * 1.2 || e.level < f.level - 12);
  }) && e.d >= 0.012);
}

function zigzag(p, min) {
  const idx = [0]; let dir = 0, ext = 0;
  for (let i = 1; i < p.length; i++) {
    if (dir >= 0 && p[i] > p[ext]) { ext = i; if (!dir && p[i] - p[idx[0]] > min) dir = 1; } else if (dir <= 0 && p[i] < p[ext]) { ext = i; if (!dir && p[idx[0]] - p[i] > min) dir = -1; }
    if (dir > 0 && p[ext] - p[i] > min) { idx.push(ext); dir = -1; ext = i; } else if (dir < 0 && p[i] - p[ext] > min) { idx.push(ext); dir = 1; ext = i; }
  }
  if (ext !== idx[idx.length - 1]) idx.push(ext); if (idx[idx.length - 1] !== p.length - 1) idx.push(p.length - 1);
  return idx;
}

// A moving note -> held pitches joined by slides. Held = at least 25 ms slower than 45 semitones/s.
function steps(p, dt) {
  const slow = p.map((_, i) => Math.abs(p[Math.min(p.length - 1, i + 1)] - p[Math.max(0, i - 1)]) / ((Math.min(p.length - 1, i + 1) - Math.max(0, i - 1)) * dt) < 45), held = [];
  for (let i = 0; i < p.length;) { if (!slow[i]) { i++; continue; } let j = i; while (j < p.length && slow[j]) j++; if ((j - i) * dt >= 0.025) held.push({ a: i, b: j }); i = j; }
  // a held part that still drifts more than 1.5 semitones is split in two
  const parts = []; for (const h of held) { const v = p.slice(h.a, h.b); if (Math.abs(v[v.length - 1] - v[0]) > 1.5 && (h.b - h.a) * dt > 0.06) { const m = (h.a + h.b) >> 1; parts.push({ a: h.a, b: m }, { a: m, b: h.b }); } else parts.push(h); }
  const pts = parts.map(({ a, b }) => ({ t: a * dt, p: quantile(p.slice(a, b), 0.5) }));
  const n = p.length, turn = zigzag(p, 1.5);
  // extremes that no held part covers
  for (const i of turn) if (!parts.some((h) => i >= h.a - 3 && i < h.b + 3)) pts.push({ t: (i === n - 1 ? Math.max(0, n * 0.6) : i) * dt, p: p[i] });
  pts.sort((x, y) => x.t - y.t); pts[0].t = 0;
  return pts.filter((q, i) => !i || Math.abs(q.p - pts[i - 1].p) >= 0.8);
}

// Written ranges. `sounds` = semitones that the instrument sounds above the written note.
export const PLAYERS = {
  voice: { name: 'Voice (A3 to E5)', lo: 57, hi: 76, sounds: 0 },
  whistling: { name: 'Whistling', lo: 60, hi: 81, sounds: 12 },
  recorder: { name: 'Descant recorder', lo: 60, hi: 86, sounds: 12 },
  tinwhistle: { name: 'Tin whistle', lo: 62, hi: 83, sounds: 12 },
  flute: { name: 'Flute', lo: 60, hi: 96, sounds: 0 },
  violin: { name: 'Violin', lo: 55, hi: 93, sounds: 0 },
  piano: { name: 'Piano, right hand', lo: 55, hi: 96, sounds: 0 },
};
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/**
 * Events -> score. slow: how many times slower than the bird. detail: 'full' | 'playable' | 'simple'.
 * scale: 'sung' (nearest semitone) | 'key' (nearest note of the best-fitting major scale).
 */
export function arrange(events, { slow = 4, player = 'voice', detail = 'playable', scale = 'sung', phraseGap = 0.45 } = {}) {
  const who = PLAYERS[player]; if (!events.length) return { phrases: [], unit: 0.12, notes: 0 };
  const shortest = { full: 0, playable: 0.06, simple: 0.1 }[detail];                // human seconds
  let list = [];
  for (const e of events) {
    if (e.kind === 'trill') { list.push({ t: e.t, end: e.t + e.d, p: e.points[0].p, upper: e.upper, trill: detail !== 'simple', level: e.level }); if (detail === 'simple') list[list.length - 1].p = (e.points[0].p + e.upper) / 2; continue; }
    let pts = e.points; if (detail === 'simple' && pts.length > 1) { const len = pts.map((q, i) => (pts[i + 1]?.t ?? e.d) - q.t); pts = pts.filter((_, i) => len[i] * slow >= 0.16 || len[i] === Math.max(...len)); }
    pts.forEach((q, i) => list.push({ t: i ? e.t + q.t : e.t, end: e.t + (pts[i + 1]?.t ?? e.d), p: q.p, slide: detail !== 'simple' && i < pts.length - 1, level: e.level }));
  }
  const quiet = { full: -40, playable: -26, simple: -18 }[detail];
  list = list.filter((n) => n.level > quiet && (n.end - n.t) * slow >= shortest * 0.5);
  if (!list.length) return { phrases: [], unit: 0.12, notes: 0 };
  // Octaves: put as much singing time as possible inside the range, near its middle.
  const weigh = (n) => Math.min(0.4, n.end - n.t); let shift = 0, best = -1e9;
  for (let o = -72; o <= 36; o += 12) { let g = 0; for (const n of list) { const w = n.p + o; g += weigh(n) * ((w >= who.lo - 0.5 && w <= who.hi + 0.5 ? 1 : 0) - 0.004 * Math.abs(w - (who.lo + who.hi) / 2)); } if (g > best) { best = g; shift = o; } }
  // Key with the most singing time on its notes.
  let key = 0, kb = -1; for (let k = 0; k < 12; k++) { let g = 0; for (const n of list) { const pc = (((Math.round(n.p) - k) % 12) + 12) % 12; if (MAJOR.includes(pc)) g += weigh(n) * (pc === 0 || pc === 7 ? 1.1 : 1); } if (g > kb) { kb = g; key = k; } }
  let folded = 0, err = 0;
  const write = (p) => {
    let w = Math.round(p + shift);
    if (scale === 'key') { let b = w, g = 9; for (let c = w - 2; c <= w + 2; c++) if (MAJOR.includes((((c - key) % 12) + 12) % 12) && Math.abs(c - p - shift) < g) { g = Math.abs(c - p - shift); b = c; } w = b; }
    return w;
  };
  const fold = (w) => { while (w < who.lo) w += 12; while (w > who.hi) w -= 12; return w; };
  for (const n of list) { const w = write(n.p); err += Math.abs(w - n.p - shift) * 100; n.m = fold(w); if (n.m !== w) { n.folded = true; folded++; } if (n.trill) { n.up = n.m + Math.max(1, write(n.upper) - w); } }
  // Phrases, then the note value that fits the onsets best.
  const raw = []; for (const n of list) { const l = raw[raw.length - 1]; if (l && n.t - l[l.length - 1].end < phraseGap) l.push(n); else raw.push([n]); }
  const misfit = (u) => { let s = 0, c = 0; for (const ph of raw) for (const n of ph) { const q = (n.t - ph[0].t) * slow / u; s += Math.abs(q - Math.round(q)) * u; c++; } return s / c / u ** 0.5; };
  const [u0, u1] = { full: [0.07, 0.12], playable: [0.1, 0.17], simple: [0.16, 0.26] }[detail]; let unit = u0, bm = 1e9;
  for (let u = u0; u <= u1; u += 0.0025) { const m = misfit(u); if (m < bm) { bm = m; unit = u; } }
  const phrases = raw.map((ph, i) => {
    const t0 = ph[0].t, notes = []; let pending = [];
    ph.forEach((n, k) => {
      const q = Math.round((n.t - t0) * slow / unit), next = ph[k + 1] ? Math.round((ph[k + 1].t - t0) * slow / unit) : Infinity;
      const len = Math.max(1, Math.round((n.end - n.t) * slow / unit));
      if (next <= q) { if (detail !== 'simple' && pending.length < 3) pending.push(n.m); return; }   // no room: a grace note
      const gap = next - q - len, join = detail === 'full' ? 1 : 2;
      // A short silence is written as a staccato dot, not as a rest: easier to read.
      const short = gap > 0 && gap <= join, l = next === Infinity ? len : short ? next - q : Math.min(len, next - q);
      const at = notes.length ? notes[notes.length - 1].q + notes[notes.length - 1].len : 0; if (q > at) notes.push({ rest: true, q: at, len: q - at });
      const g = pending.filter((m, j) => m !== (pending[j + 1] ?? n.m)); pending = [];
      const last = notes[notes.length - 1];
      if (last && last.slide && last.m === n.m) last.slide = false;
      notes.push({ q, len: l, m: n.m, t: n.t, end: n.end, grace: g, trill: !!n.trill, up: n.up, slide: !!n.slide, dot: short && !n.slide && !n.trill && (n.end - n.t) / (ph[k + 1].t - n.t) < 0.7, loud: n.level > -6, folded: n.folded });
    });
    if (notes.length) notes[notes.length - 1].slide = false;
    for (let k = 0; k < notes.length - 1; k++) if (notes[k].slide && (notes[k + 1].rest || notes[k + 1].m === notes[k].m)) notes[k].slide = false;
    return { t: t0, end: ph[ph.length - 1].end, gap: raw[i + 1] ? raw[i + 1][0].t - ph[ph.length - 1].end : 0, notes };
  }).filter((p) => p.notes.some((n) => !n.rest));
  return { phrases, unit, slow, shift, sounds: shift + who.sounds, key: KEYS[key], keyUsed: scale === 'key', player, cents: err / list.length, folded, notes: phrases.reduce((s, p) => s + p.notes.filter((n) => !n.rest).length, 0), bpm: Math.round(60 / (unit * 4)) };
}

const SHARP = [['C', 0], ['C', 1], ['D', 0], ['D', 1], ['E', 0], ['F', 0], ['F', 1], ['G', 0], ['G', 1], ['A', 0], ['A', 1], ['B', 0]];
const FLAT = [['C', 0], ['D', -1], ['D', 0], ['E', -1], ['E', 0], ['F', 0], ['G', -1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0]];
const SIGNATURE = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6 };
const spell = (m, flats) => { const [s, alter] = (flats ? FLAT : SHARP)[m % 12]; return { s, alter, o: Math.floor(m / 12) - 1 }; };
function keyAlters(k) { const n = SIGNATURE[k], r = {}; for (const c of (n > 0 ? 'FCGDAEB' : 'BEADGCF').slice(0, Math.abs(n))) r[c] = Math.sign(n); return r; }
const VALUES = [16, 12, 8, 6, 4, 3, 2, 1];
const split = (n) => { const r = []; while (n > 0) { const v = VALUES.find((x) => x <= n); r.push(v); n -= v; } return r; };
// Gb major needs Cb, which this spelling does not write; use sharps there.
const spelling = (s) => ({ key: s.keyUsed ? (s.key === 'Gb' ? 'C' : s.key) : 'C', flats: s.keyUsed && SIGNATURE[s.key] < 0 && s.key !== 'Gb' });
export const clock = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

/** perLine: symbols on one line before a break, to fit a screen. */
export function toABC(score, { title = 'Bird', credit = '', perLine = 32 } = {}) {
  const { key, flats } = spelling(score), base = keyAlters(key);
  const head = ['X:1', `T:${title}`, credit && `C:${credit}`, 'M:none', 'L:1/16', `Q:1/4=${score.bpm}`, `K:${key}`].filter(Boolean);
  const body = score.phrases.map((ph, i) => {
    let state = {}, count = 0, out = `"^${i + 1}  (${clock(ph.t)})"`, run = 0;
    const pitch = (m) => { const { s, alter, o } = spell(m, flats), id = s + o, now = state[id] ?? base[s] ?? 0; let a = ''; if (alter !== now) { a = alter === 1 ? '^' : alter === -1 ? '_' : '='; state[id] = alter; } return a + (o >= 5 ? s.toLowerCase() + "'".repeat(o - 5) : s + ','.repeat(4 - o)); };
    let inSlide = false;
    for (const [k, n] of ph.notes.entries()) {
      if (count >= perLine && run === 0 && !inSlide && ph.notes.length - k > 3) { out = out.trim() + ' [|]\n'; state = {}; count = 0; }
      count += split(n.len).length + 0.5 * ((n.grace?.length || 0) + (n.trill ? 1 : 0));
      const parts = split(n.len);
      if (n.rest) { out += ' ' + parts.map((v) => 'z' + (v > 1 ? v : '')).join('') + ' '; run = 0; continue; }
      let pre = '', marks = ''; const graces = [...(n.grace || []), ...(n.trill ? [n.up] : [])]; if (graces.length) pre += `{${graces.map(pitch).join('')}}`;
      if (n.trill) marks += '!trill!'; if (n.dot) marks += '.';
      const ends = inSlide && !n.slide; if (n.slide && !inSlide) { marks = '(' + marks; inSlide = true; } if (ends) inSlide = false;
      pre += marks;
      const name = pitch(n.m), bare = name.replace(/^[\^_=]/, '');
      out += pre + parts.map((v, j) => (j ? bare : name) + (v > 1 ? v : '')).join('-') + (ends ? ')' : '');
      run += n.len; if (n.len >= 4 || run >= 4) { out += ' '; run = 0; }
    }
    return out.trim() + (i === score.phrases.length - 1 ? ' |]' : ' |');
  });
  return [...head, ...body].join('\n') + '\n';
}

const TYPE = { 1: ['16th', 0], 2: ['eighth', 0], 3: ['eighth', 1], 4: ['quarter', 0], 6: ['quarter', 1], 8: ['half', 0], 12: ['half', 1], 16: ['whole', 0] };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function toMusicXML(score, { title = 'Bird', credit = '' } = {}) {
  const { key, flats } = spelling(score), up = PLAYERS[score.player].sounds;
  const pitch = (m) => { const { s, alter, o } = spell(m, flats); return `<pitch><step>${s}</step>${alter ? `<alter>${alter}</alter>` : ''}<octave>${o}</octave></pitch>`; };
  let open = false;
  const bars = score.phrases.map((ph, i) => {
    let b = `<measure number="${i + 1}">`;
    if (i) b += '<print new-system="yes"/>';
    else b += `<attributes><divisions>4</divisions><key><fifths>${SIGNATURE[key]}</fifths></key><time print-object="no"><senza-misura/></time><clef><sign>G</sign><line>2</line></clef>${up ? `<transpose><diatonic>0</diatonic><chromatic>0</chromatic><octave-change>${up / 12}</octave-change></transpose>` : ''}</attributes><direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${score.bpm}</per-minute></metronome></direction-type><sound tempo="${score.bpm}"/></direction>`;
    b += `<direction placement="above"><direction-type><words>${clock(ph.t)}</words></direction-type></direction>`;
    for (const n of ph.notes) {
      const parts = split(n.len);
      if (!n.rest) for (const g of [...(n.grace || []), ...(n.trill ? [n.up] : [])]) b += `<note><grace slash="yes"/>${pitch(g)}<voice>1</voice><type>16th</type></note>`;
      parts.forEach((v, j) => {
        const [type, dot] = TYPE[v], first = j === 0, last = j === parts.length - 1;
        b += `<note>${n.rest ? '<rest/>' : pitch(n.m)}<duration>${v}</duration>`;
        if (!n.rest) { if (!first) b += '<tie type="stop"/>'; if (!last) b += '<tie type="start"/>'; }
        b += `<voice>1</voice><type>${type}</type>${dot ? '<dot/>' : ''}`;
        if (!n.rest) { let q = ''; if (!first) q += '<tied type="stop"/>'; if (!last) q += '<tied type="start"/>'; if (first && open) { q += '<slide type="stop" number="1"/>'; open = false; } if (last && n.slide) { q += '<slide type="start" number="1" line-type="solid"/>'; open = true; } if (first && n.trill) q += '<ornaments><trill-mark/></ornaments>'; if (first && n.dot) q += '<articulations><staccato/></articulations>'; if (q) b += `<notations>${q}</notations>`; }
        b += '</note>';
      });
    }
    return b + `<barline location="right"><bar-style>${i === score.phrases.length - 1 ? 'light-heavy' : 'regular'}</bar-style></barline></measure>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n<score-partwise version="4.0"><work><work-title>${esc(title)}</work-title></work><identification>${credit ? `<creator type="composer">${esc(credit)}</creator>` : ''}<encoding><software>glitchcan birdsong notation</software></encoding></identification><part-list><score-part id="P1"><part-name>${esc(PLAYERS[score.player].name)}</part-name></score-part></part-list><part id="P1">${bars.join('\n')}</part></score-partwise>\n`;
}
