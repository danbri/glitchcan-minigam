// Constants of the live man for other numbers of sections (for model.py Const).  node consts.mjs <js.json> <out dir> 40 41 ...
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import * as T from '../../../src/tract-core.js'
import { CONS_KNOBS as K } from '../../../src/phonemes.js'
import { OMEGA, PLACE } from '../../../src/articulators.js'
import { VOICES, VOICE_KNOBS } from '../../../src/voices.js'
import { withValues } from '../../../src/voice-values.js'
const [js, out, ...ns] = process.argv.slice(2); mkdirSync(out, { recursive: true }); const J = JSON.parse(readFileSync(js)).consts
withValues(VOICES.man, { CONS_KNOBS: K, VOICE_KNOBS, SOURCE_KNOBS: T.SOURCE_KNOBS, ACOUSTIC: T.ACOUSTIC, LATERAL_KNOBS: T.LATERAL_KNOBS, OMEGA, PLACE }, () => {
  for (const s of ns) { const n = +s, t = new T.Tract(n, 48000, {})
    const c = { ...J, n, wj: [...t.wj], sideAt: t.sideAt, ns: t.ns, latAt: t.latAt, nl: t.nl, velumAt: t.velumAt, nn: t.nn, NA: [...t.NA] }
    if (n === J.n) for (const k of ['wj', 'sideAt', 'ns', 'latAt', 'nl', 'velumAt', 'nn', 'NA']) if (JSON.stringify(c[k]) !== JSON.stringify(J[k])) console.log('DIFFERS at n', n, k)
    writeFileSync(`${out}/${n}.json`, JSON.stringify({ consts: c })) }
})
