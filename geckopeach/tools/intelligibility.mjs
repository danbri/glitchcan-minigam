// Closed-set word intelligibility for Geckopeach, against eSpeak NG (the
// engine behind speech synthesis in Chromium and Firefox on Linux).
// Renders word lists to WAV; tools/asr-score.py decodes them with
// PocketSphinx restricted to each list and prints accuracy.
//   pip install pocketsphinx scipy; apt-get install -y espeak-ng
//   node geckopeach/tools/intelligibility.mjs <outdir> && python3 geckopeach/tools/asr-score.py <outdir>
// A recogniser trained on natural speech is a rough judge of synthetic
// speech; read the numbers as a regression check, not as human scores.
// Method notes: the geckopeach skill, "Checks".
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderText } from './render.mjs'
import { writeWav } from './analysis.mjs'

export const LISTS = {
  vowels: ['heed', 'hid', 'hayed', 'head', 'had', 'hod', 'hawed', 'hoed', 'hood', "who'd", 'hud', 'heard'],
  onsets: ['bat', 'pat', 'mat', 'sat', 'fat', 'hat', 'that', 'cat', 'rat', 'vat', 'gnat', 'chat'],
  codas: ['cap', 'cab', 'cat', 'cad', 'can', 'cash', 'calf', 'cam', 'cast', 'catch'],
  digits: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
}

const out = process.argv[2]
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!out) throw new Error('usage: intelligibility.mjs <outdir>')
  const manifest = []
  const voices = (process.env.GECKO_VOICES || 'man,woman,boy,girl').split(',')
  for (const [list, words] of Object.entries(LISTS)) {
    for (const w of words) {
      for (const v of voices) {
        const dir = join(out, 'gecko-' + v)
        mkdirSync(dir, { recursive: true })
        const r = renderText(w + '.', v)
        let pk = 0
        for (const x of r.audio) pk = Math.max(pk, Math.abs(x))
        const a = r.audio.map((x) => (x * 0.7) / pk)
        const f = join(dir, `${list}-${w.replace("'", '')}.wav`)
        writeWav(f, a, 48000)
        manifest.push({ engine: 'gecko-' + v, list, word: w, file: f })
      }
      try {
        const dir = join(out, 'espeak')
        mkdirSync(dir, { recursive: true })
        const f = join(dir, `${list}-${w.replace("'", '')}.wav`)
        execFileSync('espeak-ng', ['-v', 'en-us', '-w', f, w])
        manifest.push({ engine: 'espeak', list, word: w, file: f })
      } catch {}
    }
  }
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1))
  console.log(manifest.length, 'files')
}
