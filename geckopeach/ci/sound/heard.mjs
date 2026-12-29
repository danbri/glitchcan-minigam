// The clips of heard.py at one loudness, for a later blind test: <out>/heard/<kind>-<id>.flac (16 kHz, nothing lost) and heard/clips.json { texts, kinds, wrong words }.
//   node heard.mjs <folder of heard.py> <out>
// copy/<id>.flac = the full copy of four of these sentences by the engine (all controls fitted to the recording, fit B of 24 December, training copy of the engine): the best that the engine can do today.
// Loudness -20 LUFS for all; where a peak would go over -1.5 dB, all clips of that sentence get the same lower loudness. The words test finds faults only; it does not say that a voice is natural.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { judge, loudness } from '../judge.mjs'
const [from, out] = process.argv.slice(2)
const texts = JSON.parse(readFileSync(from + '/texts.json'))
const kinds = ['recording', 'copy', 'today', 'hear']
const COPY = fileURLToPath(new URL('./copy/', import.meta.url))
mkdirSync(from + '/copy', { recursive: true })
const has = (k, id) => k !== 'copy' || existsSync(`${COPY}${id}.flac`)
for (const id of Object.keys(texts)) if (has('copy', id)) execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', `${COPY}${id}.flac`, '-c:a', 'pcm_f32le', `${from}/copy/${id}.wav`])
mkdirSync(out + '/heard', { recursive: true })
const level = {}
for (const id of Object.keys(texts)) {
  const here = kinds.filter((k) => has(k, id))
  const l = Object.fromEntries(here.map((k) => [k, loudness(`${from}/${k}/${id}.wav`)]))
  for (const k of here) if (!Number.isFinite(l[k].lufs)) throw new Error(`${k} ${id}: no loudness`)
  level[id] = Math.min(-20, ...here.map((k) => l[k].lufs - l[k].peak - 1.5))
  for (const k of here) execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', `${from}/${k}/${id}.wav`, '-af', `volume=${(level[id] - l[k].lufs).toFixed(2)}dB`, '-c:a', 'flac', '-sample_fmt', 's16', '-map_metadata', '-1', `${out}/heard/${k}-${id}.flac`])
}
const found = Object.fromEntries(kinds.map((k) => [k, judge(`${from}/${k}`, null, texts)]))
writeFileSync(out + '/heard/clips.json', JSON.stringify({ about: 'Recorded held-out sentences of the man bdl (CMU ARCTIC). recording = the real man; today = the network of the homepage; hear = the network that gets the sound picture of the recording; copy (four sentences) = the best copy that the engine can make. Same times, pitch and loudness. Not text to speech.', texts, kinds, lufs: level, judge: found }, null, 1) + '\n')
const h = found.hear
writeFileSync(out + '/judge.json', JSON.stringify({ measures: { ...h.measures, words_wrong_recording_percent: found.recording.measures.words_wrong_percent, words_wrong_today_percent: found.today.measures.words_wrong_percent }, marks: h.marks, why: h.why, clips: h.clips }, null, 1) + '\n')
console.log('heard:', JSON.stringify(Object.fromEntries(kinds.map((k) => [k, found[k].measures]))), 'marks:', h.marks.join(', ') || 'none')
