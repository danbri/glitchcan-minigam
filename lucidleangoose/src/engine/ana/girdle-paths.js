// SC-relative origins and clavicle/AC insertions in d3/hand.rs::attach_girdles.
const girdle=[
  [[-106,105,-10],[-46,-20,126],430],
  [[12,-194,42],[39,-22,-22],310],
  [[-18,-245,146],[-76,-134,-69],390],
  [[-168,-82,-9],[-81,-93,-80],260],
]

// Both the tissue constitutive law and the inspector use these local
// attachments. Coordinates are in the actor's reference metres.
export function girdlePaths(rest,side) {
  const sc=56+side, factor=Math.abs(rest[side?8:2][2]-rest[1][2])/.184
  const fit=p=>p.map((v,k)=>v*.001*factor*(side && k===2?-1:1))
  return girdle.map(([a,b,peak],j)=>({
    channel:142+side*4+j,peak,
    points:[
      {body:1,at:fit(a).map((v,k)=>v+rest[sc][k]-rest[1][k])},
      {body:j?58+side:sc,at:fit(b)},
    ],
  }))
}
