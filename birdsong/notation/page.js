import { track, segment, arrange, toABC, toMusicXML, PLAYERS, clock, hzOf } from './transcribe.js';
const $ = (id) => document.getElementById(id), SR = 48000;
let ctx, clip = null, whole = null, info = {}, found = null, score = null, playing = null, recorder = null, raf = 0;

const say = (t) => { $('status').textContent = t; };
const context = () => { if (!ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} ctx = new (window.AudioContext || window.webkitAudioContext)(); } return ctx; };

async function decode(bytes) {
  const off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, SR), b = await off.decodeAudioData(bytes);
  const x = new Float32Array(b.length); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] += d[i] / b.numberOfChannels; }
  return x;
}

async function load(bytes, about) {
  stop(); say('Reading the recording…');
  try { whole = await decode(bytes); } catch { say('This file could not be read. Try MP3, WAV or M4A.'); return; }
  info = about; const secs = whole.length / SR;
  $('start').max = Math.max(0, secs - 2).toFixed(1); $('start').value = secs > +$('length').value + 1 ? liveliest(+$('length').value) : 0;
  $('part').hidden = secs <= 12.5; $('title').value = about.name;
  $('credit').replaceChildren(); if (about.url) { $('credit').append(`Recording: ${about.by}, ${about.place}, ${about.licence}, 12 s extract, `, Object.assign(document.createElement('a'), { href: about.url, textContent: 'source' }), '.'); }
  await analyse();
}

// The window with the most sound above 1 kHz that is not steady background.
function liveliest(len) {
  const hop = SR / 10, e = []; let lp = 0;
  for (let i = 0; i + hop <= whole.length; i += hop) { let s = 0; for (let k = 0; k < hop; k++) { lp += (whole[i + k] - lp) * 0.13; s += (whole[i + k] - lp) ** 2; } e.push(Math.sqrt(s / hop)); }
  const base = [...e].sort((a, b) => a - b)[e.length * 0.3 | 0], n = len * 10 | 0; let best = -1, at = 0;
  for (let t = 0; t + n <= e.length; t += 5) { let s = 0; for (let k = t; k < t + n; k++) s += Math.sqrt(Math.max(0, e[k] - 2 * base)); if (s > best) { best = s; at = t / 10; } }
  return at;
}

async function analyse() {
  if (!whole) return; stop();
  $('start-out').textContent = clock(+$('start').value); say('Listening…'); await new Promise((r) => setTimeout(r, 30));
  const a = Math.round(+$('start').value * SR); clip = whole.slice(a, a + +$('length').value * SR);
  const tr = track(clip, SR, { lo: +$('low').value, sensitivity: +$('sens').value / 100 }); found = { events: segment(tr), spec: tr.spec };
  write();
}

function write() {
  if (!found) return; stop();
  score = arrange(found.events, { slow: +$('slow').value, player: $('player').value, detail: $('detail').value, scale: $('scale').value });
  picture();
  const has = score.phrases.length > 0; for (const b of ['play', 'xml', 'abc', 'print']) $(b).disabled = !has; $('hear').disabled = !clip;
  if (!has) { $('paper').replaceChildren(); say('No clear bird was found here. Raise Sensitivity, or choose another part.'); return; }
  const credit = info.by ? `after a recording by ${info.by}` : '';
  const width = $('paper').clientWidth, scale = width < 600 ? 0.85 : 1;
  // Break the lines earlier until every line fits the screen.
  for (let perLine = Math.round(width / scale / 31); perLine > 4; perLine -= 2) {
    ABCJS.renderAbc('paper', toABC(score, { title: $('title').value, credit, perLine }), { staffwidth: width / scale - 24, scale, paddingleft: 4, paddingright: 4, add_classes: true });
    if ($('paper').querySelector('svg').getBoundingClientRect().width <= width + 1) break;
  }
  const o = -score.sounds / 12, rec = Math.log2(score.slow), speed = score.slow === 1 ? 'the speed of the bird' : `${score.slow} times slower than the bird`;
  say(`${score.notes} notes in ${score.phrases.length} ${score.phrases.length === 1 ? 'phrase' : 'phrases'}. Sounds ${o === 0 ? 'at the pitch of the bird' : `${Math.abs(o)} octave${Math.abs(o) === 1 ? '' : 's'} ${o > 0 ? 'below' : 'above'} the bird`}, ${speed}. Average pitch rounding: ${Math.round(score.cents)} cents.` +
    (score.folded ? ` ${score.folded} notes were moved by octaves to fit the range.` : '') + (score.keyUsed ? ` Key: ${score.key} major.` : ''));
  $('hear-note').textContent = score.slow === 1 ? 'The recording plays as it is.' : `The slowed recording sounds ${rec} octave${rec === 1 ? '' : 's'} below the bird${rec === o ? ', the same pitch as the score' : ''}.`;
}

// Spectrogram with the notes that were found. Time runs left to right, pitch is logarithmic.
const LOW = 400, HIGH = 10000, yOf = (hz, h) => h - h * Math.log2(hz / LOW) / Math.log2(HIGH / LOW);
function picture() {
  const { P, T, bins, df, dt } = found.spec, c = $('spec'), W = c.width = Math.min(1600, Math.max(700, T)), H = c.height = 320, g = c.getContext('2d'), img = g.createImageData(W, H);
  let top = -200; for (let t = 0; t < T; t++) for (let k = Math.ceil(LOW / df); k < bins; k++) top = Math.max(top, P[t * bins + k]);
  for (let y = 0; y < H; y++) { const hz = LOW * (HIGH / LOW) ** (1 - y / H), k = Math.min(bins - 1, Math.round(hz / df)); for (let x = 0; x < W; x++) { const v = Math.max(0, 1 + (P[Math.min(T - 1, x / W * T | 0) * bins + k] - top) / 58), o = (y * W + x) * 4; img.data[o] = 250 - 205 * v; img.data[o + 1] = 247 - 190 * v; img.data[o + 2] = 238 - 165 * v; img.data[o + 3] = 255; } }
  g.putImageData(img, 0, 0);
  const secs = T * dt; g.lineWidth = 4; g.strokeStyle = '#c8350f'; g.fillStyle = '#c8350f'; g.font = '600 20px system-ui';
  for (const [i, ph] of score.phrases.entries()) {
    g.globalAlpha = 1; g.fillText(i + 1, ph.t / secs * W + 2, 20);
    for (const n of ph.notes) { if (n.rest) continue; const e = found.events.find((v) => n.t >= v.t - 1e-6 && n.t < v.t + v.d + 1e-6); if (!e) continue; const q = [...e.points].reverse().find((v) => e.t + v.t <= n.t + 1e-6) || e.points[0], x0 = n.t / secs * W, x1 = Math.max(x0 + 3, n.end / secs * W);
      for (const p of n.trill ? [q.p, e.upper] : [q.p]) { const y = yOf(hzOf(p), H); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); } }
  }
}

function stop() { if (playing) { for (const n of playing.nodes) { try { n.onended = null; n.stop(); } catch {} } playing.out.disconnect(); playing = null; } cancelAnimationFrame(raf); $('head').style.opacity = 0; $('play').textContent = 'Play the score'; $('hear').textContent = 'Play the recording'; }
function begin(which, out, nodes, t0, secs, where) {
  playing = { which, out, nodes }; $(which).textContent = 'Stop'; const total = clip.length / SR;
  const tick = () => { const t = ctx.currentTime - t0; if (t > secs + 0.1) { stop(); return; } $('head').style.opacity = 1; $('head').style.left = Math.min(1, Math.max(0, where(t) / total)) * 100 + '%'; raf = requestAnimationFrame(tick); }; tick();
}

$('hear').onclick = async () => {
  if (playing?.which === 'hear') return stop(); stop(); const ac = context(); await ac.resume();
  const slow = +$('slow').value, b = ac.createBuffer(1, clip.length, SR), s = ac.createBufferSource(), out = ac.createGain(); b.copyToChannel(clip, 0); let pk = 0.01; for (const v of clip) pk = Math.max(pk, Math.abs(v)); out.gain.value = Math.min(20, 0.7 / pk);
  s.buffer = b; s.playbackRate.value = 1 / slow; s.connect(out).connect(ac.destination); const t0 = ac.currentTime + 0.05; s.start(t0); begin('hear', out, [s], t0, clip.length / SR * slow, (t) => t / slow);
};

$('play').onclick = async () => {
  if (playing?.which === 'play') return stop(); stop(); const ac = context(); await ac.resume();
  const out = ac.createGain(), nodes = [], t0 = ac.currentTime + 0.08, up = PLAYERS[score.player].sounds, marks = []; out.gain.value = 0.4; out.connect(ac.destination);
  const wave = ac.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, 0.28, 0.12, 0.05, 0.02])); let at = 0;
  const tone = (m, a, b, slideTo) => { const o = ac.createOscillator(), g = ac.createGain(); o.setPeriodicWave(wave); o.frequency.setValueAtTime(hzOf(m + up), a); if (slideTo != null) { o.frequency.setValueAtTime(hzOf(m + up), a + (b - a) * 0.6); o.frequency.exponentialRampToValueAtTime(hzOf(slideTo + up), b); } g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(1, a + 0.015); g.gain.setValueAtTime(0.85, Math.max(a + 0.016, b - 0.03)); g.gain.linearRampToValueAtTime(0, b); o.connect(g).connect(out); o.start(a); o.stop(b + 0.02); nodes.push(o); };
  for (const ph of score.phrases) {
    for (const [i, n] of ph.notes.entries()) {
      const a = t0 + at + n.q * score.unit, b = a + n.len * score.unit; if (n.rest) continue; marks.push([a - t0, n.t]);
      const k = n.grace?.length || 0, gl = Math.min(0.05, (b - a) / (2 * k + 1)); (n.grace || []).forEach((m, j) => tone(m, a + j * gl, a + (j + 1) * gl)); const s = a + k * gl;
      if (n.trill) { const st = 0.075; for (let t = s, j = 0; t < b - 0.03; t += st, j++) tone(j % 2 ? n.m : n.up, t, Math.min(b, t + st)); } else tone(n.m, s, b - (n.slide ? 0 : 0.01), n.slide ? ph.notes[i + 1]?.m : null);
    }
    const last = ph.notes[ph.notes.length - 1]; at += (last.q + last.len) * score.unit; marks.push([at, ph.end]); at += Math.min(1.5, ph.gap * score.slow);
  }
  begin('play', out, nodes, t0, at, (t) => { let i = 0; while (i < marks.length - 1 && marks[i + 1][0] <= t) i++; const [a, x] = marks[i], [b, y] = marks[i + 1] || [a + 1, x]; return x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a || 1))); });
};

const save = (text, type, ext) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = ($('title').value.trim() || 'bird').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-') + ext; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); };
const naming = () => ({ title: $('title').value, credit: info.by ? `after a recording by ${info.by} (${info.licence})` : '' });
$('xml').onclick = () => save(toMusicXML(score, naming()), 'application/vnd.recordare.musicxml+xml', '.musicxml');
$('abc').onclick = () => save(toABC(score, naming()), 'text/vnd.abc', '.abc');
$('print').onclick = () => print();

for (const id of ['slow', 'player', 'detail', 'scale', 'title']) $(id).addEventListener('change', write);
for (const id of ['start', 'length', 'sens', 'low']) $(id).addEventListener('change', analyse);
$('start').addEventListener('input', () => { $('start-out').textContent = clock(+$('start').value); });
$('file').addEventListener('change', async (e) => { const f = e.target.files[0]; if (f) { $('bird').value = ''; $('low').value = 1000; await load(await f.arrayBuffer(), { name: f.name.replace(/\.[^.]+$/, '') }); } });
$('record').onclick = async () => {
  if (recorder) { recorder.stop(); return; }
  try {
    stop(); const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), bits = [], r = recorder = new MediaRecorder(stream);
    r.ondataavailable = (e) => bits.push(e.data); r.onstop = async () => { recorder = null; $('record').textContent = 'Record'; stream.getTracks().forEach((t) => t.stop()); $('bird').value = ''; await load(await new Blob(bits, { type: r.mimeType }).arrayBuffer(), { name: 'My recording' }); };
    r.start(); $('record').textContent = 'Stop recording'; say('Recording. Hold the device still and point it at the bird.');
  } catch { recorder = null; say('The microphone is not available. Allow it in the browser, or open a file.'); }
};
let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; write(); } });

const examples = await (await fetch(new URL('./examples.json', import.meta.url))).json();
for (const [i, e] of examples.entries()) $('bird').append(new Option(e.name, i));
const open = async (i) => { const e = examples[i]; $('low').value = e.name === 'Tawny owl' ? 350 : 1000; const r = await fetch(new URL(e.file, import.meta.url)); await load(await r.arrayBuffer(), e); };
$('bird').addEventListener('change', () => { if ($('bird').value !== '') open(+$('bird').value); });
for (const [k, v] of Object.entries(PLAYERS)) $('player').append(new Option(v.name, k));
for (const el of document.querySelectorAll('[data-wait]')) el.disabled = false;
const asked = new URLSearchParams(location.search).get('bird'), first = Math.max(0, examples.findIndex((e) => e.name.toLowerCase().replace(/ /g, '-') === asked)); $('bird').value = first; await open(first);
window.__notation = { state: () => ({ score, events: found?.events.length, playing: playing?.which }) };
