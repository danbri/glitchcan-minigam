// Renders words to WAV with the page's own physics and sound, and measures them. node tools/clips.mjs <out folder> [mode] [word...]
// A word is v1,c,v2 with numbers as in the page address (IY IH EH AE AA AO UH UW; b d g). Add ,wet for the wetness.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { Speech, pick } from '../../docs/studies/tonguegym/synth.js'
const dir = process.argv[2], mode = +(process.argv[3] ?? 0), words = process.argv.slice(4).length ? process.argv.slice(4) : ['4,1,0', '0,2,4', '4,0,4', '7,1,3', '2,2,5'], RATE = 24000
const V = ['IY', 'IH', 'EH', 'AE', 'AA', 'AO', 'UH', 'UW'], C = 'bdg', page = new URL('../../docs/studies/tonguegym/', import.meta.url)
const w = (await WebAssembly.instantiate(readFileSync(new URL('tonguegym.wasm', page)), {})).instance.exports
let pol = null; try { pol = readFileSync(new URL('policy.bin', page)) } catch { } if (pol) { const p = w.alloc(pol.length); new Uint8Array(w.memory.buffer).set(pol, p); w.init(p, pol.length) } else w.init(0, 0)
mkdirSync(dir, { recursive: true }); const tick = () => { const p = w.tick(); return new Float32Array(w.memory.buffer, p, 600).slice() }
/** Formants of 50 ms of sound: linear prediction on 8 kHz sound, roots by a peak search of the envelope. */
function lpc(x, at, rate) {
  const q = 3, n = 400, y = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = -12; k <= 12; k++) s += (x[at + (i - n / 2) * q + k] || 0) * (k ? Math.sin(Math.PI * k / q) / (Math.PI * k / q) : 1) * (.5 + .5 * Math.cos(Math.PI * k / 13)); y[i] = s } for (let i = n - 1; i > 0; i--) y[i] -= .9 * y[i - 1]
  for (let i = 0; i < n; i++) y[i] *= .54 - .46 * Math.cos(2 * Math.PI * i / (n - 1)); const P = 10, r = []; for (let k = 0; k <= P; k++) { let s = 0; for (let i = k; i < n; i++) s += y[i] * y[i - k]; r.push(s) } let a = [1], e = r[0] * 1.0001; for (let i = 1; i <= P; i++) { let s = 0; for (let j = 0; j < i; j++) s += a[j] * r[i - j]; const k = -s / e, b = [...a, 0]; for (let j = 0; j <= i; j++) b[j] += k * (a[i - j] || 0); a = b; e *= 1 - k * k }
  const f = rate / q, m = h => { let c = 0, s = 0; a.forEach((v, i) => { c += v * Math.cos(2 * Math.PI * h * i / f); s -= v * Math.sin(2 * Math.PI * h * i / f) }); return -Math.log(c * c + s * s) }, out = []; for (let h = 200; h < 3700; h += 10) if (m(h) > m(h - 10) && m(h) >= m(h + 10)) out.push(h); return out }
console.log('| word | judged correct | level in the closure, dB from the vowels | pitch asked | heard peaks at vowel 1 (tube F1 F2 F3) | heard peaks at vowel 2 (tube F1 F2 F3) |\n|---|---|---:|---:|---|---|')
for (const q of words) {
  const [a, c, b, wet = 1] = q.split(',').map(Number); w.body(1, 0, 0); w.wet(wet); for (let i = 0; i < 150; i++) tick(); const sp = new Speech(RATE, 3), out = []; w.say(a, c, b, mode, 14, 1); let end, seen = [], ended = 0
  for (let t = 0; t < 110; t++) { const s = tick(); seen.push(s); if (s[1] && !ended) ended = s[2] + 1; sp.push(pick(s)); const o = new Float32Array(RATE / 100); sp.render(o); out.push(...o) }
  const rms = (i, j) => Math.sqrt(out.slice(i, j).reduce((s, x) => s + x * x, 0) / (j - i)), S = t => Math.round(t * RATE / 100), s0 = seen[0], t1 = s0[6], t2 = s0[8], shut = seen.map((s, i) => s[9] <= .05 && i > t1 && i < t2 ? i : -1).filter(i => i >= 0)
  const loud = (rms(S(t1 - 2), S(t1 + 3)) + rms(S(t2 - 2), S(t2 + 3))) / 2, quiet = shut.length ? rms(S(shut[0] + 2), S(shut[shut.length - 1] + 2)) : NaN, F = t => `${lpc(out, S(t + 1), RATE).slice(0, 4).join(' ')} (${[10, 11, 12].map(i => Math.round(seen[t][i])).join(' ')})`
  const name = `${V[a]}-${C[c]}-${V[b]}${wet === 1 ? '' : wet < 1 ? '-dry' : '-flooded'}`; console.log(`| ${name} | ${ended === 2 ? 'yes' : 'no'} | ${(20 * Math.log10(quiet / loud)).toFixed(0)} (${shut.length * 10} ms) | ${Math.round(seen[t1][31])} | ${F(t1)} | ${F(t2)} |`)
  const pk = out.reduce((m, x) => Math.max(m, Math.abs(x)), 0), wav = Buffer.alloc(44 + out.length * 2); wav.write('RIFF', 0); wav.writeUInt32LE(36 + out.length * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(out.length * 2, 40); out.forEach((x, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x / pk * .8)) * 32767), 44 + 2 * i)); writeFileSync(`${dir}/${name}.wav`, wav); console.error(name, 'peak', pk.toFixed(3))
}
