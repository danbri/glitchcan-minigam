import { LAYERS } from '../engine/person-layers.js'

// Values match the existing muscle recruitment commands in the studio.
export const gestures = {0:'Rest',1:'Fist',2:'Open',3:'Point'}
export function initialGesture(search) {
  const q = new URLSearchParams(search)
  const id = q.get('move')==='hands' && q.get('gesture')?.toLowerCase()
  return Object.keys(gestures).find(k=>gestures[k].toLowerCase()===id) ?? '0'
}

export const views = ['Dressed','Skin','Fat','Muscles','Organs','Bones','Tets']
export const initialLayer = search => {
  const id = new URLSearchParams(search).get('layer')?.toLowerCase()
  return views.find(name=>name.toLowerCase()===id) ?? 'Dressed'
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
