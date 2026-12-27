// The only readback is here in the test harness. Compare GPU skin matrices with
// the real solved links after moving and applying an impulse.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
const entry = `
export {motion} from './src/estuary/motion.js'
export {person} from './src/engine/characters/muscle-body/model.js'
export {actors,hall,humans} from './src/estuary/hall.js'
`
const {outputFiles:[code]}=await build({stdin:{contents:entry,resolveDir:process.cwd()},write:false,bundle:true,format:'esm'})
const browser=await chromium.launch({executablePath:['/opt/pw-browsers/chromium','/usr/bin/chromium'].find(existsSync),args:['--no-sandbox','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.text().slice(0,1100)))
  await page.route('**/*',r=>r.fulfill(r.request().url().endsWith('cast.js')?{contentType:'text/javascript',body:code.text}:{contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://test.local/')
  await page.evaluate(async ({n,interrupt,walk,retry,floorApple,calm,table})=>{
    const {motion,person,hall,actors,humans}=await import('/cast.js')
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    device.onuncapturederror=e=>console.error(e.error.message)
    const body=person(),game=await motion(device,body,hall().solids,floorApple)
    const grab=async src=>{
      const b=device.createBuffer({size:src.size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      const cmd=device.createCommandEncoder();cmd.copyBufferToBuffer(src,0,b,0,b.size);device.queue.submit([cmd.finish()])
      await b.mapAsync(GPUMapMode.READ);const out=new Float32Array(b.getMappedRange().slice(0));b.destroy()
      if(!out.every(Number.isFinite))throw Error('Non-finite GPU state')
      return out
    }
    if(table){
      // Reset between fruit trials. Then keep one continuous walk request
      // while changing the tabletop. The harness alone reads state back.
      const solids=hall().solids
      const tick=async(pick=false)=>{
        const cmd=device.createCommandEncoder()
        game.step(cmd,4,0,0,pick,true)
        device.queue.submit([cmd.finish()])
        await device.queue.onSubmittedWorkDone()
      }
      const note={}
      for(const [key,offset,speed] of [['rest',0,0],['away',.04,0],['rolling',0,.20]]){
        game.reset()
        const {thing}=game.g.layout
        device.queue.writeBuffer(game.g.things,4*thing.x,new Float32Array([.417,1.034,.203+offset]))
        device.queue.writeBuffer(game.g.things,4*thing.v,new Float32Array([0,0,speed]))
        await tick(true)
        note[key]=(await grab(game.cast))[6]
      }
      game.reset()
      const altered=solids.slice()
      const {personFloats,person:fields}=game.g.layout
      const phases=device.createBuffer({size:40*4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
      // Use an existing slot for each synthetic update. A short tabletop
      // retains the other actors' support on a second, adjacent deck.
      const edge=-1.09
      const deck={kind:'box',at:[0,-.1,(edge-4.5)/2],half:[5.7,.1,(edge+4.5)/2]}
      const side={kind:'box',at:[-2.25,-.1,(edge+12.5)/2],half:[3.45,.1,(12.5-edge)/2]}
      const barrier=(y,h,z)=>({kind:'box',at:[1.94,y,z],half:[.46,h,.025]})
      const trial=async (key,floor,obstacle)=>{
        altered[0]=floor
        altered[solids.length-1]=obstacle
        game.updateSolids(altered)
        for(let t=0;t<160;t+=4){
          const cmd=device.createCommandEncoder()
          game.step(cmd,4,0,0,false,true)
          cmd.copyBufferToBuffer(game.g.people,4*(2*personFloats+fields.phase),phases,t,4)
          device.queue.submit([cmd.finish()])
        }
        const moving=new Uint32Array((await grab(phases)).buffer).filter(x=>x!==0).length
        const a=await game.g.read(2)
        note[key]={moving,mid:.5*(a.links[12*12]+a.links[12*15]),down:a.down}
        if(a.down || a.lost)throw Error('Loss of support during '+key)
      }
      await trial('lip',deck,side)
      await trial('box',solids[0],barrier(.10,.10,-1.04))
      await trial('overhang',solids[0],barrier(1.48,.11,-.94))
      await trial('opened',solids[0],solids.at(-1))
      phases.destroy()
      console.log(JSON.stringify(note))
      if(note.rest!==1||note.away!==0||note.rolling!==0)throw Error('Counter guard failed')
      for(const name of ['lip','box','overhang']){
        if(note[name].moving!==0||Math.abs(note[name].mid+1.305)>.01)throw Error('Unsafe step at '+name)
      }
      if(!note.opened.moving || note.opened.mid< -1.28)throw Error('Stuck when clear')
      return
    }
    const stand=new Map()
    let maxSlip=0,steps=0,stances=0,stretch=1
    // Local sole samples from the settled meshes. Check both ends of every
    // pad so spinning in place won't pass a translation-only test.
    const soles=[
      [[.07617,.25078],[-.07688,.25079],[.07454,-.38858],[-.07773,-.3886]],
      [[.06049,.22409],[-.05722,.19265],[.06378,-.20035],[-.06022,-.23235]],
      [null,null,[.02882,.00664],[-.03130,.00664]]
    ]
    function examine(palette,pads){
      for(let i=humans;i<actors.length;i++){
        const [kind]=actors[i]
        let grounded=0
        for(const [leg,sole] of soles[kind-2].entries()){
          if(!sole)continue
          const pad=4*i+leg,p=16*pad,k=16*(17*i+13+leg)
          if(!pads[p+15])throw Error('Missing pad')
          const contact=pads[p+1]===0
          if(!contact){
            if(stand.has(pad))steps++
            stand.delete(pad);continue
          }
          grounded++
          const pt=[0,.025].flatMap(offset=>[0,1,2].map(axis=>palette[k+axis+12]+palette[k+axis]*sole[0]+palette[k+axis+8]*(sole[1]+offset)))
          if(Math.abs(pt[1])>1e-6||Math.abs(pt[4])>1e-6)throw Error('Foot above floor')
          if(stand.has(pad)){
            maxSlip=Math.max(maxSlip,...pt.map((x,q)=>Math.abs(x-stand.get(pad)[q])))
            stances++
          }else stand.set(pad,pt)
          for(const bone of [3,9]){
            const m=16*(17*i+bone+leg)
            // Squared Frobenius norm is 2 + squared axial strain.
            stretch=Math.max(stretch,Math.sqrt([0,1,2,4,5,6,8,9,10].reduce((a,v)=>a+palette[m+v]**2,-2)))
          }
        }
        if(!grounded)throw Error('Airborne actor '+i)
      }
    }
    const dist=s=>[3,4].map(i=>Math.hypot(s[i*16]-(i===3?-.60:.60),s[i*16+2]-2.11))
    const dogs=dist(await grab(game.cast))
    let worst=0,lift=0,finalY=0,shoulder=0,footDrift=0
    const gustAt=calm?Infinity:interrupt?288:960, baseline=new Map()
    let startChest,firstMid,advance=0,held=false,tracked=false,maxRetryHand=-Infinity
    const facesLow=tick=>floorApple || (retry && tick>=1248)
    for(let tick=0;tick<n;tick+=4){
      if(tick===gustAt)game.gust()
      const cmd=device.createCommandEncoder()
      const wind=tick<gustAt?0:Math.min(1,Math.max(0,(gustAt+240-tick)/236))
      const pick=tick===0 || (!floorApple && (tick===1056 || (retry && tick===1248)))
      game.step(cmd,4,calm?0:Math.max(0,Math.min(1,(1440-tick)/120)),wind,pick,walk)
      device.queue.submit([cmd.finish()])
      const [palette,pads]=await Promise.all([grab(game.pose),grab(game.feet)])
      examine(palette,pads)
      // Compare solved shoe contact points during quiet stance and chest
      // movement during the impulse. Do not mix the push into standing drift.
      const world=(i,j,x,y,z)=>[0,1,2].map(d=>{
        const k=16*(17*i+j)+d
        return palette[k+12]+x*palette[k]+y*palette[k+4]+z*palette[k+8]
      })
      const diff=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
      for(let i=0;i<humans;i++){
        if((i===2 && walk)||(i===0 && floorApple))continue
        for(const j of [12,15])for(const x of [-.055,.16])for(const z of [-.044,.044]){
          const at=world(i,j,x,0,body.links[j].rest[2]+z),key=[i,j,x,z].join(',')
          if(tick===120)baseline.set(key,at)
          if(tick>120&&tick<gustAt)footDrift=Math.max(footDrift,diff(at,baseline.get(key)))
        }
      }
      const chest=world(0,1,-.02,1.332,0)
      if(tick===gustAt-4)startChest=chest
      if(tick>=gustAt && tick<gustAt+120)shoulder=Math.max(shoulder,diff(chest,startChest))
      const mid=.5*(world(2,12,...body.links[12].rest)[2]+world(2,15,...body.links[15].rest)[2])
      firstMid??=mid
      advance=mid-firstMid
      if(facesLow(tick))maxRetryHand=Math.max(maxRetryHand,world(0,4,...body.links[4].rest)[2])
      if(tick%120!==0&&tick!==n-4&&tick!==1248)continue
      const state=await grab(game.cast)
      const mode=state[6]
      held ||= mode===2
      if(facesLow(tick)){
        if(mode===1 || mode===2)throw Error('Attempted counter reach at low fruit')
        tracked ||= mode===4 || mode===5
      }
      let fruit
      for(let i=0;i<humans;i++){
        const g=await game.g.read(i)
        if(g.lost||g.down)throw Error('Contact loss or fall')
        fruit=g.things[0].x
        if(i===0 && floorApple && tick===120){
          // Head +X in solver space maps to Hall (-z,y,x). The test
          // fruit is to Hall -X. Check the live head and the skin matrix.
          const head=12*16+3
          if(g.links[head+6]<.02 || g.links[head+3]>-.04 ||
             palette[16*16]>-.02 || palette[16*16+1]>-.04)throw Error('Head missed the low fruit')
        }
        for(const [j,{rest}] of body.links.entries()){
          const k=16*(17*i+j),[x,y,z]=g.links.slice(12*j,12*j+3)
          for(const [m,val] of [-z,y,x].entries()){
            const t=k+m
            worst=Math.max(worst,Math.abs(palette[t+12]+palette[t]*rest[0]+palette[t+4]*rest[1]+palette[t+8]*rest[2]-val))
          }
        }
      }
      const k=16*17*actors.length
      worst=Math.max(worst,Math.abs(palette[k+12]+fruit[2]),Math.abs(palette[k+13]-fruit[1]),Math.abs(palette[k+14]-fruit[0]))
      finalY=fruit[1]
      if(tick<960)lift=Math.max(lift,fruit[1]-1.034)
      const d=dist(state)
      console.log('tick',tick+4,'apple Y',fruit[1].toFixed(4),'dogs',d.map(x=>x.toFixed(3)).join(' '),'stretch',stretch.toFixed(3),'slip',maxSlip,'swings',steps)
      if(tick===956||tick===960){
        if(!calm&&d.some((x,i)=>x>dogs[i]*.4))throw Error('Call failed')
        if(!floorApple&&!interrupt&&(!held||lift<.11))throw Error('Missed apple')
      }
    }
    if(facesLow(n-4)&&(!tracked||maxRetryHand>.35))throw Error('Failed to track the low apple')
    if(walk&&n>=1920&&advance<.35)throw Error('No progress down aisle')
    if(floorApple&&held)throw Error('Imaginary grip')
    console.log(JSON.stringify({held,tracked,maxRetryHand,advance,maxSlip,steps,stances,stretch,worst,lift,finalY,footDrift,shoulder}))
    if(!(maxSlip<1e-6&&worst<1e-5))throw Error('Unexpected slip or binding error')
    if(n>gustAt+120&&shoulder<.008)throw Error('No chest response')
    if(n>=1440&&!interrupt&&finalY>.1)throw Error('Apple stayed attached after release')
    if(n>300&&steps<10)throw Error('Static animals')
  },{n:Number(process.argv[2]??1440),table:process.argv.includes('--table'),interrupt:process.argv.includes('--interrupt'),walk:process.argv.includes('--walk'),retry:process.argv.includes('--retry'),floorApple:process.argv.includes('--floor-apple'),calm:process.argv.includes('--calm')})
}finally{await browser.close()}
