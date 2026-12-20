// Extract reference measurements offline. Only the private source skeleton
// is posed here. Neither the source clip nor a pose track goes into the app.
// Reproduce from the four BVHs listed in docs/people-body/motion-sources.md.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {BVHLoader} from 'three/examples/jsm/loaders/BVHLoader.js'

const clips={
  '02_01':['walk','cf56db43157acc3d200b3d4215523f54d354a8926bea67e1f6c8031bd335ba7e'],
  '02_04':['jump, balance','1b9f80f045608eaf50e2912c2f9180e97cffc708ce717c227f52ce1bc6fe091b'],
  '06_14':['basketball crossover and shot','76d42138b69cbb1d00aa5ec2d8f219943b9290522d4d2c9170db138863bf38cd'],
  '13_29':['jumping jacks, twists, bends and squats','bdfcb61b78f4cc0c03c88f275de1e109fe94581a124dae604f1113dbb66691b7']
}
const folder=process.argv[2]
assert.ok(folder,'Pass the folder containing the four CMU BVH files')
function measure(id,[action,hash]){
  const bytes=readFileSync(join(folder,id+'.bvh'))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,'Check BVH version including line endings')
  const {skeleton,clip}=new BVHLoader().parse(bytes.toString())
  const root=skeleton.bones[0]
  const tracks=clip.tracks.map(track=>{
    const [name,channel]=track.name.split('.')
    const bone=skeleton.getBoneByName(name)
    assert.ok(bone && ['position','quaternion'].includes(channel))
    return {target:bone[channel],track}
  })
  const times=clip.tracks[0].times
  assert.ok(Math.abs(times[1]-1/120)<1e-6)
  // World-space segment directions avoid assuming that an Euler channel
  // is knee flexion. The unsigned 3-D bend also includes out-of-plane motion.
  const legs=['Left','Right'].map(side=>['UpLeg','Leg','Foot'].map(j=>skeleton.getBoneByName(side+j)))
  const [hip,knee,ankle]=[new Vector3(),new Vector3(),new Vector3()]
  function bend([h,k,a]){
    hip.setFromMatrixPosition(h.matrixWorld)
    knee.setFromMatrixPosition(k.matrixWorld)
    ankle.setFromMatrixPosition(a.matrixWorld)
    const thigh=knee.clone().sub(hip),shin=ankle.sub(knee)
    assert.ok(thigh.length()>0&&shin.length()>0)
    return thigh.angleTo(shin)*180/Math.PI
  }
  let sum=0,peak=0,peakFrame=0
  const maxBendDeg=[0,0]
  // Hahne inserted a single synthetic initial T pose.
  for(let i=1;i<times.length;i++){
    for(const {track,target} of tracks)target.fromArray(track.values,i*track.getValueSize())
    root.updateMatrixWorld(true)
    const pair=legs.map(bend)
    for(let j=0;j<2;j++)maxBendDeg[j]=Math.max(maxBendDeg[j],pair[j])
    const gap=Math.abs(pair[0]-pair[1])
    sum+=gap**2
    if(gap>peak){peak=gap;peakFrame=i}
  }
  const samples=times.length-1
  // The least squares optimum with one shared knee angle for both legs
  // is the mean at each frame. Its residual is half the left-right gap.
  const linkedKneeFloorDeg=.5*Math.sqrt(sum/samples)
  assert.ok(Number.isFinite(linkedKneeFloorDeg)&&linkedKneeFloorDeg>0)
  return {id,action,samples,maxBendDeg,peakGapDeg:peak,peakFrame,linkedKneeFloorDeg}
}
const measurements=Object.entries(clips).map(([id,clip])=>measure(id,clip))
console.log(JSON.stringify({sampleRateHz:120,measurements},(_,v)=>typeof v==='number'?+v.toFixed(3):v,2))
