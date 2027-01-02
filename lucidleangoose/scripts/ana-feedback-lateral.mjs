// Extra sensory routes for a feedback recipe: sideways trunk lean and pelvis yaw.
// Offline weight experiment, same rules as ana-feedback.mjs: ordinary CTRNN
// coefficients, muscle outputs only. Why: docs/people-body/proprioception/feedback-lateral.md
import {readFileSync} from 'node:fs'
import {cells,features,sensors,goals,goalCell,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {wire as base,routes as old,afferents} from './ana-feedback.mjs'

// [central cell, name, [[sensor, weight], ...]]. The cells have the least
// activity and outgoing weight in recipe CMA-ES 2. Left-leg and right-leg hip
// rotation rates have opposite signs when the pelvis turns over planted feet.
export const signals=[
  [51,'tilt',[['roll',1]]],
  [49,'bendRate',[['J1 Rate',2]]],
  [33,'yaw',[['J19 Rate',-3],['J25 Rate',3]]],
  [8,'twistRate',[['J2 Rate',2]]],
]
// Installed only when a recipe has one of their gains, so stand-1 keeps its weights.
export const optional=[
  [58,'headTilt',[['Head gravity Z',2]]],
  [92,'headRoll',[['Head angular velocity X',1]]],
  // Bending speed of each knee. J20 is the right knee and J26 the left.
  [85,'kneeRateR',[['J20 Rate',2]]],
  [38,'kneeRateL',[['J26 Rate',2]]],
]
// Fast sway signals for the arms, near their limit in a strong push. Installed
// only with an arm gain that reads them. Cells 2 and 4 are also used by stepPulse.
export const armSignals=[
  [2,'lurchSide',[['side',4],['vz',8]]],
  [4,'lurchFore',[['forward',4],['vx',8]]],
]
// Right-side weights. The left side gets the opposite sign.
export const pools={
  bend:[[31,.5],[32,.5],[33,.5],[30,.25]],
  twist:[[32,1],[33,-1]],
  abductor:[[15,1],[16,-.5]],
  neckSide:[[34,1],[35,1]],
  extend:[[18,.55],[19,.55],[20,.55],[21,-.5],[22,-.5],[23,-.5]],
  armSide:[[1,1],[3,.5],[7,-.6],[6,-.4]], // lift this arm sideways; the other arm gets the opposite
  armFore:[[0,1],[2,-1]],                 // swing the arm forward
  rotator:[[15,1],[16,.5],[23,.6]], // turns the thigh in; flexion and abduction nearly cancel
}
// Second pair that turns the sole in. At full force tibialis posterior gives 15 N m.
// Tibialis anterior gives 15 N m more, and soleus cancels its 49 N m that lifts the toes.
pools.edge=[[27,1],[26,.31]]
export const routes={
  tilt:['tilt','bend'],tiltHip:['tilt','abductor'],tiltRate:['bendRate','bend'],
  drift:['vz','bend'],offside:['side','bend'],
  yaw:['yaw','twist'],yawHip:['yaw','rotator'],twist:['twistRate','twist'],
  kneeRate:[['kneeRateR','kneeRateL'],'extend'], // each leg reads its own knee
  headTilt:['headTilt','neckSide'],headRoll:['headRoll','neckSide'],
}
// Arms for balance: both arms swing with the same sign for forward sway.
export const armRoutes={
  armDrift:['vz','armSide'],armOffside:['side','armSide'],armTilt:['tilt','armSide'],
  armSway:['lurchSide','armSide'],armSwing:[['lurchFore','lurchFore'],'armFore'],
  edgeRoll:['vz','edge'],edgeShift:['side','edge'],
  armRush:[['vx','vx'],'armFore'],armPitch:[['pitch','pitch'],'armFore'],
}
// Weight transfer: the requests `left` and `right` move the target of the
// sideways balance loop. Their two central cells become plain copies of
// the request (time constant .1 s, or transferTime), and act only on the sideways position cell.
// With `rest`, a cell that gets a new task leaves its mean effect in quiet
// standing behind as a fixed offset in every cell and muscle that it reached.
function leave(w,c){
  for(let j=0;j<cells;j++)if(j!==c)w[L.tau-cells+j]+=w[rec(j)+c]*restMean[c]
  for(let m=0;m<L.motors;m++)w[row(m)+cells]+=w[row(m)+c]*restMean[c]
}
function transfer(w,side,gain,time,rest){
  if(!(time>=.02&&time<=1)||!Number.isFinite(gain)||gain<0||gain>4)throw Error('Invalid transfer gain')
  for(const [name,sign] of [['left',1],['right',-1]]){
    const c=goalCell+goals.indexOf(name)
    if(rest)leave(w,c)
    w.fill(0,c*features,(c+1)*features)
    w.fill(0,rec(c),rec(c)+cells)
    w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
    for(let j=0;j<cells;j++)w[rec(j)+c]=0
    for(let m=0;m<L.motors;m++)w[row(m)+c]=0
    w[L.tau-cells+c]=0;w[L.tau+c]=time
    w[rec(side)+c]=sign*gain
  }
}
// Stepping in place. The request `step` releases a two-cell oscillator that is
// otherwise held at -1. It moves the target of the sideways loop from foot to
// foot. One more cell for each leg lifts that leg when the oscillator is on the
// other side and the leg has little load. Every output is zero without a request.
const restData=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/rest-cells.json',import.meta.url))),restMean=restData.mean
export const stepDefaults={stepEase:0,stepShift:.5,stepTime:.25,stepTurn:1.2,stepHold:1.2,stepPhase:2,stepLoad:2,stepGate:2.5,
  liftHip:.25,liftKnee:.15,liftToe:.15,liftVasti:.1,liftCalf:.15,liftTime:.03,pressVasti:0,pressHip:0,stepBias:0,
  liftRectus:null,liftGastroc:null,liftGlute:null,stepSense:0,liftAbduct:0,stepTwin:0,stepWide:0,liftAdduct:0,liftSpeed:0,stepSpeed:0,stepLean:0,stepPulse:0,stepDead:.35,stepGuard:0,stepLeave:0,stepEdge:.3,stepLeft:0} // null: follows liftHip, -liftCalf, liftHip/2
export const swingCells=[37,40] // right leg, left leg
function stepper(w,side,p,rest){
  p={...p,liftRectus:p.liftRectus??p.liftHip,liftGastroc:p.liftGastroc??-p.liftCalf,liftGlute:p.liftGlute??p.liftHip/2}
  if(!Object.values(p).every(v=>Number.isFinite(v)&&Math.abs(v)<=6))throw Error('Invalid step gain')
  const A=7,B=55,S=goalCell+goals.indexOf('step'),[R,Q]=swingCells,full=Math.tanh(1)
  const clean=(c,time)=>{
    if(rest)leave(w,c)
    w.fill(0,c*features,(c+1)*features);w.fill(0,rec(c),rec(c)+cells)
    w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
    for(let j=0;j<cells;j++)w[rec(j)+c]=0
    for(let m=0;m<L.motors;m++)w[row(m)+c]=0
    w[L.tau-cells+c]=0;w[L.tau+c]=time
  }
  clean(S,p.stepEase||.05);clean(A,p.stepTime);clean(B,p.stepTime);clean(R,p.liftTime);clean(Q,p.liftTime)
  const bias=c=>L.tau-cells+c,link=(to,from,v)=>{w[rec(to)+from]+=v}
  // stepEase is the time constant of the request cell. At .05 s it goes off before
  // the rhythm does, and the sideways target doubles for a moment at the end.
  // A leads B by a quarter of a cycle. Positive A: weight to the left.
  link(A,A,p.stepHold);link(A,B,-p.stepTurn);link(B,A,p.stepTurn);link(B,B,p.stepHold)
  for(const c of [A,B]){link(c,S,4);w[bias(c)]-=4*full}
  // Move the sideways target by A, and by nothing at rest (A = -1, S = 0).
  // All cells start at 0, so a fixed offset for A = -1 is wrong in the first
  // .5 s. With stepTwin, cell C follows A at rest and T follows the swing cells,
  // and they replace the fixed offsets (fault found by Codex, issue 1177).
  const twin=p.stepTwin===1,[C,T]=[3,5]
  if(twin){
    clean(C,p.stepTime);clean(T,p.liftTime)
    link(C,C,p.stepHold);link(C,B,-p.stepTurn);w[bias(C)]-=4*full;w[bias(T)]-=p.stepGate+5
    link(side,C,p.stepShift);w[bias(side)]+=p.stepShift
  }
  // With stepPulse, the target moves only while |A| > stepDead. Between the
  // pulses she stands on both feet. Two copies that follow C cancel the pulse
  // cells at rest and during the first .5 s.
  link(side,S,(p.stepShift+p.stepBias)/full)
  if(p.stepPulse>0){
    if(!twin)throw Error('stepPulse needs stepTwin')
    for(const [c,from,d,g] of [[0,A,-1,-1],[1,A,1,-1],[2,C,-1,1],[4,C,1,1]]){
      clean(c,.03);link(c,from,p.stepPulse);w[bias(c)]+=d*p.stepPulse*p.stepDead;link(side,c,g*p.stepShift/2)
    }
    w[rec(side)+C]=0
  }else link(side,A,-p.stepShift)
  w[bias(side)]-=p.stepShift
  // During a request, when the mass centre is further out than stepEdge, push
  // the target back (stepGuard) and turn the rhythm to the other foot (stepLeave).
  if(p.stepGuard||p.stepLeave){
    if(p.stepPulse)throw Error('stepGuard and stepPulse use the same cells')
    const sz=sensors.indexOf('side'),sv=sensors.indexOf('vz')
    for(const [c,sign] of [[0,1],[1,-1]]){
      clean(c,.02);w[c*features+sz]=sign*6;w[c*features+sv]=sign*3;link(c,S,4/full);w[bias(c)]-=6*p.stepEdge+4
      link(side,c,-sign*p.stepGuard/2);link(A,c,sign*p.stepLeave/2)
    }
  }
  // Lift the left leg while A > 0 and the left foot has little load.
  const right=sensors.indexOf('rightLoad'),left=sensors.indexOf('leftLoad')
  for(const [c,sign] of [[R,-1],[Q,1]]){
    link(c,A,sign*p.stepPhase);link(c,S,5/full);w[bias(c)]-=p.stepGate+5-(c===Q?p.stepLeft:0)
    w[c*features+right]+=sign*p.stepLoad;w[c*features+left]-=sign*p.stepLoad
  }
  // Keep the leg up while the body moves away from it, put it down when it returns.
  const vz=sensors.indexOf('vz');w[R*features+vz]-=p.liftSpeed;w[Q*features+vz]+=p.liftSpeed;w[A*features+vz]+=p.stepSpeed
  // The real load advances or delays the rhythm.
  w[A*features+right]+=p.stepSense;w[A*features+left]-=p.stepSense
  // During a request the body aims further forward over the feet.
  w[rec(13)+S]-=p.stepLean/full
  // During a request both hips hold the feet apart.
  for(const s of [0,36]){w[row(s+15)+S]+=p.stepWide/full;w[row(s+16)+S]-=p.stepWide/2/full}
  // In swing: flex hip and knee, raise the toes, release the extensors.
  for(const [s,c] of [[0,R],[1,Q]]){
    const add=(ids,g,from=c)=>{for(const id of ids){const k=row(36*s+id);w[k+from]+=g;if(twin)w[k+T]-=g;else w[k+cells]+=g}}
    add([13],p.liftHip);add([17],p.liftRectus);add([14],-p.liftGlute);add([21,22,23],p.liftKnee);add([18,19,20],-p.liftVasti)
    add([27],p.liftToe);add([15],p.liftAbduct);add([16],-p.liftAdduct);add([26],-p.liftCalf);add([24,25],p.liftGastroc)
    // The other leg is in stance: press with the vasti and the hip abductor.
    const other=s?R:Q;add([18,19,20],p.pressVasti,other);add([15],p.pressHip,other)
  }
}
// Stand on one leg. The request `steady` with `right` or `left` lifts the other leg,
// but only when the measured load is mostly on the named foot. Cells 0 and 1 are
// silent (-1, cancelled by the offsets) without both requests.
export const holdDefaults={holdLift:1,holdLoad:6,holdGate:2.5,holdTime:.06,holdPress:.1,holdVasti:.1,holdHip:.3,holdKnee:.25,holdToe:.05,holdCalf:.3,holdAbduct:0,holdShift:0,holdThigh:0,holdHeel:0,holdBias:0,holdLeft:0}
function onOneLeg(w,side,p,rest){
  if(!Object.values(p).every(v=>Number.isFinite(v)&&Math.abs(v)<=8))throw Error('Invalid hold gain')
  const H=goalCell+goals.indexOf('steady'),full=Math.tanh(1),right=sensors.indexOf('rightLoad'),left=sensors.indexOf('leftLoad')
  for(const [c,time] of [[H,.1],[0,p.holdTime],[1,p.holdTime]]){
    if(rest)leave(w,c)
    w.fill(0,c*features,(c+1)*features);w.fill(0,rec(c),rec(c)+cells)
    w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
    for(let j=0;j<cells;j++)w[rec(j)+c]=0
    for(let m=0;m<L.motors;m++)w[row(m)+c]=0
    w[L.tau-cells+c]=0;w[L.tau+c]=time
  }
  w[rec(side)+H]-=p.holdBias/full // positive: aim further right on both feet
  // Cell 0 lifts the right leg (request left), cell 1 the left leg (request right).
  for(const [c,name,sign,lift,stance] of [[0,'left',-1,0,36],[1,'right',1,36,0]]){
    w[rec(c)+H]=w[rec(c)+goalCell+goals.indexOf(name)]=(8-p.holdGate)/2/full // both requests and the load must pass the gate
    w[c*features+right]=sign*p.holdLoad;w[c*features+left]=-sign*p.holdLoad
    w[L.tau-cells+c]=-8
    if(c===0)w[rec(c)+H]+=p.holdLeft/full // opens the lift sooner in a stand on the left foot
    // While the leg lifts, the target moves further over the stance foot.
    w[rec(side)+c]-=sign*p.holdShift/2;w[L.tau-cells+side]-=sign*p.holdShift/2
    const add=(s,ids,g)=>{for(const m of ids){const k=row(s+m);w[k+c]+=g/2;w[k+cells]+=g/2}},k=p.holdLift
    add(lift,[13,17],k*p.holdHip);add(lift,[14],-k*p.holdHip/2);add(lift,[21,22,23],k*p.holdKnee);add(lift,[18,19,20],-k*.2)
    add(lift,[27],k*p.holdToe);add(lift,[24,25,26],-k*p.holdCalf);add(lift,[15],k*p.holdAbduct)
    // The adductor and gluteus medius together flex the hip; their sideways moments cancel.
    add(lift,[16],k*p.holdThigh);add(lift,[15],k*p.holdThigh*.84)
    add(lift,[24,25],k*p.holdHeel) // bend the knee without the hamstrings, which extend the hip
    add(stance,[15],p.holdPress);add(stance,[18,19,20],p.holdVasti)
  }
}
// Keep the pelvis level on the standing hip while the other leg is lifted. Two
// cells for each signal, one for each direction. Before the lift both are at -1 and
// their difference, the output, is zero. Roll acts on the abductor and adductor of
// the standing leg, pitch on its glute and iliacus (levelSeat) through both legs.
// Why: docs/people-body/proprioception/one-leg-sensor.md
export const levelDefaults={levelRoll:0,levelRollRate:0,levelPitch:0,levelPitchRate:0,levelHip:1,levelSeat:.5,levelWaist:0}
function level(w,p,rest){
  if(!Object.values(p).every(v=>Number.isFinite(v)&&Math.abs(v)<=8))throw Error('Invalid level gain')
  const g=3.15
  // [cell, direction, signal, standing leg (0 right, 36 left), lift cells]
  for(const [c,sign,angle,stance,lift] of [[75,1,'roll',0,[1]],[89,-1,'roll',0,[1]],[57,1,'roll',36,[0]],[91,-1,'roll',36,[0]],[18,1,'pitch',0,[0,1]],[44,-1,'pitch',0,[0,1]]]){
    const roll=angle==='roll'
    if(rest)leave(w,c)
    w.fill(0,c*features,(c+1)*features);w.fill(0,rec(c),rec(c)+cells)
    w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
    for(let j=0;j<cells;j++)w[rec(j)+c]=0
    for(let m=0;m<L.motors;m++)w[row(m)+c]=0
    w[c*features+sensors.indexOf(angle)]=sign*(roll?p.levelRoll:p.levelPitch)
    w[c*features+sensors.indexOf(angle+'Rate')]=sign*(roll?p.levelRollRate:p.levelPitchRate)
    for(const k of lift)w[rec(c)+k]=g
    w[L.tau-cells+c]=roll?-g:0;w[L.tau+c]=.021
    // Positive roll: the right side of the pelvis is down. The left hip then pulls.
    const side=stance?1:-1
    if(roll)for(const [m,k] of [...pools.abductor.map(([m,k])=>[m,k*p.levelHip]),...pools.bend.map(([m,k])=>[m,k*p.levelWaist])])w[row(stance+m)+c]+=side*sign*k/2
    else for(const s of [0,36])for(const [m,k] of [[14,1],[13,-.75]])w[row(s+m)+c]+=sign*k*p.levelSeat/2
  }
}
const row=m=>L.rowStart+m*L.rowWidth,rec=c=>features*cells+c*cells
// Free weights: any balance signal to any leg, trunk or shoulder muscle, one number for each pair.
// Names are `w:<signal>:<muscle>`. Forward signals drive both sides alike; sideways ones with opposite sign.
// `lurch` cells are silent in quiet standing. They see the mass centre moved ahead by its speed:
// fore and back drive both sides alike, stepFore and stepBack have separate weights for the
// right (swing) leg, `w:stepFore:13`, and the left (stance) leg, `w:stepFore:49`.
// Why: docs/people-body/proprioception/free-weights.md
export const freeMuscles=[1,3,6,7,...Array.from({length:21},(_,i)=>13+i)]
export const freeSignals={fore:['pitch','vx','Head gravity X','forward','J0 Rate'],side:['side','vz','tilt','bendRate']}
export const lurch={fore:[30,1,.45],back:[31,-1,.25],stepFore:[34,1,.9],stepBack:[35,-1,.55]}
export const freeKeys=[
  ...[...freeSignals.fore,...freeSignals.side,'fore','back'].flatMap(s=>freeMuscles.map(m=>`w:${s}:${m}`)),
  ...['stepFore','stepBack'].flatMap(s=>[0,36].flatMap(d=>freeMuscles.map(m=>`w:${s}:${m+d}`))),
  ...Object.keys(lurch).map(k=>'at:'+k)]
// Layer of joint reflexes: one relay cell for each leg and sensor, with a fixed unit gain and no output at rest.
// Names are `r:<relay>:<muscle>`. A relay reaches only the muscles of its own leg, with the same weight in both legs.
// [right cell, left cell, right sensor, left sensor, gain, mean at rest]. The hip and ankle axes are mirrored in the body.
export const relays={
  ankle:[3,5,'J21 Angle','J27 Angle',4,.025],ankleRate:[6,9,'J21 Rate','J27 Rate',3,0],
  hip:[10,12,'J17 Angle','J23 Angle',4,-.1],hipRate:[14,15,'J17 Rate','J23 Rate',3,0],
  abduct:[16,17,'J18 Angle','J24 Angle',4,.01],abductRate:[19,20,'J18 Rate','J24 Rate',3,0],
  invert:[21,22,'J22 Angle','J28 Angle',4,.025],load:[23,24,'rightLoad','leftLoad',2,.5],
}
export const legMuscles=Array.from({length:17},(_,i)=>13+i)
export const reflexKeys=Object.keys(relays).flatMap(r=>legMuscles.map(m=>`r:${r}:${m}`))
export const catchKeys=freeKeys.filter(k=>k.startsWith('at:')||Object.keys(lurch).includes(k.split(':')[1]))
function reflexes(w,extra,rest){
  const keys=Object.keys(extra).filter(k=>k.startsWith('r:')),used=new Set()
  for(const [name,[right,left,sr,sl,gain,at]] of Object.entries(relays)){
    const own=keys.filter(k=>k.split(':')[1]===name&&extra[k]!==0);if(!own.length)continue
    for(const [c,sensor,side] of [[right,sr,0],[left,sl,36]]){
      used.add(c);blank(w,c,rest)
      w[c*features+sensors.indexOf(sensor)]=gain;w[L.tau-cells+c]=-gain*at;w[L.tau+c]=.0101
      for(const k of own){const v=extra[k],m=+k.split(':')[2];if(!reflexKeys.includes(k)||!Number.isFinite(v)||Math.abs(v)>4)throw Error('Invalid weight '+k);w[row(side+m)+c]=v}
    }
  }
  for(const k of keys)delete extra[k]
  return used
}
// Take a cell out of the network: its mean output at rest becomes an offset.
function blank(w,c,rest){
  if(rest)leave(w,c)
  w.fill(0,c*features,(c+1)*features);w.fill(0,rec(c),rec(c)+cells);w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
  for(let j=0;j<cells;j++)w[rec(j)+c]=0
  for(let m=0;m<L.motors;m++)w[row(m)+c]=0
  w[L.tau-cells+c]=0
}
function free(w,slot,extra,rest){
  const keys=Object.keys(extra).filter(k=>/^(w|at):/.test(k)),cell={}
  for(const [name,[c,sign,at]] of Object.entries(lurch))if(keys.some(k=>k.startsWith('w:'+name+':')&&extra[k]!==0)){
    if(Object.values(slot).includes(c))throw Error('Cell '+c+' is in use')
    if(rest)leave(w,c)
    w.fill(0,c*features,(c+1)*features);w.fill(0,rec(c),rec(c)+cells);w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
    for(let j=0;j<cells;j++)w[rec(j)+c]=0
    for(let m=0;m<L.motors;m++)w[row(m)+c]=0
    const from=Math.max(.1,at+(extra['at:'+name]??0))
    if(!(from>=.1&&from<=3))throw Error('Invalid start of '+name)
    // At rest `forward` is -.2. Half on at `from` beyond that.
    w[c*features+sensors.indexOf('forward')]=4*sign;w[c*features+sensors.indexOf('vx')]=8*sign
    w[L.tau-cells+c]=Math.max(-8,-4*from+.8*sign);w[L.tau+c]=.0101;cell[name]=c
  }
  for(const k of keys){
    const v=extra[k];delete extra[k]
    if(k.startsWith('at:')||v===0)continue
    const [,name,m]=k.split(':'),own=lurch[name],g=+v
    if(!freeKeys.includes(k)||!Number.isFinite(g)||Math.abs(g)>4)throw Error('Invalid weight '+k)
    const add=(i,x)=>{w[row(i)+(own?cell[name]:slot[name])]+=x;if(own)w[row(i)+cells]+=x}
    if(name.startsWith('step'))add(+m,g)
    else{add(+m,g);add(+m+36,freeSignals.side.includes(name)?-g:g)}
  }
}
export function wire(source,gains){
  const first={},extra={}
  for(const [k,v] of Object.entries(gains))(Object.hasOwn(old,k)?first:extra)[k]=v
  const w=checkedMuscles(base(source,first)),slot=Object.fromEntries(afferents.map(([c,n])=>[n,c]))
  const used=optional.filter(([,n])=>Object.keys(extra).some(k=>[routes[k]?.[0]].flat().includes(n)))
  used.push(...armSignals.filter(([,n])=>Object.keys(extra).some(k=>[armRoutes[k]?.[0]].flat().includes(n))))
  ;[...signals,...used].forEach(([c,name,inputs])=>{
    if(!(c>=0&&c<goalCell)||Object.values(slot).includes(c))throw Error('Invalid cell '+c)
    slot[name]=c
    w.fill(0,c*features,(c+1)*features)
    for(const [s,g] of inputs){const k=sensors.indexOf(s);if(k<0)throw Error('Missing sensor '+s);w[c*features+k]=g}
    w[L.tau-cells+c]=0;w[L.tau+c]=.021
    w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
    w.fill(0,rec(c),rec(c)+cells)
    for(let j=0;j<cells;j++)w[rec(j)+c]=0
    w[rec(c)+c]=.08
    for(let m=0;m<L.motors;m++)w[row(m)+c]=0
  })
  let rest=extra.rest===1;delete extra.rest
  const {pace=0,motorPace=0}=extra;delete extra.pace;delete extra.motorPace
  if(![pace,motorPace].every(v=>v>=0&&v<=1.2))throw Error('Invalid pace')
  // Move the resting leg commands towards their left-right mean (1 is fully equal).
  if('even' in extra){
    for(let m=13;m<30;m++){const d=(restData.command[m+36]-restData.command[m])/2*extra.even;w[row(m)+cells]+=d;w[row(m+36)+cells]-=d}
    delete extra.even
  }
  // Hold both arms out to the sides at rest.
  if('armOut' in extra){
    if(!(Math.abs(extra.armOut)<=1))throw Error('Invalid armOut')
    for(const s of [0,36])for(const [m,g] of [[1,1],[3,.5],[7,-.5],[6,-.5]])w[row(s+m)+cells]+=g*extra.armOut
    delete extra.armOut
  }
  // Arm reflex: in a lurch to one side faster than catchAt, lift the opposite arm.
  // Two cells are silent (-1, cancelled by the offset) in quiet standing.
  if('armCatch' in extra){
    const g=extra.armCatch,at=extra.catchAt??1.2
    if(!(g>=0&&g<=1.5&&at>=0&&at<=3)||'armSway' in extra||'armSwing' in extra)throw Error('Invalid arm reflex')
    for(const [c,sign,s] of [[2,1,36],[4,-1,0]]){
      if(rest)leave(w,c)
      w.fill(0,c*features,(c+1)*features);w.fill(0,rec(c),rec(c)+cells)
      w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
      for(let j=0;j<cells;j++)w[rec(j)+c]=0
      for(let m=0;m<L.motors;m++)w[row(m)+c]=0
      w[c*features+sensors.indexOf('vz')]=8*sign;w[c*features+sensors.indexOf('side')]=3*sign
      w[L.tau-cells+c]=-at-1;w[L.tau+c]=.03
      for(const [m,k] of pools.armSide){w[row(s+m)+c]+=g*k/2;w[row(s+m)+cells]+=g*k/2}
    }
    delete extra.armCatch;delete extra.catchAt
  }
  // Edge guard: when the body nears the outer edge of one foot, turn that sole in
  // and pull with the hip abductor. Silent (-1, cancelled) in quiet standing. Why
  // it must be this stiff: docs/people-body/proprioception/stepping.md
  if('edge' in extra){
    const p={edge:extra.edge,edgeAt:extra.edgeAt??.5,edgeSpeed:extra.edgeSpeed??8,edgeHip:extra.edgeHip??.5,edgeLeg:extra.edgeLeg??0}
    if(!Object.values(p).every(v=>Number.isFinite(v)&&v>=0&&v<=8)||p.edgeAt>1)throw Error('Invalid edge guard')
    for(const [c,sign,s] of [[79,1,0],[73,-1,36]]){
      if(rest)leave(w,c)
      w.fill(0,c*features,(c+1)*features);w.fill(0,rec(c),rec(c)+cells)
      w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
      for(let j=0;j<cells;j++)w[rec(j)+c]=0
      for(let m=0;m<L.motors;m++)w[row(m)+c]=0
      w[c*features+sensors.indexOf('side')]=8*sign;w[c*features+sensors.indexOf('vz')]=p.edgeSpeed*sign
      w[L.tau-cells+c]=-8*p.edgeAt;w[L.tau+c]=.021
      for(const [m,k] of [...pools.edge,[28,1],[29,-.5],[15,p.edgeHip]]){w[row(s+m)+c]+=p.edge*k/2;w[row(s+m)+cells]+=p.edge*k/2}
      // The free leg swings out on the other side as a counterweight.
      for(const [m,k] of pools.abductor){w[row(36-s+m)+c]+=p.edgeLeg*k/2;w[row(36-s+m)+cells]+=p.edgeLeg*k/2}
    }
    for(const k of Object.keys(p))delete extra[k]
  }
  if('transfer' in extra){
    transfer(w,slot.side,extra.transfer,extra.transferTime??.1,rest)
    delete extra.transfer
    delete extra.transferTime
  }
  // Integral of the balance error, one slow cell for each direction. Without it a
  // steady wind leaves an error that grows into a fall. A cell with a self
  // weight of 1 - leak integrates over 2 s (the longest time constant). Its input has
  // the same target as the fast position cell, so weight requests do not fill it.
  // Why: docs/people-body/proprioception/integral.md
  if('steadyFore' in extra||'steadySide' in extra){
    const fore=extra.steadyFore??0,sideways=extra.steadySide??0,leak=extra.steadyLeak??.05,at=extra.steadyAt??0,mid=extra.steadyMid??0
    if(![fore,sideways,leak].every(v=>Number.isFinite(v)&&v>=0&&v<=8)||leak>1||!(Math.abs(at)<=1&&Math.abs(mid)<=1))throw Error('Invalid integral gain')
    for(const [c,to,sensor,k,g,ref] of [[11,13,'forward',2,fore,at],[82,53,'side',3,sideways,mid]]){
      if(rest)leave(w,c)
      w.fill(0,c*features,(c+1)*features);w.fill(0,rec(c),rec(c)+cells)
      w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
      for(let j=0;j<cells;j++)w[rec(j)+c]=0
      for(let m=0;m<L.motors;m++)w[row(m)+c]=0
      // steady* is the gain per second relative to the position term.
      w[c*features+sensors.indexOf(sensor)]=k*g;w[L.tau-cells+c]=-k*g*ref
      w[L.tau+c]=2;w[rec(c)+c]=1-leak;w[rec(to)+c]=2
      if(c===82&&'transfer' in gains)for(const [name,sign] of [['left',1],['right',-1]])w[rec(c)+goalCell+goals.indexOf(name)]=sign*g*gains.transfer
    }
    for(const k of ['steadyFore','steadySide','steadyLeak','steadyAt','steadyMid'])delete extra[k]
  }
  if('stepShift' in extra){
    const plan={}
    for(const k of Object.keys(stepDefaults)){plan[k]=extra[k]??stepDefaults[k];delete extra[k]}
    stepper(w,slot.side,plan,rest)
  }
  if('holdLift' in extra){
    if(extra.stepGuard||extra.stepLeave||extra.stepPulse||!('transfer' in gains))throw Error('Cells 0 and 1 are in use, or no transfer')
    const plan={}
    for(const k of Object.keys(holdDefaults)){plan[k]=extra[k]??holdDefaults[k];delete extra[k]}
    onOneLeg(w,slot.side,plan,rest)
  }
  if('levelRoll' in extra||'levelPitch' in extra){
    const plan={}
    for(const k of Object.keys(levelDefaults)){plan[k]=extra[k]??levelDefaults[k];delete extra[k]}
    level(w,plan,rest)
  }
  // `empty` blanks each cell that no named part of this recipe uses, so that new layers start in clean capacity.
  // Of 74,446 weights 1,390 stay, with the same score: docs/people-body/proprioception/layers.md
  if(extra.empty){
    if(['holdLift','levelRoll','levelPitch','stepShift','armCatch'].some(k=>k in gains))throw Error('`empty` does not know the cells of this recipe')
    const keep=new Set([...Object.values(slot),...['left','right'].map(n=>goalCell+goals.indexOf(n))])
    if('edge' in gains){keep.add(79);keep.add(73)}
    if('steadyFore' in gains||'steadySide' in gains){keep.add(11);keep.add(82)}
    for(let c=0;c<cells;c++)if(!keep.has(c))blank(w,c,true)
    rest=false
  }
  delete extra.empty
  reflexes(w,extra,rest)
  free(w,slot,extra,rest)
  for(const [k,v] of Object.entries(extra)){
    const from=Object.hasOwn(routes,k)?routes:armRoutes
    if(!Object.hasOwn(from,k)||!Number.isFinite(v)||Math.abs(v)>1)throw Error('Invalid gain '+k)
    const [input,pool]=from[k]
    for(const side of [0,1])for(const [id,g] of pools[pool]){
      const each=Array.isArray(input)
      w[row(36*side+id)+slot[each?input[side]:input]]+=(side&&!each?-1:1)*g*v
    }
  }
  // Shorter time constants: of the sensory cells of the recipe, and of the leg and trunk motor
  // cells. 0 keeps them. The network accepts 10 ms or more, and muscles keep their own delay.
  if(pace||motorPace){
    const faster=(i,p)=>{w[i]=Math.max(.0101,w[i]*Math.exp(-p))}
    for(const c of new Set([...Object.values(slot),79,73,0,1]))faster(L.tau+c,pace)
    for(const s of [0,36])for(let m=13;m<34;m++)faster(row(s+m)+cells+1,motorPace)
  }
  const actor={kind:source.kind,weights:Array.from(w)}
  checkedMuscles(actor)
  return actor
}
