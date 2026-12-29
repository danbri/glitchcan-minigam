// The live page with the new forms: a copy of snapshots/people-live-5 with the engine of this branch and two more persons.
//   node page.mjs <folder of people-live-5> <new folder> [person that is chosen at the start, default airhigh]
// No new data file: `airhigh` uses new-voice-away.json and .bin, `presenthigh` those of the man. The persons of the old page keep their numbers, but `creak` gets the limit `top` of the check of the folds.
// Test: page-check.mjs.
import { cpSync, readFileSync, writeFileSync } from 'node:fs'
const [from, to, first = 'airhigh'] = process.argv.slice(2)
const [OLD, TAG] = ['20261229womanfolds', '20261229high']
const NAMES = { airhigh: 'Woman, clearer high sounds', presenthigh: 'Man, present voice, clearer word ends' }
const forms = JSON.parse(readFileSync(new URL('forms.json', import.meta.url)))
const engine = new URL('../../../', import.meta.url)
cpSync(from, to, { recursive: true })
const change = (text, a, b) => {
  if (text.split(a).length !== 2) throw new Error('Not one time in the file: ' + a)
  return text.replace(a, () => b)
}
const persons = (text) => text.slice(text.indexOf('export const PEOPLE = {'), text.indexOf('\n}\nconst OPEN ='))
const TOP = '"breath":-6,"top":3}' // the check of the folds: no single pulse of a creak louder than the voice before it
const before = persons(readFileSync(from + '/engine/new-voice.js', 'utf8')).replace('"breath":-6}', () => TOP)
for (const name of ['new-voice.js', 'new-voice-core.js', 'geckospeach.js', 'geckospeach-core.js']) {
  let text = readFileSync(new URL(name, engine), 'utf8')
  if (name === 'new-voice.js') text = change(text, persons(text), `${before}
  // With the sounds over 7 kHz, and other levels of single sounds: research/high-sounds-20261229/README.md
${Object.keys(NAMES).map((k) => `  ${k}: ${JSON.stringify(forms[k])},`).join('\n')}`)
  writeFileSync(`${to}/engine/${name}`, text)
}
let page = readFileSync(from + '/index.html', 'utf8').replaceAll('?v=' + OLD, '?v=' + TAG).replace(' checked> Woman, less regular<', '> Woman, less regular<')
const radio = (value) => `      <label><input type="radio" name="person" value="${value}"${value === first ? ' checked' : ''}> ${NAMES[value]}</label>\n`
const away = '      <label><input type="radio" name="person" value="away"'
page = change(page, away, radio('airhigh') + away)
const present = '      <label><input type="radio" name="person" value="present"> Man, present voice</label>\n'
page = change(page, present, present + radio('presenthigh'))
page = change(page, '<h1>The new voice as seven persons</h1>', '<h1>The new voice as nine persons</h1>')
page = change(page, '<title>Test build: seven persons, live</title>', '<title>Test build: nine persons, live</title>')
page = change(page, 'Geckospeach as seven persons.', 'Geckospeach as nine persons.')
const next = '    <p><strong>Woman, before</strong> has the times'
page = change(page, next, `    <p><strong>${NAMES.airhigh}</strong> is "Woman, less regular" with more sound over 7,000 Hz. The networks learned from sound that ends at 8,000 Hz, so her "s", "z", "t" and her breath were dull. Now a second noise adds this part. It is only noise and it follows the vocal folds. The first sound of "the" and "this" is softer, and a last "t" or "p" is clearer.</p>
    <p><strong>${NAMES.presenthigh}</strong>: this man was not dull over 7,000 Hz. His "sh" and "ch" were too sharp there and are softer now. A last "t", "k" or "p" is clearer. The difference is small.</p>
${next}`)
page = change(page, '<a href="../people-live-4/">The page before this one</a>', '<a href="../people-live-5/">The page before this one</a>')
if (first !== 'air' && !page.includes(`value="${first}" checked`)) throw new Error('No such person on the page: ' + first)
writeFileSync(to + '/index.html', page)
console.log('made', to)
