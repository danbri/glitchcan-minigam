// The compute shader of the swing (src/engine/characters/swing-gpu.js) against the same steps in JavaScript (swing.js), after a stop, a turn and a deeper body; and its time.
//   node scripts/swing-gpu-check.mjs        Software WebGPU, so the time says nothing about a phone.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, sep } from 'node:path'
import { build } from 'vite'
import { chromium } from 'playwright'
const root = fileURLToPath(new URL('..', import.meta.url)), browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let bad = 0
const parts = ['skin-shell', 'swing', 'swing-gpu', 'soft-bind', 'layer-rig', 'layer-rig-gpu', '../ana/tissue-run', '../ana/anatomy-gpu'], ID = 'virtual:swing-check'
const made = await build({ root, configFile: false, publicDir: false, logLevel: 'error', plugins: [{ name: 'parts', resolveId: (id) => (id === ID ? id : null), load: (id) => (id === ID ? parts.map((p) => `export * from '${root}src/engine/characters/${p}.js'`).join('\n') + `\nexport {default as SwingWorker} from '${root}src/engine/characters/swing-worker.js?worker&inline'` : null) }], build: { write: false, minify: false, target: 'esnext', modulePreload: false, assetsInlineLimit: 0, rollupOptions: { input: ID, preserveEntrySignatures: 'strict', output: { format: 'es' } } } })
const chunks = new Map(made.output.map((o) => ['/' + o.fileName, o])), entry = [...chunks].find(([, o]) => o.isEntry)[0]
try {
  const page = await browser.newPage(); page.setDefaultTimeout(100000); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ERR_|Failed to load|powerPreference/.test(m.text()) && (console.log('FAIL', m.text().slice(0, 500)), bad++))
  await page.route('**/*', (r) => { const n = decodeURIComponent(new URL(r.request().url()).pathname), p = resolve(root, n.slice(1)), c = chunks.get(n); return c?.code ? r.fulfill({ contentType: 'text/javascript', body: c.code }) : n === '/' ? r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }) : p.startsWith(resolve(root) + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() }); await page.goto('https://soft.test/')
  const r = await page.evaluate(async (entry) => {
    const { readHeadSdf, createSwing, SwingWorker, createSwingGpu, skinOf, COUNT, NM, createLayerPalette, linkCount, tissueMaterial } = await import(entry)
    const bytes=await (await fetch('/public/characters/ana-tissue.bin')).arrayBuffer()
    const file = await readHeadSdf(bytes.slice(0)), skin = skinOf(file).node, device = await (await navigator.gpu.requestAdapter()).requestDevice(), errors = []; device.onuncapturederror = (e) => errors.push(e.error.message)
    const {instance:{exports:w}}=await WebAssembly.instantiate(await (await fetch('/src/engine/ana/controller.wasm')).arrayBuffer(),{})
    w.ana_who(0)
    w.ana_body(2)
    if(!w.gpu_stand(1,0,0))throw Error('Missing rest skeleton')
    const origins=Array.from({length:linkCount},(_,i)=>[0,1,2].map(k=>w.ana_rest(i,k)))
    const {tables:material}=tissueMaterial(file,origins)
    const worker=new SwingWorker()
    const ask=(message,transfer=[])=>new Promise((resolve,reject)=>{
      worker.onmessage=({data})=>resolve(data)
      worker.onerror=e=>reject(Error(e.message))
      worker.postMessage(message,transfer)
    })
    const {muscles,families}=material
    const t0=performance.now(), cpu=createSwing(file,undefined,material)
    const tables=await ask({file:bytes,skin,material:{muscles,families}},[bytes])
    const t1=performance.now(), rows=[], size=1.02
    const {rest}=await (await fetch('/scripts/layers/ana-poses.json')).json()
    const info=await (await fetch('/src/engine/ana/bone-rig.json')).json()
    const figure=device.createBuffer({size:48*NM,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
    const rig=await createLayerPalette(device,figure,info)
    const gpu=await createSwingGpu(device,tables,skin,null,rig.unit)
    const identity=[1,0,0,0,1,0,0,0,1]
    const measured=[1,-1].map(sign=>({rotation:identity,blade:identity,
      pivot:[0,1.43,.03*sign],ac:[0,1.41,.16*sign]}))
    const pose = (y, turn) => { const M = new Float32Array(12 * COUNT), c = Math.cos(turn) * size, s = Math.sin(turn) * size; for (let i = 0; i < COUNT; i++) M.set([c, -s, 0, 0, s, c, 0, y * size, 0, 0, size, 0], 12 * i); return M }
    let y = 0, turn = 0, work = null; const go = (dt, first = false) => {
      const M = pose(y, turn)
      cpu.follow(dt, M, first, work)
      const primary=M.subarray(0,12*NM)
      primary.girdles=measured
      device.queue.writeBuffer(figure,0,primary)
      rig.update(primary,rest)
      gpu.step(dt,null,{first,work,size})
    }
    const compare = async (name, min=2, max=Infinity) => { const w = await gpu.read(); let far = 0, most = 0; skin.forEach((i, j) => { const d = Math.hypot(...[0, 1, 2].map((c) => w[4 * j + c] - size * cpu.way[3 * i + c])); far = Math.max(far, d); most = Math.max(most, Math.hypot(w[4 * j], w[4 * j + 1], w[4 * j + 2])) }); rows.push({ name, min, max, far: 1000 * far, most: 1000 * most }) }
    go(0, true)
    const initial = await gpu.readMotion()
    if(initial.count!==tables.nodes || initial.count!==gpu.motion.count)throw Error('Missing attached node motion')
    let attached=0
    for(let i=0;i<initial.count;i++){
      if(tables.free[i]<0)attached++
      if(initial.world[4*i+3]!==Math.fround(tables.fullMass[i]))throw Error('Wrong reference mass at '+i)
    }
    if(!attached || attached+tables.N!==initial.count)throw Error('Attachment coverage')
    if (initial.worldVelocity.some(v => v !== 0) || initial.bodyVelocity.some(v => v !== 0)) throw Error('restart velocity')
    // The torso starts tilted, with no previous velocity and no change
    // of shape. Its standing preload follows local +Y into world space.
    const trunk=skinOf(file).part
    // Isolate shear stiffness under identical gravity, with equal regional
    // means and the same skin nodes. No bulk stress or difference in pose.
    const tilt=pose(0,-Math.PI/6)
    device.queue.writeBuffer(rig.unit,0,tilt.map(x=>x/size))
    const chest=2*file.volume.groups.indexOf('chest')
    const first=2*file.volume.groups.length
    async function sample(name,channel) {
      const a=new Float32Array(material.muscles)
      a[chest]=1/3
      if(channel!=null)a[first+channel]=1
      for(let i=0;i<=8;i++){
        cpu.follow(1/60,tilt,!i,a)
        gpu.step(1/60,null,{first:!i,size,work:a})
      }
      await compare(name)
      return gpu.read()
    }
    const pec=await sample('pectoralis major only',0)
    const serratus=await sample('serratus only',2)
    const off=await sample('regional mean alone',null)
    const chestNodes=new Set()
    file.a.group.forEach((g,i)=>{
      if(g===chest && material.families.start[i])
        for(let k=0;k<4;k++)chestNodes.add(file.a.tet[4*i+k])
    })
    const rms=(a,b)=>{
      let sum=0,n=0
      skin.forEach((id,j)=>{
        if(!chestNodes.has(id))return
        n++
        for(let i=4*j;i<4*j+3;i++)sum+=(a[i]-(b?.[i]??0))**2
      })
      return 1000*Math.sqrt(sum/n)
    }
    const load=[rms(off),rms(pec),rms(serratus),rms(pec,serratus)]
    if(!(load[0]>load[1] && load[0]>load[2] && load[3]>.001))
      throw Error('Unresolved chest response '+load)
    for(const sign of [-1,1]){
      const held=pose(0,-sign*Math.PI/6)
      device.queue.writeBuffer(rig.unit,0,held.map(x=>x/size))
      for(let i=0;i<=8;i++){
        cpu.follow(1/60,held,!i)
        gpu.step(1/60,null,{first:!i,size})
      }
      const offset=await gpu.read()
      let n=0,dx=0,dy=0
      skin.forEach((id,j)=>{
        const h=file.a.node[3*id+1]
        if(trunk[j] || h<=.95 || h>=1.4)return
        dx+=offset[4*j];dy+=offset[4*j+1];n++
      })
      // At 30° the load is proportional to (±1/2, sqrt(3)/2 - 1, 0).
      if(!(n>50 && sign*dx>0 && dy<0 && Math.abs(dy/dx+sign*Math.tan(Math.PI/12))<.001))
        throw Error('Incorrect torso gravity direction '+dx+' / '+dy)
      await compare('held tilt '+sign*30+'°, torso mean '+(dx*1000/n).toFixed(2)+' mm')
    }
    go(0,true)
    y -= .01
    go(1/60)
    const moving = await gpu.readMotion()
    for (let i=0; i<tables.nodes; i++) {
      const j=4*i
      if (!(moving.world[j+3] > 0 && Math.abs(moving.worldVelocity[j+1] + .6*size) < .001 &&
          Math.hypot(...moving.bodyVelocity.slice(j,j+3)) < .001)) throw Error('Node velocity ' + i)
    }
    // With the bulk solver absent, attached points move rigidly. Rotation
    // should have speed in world space and none in pelvis coordinates.
    turn=.08
    go(1/60)
    const rotated=await gpu.readMotion()
    let peak=0
    for(let i=0;i<rotated.count;i++)if(tables.free[i]<0){
      const j=4*i
      const v=Math.hypot(...rotated.bodyVelocity.subarray(j,j+3))
      if(!(v<.001))throw Error('Attached rotation in body frame '+i+': '+v)
      peak=Math.max(peak,Math.hypot(...rotated.worldVelocity.subarray(j,j+3)))
    }
    if(!(peak>1))throw Error('No attached rotation in world frame')
    turn=0
    y = 0
    go(0, true); for (let i = 0; i < 40; i++) { y -= 0.01; go(1 / 60) } for (let i = 0; i < 4; i++) go(1 / 60); await compare('4 pictures after a stop'); for (let i = 0; i < 12; i++) go(1 / 45); await compare('16 pictures after')
    work = Float32Array.from({ length: material.muscles }, (_, i) => i % 2 ? .85 : .1)
    for (let i = 0; i < 20; i++) { turn += 0.03; go(1 / 60) }
    await compare('in a turn with asymmetric activation')
    const deeper=await ask({deeper:new Float32Array(skin.length).fill(.012)})
    worker.terminate()
    cpu.deeper(deeper.stretch)
    gpu.fill(deeper)
    for (let i = 0; i < 20; i++) { turn -= 0.03; go(1 / 30) } await compare('deeper body, 30 pictures a second')
    work = null
    for (let i = 0; i < 4; i++) go(1 / 60)
    await compare('release after asymmetric contraction')
    // Reset while paused after actual motion, then cross the integration
    // time cap at a constant speed. Both velocity frames use the real dt.
    y=0;turn=0;go(0,true)
    const reset=await gpu.readMotion()
    if(reset.worldVelocity.some(v=>v!==0)||reset.bodyVelocity.some(v=>v!==0))
      throw Error('Restart retained pre-reset motion')
    y=.036;go(.09)
    const slow=await gpu.readMotion()
    for(let i=0;i<tables.nodes;i++){
      if(!(Math.abs(slow.worldVelocity[4*i+1]-.4*size)<.001 &&
           Math.hypot(...slow.bodyVelocity.slice(4*i,4*i+3))<.001))
        throw Error('Velocity error on a slow frame at '+i)
    }
    y=0
    cpu.setSurfaceScale(.95);gpu.setSurfaceScale(.95)
    go(0,true)
    for(let i=0;i<30;i++)go(1/60)
    await compare('5% exterior shortening',.5,3)
    cpu.setSurfaceScale(1);gpu.setSurfaceScale(1)
    for(let i=0;i<30;i++)go(1/60)
    await compare('released exterior',0,.2*rows.at(-1).most)
    // A stationary, non-rigid palette isolates the tensile term. Hold
    // the chest 30 mm above rest. Both runs start with zero velocity.
    const held=pose(0,0)
    held[12+7]=.030*size
    device.queue.writeBuffer(rig.unit,0,held.map(x=>x/size))
    for(let i=0;i<=24;i++){
      cpu.follow(1/60,held,!i)
      gpu.step(1/60,null,{first:!i,size})
    }
    await compare('held chest displacement')
    await device.queue.onSubmittedWorkDone(); const t = performance.now(); for (let i = 0; i < 30; i++) gpu.step(1 / 60, null, {size}); await device.queue.onSubmittedWorkDone(); return { rows, load, attached, nodes:initial.count, ms: (performance.now() - t) / 30, make: (t1 - t0) / 2, errors }
  }, entry)
  console.log('ok   mass and motion in both frames: '+r.nodes+' nodes including '+r.attached+' attachments')
  console.log('ok   chest wave RMS in mm (released, pec, serratus, difference)',r.load.map(x=>x.toFixed(5)))
  for (const { name, far, most, min, max } of r.rows) { const ok = far < 0.05 && (min===0 ? most>=0 : most>min) && most < max; bad += !ok; console.log(ok ? 'ok  ' : 'FAIL', name + ': greatest difference', far.toFixed(4), 'mm, greatest swing', most.toFixed(1), 'mm') }
  if (r.errors.length) { bad++; console.log('FAIL', r.errors[0]) } console.log('     tables', r.make.toFixed(0), 'ms; one picture', r.ms.toFixed(2), 'ms in software')
} catch (e) { bad++; console.log('FAIL', e.stack) } finally { await browser.close() }
process.exit(bad ? 1 : 0)
