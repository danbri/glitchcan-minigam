// Display coordinates only. Channels follow the committed motor, including
// the two independent forearms and scapulae. Each end is link-local in metres.
import { person } from '../engine/characters/muscle-body/model.js'
import { articulatedPaths, musclePaths } from '../engine/characters/muscle-body/paths.js'
import { palmFields } from '../engine/ana/palm-fields.js'
import hands from '../engine/ana/hand-table.json' with { type:'json' }
import frames from '../../docs/studies/hands/hand-frames.json' with { type:'json' }

// SC-relative origins and clavicle/AC insertions in d3/hand.rs::attach_girdles.
const girdle=[
  [[-106,105,-10],[-46,-20,126],430],
  [[12,-194,42],[39,-22,-22],310],
  [[-18,-245,146],[-76,-134,-69],390],
  [[-168,-82,-9],[-81,-93,-80],260],
]
export function activationPaths(rest) {
  const rows=[],model=person()
  function add(i,a,b,sigma){
    rows.push(...a,...b,i,sigma,0,0)
  }
  // Estimate a visual width from peak force and a reference specific
  // tension of 0.30 N/mm². The Gaussian is a display kernel, not a mass.
  const width=peak=>.001*Math.sqrt(peak/(.30*Math.PI))*.65
  const proximal=articulatedPaths(model)
  proximal.forEach(({points,segments,peak,side},i)=>{
    const s=+(side<0), upper=s?8:2
    const sites=points.map(({body,at,id},k)=>{
      // Scapular origins rotate with the socket. Sternum and rib
      // attachments remain on the chest as in the force calculation.
      if(!k && [3,13].includes(segments[0].first) && !['sternum','ribs'].includes(id)){
        const blade=58+s
        return [...segments[0].a.map((v,j)=>v+rest[upper][j]-rest[blade][j]),blade]
      }
      if(segments[k-1]?.radial)body=s?32:3
      else if(body===3 || body===9)body=s?9:49
      return [...at,body]
    })
    for(let k=1;k<sites.length;k++)add(i,sites[k-1],sites[k],width(peak))
  })
  // The excursion-only channels lack separate physical belly sites.
  // Reuse the corresponding SDF forearm corridors up to the wrist,
  // leaving the long passive tendons out of the heat map.
  const fore=musclePaths(model).slice(36,48)
  const palm=palmFields()
  for(const [side,{links,arch}] of hands.sides.entries()){
    const sign=side?-1:1
    const mirror=([x,y,z])=>[x,y,sign*z]
    const channel=72+hands.pulls.length*side
    const wrist=links[15][0]
    const scale=(rest[17][1]-rest[18][1])/frames[0].long
    function site([x,y,z,j]){
      const p=[x,y,z].map(v=>v*.001*scale)
      if(j===0)return [...mirror(p),wrist]
      if(j===16)return [...mirror(p).map((v,k)=>v-scale*arch[1].origin[k]),arch[1].link]
      // Transform the shared straight-palm description into each
      // phalanx frame before applying the live solved rotation.
      const {r,at}=frames[j-1],d=p.map((v,k)=>v-at[k]*scale)
      return [...mirror([0,1,2].map(k=>d[0]*r[k]+d[1]*r[k+3]+d[2]*r[k+6])),links[j-1][0]]
    }
    for(const {pull,a,b,width:w} of palm)add(channel+pull,site(a),site(b),w*.00075*scale)
    const corridors=[6,6,7,null,null,8,8,9,null,null,8,8,9,null,null,8,8,9,null,null,
      10,null,null,null,null,11,11,11,2,3,4,5,0,1]
    corridors.forEach((route,j)=>{
      if(route==null)return
      const [a,b]=fore[route].points, radius=side?32:3
      const start=[...mirror(a.at),a.body===2?(side?8:2):radius]
      const end=b.body===4?[0,0,0,hands.sides[side].carpus.link]:[...mirror(b.at),radius]
      add(channel+j,start,end,width(hands.pulls[j][1]))
    })
    const sc=56+side, factor=Math.abs(rest[side?8:2][2]-rest[1][2])/.184
    girdle.forEach(([a,b,peak],j)=>{
      const origin=mirror(a).map((v,k)=>v*.001*factor+rest[sc][k]-rest[1][k])
      add(142+side*4+j,[...origin,1],[...mirror(b).map(v=>v*.001*factor),j?58+side:sc],width(peak))
    })
  }
  return new Float32Array(rows)
}
