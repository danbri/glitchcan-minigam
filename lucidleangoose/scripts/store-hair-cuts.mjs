// Stores in ana.hair.bin which strands of Ana's groom go and which end earlier (straight(), unfold(), atCollar() and company() of hair.js), so that the page does not calculate it.
// Run from lucidleangoose after each change of hair.js, of her style or of build-hair.mjs: nice node scripts/store-hair-cuts.mjs   (3 seconds). tests/ana-hair.test.js fails if the file is old.
// With an old or missing file the page calculates the result itself, about half a second later and without atCollar(): the shirt is not known there. Lessons: skill faces, "The edge of the hair".
import { readFileSync, writeFileSync } from 'node:fs'
import { FULL, cutsOf, fieldsOf, groom } from '../docs/studies/faces/hair.js'
import { ANA, readFaceFile, restingFace } from './hair-model.mjs'
import { withCollar } from './check-hair-collar.mjs'
const file = new URL('../docs/studies/faces/ana.hair.bin', import.meta.url), u = readFaceFile('ana.hair.bin'), types = { Uint8Array: 'u1', Int8Array: 'i1' }, { a, ...head } = u, arrays = {}, parts = []; let at = 0
for (const k of Object.keys(a)) if (k.startsWith('cuts')) delete a[k]
const fields = await withCollar(fieldsOf(u)), face = restingFace()
for (const most of [2 * FULL, FULL]) { a['cuts' + most] = cutsOf(groom(ANA, face, fields, most)); console.log(most, 'strands:', a['cuts' + most].length, 'bytes') }
for (const [k, v] of Object.entries(a)) { arrays[k] = { t: types[v.constructor.name], at, n: v.length }; parts.push(Buffer.from(v.buffer, v.byteOffset, v.byteLength)); at += v.length }
let text = JSON.stringify({ ...head, a: arrays }); while ((text.length + 8) % 4) text += ' '
const start = Buffer.alloc(8); start.write('LGF1'); start.writeUInt32LE(text.length, 4); const all = Buffer.concat([start, Buffer.from(text), ...parts]); writeFileSync(file, all); console.log('ana.hair.bin', all.length, 'bytes')
