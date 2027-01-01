// One physical actor and one GPU memory across changes of intent.
// The host schedules physics and external disturbances. All control,
// including limb feedback and recruitment, lives in motor-gpu.js.
import { secondsPerTick } from './anatomy-gpu.js'
import { fallDrill } from './fall-drill.js'
import { grasp } from './grasp.js'
import { defaultWeights, goalInputs, policyRound } from './ctrnn-gpu.js'
import { motions, motorBatch, studioActor } from './motor-gpu.js'
import { STARTS } from '../../../docs/studies/faces/expressions.js'

const drills = {
  balance: 'Balance', star: 'Star stretch', reach: 'Alternating reach',
  chair: 'Chair squat', flow: 'Stretch flow', box: 'Shadowbox',
  walk: 'Walk', trail: 'Hill walk', sprint: 'Walk to run', run: 'Run',
  circuit: 'Mixed practice', fall: 'Fall', rise: 'Try to get up',
}

export function massMotion(w) {
  const p = w.mass_motion()
  const rows = new Float64Array(w.memory.buffer, p, w.gpu_ledger_words())
  return Array.from({ length: rows.length / 24 }, (_, link) => {
    const i = link * 24
    const vec = k => Array.from(rows.subarray(i+k, i+k+3))
    return { link, mass: rows[i], world: vec(1), worldVelocity: vec(4), worldAngularVelocity: vec(7),
      body: vec(10), bodyVelocity: vec(13), bodyAngularVelocity: vec(16),
      principalInertia: vec(19), linearEnergy: rows[i+22], rotationalEnergy: rows[i+23] }
  })
}

export function momentum(w) {
  const p = w.momentum()
  const s = new Float64Array(w.memory.buffer, p, 15)
  const vec = i => Array.from(s.subarray(i,i+3))
  return { mass:s[0], centre:vec(1), linear:vec(4), angular:vec(7),
    verticalInertia:s[10], kineticEnergy:s[11], contactAngularImpulse:vec(12) }
}

export async function studioMotor(device, who, w, name, { policy = defaultWeights(), lab, drill, strength = 1, rollingGround = true, course = 38, boot = 0 } = {}) {
  const batch = await motorBatch(device, 1, {weights:policy,lab:!!lab})
  // Input history, not a copy of the visible pose. Replaying the submissions
  // also rebuilds solver warm starts, delayed pulses and recurrent memory.
  let tape=[],blocked=''
  const maxReplay=4800
  const choices = Object.entries(drills).filter(([v]) => rollingGround || !['sprint','trail'].includes(v))
  let kind = choices.some(([v]) => v === drill) ? drill : 'balance'
  const challenge = fallDrill()
  const mode = () => name === 'push' ? kind : name === 'face' ? 'balance' : name
  let state, hand, terrain, info, elapsed, owed, fault, off = false, busy = false, closed = false, revision = 0
  let scene, goals, reportAddress, monitor=false
  let elastic = true, intent = 0, shove = null, completed = 0, size = 15, recover = true, pose = 0, mood = 'Relaxed', audit = false
  // Skip the 4,601-float render snapshot on intermediate physics ticks.
  // A displayed frame gets one immutable sample, shared by every layer.
  const sample = () => state ??= hand.read(w.ana_tick(0))
  const down = () => !!sample()[1] || !!info.recovery
  const hill = () => {
    if (!terrain && ['trail','sprint'].includes(mode())) {
      w.trail_start(course)
      const dx = w.trail_read(1) * who.len
      terrain = Array.from({ length:w.trail_read(0) }, (_,i) => [i*dx,w.trail_read(9+i)*who.len])
    }
  }
  function restart() {
    revision++
    tape=[]
    blocked=''
    challenge.restart(mode())
    shove = null
    fault = false
    elapsed = owed = completed = 0
    terrain = null
    info = {}
    w.ana_who(0)
    w.ana_body(2)
    if (!w.gpu_stand(strength, boot, 0)) throw Error('Invalid body parameters')
    // The mailbox lives on this actor. Obtaining the address writes event inputs,
    // so do it only before the first tick. Never call it to inspect a live pose.
    reportAddress=w.gpu_mailbox()
    w.ana_limp(+off)
    hill()
    hand ??= grasp(w, 512, w.ana_rest)
    state = null
  }
  function change(task) {
    if(lab && w.motor_read(0,0))blocked='Restart after changing motion'
    goals=undefined
    intent++
    if (shove?.at) shove = null
    name = task
    challenge.change(mode(), down)
    info = {}
    elapsed = 0
    hill()
  }
  async function pump() {
    if (closed || busy || fault) return
    busy = true
    const start = revision
    try {
      while (start === revision && owed >= 1 && !closed) {
        const current = intent
        if(lab && scene?.count)blocked='Restart without room objects'
        const segment=lab && !blocked && elapsed<maxReplay ? {
          start:elapsed,goals,pose,recover,strength,off,shove,air:scene?.air?.slice(),
          overlay:lab.snapshot,weather:lab.weather,
        }:null
        const manual = shove && elapsed>=shove.at
        if (manual) { w.ana_push(...shove.impulse); shove = null }
        // A single submission advances several complete physics ticks.
        // Keep externally scheduled impulses on their exact boundaries.
        const available = Math.min(8, Math.floor(owed), shove ? shove.at-elapsed : 8)
        const ticks = challenge.take(available, down, w.ana_push, manual)
        const actor=studioActor(w,mode(),{hand:pose,recover,elastic,scene,goals})
        actor.monitor=monitor
        const [result] = await batch.step([actor], ticks)
        if (start !== revision || closed) break
        if (current === intent) {
          if(segment)tape.push({...segment,ticks})
          info = result
          elapsed += ticks
          // The last submitted cue vector, even if the UI changed mid-step.
          if(result.monitor) info.cues=[
            ...motions.map(k=>+(k===actor.mode)),
            ...Array.from({length:4},(_,i)=>+(i===actor.hand)),+actor.recover,
            ...goalInputs(actor.goals),
          ]
        }
        owed = Math.max(0, owed - ticks)
        completed+=ticks
        state = null
      }
    } catch (e) {
      if (start === revision && !closed) { fault = true; console.error(e) }
    } finally {
      busy = false
      if (closed) batch.close()
    }
  }
  async function rewind(target){
    if(!lab || busy || fault || closed || blocked || scene?.count)
      throw Error(blocked || 'Rewind requires an idle lab without objects')
    if(!Number.isInteger(target)||target<0||target>Math.min(maxReplay,elapsed))
      throw RangeError('Rewind to a recorded tick up to '+Math.min(maxReplay,elapsed))
    const history=tape,live=scene
    // At zero use the initial conditions, without pre-arming the first push.
    if(history.length){strength=history[0].strength;off=history[0].off}
    restart()
    try{
      for(const entry of history){
        if(entry.start>=target && target!==0)break
        lab.restore(batch,entry.overlay)
        lab.weather=entry.weather
        goals=entry.goals
        pose=entry.pose
        recover=entry.recover
        if(!target)break
        if(strength!==entry.strength)w.ana_strength(strength=entry.strength)
        if(off!==entry.off)w.ana_limp(+(off=entry.off))
        scene={air:entry.air}
        shove=entry.shove
        owed=Math.min(entry.ticks,target-entry.start)
        await pump()
        if(fault || closed || elapsed!==entry.start+Math.min(entry.ticks,target-entry.start))
          throw Error('Replay interrupted at tick '+elapsed)
      }
    }finally{scene=live}
    return {strength:Math.round(strength*100),limp:off,recovery:recover,hand:String(pose),goals:{...goals}}
  }
  restart()
  return {
    rewind,
    edit(input){
      if(!lab||busy||closed||fault)throw Error('Lab unavailable')
      lab.edit(batch,input)
    },
    real:true, ownHead:true, rest:hand.rest, linkRest:hand.linkRest, change, again:restart,
    close() { if (!closed && !busy) batch.close(); closed = true },
    // Physics may run slower than wall time. Drive the volume on the
    // same clock as its skeleton, including when the GPU is saturated.
    takeSeconds() {
      const seconds = completed * secondsPerTick(who.len)
      completed = 0
      return seconds
    },
    advance(dt) {
      owed = Math.min(60, owed + dt / secondsPerTick(who.len))
      if (owed >= 1) return pump()
    },
    awake(on) { if (!on) owed = 0 },
    push(amount, [x,z], delayTicks=0) {
      if(!Number.isSafeInteger(delayTicks) || delayTicks<0)throw RangeError('Invalid push delay')
      const l = Math.hypot(x,z) || 1
      shove = {at:delayTicks ? elapsed+delayTicks : 0, impulse:[amount*x/l,amount*z/l]}
    },
    get gpu() { return !fault },
    get revision() { return revision },
    get physicsTick() { return w.motor_read(0,0) },
    get name() { return name },
    get fallen() { return !!sample()[1] },
    get recovery() { return info.recovery },
    perceive(next){scene=next},
    // Replace the entire request. An empty call releases all inputs.
    direct(request={}){
      goalInputs(request)
      goals={...request}
    },
    set monitorBrain(on){monitor=on},
    get policyRound(){return policy.round??policyRound},
    get policyLabel(){return policy.label??'PPO '+(policy.round??policyRound)},
    get neuralPolicy(){return {kind:policy.kind,weights:(lab?.policy??policy).weights.slice() }},
    get neuralCues(){return info.cues},
    get recruitment(){return off?null:info.recruitment},
    get neuralState(){return info.monitor},
    // CPU mirror already downloaded by motorBatch. Take a copy only on request.
    get balanceReport() {
      if (!elapsed || busy || fault) return null
      const report=new Float32Array(w.memory.buffer,reportAddress,4096)
      if (report[3]!==w.motor_read(0,0)) return null
      return report.slice(0,2000+16*report[1969])
    },
    get spineEnergy(){return info.spineEnergy??0},
    get neuralPeak(){return info.neuralPeak??0},
    get gait() {
      const { runRequested, aerialSteps, bestAerialSteps, forwardLandings, stepSpeed, soleSlip, steps } = info
      return { runRequested, aerialSteps, bestAerialSteps, forwardLandings, stepSpeed, soleSlip, steps }
    },
    get links() { return hand.links(sample()) },
    get network() { return hand.network(sample()) },
    get fingers() { return hand.fingers(sample()) },
    get supportScale() { return who.len },
    copyLinks(cmd, buffer) { batch.copyLinks(w, cmd, buffer) },
    copyMuscles(cmd, buffer) { batch.copyMuscles(w, cmd, buffer) },
    copyActivation(cmd, buffer) { batch.copyActivation(w, cmd, buffer) },
    copyHands(cmd, buffer) { batch.copyHands(w, cmd, buffer) },
    get handSample() { return hand.sampleHands(sample()) },
    handAnatomy: point => hand.inspect(sample(), point),
    get muscles() { return sample().subarray(208,270) },
    get bodyJoints() {
      const ptr = w.gpu_body_joints()
      return ptr ? new Float32Array(w.memory.buffer, ptr, 32*3).slice() : null
    },
    readThighMass() { return batch.readThighMass(w) },
    readPalmMass() { return batch.readPalmMass(w) },
    get palmMotion() { return info.palms },
    get thighMotion() { return info.thighs },
    get massMotion() { return massMotion(w) },
    get momentum() { return momentum(w) },
    get contacts() { const frame = sample(); return Array.from({length:frame[2]}, (_,i) => Array.from(frame.subarray(270+4*i,274+4*i))) },
    get signals() { return { act:this.muscles, look:null, pop:0, down:this.fallen } },
    get expression() { return name === 'face' ? STARTS[mood] : null },
    get terrain() { return terrain },
    get from() { return terrain ? { whole:[-1.21,.16], feet:[-1.4,.28] } : undefined },
    get says() {
      if (fault || !sample()[3]) return 'GPU stopped · Restart'
      if (off) return 'Muscles off'
      if (audit) {
        const s = this.momentum
        return s.mass.toFixed(1) + ' kg · Iᵧ ' + s.verticalInertia.toFixed(2) + ' kg·m² · Lᵧ ' + s.angular[1].toFixed(2) + ' kg·m²/s'
      }
      const speedTrial = mode() === 'sprint' || mode() === 'run'
      const pace = info.aerialSteps >= 2 ? 'Running' : info.runRequested ? 'Run attempt' : 'Preparing to run'
      const label = this.fallen ? (recover && mode() !== 'fall' ? 'Recovery attempt' : 'Down') :
        speedTrial ? pace : ({face:mood, hands:'Hands', dance:'Dance'})[name] ?? drills[kind]
      return 'GPU · ' + label + (terrain ? ' · ' + (w.trail_read(2)*Math.sqrt(who.len)).toFixed(2) + ' m/s' : '')
    },
    actions: [
      { id:'push', label:() => 'Push', run:ana => ana.shove?.(size) },
      { id:'again', label:() => 'Restart', run:restart },
    ],
    get settings() {
      const main = {
        push:{ id:'drill', label:'Drill', choices, get:() => kind, set:v => { kind = v; change('push') } },
        hands:{ id:'pose', label:'Hands', choices:['Relax','Fist','Open','Point'].map((s,i) => [String(i),s]),
          get:() => String(pose), set:v => { pose = Number(v) } },
        face:{ id:'expression', label:'Mood', choices:Object.keys(STARTS).filter(k => k !== 'Rest').map(k => [k,k]),
          get:() => mood, set:v => { mood = v } },
      }[name]
      return [
        ...(main ? [{ ...main, main:true }] : []),
        { id:'audit', label:'Show mass, vertical inertia and angular momentum', get:() => audit, set:v => { audit = v } },
        { id:'elastic', label:'Thigh inertia (restarts trial)', get:() => elastic,
          set:v => { if(elastic!==!!v){ elastic=!!v; restart() } } },
        { id:'boot', label:'Right boot load · kg (restarts trial)', choices:[0,1,2,3].map(i => [String(i),i+' kg']),
          get:() => String(boot), set:v => { boot = Number(v); restart() } },
        { id:'size', label:'Push · N·s', range:[4,70,1], get:() => size, set:v => { size = v } },
        { id:'strength', label:'Muscle strength', range:[.3,2,.05], get:() => strength, set:v => { strength = Number(v); w.ana_strength(strength) } },
        { id:'recovery', label:'Try to get up', get:() => recover, set:v => { recover = v } },
        { id:'limp', label:'Muscles off', get:() => off, set:v => { off = v; w.ana_limp(+v) } },
        ...(rollingGround && name === 'push' ? [{ id:'course', label:'New hill trial', run:() => {
          course = Math.floor(Math.random()*0x100000000)
          if (kind !== 'sprint') kind = 'trail'
          restart()
        } }] : []),
      ]
    },
  }
}
