// Faults that a program can find in clips. It says nothing about natural or not natural: no judge of ours agrees with the owner's ear.
//   node geckopeach/ci/judge.mjs <folder with <text id>.wav or .mp3> [--out judge.json] [--reference file.json] [--save-reference]
// Words: share of wrong words of the texts in texts.json (faster-whisper base.en, tools/whisper-score.py). Level (LUFS), longest silence inside a clip, clicks, values that are not finite.
// Marks, fixed before the first leg (README.md): 'words worse' = more than 1 point over today's man 3 (ci/reference.json) on the same texts;
// 'fault' = no sound, not finite, a silence over 1 s inside a sentence, more than 2 clicks over the reference in the whole set, or a length under 0.5 or over 2 times the reference.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = fileURLToPath(new URL('./', import.meta.url))
const REFERENCE = HERE + 'reference.json'
const FS = 48000

export function loudness(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-nostdin', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' })
  const e = (r.stderr || '').split('Summary:')[1] || ''
  const n = (re) => { const m = re.exec(e); return m ? +m[1] : NaN }
  return { lufs: n(/I:\s+(-?[\d.]+) LUFS/), peak: n(/Peak:\s+(-?[\d.]+) dBFS/) }
}
const samples = (file) => {
  const b = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(FS), '-'], { maxBuffer: 1 << 28 })
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)))
}
// A click: one second difference far above its neighbours of 4 ms on both sides.
export function clicks(x) {
  let peak = 0
  for (const v of x) peak = Math.max(peak, Math.abs(v))
  const d = new Float32Array(x.length)
  for (let i = 2; i < x.length; i++) d[i] = Math.abs(x[i] - 2 * x[i - 1] + x[i - 2])
  const W = 192
  let n = 0
  for (let i = W; i < x.length - W; i++) {
    if (d[i] < 0.03 * peak) continue
    let near = 0
    for (let j = i - W; j < i - 4; j++) near = Math.max(near, d[j])
    for (let j = i + 5; j < i + W; j++) near = Math.max(near, d[j])
    if (d[i] > 5 * near) { n++; i += W }
  }
  return n
}
function measure(file) {
  const x = samples(file)
  let bad = 0
  let peak = 0
  for (const v of x) if (Number.isFinite(v)) peak = Math.max(peak, Math.abs(v)); else bad++
  const loud = []
  for (let i = 0; i + 480 <= x.length; i += 480) {
    let e = 0
    for (let j = i; j < i + 480; j++) e += x[j] * x[j]
    loud.push(Math.sqrt(e / 480) > peak * 0.006)
  }
  const a = loud.indexOf(true)
  const b = loud.lastIndexOf(true)
  let gap = 0
  for (let i = a, run = 0; i <= b && a >= 0; i++) { run = loud[i] ? 0 : run + 1; gap = Math.max(gap, run) }
  return { seconds: +(Math.max(0, b - a + 1) / 100).toFixed(2), peak: +peak.toFixed(4), lufs: loudness(file).lufs, silence: gap / 100, clicks: clicks(x), bad }
}
// Wrong words with the recogniser of the harness; null if it cannot run.
function words(files, texts) {
  const work = mkdtempSync(join(tmpdir(), 'gecko-judge-'))
  try {
    const list = Object.entries(files).map(([id, f]) => {
      const file = `${work}/${id}.wav`
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', f, '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', file])
      return { engine: 'page', kind: 'sentence', id, text: texts[id], file }
    })
    writeFileSync(work + '/manifest.json', JSON.stringify(list))
    execFileSync('python3', ['-I', HERE + '../tools/whisper-score.py', work, '--model', 'base.en', '--jobs', '1'], { stdio: ['ignore', 'ignore', 'inherit'], timeout: 20 * 60000 })
    return Object.fromEntries(JSON.parse(readFileSync(work + '/whisper.json')).rows.map((r) => [r.id, { wrong: r.edits, words: r.words, heard: r.hyp }]))
  } catch (e) {
    console.error('no count of words:', e.message)
    return null
  } finally {
    rmSync(work, { recursive: true })
  }
}
export function judge(folder, reference = REFERENCE, given = null) {
  const T = given ? null : JSON.parse(readFileSync(HERE + 'texts.json'))
  const texts = given ?? { ...T.clips, ...T.words }
  const files = {}
  for (const f of readdirSync(folder)) { const m = /^(\w+)\.(wav|mp3)$/.exec(f); if (m && texts[m[1]]) files[m[1]] = folder + '/' + f }
  const ids = Object.keys(files)
  if (!ids.length) return { measures: {}, marks: ['fault'], why: ['no clips'], clips: {} }
  const clips = Object.fromEntries(ids.map((id) => [id, measure(files[id])]))
  const heard = words(files, texts)
  if (heard) for (const id of ids) Object.assign(clips[id], heard[id])
  const ref = reference && existsSync(reference) ? JSON.parse(readFileSync(reference)) : null
  const sum = (k, o = clips, l = ids) => l.reduce((s, id) => s + (o[id]?.[k] || 0), 0)
  const share = (o, l) => (100 * sum('wrong', o, l)) / sum('words', o, l)
  const same = ref ? ids.filter((id) => ref.clips[id]) : []
  const why = []
  for (const id of ids) {
    const c = clips[id]
    if (c.bad) why.push(id + ': values that are not finite')
    if (!(c.peak > 0.01)) why.push(id + ': no sound')
    if (c.silence > 1) why.push(`${id}: silence of ${c.silence} s inside`)
    const r = ref?.clips[id]
    if (r && (c.seconds < 0.5 * r.seconds || c.seconds > 2 * r.seconds)) why.push(`${id}: ${c.seconds} s, today ${r.seconds} s`)
  }
  if (sum('clicks') > 2 + (ref ? sum('clicks', ref.clips, same) : 0)) why.push(sum('clicks') + ' clicks')
  const marks = why.length ? ['fault'] : []
  const measures = { level_lufs: +(sum('lufs') / ids.length).toFixed(1), clicks: sum('clicks'), longest_silence_s: Math.max(...ids.map((id) => clips[id].silence)), seconds: +sum('seconds').toFixed(1) }
  if (heard) {
    measures.words_wrong_percent = +share(clips, ids).toFixed(2)
    if (same.length && sum('words', ref.clips, same)) {
      measures.words_wrong_today_percent = +share(ref.clips, same).toFixed(2)
      if (share(clips, same) - share(ref.clips, same) > 1) { marks.push('words worse'); why.push(`words wrong ${share(clips, same).toFixed(1)} %, today ${share(ref.clips, same).toFixed(1)} %`) }
    }
  } else { marks.push('words not counted') }
  return { measures, marks, why, clips }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const option = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1] }
  const out = option('--out')
  const r = judge(args.find((a) => !a.startsWith('--')), option('--reference'))
  const text = JSON.stringify(r, null, 1) + '\n'
  if (out) writeFileSync(out, text)
  if (args.includes('--save-reference')) writeFileSync(REFERENCE, text)
  console.log(JSON.stringify({ measures: r.measures, marks: r.marks, why: r.why }, null, 1))
}
