// A live page with the learned vocal folds beside the persons of today.
//   node page.mjs <folder of people-live-8 of master> <persons.json> <new folder>
// The engine is that of this branch; the old persons stay the same (checked with same.mjs). Test: node ../../high-sounds-20261229/scripts/page-check.mjs <new folder>
import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
const [from, persons, to] = process.argv.slice(2)
const near = (f) => new URL(f, import.meta.url).pathname
cpSync(from, to, { recursive: true })
const { PEOPLE } = JSON.parse(readFileSync(persons, 'utf8'))
const NAMES = { woman8: 'Woman', man8: 'Man', folds8: 'Man, less regular vocal folds', lower8: 'Man, lower', higher8: 'Man, higher' }
const text = (f) => readFileSync(f, 'utf8')
const change = (s, a, b) => {
  if (s.split(a).length !== 2) throw new Error('Not one time in the file: ' + a)
  return s.replace(a, () => b)
}
const part = (s, a, b, now) => {
  const i = s.indexOf(a)
  const j = s.indexOf(b, i)
  if (i < 0 || j < 0) throw new Error('Not in the file: ' + a)
  return s.slice(0, i) + now + s.slice(j)
}
// The persons of the old page, with the engine of this branch.
const old = text(to + '/engine/new-voice.js')
const block = (s) => {
  const i = s.indexOf('const PEOPLE = {') < 0 ? s.indexOf('export const PEOPLE = {') : s.indexOf('const PEOPLE = {')
  return [i, s.indexOf('const OPEN = new Set(', i)]
}
for (const f of ['geckospeach.js', 'geckospeach-core.js', 'new-voice.js', 'new-voice-core.js', 'whole-pulses.js']) cpSync(near('../../../' + f), `${to}/engine/${f}`)
for (const f of ['new-voice-pulses.json', 'new-voice-pulses.bin']) cpSync(near('../../../data/' + f), `${to}/engine/data/${f}`)
const now = text(to + '/engine/new-voice.js')
const [a, b] = block(old)
const [c, d] = block(now)
const more = Object.entries(PEOPLE).map(([id, { of, ...own }]) => `PEOPLE.${id} = { ...PEOPLE.${of}, ...${JSON.stringify(own)} }`).join('\n')
writeFileSync(to + '/engine/new-voice.js', now.slice(0, c) + old.slice(a, b) + `// The same persons with learned vocal folds: research/fine-form-20261230/learned.md\n${more}\n` + now.slice(d))
let page = text(to + '/index.html')
const radio = ([id, name], i) => `      <label><input type="radio" name="person" value="${id}"${i ? '' : ' checked'}> ${name}</label>\n`
const pairs = Object.entries(PEOPLE).flatMap(([id, { of }]) => id === 'man11' ? [[id, 'Man, learned vocal folds, rougher: as in the middle of real men']] : [[id, NAMES[of] + ', learned vocal folds'], [of, NAMES[of] + ', as before']])
page = part(page, '      <legend>Person</legend>', '      <p id="persons-note"', `      <legend>Person</legend>\n${pairs.map(radio).join('')}`)
page = part(page, '  <h1>', '</header>', `  <h1>The new voice with learned vocal folds</h1>
  <p><strong>A test build of 30 December 2026. It is an experiment. No person has judged it yet, and the computer scores do not show that it is better.</strong></p>
  <p><strong>What is new:</strong> the vocal folds of the older persons repeat nearly the same pulse. Real vocal folds change each pulse a little. A small network learned these changes from 130 readers. It gives each pulse its form, its time and its noise.</p>
  <p>Each person is here two times: with the learned vocal folds, and as before. The man also has a rougher form. Please compare them.</p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
`)
page = part(page, '    <p><strong>What is new:</strong> we compared', '    <p><strong>The new melody:', `    <p><strong>The learned vocal folds:</strong> the network runs one time for each pulse of the folds. It sees the loudness, the colour and the pitch of the sound, and it gets numbers by chance. It mixes 32 learned curves to one pulse. Then the same model of the throat, mouth and nose makes the sound, as before. Over 3,400 Hz the old pulses stay.</p>
    <p>The network learned from numbers of 130 readers of LibriTTS, with ${'`'}more or less rough${'`'} as an input. The rougher man uses the middle of the real men. The other persons are a little calmer, because the scores fall when the pulses change more. No recording of a reader is in this page.</p>
`.replaceAll('`', ''))
page = page.replace('<strong>The vocal folds are too regular: none of 31 real men is so regular. This can sound like a buzz.</strong>', '<strong>The vocal folds of the persons "as before" are too regular: none of 31 real men is so regular. This can sound like a buzz.</strong>')
page = page.replace(/<title>.*<\/title>/, '<title>Test build: learned vocal folds, live</title>').replace('as seven persons', `as ${pairs.length} persons`).replace('../people-live-7/">The persons before this change', '../people-live-8/">The persons before this change')
writeFileSync(to + '/index.html', page)
for (const f of ['index.html', ...readdirSync(to + '/engine').filter((f) => f.endsWith('.js')).map((f) => 'engine/' + f)]) writeFileSync(`${to}/${f}`, text(`${to}/${f}`).replace(/\?v=[\w-]{8,}/g, '?v=20261230learned'))
console.log('made', to)
