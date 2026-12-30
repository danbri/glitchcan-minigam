import spans from './forearm-spans.json' with { type: 'json' }
import hands from './hand-table.json' with { type: 'json' }
import { person } from '../characters/muscle-body/model.js'
import { musclePaths } from '../characters/muscle-body/paths.js'
import { forearmGroups } from './forearm-groups.js'

export function forearmPaths(rest, side) {
  const radius = side ? 32 : 3, ulna = side ? 9 : 49, upper = side ? 8 : 2
  const length = rest[radius][1]-rest[hands.sides[side].carpus.link][1]
  if (!(length>0)) throw Error('Invalid forearm length')
  const mirror = ([x,y,z]) => [x,y,side ? -z : z]
  const rotation = musclePaths(person()).slice(36,38)
  return forearmGroups[side].map(group => {
    const {name, bone} = group
    // The two rotators already have epicondyle and radius landmarks.
    // The other paths come from scripts/layers/forearm-bellies.mjs.
    const points = Object.hasOwn(spans,name)
      ? spans[name].map(p => ({body:bone==='ulna' ? ulna : radius, at:mirror(p).map(x=>x*length)}))
      : rotation[name==='pronator'?0:1].points.map(p=>({body:p.body===2?upper:radius, at:mirror(p.at)}))
    return {...group, points}
  })
}
