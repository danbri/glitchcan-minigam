// The clips of man 3 for a browser that cannot run the voice (index.html, "Other ways to hear it"), the finished clips of woman 2 and man 2 and the pairs
// "Then and now" (details.html), made again from the voice files in the tree with one command:
//   nice -n 12 node geckopeach/tools/make-home-clips.mjs
// Run it after each change of data/net-man2.bin, data/net-man3.bin, data/net-voices.bin, data/prosody-man.json or src/. Needs node and ffmpeg; about one minute.
// From text only, by the page's own code (the network voices with research/natural-20261222/join/say.mjs, the rule voices with render.mjs).
// First render, the page's own seed: do not choose sentences or renders by sound or score, the page says so.
// Loudness: ITU-R BS.1770 (ffmpeg ebur128), one value for all clips, at most 1.5 dB under full scale. No other change of the sound.
// Writes bench/home/*.mp3 (mono, 96 kbit/s) and bench/home/home.json (texts, order, checksums), for the record. The texts are also in index.html and details.html: tools/details-check.mjs compares them.
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeWav } from './analysis.mjs'
import { renderText } from './render.mjs'

// The samples of a file of writeWav (16 bit, mono, header of 44 bytes).
const samples = (f) => {
  const b = readFileSync(f)
  return Float32Array.from({ length: (b.length - 44) >> 1 }, (_, i) => b.readInt16LE(44 + 2 * i) / 32767)
}
const G = fileURLToPath(new URL('../', import.meta.url))
const OUT = G + 'bench/home/'
// The network voices: weights file, name in that file (as FILES in src/net-player.js).
const NET = { man3: ['net-man3.bin', 'man'], woman2: ['net-voices.bin', 'woman'], man2: ['net-man2.bin'] }
// Rate and pitch of the page (index.html): man 3 as the owner set him by ear on 2026-12-24; the others 1 and 1.
const OWN = { man3: ['rate=1.3', 'pitch=0.8'] }
const NEW = {
  man3: ['Good morning. The kettle is on, if you would like some tea.', 'What time does the last train leave tonight?', 'It rained on the way home, so I hung my coat by the radiator.', 'The corner shop closes at half past five.'],
  woman2: ['Thank you for coming. Please take a seat by the window.', 'Did anyone remember to feed the cat?', 'We planted beans in March, and now they are taller than the fence.', 'If the weather stays dry, we could eat outside tomorrow.'],
  man2: ['The library opens at ten on Saturdays.', 'Do you want to walk, or shall we take a taxi?'],
}
const PAIRS = [
  { then: 'man', now: 'man3', text: 'My neighbour plays the piano every evening after dinner.' },
  { then: 'woman', now: 'woman2', text: 'The baker saved two loaves of bread for us.' },
]

const clips = [] // { id, voice, text }
for (const [voice, texts] of Object.entries(NEW)) texts.forEach((text, i) => clips.push({ id: `${voice}-${i + 1}`, voice, text }))
PAIRS.forEach((p, i) => ['then', 'now'].forEach((k) => clips.push({ id: `pair${i + 1}-${k}`, voice: p[k], text: p.text })))

const W = mkdtempSync(join(tmpdir(), 'geckopeach-home-'))
for (const [voice, [file, name]] of Object.entries(NET)) {
  const mine = Object.fromEntries(clips.filter((c) => c.voice === voice).map((c) => [c.id, c.text]))
  writeFileSync(`${W}/${voice}.json`, JSON.stringify(mine))
  execFileSync(process.execPath, [G + 'research/natural-20261222/join/say.mjs', G + 'data/' + file, `${W}/${voice}.json`, W + '/' + voice, ...(name ? ['voice=' + name] : []), ...(OWN[voice] || [])], { stdio: ['ignore', 'inherit', 'inherit'] })
  const info = JSON.parse(readFileSync(`${W}/${voice}/info.json`))
  for (const c of clips) if (c.voice === voice) {
    const { unknown, byRules, phones } = info[c.id]
    if (unknown.length || byRules.length) throw new Error(`${c.id}: not in the dictionary or not known to the network: ${[...unknown, ...byRules]}`)
    c.end = phones.at(-1)[2]
    c.x = samples(`${W}/${voice}/${c.id}.wav`)
  }
}
for (const c of clips) if (!c.x) {
  const { score, audio } = renderText(c.text, c.voice)
  c.x = audio
  c.end = score.segments.filter((s) => s.p !== '_').at(-1).t1
}

const FS = 48000
const ffmpeg = (...a) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...a], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error('ffmpeg: ' + (r.error || r.stderr))
  return r.stderr
}
const level = (f) => {
  const e = ffmpeg('-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-').split('Summary:')[1]
  return { lufs: +/I:\s+(-?[\d.]+) LUFS/.exec(e)[1], peak: +/Peak:\s+(-?[\d.]+) dBFS/.exec(e)[1] }
}
// Speech with 0.12 s before it and 0.25 s after its last sound, short fades.
for (const c of clips) {
  const pad = 0.1 * FS
  const n = Math.min(c.x.length, Math.round((c.end + 0.12) * FS))
  const y = new Float32Array(pad + n + 0.13 * FS)
  const fade = 0.02 * FS
  for (let i = 0; i < n; i++) y[pad + i] = c.x[i] * Math.min(1, i / fade, (n - i) / fade)
  c.y = y
  c.wav = `${W}/${c.id}.wav`
  // 16 bit: a level of its own first, so that no peak is cut
  const pk = y.reduce((a, v) => Math.max(a, Math.abs(v)), 0)
  if (!(pk > 0.01) || !Number.isFinite(pk)) throw new Error(c.id + ': no sound')
  c.y = y.map((v) => (v * 0.5) / pk)
  writeWav(c.wav, c.y, FS)
  c.level = level(c.wav)
}
const goal = Math.min(-16, ...clips.map((c) => c.level.lufs - 1.5 - c.level.peak))
mkdirSync(OUT, { recursive: true })
const home = { files: {}, lufs: +goal.toFixed(1), clips: {}, voices: NEW, pairs: PAIRS }
for (const f of ['net-man2.bin', 'net-man3.bin', 'net-voices.bin']) home.files[f] = createHash('sha256').update(readFileSync(G + 'data/' + f)).digest('hex').slice(0, 12)
const keep = new Set(['home.json'])
let bytes = 0
for (const c of clips) {
  const g = 10 ** ((goal - c.level.lufs) / 20)
  writeWav(c.wav, c.y.map((v) => v * g), FS)
  const f = c.id + '.mp3'
  keep.add(f)
  ffmpeg('-i', c.wav, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', '-id3v2_version', '0', '-fflags', '+bitexact', '-flags:a', '+bitexact', OUT + f)
  const b = readFileSync(OUT + f)
  const l = level(OUT + f)
  bytes += b.length
  home.clips[c.id] = createHash('sha256').update(b).digest('hex').slice(0, 8) // ?v= of the page: a new sound gets a new address
  console.log(`${f.padEnd(16)} ${(c.y.length / FS).toFixed(1)} s  ${l.lufs.toFixed(1)} LUFS  peak ${l.peak.toFixed(1)} dB  ${c.text}`)
}
for (const f of readdirSync(OUT)) if (!keep.has(f)) rmSync(OUT + f)
writeFileSync(OUT + 'home.json', JSON.stringify(home, null, 1) + '\n')
rmSync(W, { recursive: true })
console.log(`${clips.length} clips, ${(bytes / 1024).toFixed(0)} KB, all at ${goal.toFixed(1)} LUFS. Voice files:`, home.files)
