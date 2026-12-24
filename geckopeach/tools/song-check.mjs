// The song has no silent notes:  node geckopeach/tools/song-check.mjs [folder for WAV files]
// Each vowel of the demo tune (and of some hard syllables, a rest, a fast tempo) must be near the mean level of the vowels, and no two sounds may
// overlap in time. Why: skill geckopeach, "Singing".
import { renderSong } from './render.mjs'
import { writeWav } from './analysis.mjs'
import { VOICES } from '../src/voices.js'
import { VOWELS } from '../src/phonemes.js'
const n = (lyric, midi, beats = 1) => ({ lyric, midi, beats })
const TWINKLE = [n('twin', 60), n('kle', 60), n('twin', 67), n('kle', 67), n('lit', 69), n('tle', 69), n('star', 67, 2), n('how', 65), n('i', 65), n('won', 64), n('der', 64), n('what', 62), n('you', 62), n('are', 60, 2)]
const HARD = [n('strengths', 60), n('split', 62), n('hm', 64), n('', 0), n('next', 65), n('texts', 67, 0.5), n('la', 69, 0.5), n('sing', 67, 2)]
let bad = 0
for (const v of ['man', 'woman', 'boy', 'girl', 'man168']) for (const [name, tune, bpm] of [['twinkle', TWINKLE, 96], ['hard', HARD, 96], ['fast', TWINKLE, 180]]) {
  const shift = VOICES[v].f0 < 150 ? -12 : 0
  const { score, audio } = renderSong(tune.map((x) => ({ ...x, midi: x.midi + shift })), v, 48000, bpm)
  const db = score.segments.map((s) => { let e = 0, k = 0; for (let i = Math.floor(s.t0 * 48000); i < s.t1 * 48000 && i < audio.length; i++, k++) e += audio[i] ** 2; return 10 * Math.log10(e / Math.max(1, k) + 1e-12) })
  const vowel = score.segments.map((s, i) => [s, db[i]]).filter(([s]) => VOWELS.has(s.p))
  const mean = vowel.reduce((a, x) => a + x[1], 0) / vowel.length
  const quiet = vowel.filter(([, d]) => d < mean - 12), over = score.segments.filter((s, i) => i && s.t0 < score.segments[i - 1].t1 - 1e-6), few = tune.filter((x) => x.lyric).length - vowel.length
  const no = !audio.every(Number.isFinite)
  if (quiet.length || over.length || few || no) bad++
  console.log(quiet.length || over.length || few || no ? 'FAULT' : 'ok   ', v, name, `${vowel.length} vowels, mean ${mean.toFixed(0)} dB, lowest ${Math.min(...vowel.map((x) => x[1])).toFixed(0)} dB`, quiet.map(([s, d]) => `${s.p} at ${s.t0.toFixed(1)} s ${d.toFixed(0)} dB`).join(', '), over.length ? `${over.length} overlaps` : '', few ? `${few} notes with no vowel` : '')
  if (process.argv[2]) writeWav(`${process.argv[2]}/song-${v}-${name}.wav`, audio, 48000)
}
console.log(bad ? `${bad} faults` : 'all passed'); process.exit(bad ? 1 : 0)
