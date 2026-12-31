// Rules 6 and 7 of ../../lift.md. All persons of the live folder: the same samples in the new one? womanask2 and manask2 with all texts. And womanask3 with odd texts, speeds, pitches, sample rates: finite?   node same.mjs <live folder> <new folder> <texts.json>
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { load } from '../../../reader-melody-20261231/scripts/open.mjs'
const [a, b, texts] = process.argv.slice(2), all = Object.values(JSON.parse(readFileSync(texts))), sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex')
const A = await load(a), B = await load(b), count = { older: [0, 0], page: [0, 0] }
const compare = (key, person, text, o) => { count[key][0]++; const [x, y] = [A, B].map((e) => sha(e.sayAll(text, { person, ...o }, [4])[0])); if (x !== y) { count[key][1]++; console.log('OTHER', person, text) } }
for (const person of Object.keys(A.PEOPLE)) { compare('older', person, 'Thirsty? The kettle is on, and there is cake.', { rate: 1, pitch: 1, folds: 'none' }); compare('older', person, 'Has she?', { rate: 1.2, pitch: 0.9, folds: 'breath' }) }
for (const person of ['womanask2', 'manask2']) for (const text of all) compare('page', person, text, { rate: 1, pitch: 1, folds: 'none' })
console.log(Object.keys(A.PEOPLE).length, 'persons of the live page:', count.older[0], 'comparisons,', count.older[1], 'other; womanask2 and manask2 with all texts:', count.page[0], 'comparisons,', count.page[1], 'other; new names:', Object.keys(B.PEOPLE).filter((p) => !A.PEOPLE[p]).join())
let m = 0, f = 0, over = 0
for (const fs of [16000, 44100, 48000]) { const e = await load(b, fs)
  for (const rate of [0.7, 1.3]) for (const pitch of [0.8, 1.3]) for (const text of ['Hm?', 'Ssh?', 'I?', '"Thirsty?" she asked.', 'Yes?! No?! Maybe?!', '3?', 'e?', 'Anthropomorphization?', 'NATO?', 'Oh, really?', 'Yes, no, maybe?', 'What?', 'Naïve?', 'It?']) {
    m++; const x = e.sayAll(text, { person: 'womanask3', rate, pitch, folds: 'none' }, [2])[0]
    let p = 0, q = 0; for (const v of x) { if (!Number.isFinite(v)) q++; p = Math.max(p, Math.abs(v)) } if (q || x.length < fs * 0.08 || p < 0.01) { f++; console.log('FAULT', fs, rate, pitch, text, q, x.length, p) } if (p > 1) over++
  } }
console.log(m, 'odd sounds of womanask3,', f, 'faults,', over, 'over 1')
