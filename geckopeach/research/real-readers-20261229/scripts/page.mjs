// The live page with four persons: a copy of snapshots/people-live-6 with the engine of this branch.
//   node page.mjs <folder of people-live-6> <new folder>
// No new data file. The files of "Woman, before" are left out. Test: node ../../high-sounds-20261229/scripts/page-check.mjs <new folder>
import { cpSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
const [from, to] = process.argv.slice(2)
const [OLD, TAG] = ['20261229high', '20261229real']
const forms = JSON.parse(readFileSync(new URL('forms.json', import.meta.url)))
const engine = new URL('../../../', import.meta.url)
cpSync(from, to, { recursive: true })
for (const f of ['new-voice-woman.bin', 'new-voice-woman.json']) unlinkSync(`${to}/engine/data/${f}`)
const between = (text, a, b, now) => {
  const [i, j] = [text.indexOf(a), text.indexOf(b, text.indexOf(a) + a.length)]
  if (i < 0 || j < 0 || text.indexOf(a, i + 1) >= 0) throw new Error('Not one time in the file: ' + a)
  return text.slice(0, i) + now + text.slice(j)
}
for (const name of ['new-voice.js', 'new-voice-core.js', 'geckospeach.js', 'geckospeach-core.js']) {
  let text = readFileSync(new URL(name, engine), 'utf8')
  if (name === 'new-voice.js') {
    const old = text.slice(text.indexOf('export const PEOPLE = {'), text.indexOf('\n}\nconst OPEN ='))
    text = between(text, 'export const PEOPLE = {', '\n}\nconst OPEN =', `${old.slice(0, old.indexOf('\n  woman: {'))}
  // Levels of real readers: research/real-readers-20261229/README.md
${['airreal', 'presentreal'].map((k) => `  ${k}: ${JSON.stringify(forms[k])},`).join('\n')}`)
  }
  writeFileSync(`${to}/engine/${name}`, text)
}
let page = readFileSync(from + '/index.html', 'utf8').replaceAll('?v=' + OLD, '?v=' + TAG)
page = between(page, '<title>', '</title>', '<title>Test build: four persons, live')
page = between(page, '<meta name="description" content="', '">\n<title>', '<meta name="description" content="A test build: the new voice of Geckospeach as four persons. They speak any English text live in your browser.')
page = between(page, '  <h1>', '</header>', `  <h1>The new voice as four persons</h1>
  <p><strong>A test build of 30 December 2026. No person has judged these voices yet.</strong></p>
  <p>The new woman and the new man have less hiss. The loudness of "s", "sh", "ch", "f" and "t" now agrees better with real readers.</p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
`)
page = between(page, '      <legend>Person</legend>', '      <p id="persons-note"', `      <legend>Person</legend>
      <label><input type="radio" name="person" value="airreal" checked> Woman</label>
      <label><input type="radio" name="person" value="presentreal"> Man</label>
      <label><input type="radio" name="person" value="lower"> Man, lower</label>
      <label><input type="radio" name="person" value="higher"> Man, higher</label>
`)
page = between(page, '    <h2 id="what-h">What this is</h2>', '  </section>\n</main>', `    <h2 id="what-h">What this is</h2>
    <p>Small networks choose the times, the melody and the sound of each word. They set the shape of the mouth in a model of the human throat, mouth and nose. This model then makes the sound.</p>
    <p><strong>What is new:</strong> until now, the levels of the sounds came from two synthetic voices. We compared our voices with many real readers (VCTK and HiFi-TTS). The man had a hiss over his whole voice. The noise source for "s" and "f" stayed on in his vowels, his breath was too bright, and his vocal folds had a buzz near 6,000 Hz. The "sh", "ch" and "j" of the woman were too strong. These faults are now smaller, not gone.</p>
    <p><strong>Man, lower</strong> and <strong>Man, higher</strong> do not have this change yet. They still have the hiss. The tube of the lower man is 20.4 cm long, longer than that of most men, so he can sound too large.</p>
    <p>The numbers go to the middle of many readers, never to one reader. None of these voices is a copy of a real person. The woman can still sound similar to the Kokoro voice af_heart, because her networks learned from it.</p>
    <p>The networks learned from the speech of Kokoro (Kokoro-82M, voices am_michael and af_heart, Apache 2.0) and from CMU ARCTIC, free recordings of real readers (copyright 2003 Carnegie Mellon University). The levels come from VCTK (University of Edinburgh, CC BY 4.0) and HiFi-TTS (NVIDIA, CC BY 4.0). The dictionary comes from CMUdict (Carnegie Mellon University). None of them takes part when these voices speak.</p>
    <p>The same text always gives the same sound. The networks learned at speed and pitch 1.00 only.</p>
    <p class="back"><a href="../people-live-6/">The older persons and versions</a></p>
`)
writeFileSync(to + '/index.html', page)
console.log('made', to)
