// Export area functions and the 1D model's formants for the FDTD reference prototype.
// Run: node geckopeach/research/fdtd/export-tracts.mjs > geckopeach/research/fdtd/tracts.json
// Reads geckopeach/src (transfer.js, articulators.js) and data/; changes nothing.
// Design and results: docs/geckopeach-reference-model-20261215.md.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { responseAt } from '../../src/transfer.js'
import { shapeDiameters, NEUTRAL } from '../../src/articulators.js'
import { sectionsFor, SOUND_SPEED, STEPS_PER_SAMPLE } from '../../src/tract-core.js'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
const vowels = JSON.parse(fs.readFileSync(here('../../data/vowels.json'), 'utf8'))
const hill = JSON.parse(fs.readFileSync(here('../../data/hillenbrand1995-means.json'), 'utf8')).groups.man
const story = JSON.parse(fs.readFileSync(here('./story2008.json'), 'utf8'))

// Peaks and -3 dB bandwidths of |H| on a 1 Hz grid, 80..8000 Hz.
function peaks(areas, fs, opts) {
  const f0 = 80, f1 = 8000
  const m = []
  for (let f = f0; f <= f1; f += 1) m.push(20 * Math.log10(responseAt(areas, f, fs, opts) + 1e-15))
  const out = []
  for (let i = 1; i < m.length - 1; i++) {
    if (m[i] > m[i - 1] && m[i] >= m[i + 1]) {
      let a = i, b = i
      while (a > 0 && m[a] > m[i] - 3) a--
      while (b < m.length - 1 && m[b] > m[i] - 3) b++
      out.push({ f: f0 + i, bw: b - a, db: +m[i].toFixed(1) })
    }
  }
  return out
}

const ideal = { glottalReflection: 1, lipReflection: null, loss: 1 } // closed glottis, no wall loss: radiation only
const engine = undefined // transfer.js DEFAULTS: glottal 0.9, loss 0.9995 per step

const out = { about: 'Area functions (cm^2, glottis first) and 1D Kelly-Lochbaum peaks from geckopeach/src/transfer.js.', c: SOUND_SPEED, story: [], gecko: [] }

// Story (2008) MRI vowels: the 1D model at the sampling rate whose section length is the MRI section length.
for (const v of story.vowels) {
  const fsv = SOUND_SPEED / (STEPS_PER_SAMPLE * v.dx)
  out.story.push({ ...v, fs1d: fsv, oneD_ideal: peaks(v.areas, fsv, ideal), oneD_engine: peaks(v.areas, fsv, engine), hill: hill[v.arpa] })
}

// Geckopeach man vowels: the trained shapes as the engine builds them (diameter d in cm).
// The engine's 'area' is d^2 (diametersToAreas); the physical area of a circle is pi d^2 / 4.
const FS = vowels.fs
const n = sectionsFor(vowels.tractCm.man, FS)
const dx = vowels.tractCm.man / n
for (const arpa of ['IY', 'IH', 'EY', 'EH', 'AE', 'AH', 'AA', 'AO', 'OW', 'UH', 'UW']) {
  const p = vowels.groups.man[arpa].p
  const s = { ...NEUTRAL, q0: p[0], q1: p[1], q2: p[2], q3: p[3], lipAp: p[4], lipLen: p[5] }
  const d = shapeDiameters(s, n)
  const engineAreas = Array.from(d, (x) => x * x)
  const areas = Array.from(d, (x) => (Math.PI * x * x) / 4)
  out.gecko.push({
    arpa, dx, n, areas, engineAreas, fs1d: FS,
    oneD_ideal: peaks(engineAreas, FS, ideal), oneD_engine: peaks(engineAreas, FS, engine),
    trainedGot: vowels.groups.man[arpa].got, hill: hill[arpa],
  })
}
process.stdout.write(JSON.stringify(out, null, 1) + '\n')
