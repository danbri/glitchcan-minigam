// Fit belly spans to the muscle fraction of the SDF-derived volume.
// The field labels the forearm as a whole. The sector, depth and extent
// of each compartment are anatomical estimates, not segmented fascicles.
import { readFileSync, writeFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { tissueSetup } from '../../src/engine/characters/tissue.js'
import { COUNT } from '../../src/engine/characters/layer-rig.js'

const read = name => readFileSync(new URL('../../'+name, import.meta.url))
const file = await readHeadSdf(read('public/characters/ana-tissue.bin'))
const { tables: { tet, node, vol, stuff, T } } = tissueSetup(file, COUNT)
const { instance: { exports: w } } = await WebAssembly.instantiate(read('src/engine/ana/controller.wasm'), {})
w.ana_who(0)
w.ana_body(2)
if (!w.gpu_stand(1,0,0)) throw Error('Missing rest skeleton')
const origin = i => [0,1,2].map(k => w.ana_rest(i,k))
const elbow = origin(3), wrist = origin(54)
const length = elbow[1]-wrist[1]
const group = file.volume.groups.indexOf('forearm')
const samples = []
for (let i=0; i<T; i++) {
  const g = file.a.group[i]
  if ((g>>1)!==group || !stuff[9*i+3]) continue
  // Fold the two independently sampled sides into one canonical right arm.
  const p = [0,1,2].map(k => {
    let x=0
    for (let j=0; j<4; j++) x+=node[3*tet[4*i+j]+k]/4
    return (g%2 && k===2 ? -x : x)-elbow[k]
  })
  const u = -p[1]/length
  if (u>=0 && u<=1) samples.push({p,u,mass:vol[i]*file.a.made[2*i+1]/255})
}
// Fraction of elbow-to-carpus length at the two sample slices, and
// radial (+X) / dorsal (+Z) position in local standard deviations.
const sectors = {
  profundus:     [.19,.68,-.55,-.50],
  superficialis: [.10,.61, .00,-1.55],
  digitorum:     [.09,.56,-.10, 1.55],
  pollicisLongus:[.30,.71,1.05,-.75],
  abductor:      [.31,.64, .85, .55],
  thumbExtensor: [.29,.68,-.28, .58],
  radialFlexor:  [.07,.53,1.00,-1.20],
  ulnarFlexor:   [.07,.65,-1.38,-.88],
  radialExtensor:[.04,.49,1.30, .95],
  ulnarExtensor: [.09,.63,-1.40, .84],
}
function centre(at, radial, dorsal) {
  const slice = samples.map(({u,mass})=>mass*Math.exp(-.5*((u-at)/.065)**2))
  const mean = (weights, f) => weights.reduce((s,v,i)=>s+v*f(samples[i].p),0)/weights.reduce((a,b)=>a+b)
  const factor = (axis, offset) => {
    const m = mean(slice,p=>p[axis])
    const sd = Math.sqrt(mean(slice,p=>(p[axis]-m)**2))
    return p => ((p[axis]-m)/sd-offset)/.7
  }
  const x=factor(0,radial), z=factor(2,dorsal)
  const local=slice.map((v,i)=>v*Math.exp(-.5*(x(samples[i].p)**2+z(samples[i].p)**2)))
  return [0,1,2].map(k=>Number(mean(local,p=>p[k]/length).toFixed(6)))
}
const spans = Object.fromEntries(Object.entries(sectors).map(([name,[a,b,x,z]]) =>
  [name,[centre(a,x,z),centre(b,x,z)]]))
if (!Object.values(spans).flat(2).every(Number.isFinite)) throw Error('Empty forearm section')
writeFileSync(new URL('../../src/engine/ana/forearm-spans.json',import.meta.url), JSON.stringify(spans,null,2)+'\n')
