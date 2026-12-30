// The live page with the rhythm of real readers for the woman and the man, made from the newest page people-live-*.
//   node page.mjs <folder of that page> <new folder> <folder with new-voice-readers.*> [woman's form] [man's form]
// Only the changes of this branch go into the engine of that page (three-way merge against BASE), so later changes of others stay.
// Test: node ../../high-sounds-20261229/scripts/page-check.mjs <new folder>
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
const BASE = '79d4a8b37939' // wip/geckospeach-readers: the engine of people-live-7
const TAG = '20261230rhythm'
const [from, to, data, woman = 'airreal', man = 'presentreal2'] = process.argv.slice(2)
const root = new URL('../../../../', import.meta.url).pathname
const engine = root + 'geckopeach/'
cpSync(from, to, { recursive: true })
const work = mkdtempSync(tmpdir() + '/page-')
for (const name of ['new-voice.js', 'geckospeach.js']) {
  writeFileSync(work + '/base', execFileSync('git', ['-C', root, 'show', `${BASE}:geckopeach/${name}`]))
  writeFileSync(`${to}/engine/${name}`, execFileSync('git', ['merge-file', '-p', `${to}/engine/${name}`, work + '/base', engine + name])) // stops at a conflict
}
rmSync(work, { recursive: true })
for (const f of ['new-voice-readers.json', 'new-voice-readers.bin']) cpSync(`${data}/${f}`, `${to}/engine/data/${f}`)
const change = (file, ...pairs) => {
  let text = readFileSync(file, 'utf8')
  for (const [a, b] of pairs) {
    if (!text.includes(a)) throw new Error(`Not in ${file}: ${a}`)
    text = text.replace(a, b)
  }
  writeFileSync(file, text)
}
change(to + '/engine/new-voice.js', ["\n}\nconst OPEN = new Set(", `\n}
// The same persons with pauses, melody and speed of the sentences from many readers: research/real-rhythm-20261230/README.md
PEOPLE.womanrhythm = { ...PEOPLE.${woman}, reading: 'woman' }
PEOPLE.manrhythm = { ...PEOPLE.${man}, reading: 'man', softer: [7, 0.9] }
const OPEN = new Set(`])
const old = /new-voice\.js\?v=(\w+)/.exec(readFileSync(to + '/index.html', 'utf8'))[1]
for (const f of ['index.html', 'engine/new-voice.js', 'engine/new-voice-core.js', 'engine/geckospeach.js', 'engine/geckospeach-core.js'])
  writeFileSync(`${to}/${f}`, readFileSync(`${to}/${f}`, 'utf8').replaceAll('?v=' + old, '?v=' + TAG).replaceAll('?v=20261229real', '?v=' + TAG))
const radio = (v, name, on) => `      <label><input type="radio" name="person" value="${v}"${on ? ' checked' : ''}> ${name}</label>\n`
change(to + '/index.html',
  [radio(woman, 'Woman', true), radio('womanrhythm', 'Woman, rhythm of real readers', true) + radio(woman, 'Woman, rhythm before')],
  [radio(man, 'Man'), radio('manrhythm', 'Man, rhythm of real readers') + radio(man, 'Man, rhythm before')],
  ['</header>', `  <p><strong>New:</strong> the pauses, the melody and the speed of the woman and the man now follow many real readers. No person has judged this yet. The rhythm before is still in the list, so you can compare.</p>\n</header>`],
  ['    <p><strong>Man, lower</strong>', `    <p><strong>The new rhythm:</strong> until now, the pauses and the melody came from two synthetic voices. These voices paused at almost every comma, started high, fell deep at the end, and did the same in each sentence. New small networks learned from 245 readers of LibriTTS where readers pause and how their voice moves. A mean of many readers is flat, so each sentence also gets its own height, width and speed, by chance. The chance is smaller than the differences in real readers. The chance does not know what the text means. So it can put weight on the wrong word.</p>
    <p>The rhythm learned from LibriTTS (H. Zen and others, 2019, CC BY 4.0), made from LibriVox recordings. No reader is copied, and no recording is in this page.</p>
    <p><strong>Man, lower</strong>`])
for (const f of ['index.html']) { const s = readFileSync(`${to}/${f}`, 'utf8'); writeFileSync(`${to}/${f}`, s.replaceAll('five persons', 'seven persons')) }
console.log('made', to)
