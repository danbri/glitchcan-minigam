// node birdsong/check.mjs [out.wav]  - checks the voice without a browser.
import { render, harmonicLevels, SR } from './syrinx.js';
import { makeBird, makeMeasuredBird } from './blackbird.js';
import { readFileSync, writeFileSync } from 'node:fs';
let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
const pitchOf = (x) => { let f = -1, l = 0, c = 0; for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) { const t = i - x[i] / (x[i] - x[i - 1]); if (f < 0) f = t; else c++; l = t; } return c * SR / (l - f); };
for (const f of [1600, 2200, 3000, 6000]) for (const harmonics of [0, 0.3, 1]) {
  const x = render([{ t: 0, d: 0.5, f: [[0, f]], rich: 0.4 }], { harmonics }).slice(0.15 * SR, 0.35 * SR), got = pitchOf(x);
  const lv = harmonicLevels(x, got, 4).map((v) => v.toFixed(0));
  if (harmonics < 1) ok(Math.abs(1200 * Math.log2(got / f)) < 25, `${f} Hz, harmonics ${harmonics}: ${got.toFixed(0)} Hz, levels ${lv} dB`);
  else console.log('    ', f, 'Hz, harmonics 1: levels', lv.join(), 'dB');
}
// Medians measured in the 2024 recordings: second harmonic -27, -32, -35 dB.
for (const [f, real] of [[1700, -27], [2150, -32], [2800, -35.5]]) {
  const h2 = harmonicLevels(render([{ t: 0, d: 0.5, f: [[0, f]], rich: 0.4 }]).slice(0.15 * SR, 0.35 * SR), f, 2)[1];
  ok(Math.abs(h2 - real) < 4, `second harmonic at ${f} Hz: ${h2.toFixed(1)} dB, real bird ${real} dB`);
}
const t0 = performance.now(), parts = []; let peak = 0, finite = true, secs = 0;
const data = JSON.parse(readFileSync(new URL('./gestures.json', import.meta.url)));
const birds = [makeMeasuredBird(data, 1), makeBird(3)];
for (const bird of birds) for (let i = 0; i < 10; i++) { const x = render(bird.sing(i, { take: i }), { seed: i }); secs += x.length / SR; for (const v of x) { peak = Math.max(peak, Math.abs(v)); finite &&= isFinite(v); } parts.push(x, new Float32Array(SR)); }
ok(finite, 'all samples finite'); ok(peak > 0.3 && peak < 2, `peak ${peak.toFixed(2)}`);
const ms = performance.now() - t0; ok(ms < secs * 500, `${secs.toFixed(1)} s of song in ${ms.toFixed(0)} ms`);
if (process.argv[2]) {
  const n = parts.reduce((s, p) => s + p.length, 0), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let o = 44; for (const p of parts) for (const v of p) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * 0.7)) * 32767), o); o += 2; } writeFileSync(process.argv[2], b);
}
process.exit(bad ? 1 : 0);
