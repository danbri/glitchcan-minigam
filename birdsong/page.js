import { render, SR } from './syrinx.js';
import { makeBird, makeMeasuredBird } from './blackbird.js';

const $ = (id) => document.getElementById(id), num = (id) => +$(id).value / 100;
let ctx, dryGain, wetGain, airFilter, data, bird, seed = 1, take = 0, current = null, node = null, timer = 0, singing = false, startedAt = 0, raf = 0;

const options = () => ({ variation: num('variation'), twitter: num('twitter'), pitchSet: $('pitchset').value });
const makeCurrentBird = () => { bird = $('source').value === 'measured' ? makeMeasuredBird(data, seed) : makeBird(seed); $('birdno').textContent = seed; };

// Echo of a wood: separate early echoes from trunks, then a soft tail that loses its high part first.
function woodland(ac) {
  const n = ac.sampleRate * 1.3 | 0, b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++) { const t = i / ac.sampleRate; lp += ((Math.random() * 2 - 1) - lp) * (0.15 + 0.6 * Math.exp(-t * 6)); d[i] = t < 0.018 ? 0 : lp * 0.11 * Math.exp(-t * 6.5) * Math.min(1, (t - 0.018) / 0.06); }
    for (let k = 0; k < 16; k++) { const i = (0.012 + 0.16 * Math.random() ** 1.4) * ac.sampleRate | 0, g = 0.35 * Math.exp(-i / ac.sampleRate * 12) * (Math.random() < 0.5 ? -1 : 1); for (let j = 0; j < 20; j++) d[i + j] += g * Math.exp(-j / 4) * 0.5; }
  }
  return b;
}

function distance() {
  if (!ctx) return;
  const d = num('distance'), at = ctx.currentTime;
  dryGain.gain.setTargetAtTime(0.75 * (1 - 0.88 * d), at, 0.05);
  wetGain.gain.setTargetAtTime(0.85 * Math.sqrt(d), at, 0.05);
  airFilter.frequency.setTargetAtTime(18000 * Math.pow(0.22, d), at, 0.05);
}

async function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    dryGain = ctx.createGain(); wetGain = ctx.createGain(); airFilter = ctx.createBiquadFilter(); airFilter.type = 'lowpass'; airFilter.Q.value = 0.5;
    const echo = ctx.createConvolver(); echo.normalize = false; echo.buffer = woodland(ctx);
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -6; limit.ratio.value = 8;
    airFilter.connect(dryGain).connect(limit); airFilter.connect(echo).connect(wetGain).connect(limit); limit.connect(ctx.destination);
    distance();
  }
  if (ctx.state !== 'running') await ctx.resume();
}

function compose(fresh) {
  if (fresh || !current) current = { motif: bird.choose(), take: ++take };
  const notes = bird.sing(current.motif, { ...options(), take: current.take });
  current.samples = render(notes, { harmonics: num('harmonics'), voice: $('voice').value, seed: current.take });
  draw(current.samples);
}

function silence() { clearTimeout(timer); if (node) { node.onended = null; try { node.stop(); } catch {} node = null; } cancelAnimationFrame(raf); $('head').style.opacity = 0; }

async function play(fresh) {
  silence(); await audio(); compose(fresh);
  const b = ctx.createBuffer(1, current.samples.length, SR); b.copyToChannel(current.samples, 0);
  node = ctx.createBufferSource(); node.buffer = b; node.connect(airFilter); startedAt = ctx.currentTime + 0.03; node.start(startedAt);
  const length = b.duration;
  node.onended = () => { node = null; cancelAnimationFrame(raf); $('head').style.opacity = 0; if (singing) timer = setTimeout(() => play(true), 1200 + 2600 * Math.random()); };
  const tick = () => { const p = (ctx.currentTime - startedAt) / length; $('head').style.opacity = p >= 0 && p <= 1 ? 1 : 0; $('head').style.left = Math.min(1, Math.max(0, p)) * 100 + '%'; raf = requestAnimationFrame(tick); };
  tick();
}

// Spectrogram of the dry voice, 0 to 12 kHz, 70 dB range.
function draw(x) {
  const c = $('spec'), W = 480, H = 192, g = c.getContext('2d'), img = g.createImageData(W, H), N = 1024, half = 256;
  c.width = W; c.height = H;
  const win = Float32Array.from({ length: half * 2 }, (_, i) => 0.5 - 0.5 * Math.cos(Math.PI * i / half)), cols = []; let top = -200;
  const re = new Float32Array(N), im = new Float32Array(N);
  for (let w = 0; w < W; w++) {
    const s = Math.round(w / W * x.length) - half; re.fill(0); im.fill(0);
    for (let i = 0; i < half * 2; i++) re[i] = (x[s + i] || 0) * win[i];
    fft(re, im); const col = new Float32Array(H);
    for (let h = 0; h < H; h++) { const k = Math.round((h + 0.5) / H * 12000 / SR * N); col[h] = 10 * Math.log10(re[k] ** 2 + im[k] ** 2 + 1e-12); top = Math.max(top, col[h]); }
    cols.push(col);
  }
  for (let w = 0; w < W; w++) for (let h = 0; h < H; h++) {
    const v = Math.max(0, 1 + (cols[w][h] - top) / 70), o = ((H - 1 - h) * W + w) * 4;
    img.data[o] = 14 + 241 * v ** 1.1; img.data[o + 1] = 22 + 175 * v ** 1.8; img.data[o + 2] = 30 + 60 * v * (1 - v) * 2 + 70 * v ** 5; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let s = 2; s <= n; s <<= 1) for (let k = 0; k < s / 2; k++) { const a = -2 * Math.PI * k / s, c = Math.cos(a), d = Math.sin(a); for (let i = k; i < n; i += s) { const j = i + s / 2, r = re[j] * c - im[j] * d, q = re[j] * d + im[j] * c; re[j] = re[i] - r; im[j] = im[i] - q; re[i] += r; im[i] += q; } }
}

function wav(x) {
  const b = new DataView(new ArrayBuffer(44 + x.length * 2)), t = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); b.setUint32(4, 36 + x.length * 2, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, SR, true); b.setUint32(28, SR * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); t(36, 'data'); b.setUint32(40, x.length * 2, true);
  x.forEach((v, i) => b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v * 0.8)) * 32767, true)); return new Blob([b], { type: 'audio/wav' });
}

const setSinging = (on) => { singing = on; $('sing').textContent = on ? 'Stop' : 'Sing'; $('sing').setAttribute('aria-pressed', on); };
$('sing').onclick = () => { if (singing) { setSinging(false); silence(); } else { setSinging(true); play(true); } };
$('again').onclick = () => { setSinging(false); play(false); };
$('next').onclick = () => { setSinging(false); play(true); };
$('bird').onclick = () => { seed++; current = null; makeCurrentBird(); play(true); };
$('save').onclick = () => { if (!current) compose(true); const a = document.createElement('a'); a.href = URL.createObjectURL(wav(current.samples)); a.download = `blackbird-${seed}-${current.take}.wav`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); };
for (const id of ['harmonics', 'variation', 'twitter', 'distance']) {
  const show = () => { $(id + '-out').textContent = $(id).value; };
  $(id).addEventListener('input', () => { show(); if (id === 'distance') distance(); }); show();
  // Hear the same phrase with the new setting.
  if (id !== 'distance') $(id).addEventListener('change', () => play(false));
}
for (const id of ['voice', 'pitchset']) $(id).addEventListener('change', () => play(false));
$('source').addEventListener('change', () => { current = null; makeCurrentBird(); play(true); });

data = await (await fetch(new URL('./gestures.json', import.meta.url))).json();
makeCurrentBird(); compose(true);
for (const b of document.querySelectorAll('button')) b.disabled = false;
window.__birdsong = { play, state: () => ({ singing, playing: !!node, current, audio: ctx?.state }) };
