// Vertex Block Descent, Chen et al. 2024. SI units. Tetrahedra can
// share faces across material boundaries. No dynamic topology here.
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const vector=a=>a?.length===3&&a.every(Number.isFinite)
export function prepareVolume(mesh,defaults={}){
  const {points,tets,materials=[],fixed=[],addedMass=[]}=mesh
  const n=points.length,valid=i=>Number.isInteger(i)&&i>=0&&i<n
  if(!n||!tets.length||!points.every(vector)||!fixed.every(valid))throw Error('Invalid VBD nodes')
  const pinned=new Set(fixed),neighbours=points.map(()=>new Set()),incidence=points.map(()=>[])
  const mass=new Float64Array(n)
  // Tet layout is 5 vec4s. The first is four unsigned indices.
  const elements=new Float32Array(20*tets.length),ids=new Uint32Array(elements.buffer)
  let volume=0
  tets.forEach((indices,k)=>{
    if(indices.length!==4||!indices.every(valid))throw Error('Invalid tet '+k)
    const [a,b,c,d]=indices.map(i=>points[i])
    const u=sub(b,a),v=sub(c,a),w=sub(d,a)
    const rows=[cross(v,w),cross(w,u),cross(u,v)]
    const det=dot(u,rows[0]),vol=Math.abs(det)/6
    if(!(vol>1e-15))throw Error('Degenerate rest tet '+k)
    volume+=vol
    const {mu,lambda,rho,kd=0,fibre=[0,1,0],strength=0}={...defaults,...materials[k]}
    if(![mu,lambda,rho,kd,strength].every(Number.isFinite)||mu<=0||lambda<=0||rho<=0||
      kd<0||strength<0||!vector(fibre)||!Math.hypot(...fibre))throw Error('Invalid material '+k)
    ids.set(indices,20*k)
    rows.forEach((r,j)=>elements.set([...r.map(x=>x/det),[vol*mu,vol*lambda,kd][j]],20*k+4+4*j))
    elements.set([...fibre.map(x=>x/Math.hypot(...fibre)),strength*vol],20*k+16)
    indices.forEach((i,corner)=>{
      mass[i]+=rho*vol/4
      incidence[i].push(4*k+corner)
      for(const j of indices)if(j!==i)neighbours[i].add(j)
    })
  })
  // Largest-degree-first greedy colouring. Two vertices in a force
  // element are never updated in the same dispatch.
  const assigned=new Int32Array(n).fill(-1),colors=[]
  const order=points.map((_,i)=>i).filter(i=>!pinned.has(i))
  order.sort((a,b)=>neighbours[b].size-neighbours[a].size)
  for(const i of order){
    const taken=new Set(Array.from(neighbours[i],j=>assigned[j]))
    let c=0
    while(taken.has(c))c++
    assigned[i]=c
    ;(colors[c]??=[]).push(i)
  }
  const vertices=new Float32Array(n*4),index=new Uint32Array(n*4)
  const edges=new Uint32Array(4*tets.length)
  let offset=0
  const listed=colors.flat()
  for(let i=0;i<n;i++){
    const extra=addedMass[i]??0
    if(!mass[i]||!Number.isFinite(extra)||extra<0)throw Error('Invalid mass at vertex '+i)
    mass[i]+=extra
    vertices.set([...points[i],pinned.has(i)?0:mass[i]],4*i)
    index.set([offset,incidence[i].length,listed[i]??0,0],4*i)
    edges.set(incidence[i],offset)
    offset+=incidence[i].length
  }
  // Effective cross-section times drag coefficient (m²). Keep the
  // optional value in the unused fourth word of each node record.
  if(mesh.dragArea!==undefined){
    if(mesh.dragArea.length!==n||!mesh.dragArea.every(a=>Number.isFinite(Math.fround(a))&&a>=0))
      throw Error('Invalid VBD drag area')
    const floats=new Float32Array(index.buffer)
    for(let i=0;i<n;i++)floats[4*i+3]=mesh.dragArea[i]
  }
  return {vertices,index,edges,elements,colors,volume,mass}
}
