// One live page with the clearer sound of the men, the melody of real readers and the lengths of real readers (../lengths-20261230/README.md) for all persons.
//   node page.mjs <folder of people-live-7> <new folder>
// It first runs men-clear-20261230/scripts/page.mjs (the engine of this branch, which already has both changes) and then adds `reading` and `lengths`.
// Persons with 9 have the new lengths, persons with 8 have the lengths of people-live-8.
// Test: node ../high-sounds-20261229/scripts/page-check.mjs <new folder>
import { execFileSync } from 'node:child_process'
import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
const [from, to] = process.argv.slice(2)
const near = (f) => new URL(f, import.meta.url).pathname
execFileSync('node', [near('../men-clear-20261230/scripts/page.mjs'), from, to])
for (const f of ['new-voice-readers.json', 'new-voice-readers.bin']) cpSync(near('../real-rhythm-20261230/repair/' + f), `${to}/engine/data/${f}`)
for (const f of ['new-voice-lengths.json', 'new-voice-lengths.bin']) cpSync(near('../lengths-20261230/' + f), `${to}/engine/data/${f}`)
const BEFORE = [
  ['woman8', 'Woman', 'airreal', 'woman'], ['man8', 'Man', 'presentclear', 'man'], ['folds8', 'Man, less regular vocal folds', 'presentclearfolds', 'man'],
  ['lower8', 'Man, lower', 'lowerclear', 'man'], ['higher8', 'Man, higher', 'higherclear', 'man'],
]
const NEW = BEFORE.map(([id, name, , reading]) => [id.replace('8', '9'), name, id, reading])
// Without the narrow tone at 3.8 kHz: research/men-clear-20261230/README.md, section 16
const FORMS = JSON.parse(readFileSync(near('../men-clear-20261230/scripts/forms.json'), 'utf8'))
const QUIET = ['presentclear', 'presentclearfolds'].map((id) => `PEOPLE.${id} = { ...PEOPLE.${id}, source: ${JSON.stringify(FORMS[id + '2'].source)} }`)
const change = (text, a, b) => {
  if (text.split(a).length !== 2) throw new Error('Not one time in the file: ' + a)
  return text.replace(a, () => b)
}
const part = (text, a, b, now) => {
  const i = text.indexOf(a)
  const j = text.indexOf(b, i)
  if (i < 0 || j < 0) throw new Error('Not in the file: ' + a)
  return text.slice(0, i) + now + text.slice(j)
}
const file = to + '/engine/new-voice.js'
writeFileSync(file, change(readFileSync(file, 'utf8'), '\n}\nconst OPEN = new Set(', `\n}
// The same persons with the pauses, the melody and the speed of the sentences from many readers: research/real-rhythm-20261230/README.md
${QUIET.join('\n')}
${BEFORE.map(([id, , of, reading]) => `PEOPLE.${id} = { ...PEOPLE.${of}, reading: '${reading}'${reading === 'man' ? ', softer: [5, 1.2]' : ''} }`).join('\n')}
// The same persons with the lengths of the sounds from many readers, and other chances for woman and man: research/lengths-20261230/README.md
${NEW.map(([id, , of, sex]) => `PEOPLE.${id} = { ...PEOPLE.${of}, lengths: '${sex}', chance: '${sex}' }`).join('\n')}
const OPEN = new Set(`))
let page = readFileSync(to + '/index.html', 'utf8')
page = part(page, '  <h1>', '</header>', `  <h1>The new voice: the lengths of the sounds from real readers</h1>
  <p><strong>A test build of 30 December 2026. No person has judged these voices yet, and no independent check of the new lengths is done. The independent checks of the melody and of the clearer men are finished.</strong></p>
  <p><strong>New:</strong> until now, a synthetic voice taught our persons how long each sound is. Each word had nearly the same length in each sentence, and small words such as "the" and "of" were too short. Now a small network has learned the lengths from real readers. The woman and the man also no longer make the same choices for the same text.</p>
  <p>Each person is here two times: with the new lengths, and with the lengths of before, as on <a href="../people-live-8/">the page before</a>. The lengths change the melody a little, and the chance is different; all other parts are the same. Use the same text for both.</p>
  <p>Your browser makes the sound now, from your text. No recording is played, and no text leaves your device.</p>
`)
const radio = ([id, name], i) => `      <label><input type="radio" name="person" value="${id}"${i ? '' : ' checked'}> ${name}</label>\n`
page = part(page, '      <legend>Person</legend>', '      <p id="persons-note"', `      <legend>Person</legend>\n${[...NEW, ...BEFORE.map(([id, name]) => [id, name + ' (lengths before)'])].map(radio).join('')}`)
page = part(page, '    <p><strong>Faults that are still there:</strong>', '    <p>The numbers go to the middle', `    <p><strong>The new melody:</strong> until now, the pauses and the melody came from two synthetic voices. These voices paused at most commas, fell deep at the end, and did nearly the same in each sentence. New small networks learned from 245 readers of LibriTTS where readers pause and how their voices move. Each sentence also gets its own height, width and speed, by chance. The chance does not know what the text means, so it can put weight on the wrong word.</p>
    <p><strong>Faults that are still there:</strong> the melody of one sentence is still more like the next one than in real readers. The woman moves her voice too little inside a syllable. <strong>The vocal folds are too regular: none of 31 real men is so regular. This can sound like a buzz.</strong> The lower man is nearly the same person as the man. Some words are longer or shorter by chance, because the program does not know what the text means. So a wrong word can get more weight.</p>
`)
page = page.replace('LibriTTS (Google, CC BY 4.0)', 'LibriTTS (H. Zen and others, 2019, CC BY 4.0; made from LibriVox recordings)')
page = page.replace(/<title>.*<\/title>/, '<title>Test build: lengths of the sounds from real readers, live</title>').replaceAll('five persons', 'ten persons')
writeFileSync(to + '/index.html', page)
for (const f of ['index.html', ...readdirSync(to + '/engine').filter((f) => f.endsWith('.js')).map((f) => 'engine/' + f)])
  writeFileSync(`${to}/${f}`, readFileSync(`${to}/${f}`, 'utf8').replace(/\?v=[\w-]{8,}/g, '?v=20261230lengths1'))
console.log('made', to)
