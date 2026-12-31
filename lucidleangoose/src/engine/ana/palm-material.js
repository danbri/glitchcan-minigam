// Rest ellipsoids of the rendered palm spindles, in the hand tet frame
// (millimetres). The two sides have different meshes and activation lanes.
import { palmFields } from './palm-fields.js'
import { ANA_BODY } from '../characters/skin-shapes.js'
import { TISSUE } from '../characters/tissue.js'
import { muscleCount } from './anatomy-gpu.js'
import table from './hand-table.json' with { type: 'json' }

export function palmMaterial() {
  const fields = palmFields()
  const data = []
  for (const side of [0,1]) {
    const world = p => ANA_BODY.joints.wrist.map((v,k)=>(v+p[k])*(side && k===2 ? -1 : 1))
    for (const {a,b,pull,width,depth} of fields) {
      const x=world(a), y=world(b)
      const centre=x.map((v,k)=>(v+y[k])/2)
      const d=y.map((v,k)=>v-x[k]), length=Math.hypot(...d)
      const axis=d.map(v=>v/length)
      // Same frame as palmPoint at rest. Reversing a transverse
      // direction does not change the ellipsoid's signed field.
      const xy=Math.hypot(axis[0],axis[1])
      if (!(xy>1e-5 && width>0 && depth>0)) throw Error('Degenerate palm muscle')
      const across=[-axis[1]/xy,axis[0]/xy,0]
      const channel=72+table.pulls.length*side+pull
      data.push(...centre,2/length,...axis,1/width,...across,1/depth,channel,0,0,0)
    }
  }
  return { data:new Float32Array(data), muscleCount, pull:TISSUE.pull/TISSUE.muscle.shear }
}
