// A trained tract geometry as a voice's `geometry` object: spec '<cand file name>[+field=value ...]', e.g. 'g3+outGain=3.5'
// or 'g3+side.area=0.4'. Adds the candidate's shapes to the vowel table. Used by loss/worker.mjs and render48.mjs.
import { readFileSync } from 'node:fs'
export function candidate(spec, vowelTable) {
  const [nm, ...ex] = spec.split('+')
  const c = JSON.parse(readFileSync(new URL('./cand/' + nm + '.json', import.meta.url)))
  vowelTable.groups[nm] = c.vowels
  const g = { ...c.geometry, side: { ...c.geometry.side }, shapes: nm }
  for (const e of ex) {
    const [k, v] = e.split('='), p = k.split('.')
    if (p.length === 2) g[p[0]][p[1]] = +v
    else g[k] = +v
  }
  return g
}
