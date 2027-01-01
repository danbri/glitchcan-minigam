// A songbird voice: labial oscillator (syrinx) -> trachea -> tunable mouth cavity.
// Pure JavaScript, no DOM: runs in the page and in Node (check.mjs).
// What it is, its sources and its simplifications: ../docs/birdsong-20270101.md

export const SR = 48000;
const OS = 4;                       // oversampling of the oscillator
const TAU = 2 * Math.PI;

// Normal form of the labial oscillator (Perl, Arneodo, Amador, Goller, Mindlin 2011, eq. 8),
// with y = gamma*u:  x' = gamma*u,  u' = gamma*(a - b*x - x^3 - x^2*u + x^2 - x*u).
// gamma scales time exactly, so frequency = gamma * G(b). Pitch is set through gamma,
// and b alone sets how rich the source is (small b = many harmonics).
const ALPHA = -0.2;
const acc = (b, x, u) => ALPHA - b * x - x * x * x - x * x * u + x * x - x * u;

function step(s, h, b) {
  const { x, u } = s;
  const k1 = u, l1 = acc(b, x, u);
  const k2 = u + h / 2 * l1, l2 = acc(b, x + h / 2 * k1, u + h / 2 * l1);
  const k3 = u + h / 2 * l2, l3 = acc(b, x + h / 2 * k2, u + h / 2 * l2);
  const k4 = u + h * l3, l4 = acc(b, x + h * k3, u + h * l3);
  s.x = x + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4);
  s.u = u + h / 6 * (l1 + 2 * l2 + 2 * l3 + l4);
}

// richness 0..1 -> b
const B_PURE = 1.6, B_RICH = 0.03;
const bOf = (r) => B_PURE * Math.pow(B_RICH / B_PURE, Math.min(1, Math.max(0, r)));

// Measured once at load: cycles per unit time and peak of u, over richness.
const TABLE = (() => {
  const n = 24, freq = [], peak = [];
  for (let i = 0; i <= n; i++) {
    const s = { x: 0.5, u: 0.3 }, b = bOf(i / n), h = 0.04;
    for (let k = 0; k < 6000; k++) step(s, h, b);
    let first = -1, last = -1, count = 0, top = 0, pu = s.u;
    for (let k = 0; k < 16000; k++) {
      step(s, h, b);
      if (pu < 0 && s.u >= 0) { const t = k - s.u / (s.u - pu); if (first < 0) first = t; else count++; last = t; }
      top = Math.max(top, Math.abs(s.u)); pu = s.u;
    }
    freq.push(count / ((last - first) * h)); peak.push(top);
  }
  const at = (arr, r) => { const p = Math.min(1, Math.max(0, r)) * n, i = Math.min(n - 1, p | 0); return arr[i] + (arr[i + 1] - arr[i]) * (p - i); };
  return { freq: (r) => at(freq, r), peak: (r) => at(peak, r) };
})();

export function rng(seed) {          // mulberry32
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Smooth curve through [position 0..1, value] points (monotone cubic, no overshoot).
export function curve(pts) {
  const n = pts.length;
  if (n === 1) return () => pts[0][1];
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return (p) => {
    if (p <= pts[0][0]) return pts[0][1];
    if (p >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (p > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (p - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

// Windowed-sinc low-pass for the step from 192 kHz to 48 kHz.
const FIR = (() => {
  const n = 63, c = (n - 1) / 2, fc = 20000 / (SR * OS), h = new Float64Array(n); let sum = 0;
  for (let i = 0; i < n; i++) {
    const t = i - c, w = 0.42 - 0.5 * Math.cos(TAU * i / (n - 1)) + 0.08 * Math.cos(2 * TAU * i / (n - 1));
    h[i] = (t === 0 ? 2 * fc : Math.sin(TAU * fc * t) / (Math.PI * t)) * w; sum += h[i];
  }
  return h.map((v) => v / sum);
})();

/**
 * Render notes to mono samples at 48 kHz.
 * note: { t, d, f:[[pos,Hz]...], a, attack, release, rich, rough, warble:{rate,depth}, second:{ratio,a} }
 * opts.harmonics 0..1  how much of the harmonic source leaves the beak (0 = almost a pure tone)
 * opts.voice     'syrinx' | 'sine'  ('sine' has the same pitch and loudness, and nothing else)
 */
export function render(notes, { harmonics = 0.3, voice = 'syrinx', seed = 1, tail = 0.05 } = {}) {
  const end = Math.max(...notes.map((n) => n.t + n.d)) + tail;
  const out = new Float32Array(Math.ceil(end * SR));
  const rand = rng(seed);
  for (const n of notes) {
    renderNote(out, n, 1, 1, harmonics, voice, rand);
    // The second side of the syrinx: its own oscillator, its own pitch.
    if (n.second && voice === 'syrinx') renderNote(out, n, n.second.ratio, n.second.a, harmonics, voice, rand);
  }
  return out;
}

function renderNote(out, n, ratio, level, harmonics, voice, rand) {
  const N = Math.ceil(n.d * SR), M = N * OS + FIR.length, start = Math.round(n.t * SR);
  const pitch = curve(n.f.map(([p, f]) => [p, Math.log2(f * ratio)]));
  const loud = n.env ? curve(n.env) : null;
  const atk = Math.min(n.attack ?? 0.012, n.d * 0.45), rel = Math.min(n.release ?? 0.02, n.d * 0.5);
  const src = new Float64Array(M), pitchAt = new Float64Array(N + 32), ampAt = new Float64Array(N + 32);
  const dt = 1 / (SR * OS), rough = voice === 'sine' ? 0 : n.rough ?? 0;
  const s = { x: 0.4 + 0.2 * rand(), u: 0.2 };
  let slow = 0, fast = 0, f = 1000, amp = 0, rich = 0, b = 1, g = 1, pk = 1, phase = rand() * TAU, wob = rand() * TAU;
  for (let i = 0; i < M; i++) {
    if (i % OS === 0) {
      const k = i / OS, t = Math.min(k / SR, n.d), p = t / n.d;
      const white = rand() * 2 - 1;
      slow += (white - slow) * 0.0025;             // ~19 Hz: drift of the muscle
      fast += (white - fast) * 0.05;               // ~390 Hz: roughness
      if (n.warble) wob += TAU * n.warble.rate / SR;
      const bend = (n.warble ? n.warble.depth * Math.sin(wob) : 0) + (voice === 'sine' ? 0 : slow * 0.045 + fast * 0.5 * rough);
      f = Math.pow(2, pitch(p) + bend);
      const up = Math.min(1, t / atk), down = Math.min(1, Math.max(0, (n.d - t) / rel));
      amp = Math.sin(up * Math.PI / 2) ** 2 * Math.sin(down * Math.PI / 2) ** 2 * (loud ? loud(p) : 1);
      if (n.warble) amp *= 1 - 0.25 * (0.5 - 0.5 * Math.sin(wob + 0.6));
      // Louder = more pressure = richer source. Higher = purer source.
      rich = Math.min(1, Math.max(0, (n.rich ?? 0.35) * (0.5 + 0.5 * amp) + 0.6 * (harmonics - 0.3) - 0.45 * Math.log2(f / 2000) - 0.1));
      b = bOf(rich); g = f / TABLE.freq(rich); pk = TABLE.peak(rich);
      if (rough) amp *= Math.max(0, 1 + 3 * rough * fast);
      if (k < pitchAt.length) { pitchAt[k] = f; ampAt[k] = amp; }
    }
    if (voice === 'sine') { phase += TAU * f * dt; src[i] = Math.sin(phase) * amp; }
    else { step(s, g * dt, b); src[i] = s.u / pk * amp; }
  }

  // Tract. The trachea is a short tube (delay with an inverted reflection).
  // The mouth cavity is a resonance that follows the pitch, as singing birds tune it.
  const tube = new Float64Array(64), tubeLen = Math.round(2 * 0.045 / 350 * SR);
  const refl = voice === 'sine' ? 0 : 0.08 + 0.2 * harmonics;
  const openAt = (f) => Math.min(1, harmonics * harmonics * Math.pow(1900 / f, 1.8 * Math.min(1, 1.4 * (1 - harmonics)))); // share that passes round the cavity
  const q = 10 - 8 * harmonics;
  let z1 = 0, z2 = 0, y1 = 0, y2 = 0, n1 = 0, n2 = 0, m1 = 0, m2 = 0;
  for (let k = 0; k < N; k++) {
    let v = 0; for (let j = 0; j < FIR.length; j++) v += FIR[j] * src[k * OS + j];
    const gain = (n.a ?? 1) * level;
    if (voice === 'sine') { if (start + k < out.length) out[start + k] += v * gain; continue; }
    const fo = Math.min(pitchAt[k], SR * 0.42), w = TAU * fo / SR, sn = Math.sin(w), cs = Math.cos(w);
    const echo = tube[k % tubeLen];
    const inner = v - refl * echo; tube[k % tubeLen] = inner;
    // tracking band-pass, unity gain at the pitch
    const al = sn / (2 * q), a0 = 1 + al;
    const y = (al * inner - al * z2 + 2 * cs * y1 - (1 - al) * y2) / a0;
    z2 = z1; z1 = inner; y2 = y1; y1 = y;
    // breath: noise through a wide band round the pitch, only while air flows
    const aw = sn / 4, w0 = 1 + aw, air = (rand() * 2 - 1) * ampAt[k];
    const nb = (aw * air - aw * n2 + 2 * cs * m1 - (1 - aw) * m2) / w0;
    n2 = n1; n1 = air; m2 = m1; m1 = nb;
    const open = openAt(fo);
    const breath = nb * (0.02 + 0.12 * rough);
    if (start + k < out.length) out[start + k] += ((1 - open) * y + open * inner + breath) * gain;
  }
}

/** Level of harmonics 1..n in dB re the fundamental, for a steady piece of sound. */
export function harmonicLevels(x, f0, count = 5) {
  const w = (i) => 0.5 - 0.5 * Math.cos(TAU * i / (x.length - 1));
  const mag = (f) => { let c = 0, s = 0; for (let i = 0; i < x.length; i++) { c += x[i] * w(i) * Math.cos(TAU * f * i / SR); s += x[i] * w(i) * Math.sin(TAU * f * i / SR); } return Math.hypot(c, s); };
  const one = mag(f0);
  return Array.from({ length: count }, (_, k) => (k + 1) * f0 < SR / 2 ? 20 * Math.log10(mag((k + 1) * f0) / one) : -Infinity);
}
