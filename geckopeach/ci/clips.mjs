// The eight fixed sentences and the words test, said by the page's engine from any weights, then judged.
//   node geckopeach/ci/clips.mjs <net.bin> <out dir> [key=value ...]
// key=value go to research/natural-20261222/join/say.mjs (voice=man rate=1.3 pitch=0.8 as on the homepage are the normal values; pros=<other timing file>,
// src=file:///.../src/ for another copy of the engine, seed=...). For weights with one voice only, give voice= (empty).
// Writes <out>/clips/t1.mp3 ... t8.mp3 (all at one loudness) and <out>/judge.json { measures, marks, clips } (see judge.mjs).
// frame.mjs puts judge.json into result.json by itself. Exit code 0 also with a mark; 1 if the engine gives no sound at all. Needs node, ffmpeg, faster-whisper.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { judge, loudness } from './judge.mjs'

const G = fileURLToPath(new URL('../', import.meta.url))
const [net, out, ...more] = process.argv.slice(2)
if (!out) { console.error('node clips.mjs <net.bin> <out dir> [key=value ...]'); process.exit(2) }
const options = Object.entries({ voice: 'man', rate: '1.3', pitch: '0.8', ...Object.fromEntries(more.map((x) => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)])) })
const texts = JSON.parse(readFileSync(G + 'ci/texts.json'))
const work = mkdtempSync(join(tmpdir(), 'gecko-clips-'))
writeFileSync(work + '/texts.json', JSON.stringify({ ...texts.clips, ...texts.words }))
execFileSync(process.execPath, [G + 'research/natural-20261222/join/say.mjs', net, work + '/texts.json', work + '/wav', ...options.filter(([, v]) => v !== '').map(([k, v]) => k + '=' + v)], { stdio: 'inherit' })
const LUFS = -20 // all clips of all legs, so that loudness does not decide a comparison
mkdirSync(out + '/clips', { recursive: true })
for (const id of Object.keys(texts.clips)) {
  const l = loudness(`${work}/wav/${id}.wav`)
  const gain = Number.isFinite(l.lufs) ? Math.min(LUFS - l.lufs, -1.5 - l.peak) : 0
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', `${work}/wav/${id}.wav`, '-af', `volume=${gain.toFixed(2)}dB,adelay=100`, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', '-id3v2_version', '0', `${out}/clips/${id}.mp3`])
}
const r = judge(work + '/wav')
writeFileSync(out + '/judge.json', JSON.stringify(r, null, 1) + '\n')
console.log('judge:', JSON.stringify(r.measures), 'marks:', r.marks.join(', ') || 'none')
rmSync(work, { recursive: true })
