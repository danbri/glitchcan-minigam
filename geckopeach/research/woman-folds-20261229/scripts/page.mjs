// The live page with the new forms: a copy of snapshots/people-live-4 with the engine of this branch and two more persons.
//   node page.mjs <folder of people-live-4> <new folder> [person that is chosen at the start, default away]
// The two new persons use the files new-voice-away.json and .bin that are already there. Test: page-check.mjs.
import { cpSync, readFileSync, writeFileSync } from 'node:fs'
const [from, to, first = 'away'] = process.argv.slice(2)
const TAG = '20261229womanfolds'
const NAMES = { air: 'Woman, less regular', creak: 'Woman, less regular, with a creak at some ends' }
const numbers = JSON.parse(readFileSync(new URL('numbers.json', import.meta.url)))
const engine = new URL('../../../', import.meta.url)
cpSync(from, to, { recursive: true })
const change = (text, a, b) => {
  if (text.split(a).length !== 2) throw new Error('Not one time in the file: ' + a)
  return text.replace(a, () => b)
}
for (const name of ['new-voice.js', 'new-voice-core.js', 'geckospeach.js', 'geckospeach-core.js']) {
  let text = readFileSync(new URL(name, engine), 'utf8')
  if (name === 'new-voice.js') {
    const same = "rhythm: 'away', length: 0.972, throat: 0.9, pitch: 1.78, gain: -0.5"
    const line = (o) => JSON.stringify(o).slice(1, -1)
    text = change(text, '\n}\nconst OPEN =', `
  // The same melody, with own networks for the picture and the mouth, and another body: research/woman-mouth-20261229/README.md
  away: { ${same} },
  // The same with folds that are less regular where the voice is weak: research/woman-folds-20261229/README.md
  air: { ${same}, ${line(numbers.air)} },
  creak: { ${same}, ${line(numbers.creak)} },
}
const OPEN =`)
  }
  writeFileSync(`${to}/engine/${name}`, text)
}
let page = readFileSync(from + '/index.html', 'utf8')
page = page.replaceAll('?v=20261229woman2', '?v=' + TAG)
const old = '      <label><input type="radio" name="person" value="away" checked> Woman, trained</label>\n'
const radio = (value, name) => `      <label><input type="radio" name="person" value="${value}"${value === first ? ' checked' : ''}> ${name}</label>\n`
page = change(page, old, radio('away', 'Woman, trained') + radio('air', NAMES.air) + radio('creak', NAMES.creak))
page = change(page, '<h1>The new voice as five persons</h1>', '<h1>The new voice as seven persons</h1>')
page = change(page, '<title>Test build: five persons, live</title>', '<title>Test build: seven persons, live</title>')
page = change(page, 'Geckospeach as five persons.', 'Geckospeach as seven persons.')
page = change(page, 'Known faults: the sound "sh" is a little too strong, and the tone is too regular.</p>', `Known faults: the sound "sh" is a little too strong, and the tone is too regular.</p>
    <p><strong>${NAMES.air}</strong> has the same networks and the same body. Her vocal folds change more from pulse to pulse and let more air through where the voice is weak, starts or ends. The last sound of a word such as "back" or "hat" is clearer, and "sh" is softer. <strong>${NAMES.creak}</strong> also ends some sentences with slow single pulses, as the synthetic voice that taught her does. Computer programs chose the numbers. No person has judged them.</p>`)
writeFileSync(to + '/index.html', page)
console.log('made', to)
