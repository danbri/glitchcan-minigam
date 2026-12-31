// H of ../../check.md. All older persons: the same samples in the live folder and in the new one? And new persons with odd texts, speeds, pitches, sample rates.   node older.mjs <live folder> <new folder>
import { createHash } from 'node:crypto'
import { load } from '../../../reader-melody-20261231/scripts/open.mjs'
const [a, b] = process.argv.slice(2), sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex')
const A = await load(a), B = await load(b), T = ['Hungry? Your sister was here at noon.', 'Yes?']; let bad = 0, n = 0
for (const person of Object.keys(A.PEOPLE)) for (const [k, text] of T.entries()) for (const [rate, pitch] of k ? [[1.2, 0.9]] : [[1, 1]]) { n++; const [x, y] = [A, B].map((e) => sha(e.sayAll(text, { person, folds: k ? 'breath' : 'none', rate, pitch }, [4])[0])); if (x !== y) { bad++; console.log('OTHER', person, text) } }
console.log(Object.keys(A.PEOPLE).length, 'older persons', n, 'comparisons', bad, 'other; new names:', Object.keys(B.PEOPLE).filter((p) => !A.PEOPLE[p]).join())
let m = 0, f = 0, over = 0
for (const fs of [16000, 44100, 48000]) { const e = await load(b, fs)
  for (const person of ['womanask2', 'manask2']) for (const rate of [0.7, 1.3]) for (const pitch of [0.8, 1.3]) for (const text of ['Hm?', 'Ssh?', 'I?', '"Ready?" she asked.', 'Yes?! No?! Maybe?!', '3?', 'e?', 'Anthropomorphization?', 'NATO?', 'Oh, really?', 'Yes, no, maybe?', 'What?', 'Naïve?', 'It?']) {
    m++; let x; try { x = e.sayAll(text, { person, rate, pitch, folds: 'none' }, [2])[0] } catch (error) { f++; console.log('FAIL', fs, person, text, String(error).slice(0, 90)); continue }
    let p = 0, q = 0; for (const v of x) { if (!Number.isFinite(v)) q++; p = Math.max(p, Math.abs(v)) } if (q || x.length < fs * 0.08 || p < 0.01) { f++; console.log('FAULT', fs, person, rate, pitch, text, q, x.length, p) } if (p > 1) { over++; console.log('over 1', fs, person, rate, pitch, text, p.toFixed(2)) }
  } }
console.log(m, 'odd sounds,', f, 'faults,', over, 'over 1')
