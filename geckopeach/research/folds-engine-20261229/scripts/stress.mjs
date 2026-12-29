// Many texts, voices, pitches, rates and switches with the repairs: finite, no new peak, no new click at starts, ends and in pauses. Node, src/ engine.
//   node stress.mjs [number of cases for each voice]
// Click: the largest step of the second difference (the sound over about 8 kHz) in the 3 ms round each change of loudness, against today's. Exit 1 if a value is not finite, the peak is over 0.8 and 10 % over today's, or a click is 1.5 times today's.
import { control, sound } from './parts.mjs'
const N = +(process.argv[2] || 12)
const TEXTS = ['Hello there. Is that clear enough?', 'She sells sea shells by the sea shore.', 'Peter Piper picked a peck of pickled peppers.', 'Shh. Hush, a soft fish. Ssss.', 'Ah! No. Oh, a.', 'His house has a huge hall, ahead, behind.', 'Big black bugs bled blue blood.', 'Hang on, king. The singer sang a long song.', 'Would you like tea, or coffee?', 'Zzz. Vivid zebras, very fuzzy vases.', 'Mm. Hmm.', 'One. Two. Three.']
const PX = [undefined, undefined, { breath: 1.5, folds: 1.5, effort: 1.5, melody: 1.3 }, { folds: 3, body: 3, effort: 3 }, { folds: -1, clarity: 2 }]
let seed = 5
const pick = (a) => a[(seed = (Math.imul(seed, 1103515245) + 12345) >>> 0, (seed >>> 8) % a.length)]
// largest sample, and the largest sharp step in quiet places (starts, ends, pauses: where 10 ms before or after are under -46 dB)
function look(y) {
  let peak = 0, bad = 0, sharp = 0
  const B = 480, n = Math.floor(y.length / B), e = new Float64Array(n)
  for (let b = 0; b < n; b++) for (let i = b * B; i < (b + 1) * B; i++) { const a = Math.abs(y[i]); if (!Number.isFinite(y[i])) bad++; if (a > peak) peak = a; if (a > e[b]) e[b] = a }
  for (let b = 1; b < n - 1; b++) if (e[b] < 0.1 && Math.min(e[b - 1], e[b + 1]) < 0.005) for (let i = b * B; i < (b + 1) * B; i++) sharp = Math.max(sharp, Math.abs(y[i + 1] - 2 * y[i] + y[i - 1]))
  return { peak, bad, sharp }
}
let fails = 0
for (const voice of ['man3', 'woman2', 'man2']) for (const repair of [1, 2]) {
  const m = { peak: 0, was: 0, bad: 0, sharp: 0, before: 0, more: 0 }
  for (let i = 0; i < N; i++) {
    const text = TEXTS[i % TEXTS.length], o = { rate: pick([0.6, 1, 1.3, 1.6]), pitch: pick([0.6, 0.7, 0.8, 0.9, 1, 1.2, 1.4]), physics: pick(PX) }
    const a = look(sound(control(voice, text, o).c)), b = look(sound(control(voice, text, { ...o, repair }).c))
    m.peak = Math.max(m.peak, b.peak); m.was = Math.max(m.was, a.peak); m.bad += b.bad; m.sharp = Math.max(m.sharp, b.sharp); m.before = Math.max(m.before, a.sharp)
    m.more = Math.max(m.more, b.peak / a.peak)
  }
  // The peak and the sharpest step are measured against today.
  if (m.bad || m.peak > Math.max(0.8, 1.1 * m.was) || m.sharp > 1.5 * m.before) fails++, console.log('FAIL')
  console.log(`${voice} repair ${repair}: ${N} cases, not finite ${m.bad}, peak ${m.peak.toFixed(2)} (today ${m.was.toFixed(2)}, most growth x${m.more.toFixed(2)}), sharpest step in quiet places ${m.sharp.toFixed(4)} (today ${m.before.toFixed(4)})`)
}
process.exitCode = fails ? 1 : 0
