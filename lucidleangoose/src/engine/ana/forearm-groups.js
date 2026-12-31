// Each row is one belly or a compartment that the SDF cannot subdivide.
// Keep the individual motor tendons and their peak forces. Only the local
// material response combines signals travelling through the same belly.
import hands from './hand-table.json' with { type: 'json' }

const compartments = [
  ['profundus', [0,5,10,15], 'ulna'],
  ['superficialis', [1,6,11,16]],
  ['digitorum', [2,7,12,17]],
  ['pollicisLongus', [20]],
  ['abductor', [25]],
  ['thumbExtensor', [26,27]],
  ['radialFlexor', [28]],
  ['ulnarFlexor', [29], 'ulna'],
  ['radialExtensor', [30]],
  ['ulnarExtensor', [31], 'ulna'],
  ['pronator', [32]],
  ['supinator', [33]],
]

export const forearmGroups = [0,1].map(side => compartments.map(([name, indices, bone]) => {
  const channels = indices.map(i => 72 + side*hands.pulls.length + i)
  const peaks = indices.map(i => hands.pulls[i][1])
  const peak = peaks.reduce((a,b)=>a+b)
  return {name, bone, channels, peak, weights:peaks.map(v=>v/peak)}
}))
