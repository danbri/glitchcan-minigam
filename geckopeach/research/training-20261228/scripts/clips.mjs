// WAV files of say.mjs -> small MP3 files, all at -20 LUFS, so that loudness does not decide.   node clips.mjs <folder of the renders> <out> <ids> <name> ...
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { loudness } from '/home/user/wt-ci-sound/geckopeach/ci/judge.mjs'
const [dir, out, ids, ...names] = process.argv.slice(2)
for (const n of names) { mkdirSync(`${out}/${n}`, { recursive: true })
  for (const id of ids.split(',')) { const f = `${dir}/${n}/${id}.wav`, l = loudness(f), g = Math.min(-20 - l.lufs, -1.5 - l.peak)
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', f, '-af', `volume=${g.toFixed(2)}dB,adelay=100`, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', '-id3v2_version', '0', `${out}/${n}/${id}.mp3`]) } }
