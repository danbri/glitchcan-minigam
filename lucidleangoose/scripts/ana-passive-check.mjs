// Same frozen controller, terrain, starting pose and impulse per pair.
// Remove only the new elastic terms from the reference model before upload.
// Neither trial writes pose or velocity during the run.
export async function checkPassive(device,batch,module,studioActor,raw){
  const all=[]
  for(const mode of ['relax','back','front','balance','nudge','star'])for(const enabled of [false,true]){
    const w=new WebAssembly.Instance(module,{}).exports
    w.ana_who(0);w.ana_body(2);w.gpu_stand(1,0,0)
    const ptr=w.gpu_model()
    const m=new Float32Array(w.memory.buffer,ptr,w.gpu_model_words())
    if(!enabled)for(let j=0;j<32;j++)if(m[8412+j]){
      m[8412+j]=m[7923+6*j]=m[7924+6*j]=0
    }
    const task=mode==='star'?'star':['back','front'].includes(mode)?'rise':'balance'
    all.push({actor:studioActor(w,task),model:m.slice(),mode,enabled,peakAngle:0,store:0,
      peakHead:0,lateForce:0,released:0,error:0,low:Infinity})
  }
  const active=all.slice()
  for(let t=0;t<1920;t+=8){
    if(t===144)for(const {actor,mode} of all){
      const w=actor.runtime
      if(mode==='relax')w.ana_limp(1)
      if(mode==='nudge')w.ana_push(0,7)
      if(mode==='front')w.ana_push(100,0)
      if(mode==='relax'||mode==='back')w.ana_push(-100,0)
    }
    const state=await batch.step(active.map(r=>r.actor),8)
    for(const [i,s] of active.entries()){
      const w=s.actor.runtime,f=raw.get(w),m=s.model
      const ptr=w.gpu_mailbox(),a=new Float32Array(w.memory.buffer,ptr,4096)
      let head=0
      for(let k=0;k<a[1969];k++){
        const d=2000+k*16
        if(a[d+1]===16&&a[d+2]===1001)head+=a[d+11]*240
      }
      const q=[0,1,2].map(j=>f[128+j*12])
      const expected=q.reduce((sum,angle,j)=>{
        const k=m[7923+6*j],rest=m[7924+6*j],c=m[8412+j],x=angle-rest
        const limit=m[168+12*j+(x>0?4:3)]
        const b=Math.max(.05,.5*Math.abs(limit-rest))**2
        return sum+.5*(k*x*x+c*(x*x-b*Math.log1p(x*x/b)))
      },0)*m[1]*(m[0]/m[2])**2
      const energy=state[i].spineEnergy
      s.error=Math.max(s.error,Math.abs(energy-expected))
      if(t>=144){
        s.peakHead=Math.max(s.peakHead,head)
        s.peakAngle=Math.max(s.peakAngle,...q.map(Math.abs))
        s.store=Math.max(s.store,energy)
        s.released+=Math.max(0,s.energy-energy)
        s.low=Math.min(s.low,f[5])
      }
      if(t>=240&&s.mode==='relax'){
        if(f[7]!==0)throw Error('Body strength still on')
        for(let j=0;j<72;j++)s.lateForce=Math.max(s.lateForce,Math.abs(a[1504+3*j]))
      }
      s.energy=energy;s.q=q;s.height=f[5];s.up=f[21]
    }
    if(t+8===960)active.splice(6)
    if((t+8)%480===0)console.log(JSON.stringify({tick:t+8,trial:all[1].mode,energy:all[1].store,error:all[1].error}))
  }
  batch.close()
  return {trials:all.map(({actor,model,...s})=>s)}
}
