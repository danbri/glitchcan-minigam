import { LAYERS } from '../engine/person-layers.js'

// Values match the existing muscle recruitment commands in the studio.
export const gestures = {0:'Rest',1:'Fist',2:'Open',3:'Point'}
export function initialGesture(search) {
  const q = new URLSearchParams(search)
  const id = q.get('move')==='hands' && q.get('gesture')?.toLowerCase()
  return Object.keys(gestures).find(k=>gestures[k].toLowerCase()===id) ?? '0'
}

export const views = ['Tets','Skin','Muscles','Bones','Fat','Organs','Dressed']
export const initialLayer = search => {
  const id = new URLSearchParams(search).get('layer')?.toLowerCase()
  return views.find(name=>name.toLowerCase()===id) ?? 'Tets'
}
export function initialActivation(search) {
  const query=new URLSearchParams(search)
  if(query.has('activation'))return query.get('activation')==='1'
  const layer=initialLayer(search)
  return layer==='Tets' || (layer==='Skin' && query.get('lab')==='1')
}
export const assemblies = {Assembly:'All parts',Skeleton:'Skeleton',Fibres:'Muscles',Viscera:'Organs',Face:'Face'}

export function layers(name, levels = {}) {
  if (name==='Dressed' && !Object.keys(levels).length) return null
  return visibility(name,levels)
}

function visibility(name,levels) {
  const tissue=['bones','joints','sinew','muscles']
  return Object.fromEntries(LAYERS.map(({id, group})=>{
    const on=name==='Dressed' ? ['surface','worn'].includes(group) && id!=='underwear' :
      name==='Face' ? false :
      name==='Tets' ? ['bones','joints'].includes(id) :
      name==='Skin' ? group==='surface' :
      name==='Muscles' ? tissue.includes(id) || id==='eyes' :
      name==='Assembly' ? tissue.includes(id) || group==='organs' :
      name==='Fibres' ? ['muscles','sinew'].includes(id) :
      name==='Viscera' ? group==='organs' :
      name==='Skeleton' || name==='Bones' ? ['bones','joints'].includes(id) :
      name==='Organs' ? group==='organs' || ['bones','joints'].includes(id) :
      tissue.includes(id) || (id==='fat' && name==='Fat')
    return [id, {show:{clear:levels[id] ?? +on}}]
  }))
}

export function presetLevels(name) {
  const parts=visibility(name,{})
  return Object.fromEntries(['skin','hair','shirt','trousers','fat','muscles','sinew','joints','bones'].map(id=>[id,100*parts[id].show.clear]))
}

export function cameraView(target,yaw,pitch,range,shift=0) {
  const c=Math.cos(yaw), s=Math.sin(yaw), a=Math.cos(pitch), b=Math.sin(pitch)
  const fw=[-a*c,-b,a*s], rt=[-s,0,-c], up=[-b*c,a,b*s]
  return { eye:target.map((v,i)=>v-range*fw[i]+shift*rt[i]),fw,rt,up,f:0.297 }
}

// Joint centres in the same world frame used by the actor. Leave space
// beyond the distal joints for fingertips, the crown and the ends of shoes.
const fingers = [19,22,25,28,31,36,39,42,45,48]
const palms = [4,33,...fingers]
const whole = [0,1,2,3,8,32,10,11,12,13,14,15,16,...palms]
export function frameActor(ana,view,aspect,yaw,pitch,distance,zoom,pan,lift) {
  let target=ana.pivot(view)
  if(view==='body'||view==='hands'){
    const ids=view==='body'?whole:palms
    const origin=[0,0,0]
    const points=ids.map(i=>ana.point(i,origin))
    target=origin.map((_,k)=>{
      const values=points.map(p=>p[k])
      return (Math.min(...values)+Math.max(...values))/2
    })
    const {rt,up,fw,f}=cameraView(target,yaw,pitch,0)
    for(const [j,p] of points.entries()){
      const i=ids[j]
      const pad=[12,15,16].includes(i) ? .21 : palms.includes(i) ? .065 : .12
      const dot=v=>v[0]*(p[0]-target[0])+v[1]*(p[1]-target[1])+v[2]*(p[2]-target[2])
      const extent=Math.max((Math.abs(dot(rt))+pad)/aspect,Math.abs(dot(up))+pad)
      distance=Math.max(distance,extent/f-dot(fw)+pad)
    }
  }
  target[1]+=lift
  return cameraView(target,yaw,pitch,distance/zoom,pan)
}
