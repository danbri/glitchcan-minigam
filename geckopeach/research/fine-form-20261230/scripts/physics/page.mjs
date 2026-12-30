// The live page with the less regular folds (new.json) as extra persons: a copy of snapshots/people-live-8 with the engine of this branch.
//   node page.mjs <folder of people-live-8> <new folder> [<folder of people-live-9>]
// With the third folder the page is a copy of people-live-9: its persons also have the lengths of real readers. No new data file.
// Test: node ../../../high-sounds-20261229/scripts/page-check.mjs <new folder>
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
const [eight, to, nine] = process.argv.slice(2)
const TAG = '?v=20261230folds' + (nine ? 9 : 8)
const from = nine ?? eight
const read = (f) => readFileSync(f, 'utf8')
const plain = (t) => t.replace(/\?v=[\w-]{8,}/g, '?v=')
const between = (text, a, b, now) => {
  const [i, j] = [text.indexOf(a), text.indexOf(b, text.indexOf(a) + a.length)]
  if (i < 0 || j < 0 || text.indexOf(a, i + 1) >= 0) throw new Error('Not one time in the file: ' + a)
  return text.slice(0, i) + now + text.slice(j)
}
const n = nine ? 9 : 8
const NAMES = { woman: 'Woman', man: 'Man', lower: 'Man, lower', higher: 'Man, higher', folds: 'Man, less regular vocal folds (first trial)' }
const forms = JSON.parse(read(new URL('new.json', import.meta.url)))
const entries = Object.values(forms).map(({ of, ...more }) => `PEOPLE.${of.slice(0, -1)}${n}fine = { ...PEOPLE.${of.slice(0, -1)}${n}, ${JSON.stringify(more).slice(1)}`)
cpSync(from, to, { recursive: true })
const work = mkdtempSync(tmpdir() + '/page-')
for (const name of ['new-voice.js', 'new-voice-core.js', 'geckospeach.js', 'geckospeach-core.js']) {
  const base = plain(read(`${eight}/engine/${name}`))
  let ours = plain(read(new URL('../../../../' + name, import.meta.url)))
  const people = (t) => t.slice(t.indexOf('export const PEOPLE = {'), t.indexOf('\nconst OPEN = new Set('))
  if (name === 'new-voice.js') ours = between(ours, 'export const PEOPLE = {', '\nconst OPEN = new Set(', people(base))
  // The changes of this branch come into the engine of the page, also if that page has other changes.
  const files = [plain(read(`${from}/engine/${name}`)), base, ours].map((t, i) => (writeFileSync(`${work}/${i}`, t), `${work}/${i}`))
  let text = execFileSync('git', ['merge-file', '-p', ...files], { encoding: 'utf8' }) // stops at a conflict
  if (name === 'new-voice.js') text = text.replace('\nconst OPEN = new Set(', () => `\n// Folds that are less regular, as many real readers have them: research/fine-form-20261230/physics.md\n${entries.join('\n')}\nconst OPEN = new Set(`)
  writeFileSync(`${to}/engine/${name}`, text)
}
rmSync(work, { recursive: true })
cpSync(new URL('../../../../whole-pulses.js', import.meta.url), `${to}/engine/whole-pulses.js`) // new-voice.js imports it
let page = read(from + '/index.html')
page = between(page, '  <h1>', '</header>', `  <h1>The new voice: vocal folds that are less regular</h1>
  <p><strong>A test build of 30 December 2026. No person has judged these voices yet.</strong></p>
  <p><strong>New:</strong> the vocal folds of our persons were too regular. This can sound like a buzz. In the new persons, the time and the strength of each pulse change a little, as in many real readers: little in a loud voice, more in a weak voice and at the start and the end of a sound. In a weak voice, the folds also close more softly. A little more breath goes through while the folds are open.</p>
  <p>Each person is here two times: with the new vocal folds, and as before. Use the same text for both. Only the pulses and the breath are different. The new woman also has less breath above 4,500 Hz.</p>
  <p><strong>What we do not know:</strong> our programs do not give the new vocal folds a better score. In a noisy place, the lower man is harder to understand with the new vocal folds. Please listen: is the voice less like a machine, or is it only more rough?</p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
`)
const radio = ([id, name], i) => `      <label><input type="radio" name="person" value="${id}"${i ? '' : ' checked'}> ${name}</label>\n`
const both = ['woman', 'man', 'lower', 'higher'].flatMap((k) => [[`${k}${n}fine`, `${NAMES[k]}: new vocal folds`], [k + n, `${NAMES[k]}: as before`]])
page = between(page, '      <legend>Person</legend>', '      <p id="persons-note"', `      <legend>Person</legend>\n${[...both, ['folds' + n, NAMES.folds]].map(radio).join('')}`)
page = page.replace('<strong>The vocal folds are too regular: none of 31 real men is so regular. This can sound like a buzz.</strong>', 'The vocal folds of the persons "as before" are too regular: none of 31 real men is so regular. The new vocal folds are nearer to the readers, but the man is still a little more regular than nearly all of them.')
page = page.replace('This choice is the same for all persons.', 'Keep B to compare the new and the old vocal folds. This choice is the same for all persons.')
page = page.replace(/<title>.*<\/title>/, '<title>Test build: vocal folds that are less regular, live</title>').replaceAll('seven persons', 'nine persons')
page = page.replace('<a href="../people-live-7/">The persons before this change</a>', `<a href="../people-live-${n}/">The persons before this change</a>`)
writeFileSync(to + '/index.html', page)
for (const f of ['index.html', ...readdirSync(to + '/engine').filter((f) => f.endsWith('.js')).map((f) => 'engine/' + f)]) writeFileSync(`${to}/${f}`, read(`${to}/${f}`).replace(/\?v=([\w-]{8,}|(?=['"]))/g, TAG))
console.log('made', to)
