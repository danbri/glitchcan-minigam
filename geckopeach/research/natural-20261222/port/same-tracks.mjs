// src/net-voice.js against the Python network: largest difference of each track, as a part of its range.
//   node same-tracks.mjs <dump.json of dump.py> <weights.bin> [out dir for control files] [sample rate] [voice in the file]     control files: tract/live.mjs makes the sound
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { NetModel, NetScore, Utterance, fill, wordData } from '../../../src/net-voice.js'
const [dump, bin, out, fs = '48000', voice] = process.argv.slice(2), J = JSON.parse(readFileSync(dump)), b = readFileSync(bin), M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), voice); if (out) mkdirSync(out, { recursive: true })
const names = M.head.outputs, big = names.map(() => 0), sum = names.map(() => 0); let n = 0, fb = 0, ms = 0, sec = 0
for (const [id, d] of Object.entries(J)) {
  const phrases = [{ words: d.w.map((w) => ({ func: w.func, phones: w.phones.map(([p, s]) => ({ p, stress: s })) })) }], words = wordData(phrases); let q = 0
  d.w.forEach((w) => w.phones.forEach(() => { words[q].last = 0; q++ })); q = 0 // "last" comes from the phrases of the text; dump.py keeps it for each word
  for (const w of d.w) { const vs = w.phones.map(([p], i) => (M.phone[p] >= 1 && M.phone[p] <= 15 ? i : -1)).filter((i) => i >= 0), lv = vs.length ? vs[vs.length - 1] : 0; w.phones.forEach((_, i) => { words[q++].last = +(w.last > 0 && i >= lv) }) }
  const inp = { al: d.al, words, gci: d.gci, dur: d.dur, level: d.level, habits: d.habits, planner: (i) => [d.x[Math.min(i, d.x.length - 1)], d.src[Math.min(i, d.x.length - 1)]], ...(d.rel ? { rel: d.rel.map(([from, open, v, depth]) => ({ from, open, voiced: +v, depth, stop: { P: 0, T: 1, K: 2, B: 3, D: 4, DX: 4, G: 5, CH: 6, JH: 7 }[d.al.find((a) => Math.abs(a[1] - from) < 1e-6)[0]] })) } : {}) }, u = new Utterance(M, inp)
  const t = process.cpuUsage(), r = []; for (let i = 0; i < u.n; i++) r.push(u.raw(i)); const c = process.cpuUsage(t); ms += (c.user + c.system) / 1000; sec += d.dur
  for (let i = 0; i < u.n; i++) { const f = u.input(i); d.flt[i].forEach((v, j) => (fb = Math.max(fb, Math.abs(v - f[80 + j]))))
    names.forEach((k, j) => { const e = Math.abs(M.value(j, r[i][j]) - d.out[k][i]) / (M.span[j] || 1); big[j] = Math.max(big[j], e); sum[j] += e * e }); n++ }
  if (out) { const S = new NetScore(M, [{ ...inp, at: 0 }], u.n + 3, d.gci.filter((g) => g > 0.001), +fs), k = S.empty(); let p; while ((p = S.next(37))) fill(k, S.names, p); k.dur = d.dur
    writeFileSync(`${out}/${id}.json`, JSON.stringify(k, (_, z) => (ArrayBuffer.isView(z) ? Array.from(z) : z))) }
}
console.log('sentences', Object.keys(J).length, 'steps', n, '| largest difference of a feature', fb.toExponential(1), '| network', (sec * 1000 / ms).toFixed(0), 'x real time, one core')
console.log(names.map((k, j) => `${k} ${big[j].toExponential(1)} (rms ${Math.sqrt(sum[j] / n).toExponential(1)})`).join('\n')); console.log('LARGEST', Math.max(...big).toExponential(2), names[big.indexOf(Math.max(...big))])
