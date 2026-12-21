// Offline only. From lucidleangoose, save the three BVHs in a separate folder:
//   base=https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data
//   for path in 002/02_03 009/09_01 016/16_35; do curl -fsSL "$base/$path.bvh" -o "/tmp/${path#*/}.bvh"; done
//   node scripts/heath-run-reference.mjs /tmp > docs/people-body/run-reference.json
// Terms and source details: docs/people-body/motion-sources.md.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {Vector3} from 'three'
import {BVHLoader} from 'three/examples/jsm/loaders/BVHLoader.js'

const folder=process.argv[2]
assert.ok(folder,'Pass the folder containing 02_03.bvh, 09_01.bvh and 16_35.bvh')
const base='https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871'
// Zero-based inclusive indices. Skip the added T pose (0) and the ends of
// each take. In 02_03 the initial acceleration lasts about 0.2 seconds.
const sources=[
  ['02_03','run/jog',25,165,'6f4d38b92b041221030de2e1058903e0f7a8fa08f9c6c9efabf7df9a128011ac'],
  ['09_01','run',9,137,'90641ccca814b9d8d59f63576a548bb5612477364462d142a9f741268fbe3b78'],
  ['16_35','run/jog',9,153,'d20d54a9ccebd7aaf4aa6c4d7662c4905d47009401895de216a914edecf287be']
]
const hz=30, stride=120/hz
const round=x=>+x.toFixed(5)
function measure([id,description,first,last,hash]){
  const bytes=readFileSync(join(folder,id+'.bvh'))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,'Check '+id+' version and line endings')
  const {skeleton,clip}=new BVHLoader().parse(bytes.toString())
  const root=skeleton.bones[0],times=clip.tracks[0].times
  assert.ok(Math.abs(times[1]-1/120)<1e-6 && first>0 && last<times.length && (last-first)%stride===0)
  const tracks=clip.tracks.map(track=>{
    const [name,channel]=track.name.split('.')
    return {target:skeleton.getBoneByName(name)[channel],track}
  })
  function pose(i){
    for(const {track,target} of tracks)target.fromArray(track.values,i*track.getValueSize())
    root.updateMatrixWorld(true)
    return root.position.clone()
  }
  // Define the sagittal plane by vertical and the horizontal direction of
  // travel over the entire straight run. Pelvic roll and yaw vary per step.
  const start=pose(first)
  const forward=pose(last).sub(start).setY(0).normalize()
  function limb(side){
    const joint=name=>new Vector3().setFromMatrixPosition(skeleton.getBoneByName(side+name).matrixWorld)
    const hip=joint('UpLeg'),knee=joint('Leg'),elbow=joint('ForeArm')
    const thigh=knee.clone().sub(hip),shin=joint('Foot').sub(knee)
    const arm=elbow.clone().sub(joint('Arm')),forearm=joint('Hand').sub(elbow)
    assert.ok([thigh,shin,arm,forearm].every(v=>v.length()>0))
    return {
      knee:thigh.angleTo(shin),
      pitch:Math.atan2(thigh.dot(forward),-thigh.y),
      elbow:arm.angleTo(forearm),
      length:thigh.length()+shin.length()
    }
  }
  const frames=[],speeds=[]
  let previous=start
  for(let i=first;i<=last;i+=stride){
    const position=pose(i)
    // In this BVH conversion the pelvis faces local +Z. Confirm forward
    // travel independently before using it to sign the thigh pitches.
    assert.ok(new Vector3(0,0,1).applyQuaternion(root.quaternion).dot(forward)>.95)
    const r=limb('Right'),l=limb('Left')
    if(i>first)speeds.push(position.clone().sub(previous).dot(forward)*hz/((r.length+l.length)/2))
    previous=position
    const row=[r.knee,l.knee,r.pitch,l.pitch,r.elbow,l.elbow]
    assert.ok(row.every(Number.isFinite))
    frames.push(row.map(round))
  }
  assert.ok(speeds.every(v=>v>2 && v<5),id+' outside the expected running speed range')
  return {id,description,hz,source:base+'/data/0'+id.slice(0,2)+'/'+id+'.bvh',
    first,last,meanLegLengthsPerSecond:round(speeds.reduce((a,b)=>a+b)/speeds.length),frames}
}

const reference={
  attribution:'The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.',
  conversion:'Bruce Hahne, 2010 MotionBuilder BVH',
  notes:base+'/READMEFIRST.txt',
  index:base+'/cmu-mocap-index-text.txt',
  reproduce:'Download each source unchanged. Run node scripts/heath-run-reference.mjs /path/to/folder from lucidleangoose.',
  sampling:'Each straight run uses every fourth 120 Hz frame from first through last inclusive. Frame 0 is the synthetic T pose. Keep clips separate.',
  columns:['kneeR','kneeL','thighR','thighL','elbowR','elbowL'],
  units:'Radians. Knee and elbow are unsigned 3D bends from straight. Thigh pitch is measured from world down in the sagittal plane, positive forward.',
  clips:sources.map(measure)
}
// Keep one sample per line for review.
console.log(JSON.stringify(reference,null,2).replace(/\[\n +(-?[\d.,\s-]+)\n +\]/g,
  (_,row)=>'['+row.replace(/\s/g,'')+']'))
