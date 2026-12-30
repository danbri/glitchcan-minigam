// The live page with the clearer men: a copy of snapshots/people-live-7 with the engine of this branch.
//   node page.mjs <folder of people-live-7> <new folder>
// Only entries of persons, no new data file. Test: node ../../high-sounds-20261229/scripts/page-check.mjs <new folder>
import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
const [from, to] = process.argv.slice(2)
const TAG = '?v=20261230men'
const NEW = ['presentclear', 'presentclearfolds', 'lowerclear', 'higherclear']
const forms = JSON.parse(readFileSync(new URL('forms.json', import.meta.url)))
const engine = new URL('../../../', import.meta.url)
cpSync(from, to, { recursive: true })
const between = (text, a, b, now) => {
  const [i, j] = [text.indexOf(a), text.indexOf(b, text.indexOf(a) + a.length)]
  if (i < 0 || j < 0 || text.indexOf(a, i + 1) >= 0) throw new Error('Not one time in the file: ' + a)
  return text.slice(0, i) + now + text.slice(j)
}
const people = (text) => text.slice(text.indexOf('export const PEOPLE = {'), text.indexOf('\n}\nconst OPEN ='))
const before = people(readFileSync(`${from}/engine/new-voice.js`, 'utf8'))
for (const name of ['new-voice.js', 'new-voice-core.js', 'geckospeach.js', 'geckospeach-core.js']) {
  let text = readFileSync(new URL(name, engine), 'utf8')
  if (name === 'new-voice.js') {
    text = between(text, 'export const PEOPLE = {', '\n}\nconst OPEN =', `${before}
  // Clearer men: research/men-clear-20261230/README.md
${NEW.map((k) => `  ${k}: ${JSON.stringify(forms[k])},`).join('\n')}`)
  }
  writeFileSync(`${to}/engine/${name}`, text)
}
let page = readFileSync(from + '/index.html', 'utf8')
page = between(page, '  <h1>', '</header>', `  <h1>The new voice as five persons</h1>
  <p><strong>A test build of 30 December 2026 with clearer men. No person has judged these voices yet.</strong></p>
  <p>All four men are new here. The last repair took hiss away from the man, but it also made him less clear in a noisy place. In our test with a speech recogniser, this loss is gone, and the hiss did not come back.</p>
  <p><strong><a href="../rhythm-1/">Trial: melody and pauses from real readers, as clips</a></strong></p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
`)
page = between(page, '      <legend>Person</legend>', '      <p id="persons-note"', `      <legend>Person</legend>
      <label><input type="radio" name="person" value="airreal" checked> Woman</label>
      <label><input type="radio" name="person" value="presentclear"> Man</label>
      <label><input type="radio" name="person" value="presentclearfolds"> Man, less regular vocal folds</label>
      <label><input type="radio" name="person" value="lowerclear"> Man, lower</label>
      <label><input type="radio" name="person" value="higherclear"> Man, higher</label>
`)
page = between(page, '    <p><strong>What is new:</strong>', '    <p>The numbers go to the middle', `    <p><strong>What is new:</strong> we compared the men with many real readers (VCTK and LibriTTS). Two parts of the model took too much sound away at 4,000 to 5,500 Hz. One was a small pocket beside the larynx: it was too deep. The other was a filter that the man learned from a synthetic voice. That filter also made a buzz near 6,700 Hz. Both are repaired. The vowels also got more sound at 1,500 Hz: this helps most in a noisy place. The ends of words with "n", "ng", "t" and "k" are now easier to hear.</p>
    <p><strong>Man, lower</strong> and <strong>Man, higher</strong> had the old hiss until now. They have the same repair, with numbers for their size. The throat and mouth of the lower man are now 18.2 cm long, not 20.4 cm: the size of a large but usual man.</p>
    <p><strong>Man, less regular vocal folds</strong> is a trial. The vocal folds of the man are more regular than those of 11 real men. In this version, each pulse is a little different and more air goes through.</p>
    <p><strong>Faults that are still there:</strong> each sentence of the woman has nearly the same melody and falls too deep at the end. Her voice did not change here.</p>
`)
page = page.replace('VCTK (University of Edinburgh, CC BY 4.0) and HiFi-TTS (NVIDIA, CC BY 4.0)', 'VCTK (University of Edinburgh, CC BY 4.0), HiFi-TTS (NVIDIA, CC BY 4.0) and LibriTTS (Google, CC BY 4.0)')
page = page.replace('<a href="../people-live-6/">The older persons and versions</a>', '<a href="../people-live-7/">The persons before this change</a>')
writeFileSync(to + '/index.html', page)
let tags = 0
for (const f of ['index.html', ...readdirSync(to + '/engine').filter((f) => f.endsWith('.js')).map((f) => 'engine/' + f)]) {
  const text = readFileSync(`${to}/${f}`, 'utf8')
  writeFileSync(`${to}/${f}`, text.replace(/\?v=[\w-]{8,}/g, () => (tags++, TAG)))
}
console.log('made', to, 'tags', tags)
