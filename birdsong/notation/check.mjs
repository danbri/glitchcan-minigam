// node birdsong/notation/check.mjs - sings known notes with the modelled voice, transcribes them, and compares.
import { render, SR, rng } from '../syrinx.js';
import { track, segment, arrange, toABC, toMusicXML } from './transcribe.js';
let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function room(x, snr, echo) { // background noise and a woodland echo
  const r = rng(9), y = new Float32Array(x.length + SR * 0.4), taps = Array.from({ length: 60 }, () => [(0.02 + 0.3 * r()) * SR | 0, (r() < 0.5 ? -1 : 1) * r()]); let n = 0;
  for (let i = 0; i < x.length; i++) { y[i] += x[i]; if (echo) for (const [d, g] of taps) y[i + d] += x[i] * g * echo * Math.exp(-d / SR * 9); }
  for (let i = 0; i < y.length; i++) { n += (r() * 2 - 1 - n) * 0.3; y[i] += n * 10 ** (-snr / 20); } return y;
}
const go = (x, o) => { const tr = track(x, SR), ev = segment(tr); return { ev, score: arrange(ev, o) }; };
for (const [name, mel, d, gap, snr, echo] of [
  ['blackbird range, dry', [95, 97, 93, 100, 98, 95, 91, 96], 0.12, 0.05, 60, 0],
  ['blackbird range, woodland echo and noise', [95, 97, 93, 100, 98, 95, 91, 96], 0.12, 0.05, 35, 0.22],
  ['high bird, 40 ms notes', [108, 111, 106, 113, 109, 112, 107, 110], 0.04, 0.03, 40, 0.12],
  ['low bird (owl, cuckoo)', [76, 72, 79, 74], 0.25, 0.1, 35, 0.15],
  ['repeated note', [101, 101, 101, 101, 101], 0.07, 0.04, 40, 0.12],
]) {
  const x = room(render(mel.map((m, i) => ({ t: 0.1 + i * (d + gap), d, f: [[0, hz(m)]] }))), snr, echo), { ev } = go(x), got = ev.flatMap((e) => e.points.map((p) => Math.round(p.p)));
  ok(got.join() === mel.join(), `${name}: ${got.join(' ')}`);
  const late = Math.max(...ev.flatMap((e) => e.points.map((p) => e.t + p.t)).slice(0, mel.length).map((t, i) => Math.abs(t - 0.1 - i * (d + gap)))); ok(late < 0.0155, `  onset error at most ${(late * 1000).toFixed(0)} ms`);
}
{ const { ev } = go(room(render([{ t: 0.1, d: 0.3, f: [[0, hz(95)]], warble: { rate: 40, depth: 0.12 } }, { t: 0.6, d: 0.25, f: [[0, hz(93)], [0.35, hz(93)], [0.55, hz(98)], [1, hz(98)]] }]), 40, 0.1));
  ok(ev[0].kind === 'trill' && Math.abs(ev[0].rate - 40) < 8, `warble: ${ev[0].kind}, ${ev[0].rate?.toFixed(0)} Hz, real 40 Hz`);
  ok(ev[1]?.points.map((p) => Math.round(p.p)).join() === '93,98', `glide: ${ev[1]?.points.map((p) => p.p.toFixed(1)).join(' to ')}, real 93 to 98`); }
{ const mel = [95, 97, 99, 100, 102], u = 0.03, x = render(mel.map((m, i) => ({ t: 0.1 + [0, 2, 4, 5, 6][i] * u * 1.5, d: [2, 2, 1, 1, 4][i] * u * 1.5 - 0.008, f: [[0, hz(m)]] })));
  const { score } = go(x, { player: 'voice', slow: 4 }), n = score.phrases[0].notes.filter((v) => !v.rest), rel = n.map((v) => v.m - n[0].m).join();
  ok(rel === '0,2,4,5,7' && n.every((v) => v.m >= 57 && v.m <= 76), `voice range: ${n.map((v) => v.m).join(' ')}, lengths ${n.map((v) => v.len).join(' ')}`);
  const abc = toABC(score, { title: 'Test' }), xml = toMusicXML(score, { title: 'A & B' }); ok(/^K:/m.test(abc), abc.split('\n').pop() || abc.trim().split('\n').pop()); ok((xml.match(/<note>/g) || []).length === (xml.match(/<\/note>/g) || []).length && xml.includes('A &amp; B'), 'MusicXML written'); }
process.exit(bad ? 1 : 0);
