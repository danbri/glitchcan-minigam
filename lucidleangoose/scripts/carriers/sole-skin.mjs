// Resolve the baked surface against y=0, independently of the solver's
// point contacts. Cache only vertices of each foot, including skin weights.
// Coordinates are fractions of stature. Never translate an ankle joint.
export function soleSkin(data) {
  const bytes=new DataView(data), samples=[[],[]]
  const end=8+bytes.getUint32(4,true)*12
  for(let i=8;i<end;i+=12){
    const id=bytes.getUint8(i+9)
    if(id!==4&&id!==10)continue
    const y=bytes.getInt16(i+2,true)/20000
    if(y>.052)continue
    const w=bytes.getUint8(i+11)/255
    samples[id===4?0:1].push(bytes.getInt16(i,true)/20000,y,bytes.getInt16(i+4,true)/20000,w)
  }
  const result=new Float32Array(2)
  return (m,f)=>{
    for(let side=0;side<2;side++){
      const k=(side?10:4)*16, v=samples[side]
      let low=Infinity
      for(let i=0;i<v.length;i+=4){
        const x=v[i], y=v[i+1], z=v[i+2], w=v[i+3]
        const foot=m[k+1]*x+m[k+5]*y+m[k+9]*z+m[k+13]
        const shin=m[k-15]*x+m[k-11]*y+m[k-7]*z+m[k-3]
        low=Math.min(low,foot+w*(shin-foot))
      }
      // Ease contact out under 80 N. Limit the pull to 12 mm per metre
      // so a remaining impulse cannot drag an airborne foot back down.
      const load=Math.min(1,Math.max(0,(side?f.right:f.left)/80))
      result[side]=-Math.min(low,Math.max(0,low)*load*load*(3-2*load),.012)
    }
    return result
  }
}
