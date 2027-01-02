// Time of each WGSL stage of the lab on the GPU, from timestamp queries. ana-fast-lab.mjs calls it when STAGES=1.
// Each dispatch gets its own pass, so the total is a little longer than in a normal run.
//   STAGES=1 BATCH=960 LANES=32 DAWN=... node scripts/ana-lab-speed.mjs 10
export const stages={}
const count=1024
export function timeStages(device){
  const set=device.createQuerySet({type:'timestamp',count}),names=[],pending=[]
  const solved=device.createBuffer({size:8*count,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})
  const plain=device.createCommandEncoder.bind(device),submit=device.queue.submit.bind(device.queue)
  device.createCommandEncoder=options=>{
    const cmd=plain(options),begin=cmd.beginComputePass.bind(cmd),finish=cmd.finish.bind(cmd)
    cmd.beginComputePass=()=>{
      let pipeline;const groups=new Map()
      return {setPipeline(p){pipeline=p},setBindGroup(i,g){groups.set(i,g)},end(){},
        dispatchWorkgroups(...n){
          const at=names.length*2
          const pass=begin(at+2<=count?{timestampWrites:{querySet:set,beginningOfPassWriteIndex:at,endOfPassWriteIndex:at+1}}:undefined)
          if(at+2<=count)names.push(pipeline.label)
          pass.setPipeline(pipeline);for(const [i,g] of groups)pass.setBindGroup(i,g);pass.dispatchWorkgroups(...n);pass.end()
        }}
    }
    cmd.finish=()=>{
      if(names.length){
        const own=names.splice(0),read=device.createBuffer({size:16*own.length,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
        cmd.resolveQuerySet(set,0,2*own.length,solved,0);cmd.copyBufferToBuffer(solved,0,read,0,16*own.length);pending.push({own,read})
      }
      return finish()
    }
    return cmd
  }
  device.queue.submit=list=>{
    submit(list)
    for(const {own,read} of pending.splice(0))read.mapAsync(GPUMapMode.READ).then(()=>{
      const t=new BigInt64Array(read.getMappedRange())
      own.forEach((name,i)=>{stages[name]=(stages[name]??0)+Number(t[2*i+1]-t[2*i])/1e9});read.destroy()
    })
  }
}
