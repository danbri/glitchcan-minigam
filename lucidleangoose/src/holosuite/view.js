import { LAYERS } from '../engine/person-layers.js'

export function layers(name, levels = {}) {
  if (name==='Dressed' && !Object.keys(levels).length) return null
  const tissue=['bones','joints','sinew','muscles']
  return Object.fromEntries(LAYERS.map(({id, group})=>{
    const on=name==='Dressed' ? ['surface','worn'].includes(group) && id!=='underwear' :
      name==='Bones' ? ['bones','joints'].includes(id) :
      name==='Organs' ? group==='organs' || ['bones','joints'].includes(id) :
      tissue.includes(id) || (id==='fat' && name==='Fat')
    return [id, {show:{clear:levels[id] ?? +on}}]
  }))
}

export function cameraView(target,yaw,pitch,range,shift=0) {
  const c=Math.cos(yaw), s=Math.sin(yaw), a=Math.cos(pitch), b=Math.sin(pitch)
  const fw=[-a*c,-b,a*s], rt=[-s,0,-c], up=[-b*c,a,b*s]
  return { eye:target.map((v,i)=>v-range*fw[i]+shift*rt[i]),fw,rt,up,f:0.297 }
}
