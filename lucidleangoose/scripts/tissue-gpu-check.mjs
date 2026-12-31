// The compute shader of the tissue volume (src/engine/characters/tissue-gpu.js) against the same steps in JavaScript (tissue-solve.js), for two people; then contact between them and with a box; and its time.
//   --forearms isolates each of 12 local muscle compartments on both actors.
//   --elbow isolates the compressed Shadowbox forearm cell and its neighbours.
//   --elbow --left uses the left forearm patch with independent SDF weights.
//   --elbow --extended runs a faster 12-step bend at three angles.
//   --contact checks two actors against separate and overlapping surface bounds.
//   --fold tests the passive arm response to prescribed bilateral flexion.
//   Add --cell to isolate compression, wave limits and rotation on two tetrahedra.
//   Add --live-star to measure both arm volumes during the actual WebGPU Star controller.
//   Combine --live-star --scapula to sample the bone palette at 30 Hz without tissue.
//   Combine --live-star --compression to trace the most compressed cells through two returns.
//   Combine --live-star --extended for the later observations at 39–52 seconds.
//   Add --shared to compare the coupled skin, internal lattice input and mass motion.
//   Add --live-box to measure the reported Shadowbox failures at 1972 and 2572.
//   --live-box --guard stops after the first half second to catch early attachment failures.
//   Add --start to check joint arcs, attachment error and GPU settling against single steps.
//   Add --lattice for just history, scaling and bilateral field placement.
//   node scripts/tissue-gpu-check.mjs        Software WebGPU, so the time says nothing about a phone.
//   Append --capture-dir=/tmp/box to --live-box for exact short tissue replays.
//   --replay=all checks all seven archived Shadowbox windows.
//   --replay=/tmp/box/box-1928.json.gz re-runs just the saved bulk and muscle checks.
//   --stress-trunk redistributes recorded regional effort in older replays.
//   --isolate-forearms compares normal, regional and muted forearm stress on a new capture.
//   --isolate-trunk compares normal and muted effort, plus equal effort for new captures.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { resolve, sep } from 'node:path'
import { build } from 'vite'
import { scapularGap } from './layers/scapular-contact.mjs'
import { chromium } from 'playwright'
// Add --head to --live-box or --live-star for the scalp and neck volume.
const cranial = process.argv.includes('--head')
// --live-fall checks the entire fall through contact and settling. Add
// --oblique to change both the impulse direction and the display cadence.
// --live-balance uses voluntary muscle drive without a scripted shove.
// --weights=FILE accepts a Holosuite float32 checkpoint. --wasm=FILE
// allows comparing physical models without changing the deployed binary.
const balance=process.argv.includes('--live-balance')
const weights=pathOption('--weights'),wasm=pathOption('--wasm')
if((weights||wasm)&&!balance)throw Error('Use --live-balance for checkpoint comparisons')
const fall=balance?'balance':process.argv.includes('--live-fall') && (process.argv.includes('--oblique')?'oblique':'back')
const boxing = fall || process.argv.includes('--live-box')
function pathOption(name){
  const arg=process.argv.find(a=>a===name || a.startsWith(name+'='))
  if(!arg)return null
  const path=arg.slice(name.length+1)
  if(!path)throw Error('Expected '+name+'=PATH')
  return path
}
const replayPath = pathOption('--replay')
const captureDir = pathOption('--capture-dir')
const windows = [[64,72],[240,248],[1928,1980],[2552,2580]]
const archive = new URL('../tests/fixtures/shadowbox/',import.meta.url)
const armsOnly = process.argv.includes('--isolate-forearms')
const isolate = armsOnly || process.argv.includes('--isolate-trunk')
const stress = process.argv.includes('--stress-trunk')
if (replayPath && process.argv.slice(2).some(a=>a!=='--compression' && a!=='--isolate-trunk' && a!=='--isolate-forearms' && a!=='--stress-trunk' && !a.startsWith('--replay=')))
  throw Error('Use --replay=PATH by itself or with --compression, --isolate-forearms, --isolate-trunk or --stress-trunk')
if (armsOnly && (process.argv.includes('--isolate-trunk') || replayPath==='all')) throw Error('Select a single forearm replay and isolation mode')
if (isolate && !replayPath) throw Error('Isolation requires --replay=PATH')
if (stress && (!replayPath || isolate || replayPath==='all')) throw Error('--stress-trunk requires one regional replay')
const paths = replayPath==='all' ? ['box-64','box-240','box-1928','box-2552','trunk/box-64','trunk/box-240','forearms/box-64']
  .map(name=>new URL(name+'.json.gz',archive)) : [replayPath]
function readReplay(path){
  if(!path)return null
  const trace=JSON.parse(gunzipSync(readFileSync(path),{maxOutputLength:8<<20}))
  if(!windows.some(([a,b])=>a===trace.start && b===trace.end))throw Error('Unexpected replay interval')
  if(stress && trace.linkRest)throw Error('--stress-trunk requires an unmodified regional replay')
  // Preserve the positions recorded by the original live build. Replaying
  // its inputs under different pressure or attachment laws gives a new result.
  const references=JSON.parse(readFileSync(new URL('compression.json',archive),'utf8'))
  const sample=references.find(r=>r.recorded===trace.result)
  if(armsOnly && !trace.forearms)throw Error('Requires a capture with forearm recruitment')
  return {...trace,isolate,armsOnly,stress,expected:sample?.transport??sample?.support??trace.result}
}
if (captureDir) {
  if (!boxing) throw Error('Captures require --live-box')
  mkdirSync(captureDir,{recursive:true})
  for(const [start] of windows)if(existsSync(resolve(captureDir,'box-'+start+'.json.gz')))
    throw Error('Choose a new capture directory to preserve previous results')
}
const guardOnly = process.argv.includes('--guard')
if (guardOnly && !boxing) throw Error('--guard requires --live-box')
const root = fileURLToPath(new URL('..', import.meta.url)), browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let bad = 0
const parts = [...(cranial?['src/engine/ana/head-volume','src/engine/ana/inspect-gpu','scripts/layers/tet-check']:[]),
  'src/engine/characters/organ-bind','src/engine/characters/skin-shell', 'src/engine/characters/tissue', 'src/engine/characters/tissue-solve', 'src/engine/characters/tissue-gpu', 'src/engine/characters/tissue-start-gpu', 'src/engine/characters/tissue-lattice', 'src/engine/characters/tissue-bind', 'src/engine/characters/broad-back', 'src/engine/characters/breathing', 'src/engine/characters/surroundings', 'src/engine/characters/layer-rig', 'src/engine/characters/layer-rig-gpu', 'scripts/layers/body-poses',
  'src/engine/characters/soft-bind','src/engine/characters/swing','src/engine/characters/swing-gpu','src/engine/ana/tissue-run',
  'src/engine/ana/tissue-drive','src/engine/ana/anatomy-gpu',
  ...(boxing || process.argv.includes('--live-star'))?['src/engine/ana/studio-motor','src/engine/ana/ctrnn-gpu','src/engine/ana/hand-anatomy',
    'src/engine/ana/figure-gpu']:[]], ID = 'virtual:tissue-check'
const made = await build({ root, configFile: false, publicDir: false,
  resolve: { alias: [{ find: /^.*\/trees\/vendor\/three\.module\.min\.js$/, replacement: 'three' }, { find: /^(\.[^?]*\.js)\?v=\d+$/, replacement: '$1' }] },
  logLevel: 'error', plugins: [{ name: 'parts', enforce: 'pre', resolveId: (id) => (id === ID ? id : id === 'node:fs' ? '\0fs' : null), load: (id) => (id === '\0fs' ? 'export const readFileSync = null' : id === ID ? parts.map((p) => `export * from '${root}${p}.${p.startsWith('scripts') ? 'mjs' : 'js'}'`).join('\n') : null) }], build: { write: false, minify: false, target: 'esnext', modulePreload: false, assetsInlineLimit: 0, rollupOptions: { input: ID, preserveEntrySignatures: 'strict', output: { format: 'es' } } } })
const chunks = new Map(made.output.map((o) => ['/' + o.fileName, o])), entry = [...chunks].find(([, o]) => o.isEntry)[0]
async function check(replay){
  const page = await browser.newPage(); page.setDefaultTimeout(100000); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ERR_|Failed to load|powerPreference/.test(m.text()) && (console.log('FAIL', m.text().slice(0, 500)), bad++))
  page.on('console',m=>{if(m.text().match(/^(Star|Box|Fall back|Fall oblique|Fall balance) tick /))console.log(m.text())})
  await page.route('**/*', (r) => { const n = decodeURIComponent(new URL(r.request().url()).pathname), p = resolve(root, n.slice(1)), c = chunks.get(n); return c?.code ? r.fulfill({ contentType: 'text/javascript', body: c.code }) : n === '/' ? r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }) : p.startsWith(resolve(root) + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() }); await page.goto('https://soft.test/')
  if(wasm)await page.route('**/controller.wasm',r=>r.fulfill({path:resolve(wasm),contentType:'application/wasm'}))
  if(weights)await page.route('**/trial.bin',r=>r.fulfill({path:resolve(weights),contentType:'application/octet-stream'}))
  if (captureDir) await page.exposeFunction('saveWindow', data => {
    if (!windows.some(([a,b])=>a===data.start && b===data.end)) throw Error('Unknown capture')
    const path=resolve(captureDir,'box-'+data.start+'.json.gz')
    writeFileSync(path,gzipSync(JSON.stringify(data)),{flag:'wx'})
    console.log('Saved',path)
  })
  const r = await page.evaluate(async ([entry,onlyLattice,onlyStart,shared,extended,compression,cellTest,onlyScapula,box,checkHead,guardOnly,windows,replay,left,fall,custom]) => {
    const { readHeadSdf, tissueSetup, createTissueStart, tissueChain, boneIndex, tissueReference, after, createTissueGpu, createTissueLattice, tissueCarrier, ownCorners, broadBack, wallWays, breathField, breathe, createSurroundings, POSES, poser, restOf, COUNT, NM, createLayerPalette } = await import(entry), get = async (f) => (await fetch(f)).arrayBuffer(), joints = await (await fetch('/scripts/layers/ana-poses.json')).json()
    const file = await readHeadSdf(await get('/public/characters/ana-tissue.bin')), fillPose = poser((await readHeadSdf(await get('/public/characters/ana-body-bones.bin'))).rest, joints.rest ?? joints), adapter = await navigator.gpu.requestAdapter(), device = await adapter.requestDevice(), errors = []; device.onuncapturederror = (e) => errors.push(e.error.message)
    // layerRig reuses its output. Capture independent poses for both actors and each arm.
    const pose=(...args)=>fillPose(...args).slice()
    const setup = tissueSetup(file, COUNT), { tables, values } = setup, N = tables.N, rows = [], say = (name, ok, text) => rows.push({ name, ok, text }), mm = (v) => (1000 * v).toFixed(2) + ' mm'
    const two = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o }, beside = (M, x) => { const o = Float32Array.from(M); for (let i = 0; i < COUNT; i++) o[12 * i + 3] += x; return o }, ease = (u) => { u = Math.min(1, u); return u * u * (3 - 2 * u) }
    const three = (lane, p = 0) => Float32Array.from({ length: 3 * N }, (_, i) => lane[4 * (N * p + Math.floor(i / 3)) + (i % 3)]), far = (a, b, x = 0) => { let m = 0, s = 0; for (let i = 0; i < 3 * N; i += 3) { const d = Math.hypot(a[i] - b[i] - x, a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]); m = Math.max(m, d); s += d * d } return [Math.sqrt(s / N), m] }
    function cellRatio({tet,vol},coords,t){
      const a=4*tet[4*t], b=4*tet[4*t+1], c=4*tet[4*t+2], d=4*tet[4*t+3]
      const u=coords[b]-coords[a], v=coords[b+1]-coords[a+1], w=coords[b+2]-coords[a+2]
      const x=coords[c]-coords[a], y=coords[c+1]-coords[a+1], z=coords[c+2]-coords[a+2]
      const i=coords[d]-coords[a], j=coords[d+1]-coords[a+1], k=coords[d+2]-coords[a+2]
      return (u*(y*k-z*j)+v*(z*i-x*k)+w*(x*j-y*i))/(6*vol[t])
    }
    // Only passive attachment centres may slide. Check every actor
    // independently, including a motionless neighbour in the patch test.
    function checkSupports(t,base,support,restingFrom=Infinity){
      for(let i=0;i<base.length/4;i++){
        const n=i%t.N, depth=t.support?.[n]||t.depth[n]
        const radius=i>=restingFrom||t.hold[n]?0:.07*depth
        const shift=Math.hypot(...[0,1,2].map(k=>support[4*i+k]-base[4*i+k]))
        if(!(shift<=radius+1e-6))throw Error('Support exceeds local shear range at '+i)
      }
    }
    if(cellTest){
      const {tissueTables}=await import(entry)
      // Isolate one volume mode. A unit simplex has volume 1/6. Pin its
      // base firmly, move the apex with the second bone, disable contact.
      const simplex=(shear,bulk,apex)=>tissueTables({
        node:Float32Array.of(0,0,0, 1,0,0, 0,1,0, 0,0,1), tet:Uint32Array.of(0,1,2,3),
        bone:Uint8Array.from({length:16},(_,i)=>+(i===12)),
        share:Float32Array.from({length:16},(_,i)=>+(i%4===0)),
        stuff:Float32Array.of(shear,bulk,0,0,1,0,0,0,0),
        hold:Float32Array.of(1e8,1e8,1e8,apex), way:new Float32Array(16),
        limb:new Uint8Array(4),skin:new Uint32Array(),matrices:2,muscles:1
      })
      const create=t=>createTissueGpu(device,t,{...values,press:0},{people:2})
      const waves=device.createBuffer({size:128,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
      const identity=[1,0,0,0,0,1,0,0,0,0,1,0]
      function palette(height,x=0){
        const m=Float32Array.from([...identity,...identity])
        m[15]=x;m[23]=height-1
        return m
      }
      // Equal regional averages but opposite oblique fibres. Two actors
      // sharing the same material must shear in opposite directions.
      const mixed=simplex(6000,6000,0),d=Math.SQRT1_2
      mixed.stuff[3]=3000
      mixed.stuff[8]=1
      mixed.muscles=3
      mixed.families={start:Uint32Array.of(1),
        data:Float32Array.of(0,2, 1,.5,d,0,d, 2,.5,-d,0,d)}
      const pair=await create(mixed)
      const signals=device.createBuffer({size:24,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
      device.queue.writeBuffer(signals,0,Float32Array.of(.5,1,0, .5,0,1))
      pair.step(1/60,two(palette(1),palette(1)),1,signals)
      const mixedStep=await pair.read('X')
      const cpu=tissueReference(mixed,{...values,press:0})
      cpu.work.set([.5,1,0])
      cpu.step(1/60,palette(1),1)
      const diff=Math.max(...cpu.show.map((x,i)=>Math.abs(x-mixedStep.X[i+Math.floor(i/3)])))
      const x0=mixedStep.X[12],x1=mixedStep.X[28]
      say('independent oblique fibres',x0<-.01 && x1>.01 && Math.abs(x0+x1)<1e-5 &&
        diff<1e-5 && mixedStep.X[14]<1 && mixedStep.X[30]<1,
        [x0,x1].map(mm).join(' / ')+', reference error '+diff.toExponential(2)+' m')
      pair.reset(0);pair.reset(1)
      device.queue.writeBuffer(signals,0,Float32Array.of(1,0,0, 0,0,0))
      pair.step(1/60,two(palette(1),palette(1)),1,signals)
      const quiet=await pair.read('X')
      say('no double recruitment',Math.abs(quiet.X[14]-1)<1e-6 && Math.abs(quiet.X[30]-1)<1e-6,
        'no active load from the old region lane')
      pair.destroy()
      signals.destroy()
      // KV = 1000, pin = 1000. The first Newton step follows directly
      // from pressure (J^-2 - 1)/2 and tangent J^-3 below rest volume.
      const cell=simplex(0,6000,100)
      const volume=await create(cell)
      for(const j of [.36,.5,.65,.9,1]){
        volume.reset(0);volume.reset(1)
        volume.step(1/60,two(palette(j),palette(1.2)),1,null,waves)
        const first=await volume.read('X')
        const expected=j+(j**-2-1)/2/(1+j**-3)
        say('compression pressure and tangent J='+j,Math.abs(first.X[14]-expected)<1e-5,first.X[14].toFixed(6))
        say('extension stays quadratic alongside J='+j,Math.abs(first.X[30]-1.1)<1e-5,first.X[30].toFixed(6))
      }
      volume.reset(0);volume.reset(1)
      const proposal=new Float32Array(32)
      proposal[14]=-.65;proposal[15]=1
      device.queue.writeBuffer(waves,0,proposal)
      volume.step(1/60,two(palette(.1),palette(1)),0,null,waves)
      const guard=await volume.read('X','SHOW')
      const {measure}=await import(entry)
      const ratio=(lane,actor)=>measure(cell,Float32Array.from(cell.node,(_,i)=>lane[4*cell.N*actor+i+Math.floor(i/3)]),cell.node).least
      const bulk=ratio(guard.X,0),shown=ratio(guard.SHOW,0)
      say('predictor and wave both preserve local volume',bulk>=.32 && bulk<1 && shown>=.30 && shown<bulk,
        'bulk '+bulk.toFixed(3)+' final '+shown.toFixed(3))
      say('neighbour stays at rest',Math.abs(ratio(guard.SHOW,1)-1)<1e-6 && !guard.met[1].refused,'J '+ratio(guard.SHOW,1))
      volume.destroy()
      // One free apex shears over the pinned base. Swap axes by a proper
      // cyclic rotation. Each component of the displacement must follow.
      const shear=await create(simplex(6000,6000,0))
      const R=Float32Array.of(0,1,0,0,0,0,1,0,1,0,0,0)
      shear.turn(R,1)
      device.queue.writeBuffer(waves,0,new Float32Array(32))
      const moving=palette(1,1.1)
      shear.step(1/60,two(moving,after(R,moving)),4,null,waves)
      const {X,DOWN}=await shear.read('X','DOWN')
      // R sends standing +Y to +X. Gravity remains world -Y. A
      // transposed preload instead generates a spurious +Z load.
      let loadError=0
      for(let i=0;i<8;i++){
        const expected=i<4?[0,0,0]:[9.81,-9.81,0]
        for(let k=0;k<3;k++)loadError=Math.max(loadError,Math.abs(DOWN[4*i+k]-expected[k]))
      }
      say('standing preload in two world orientations',loadError<1e-5,loadError.toExponential(2)+' m/s²')
      const error=Math.max(...[0,1,2].map(r=>Math.abs(X[28+r]-X[12+(r+1)%3])))
      say('free tissue rotates with the body',error<1e-5 && X[12]>.01 && X[12]<1,error.toExponential(2)+' m')
      shear.reset(0);shear.reset(1)
      // A free corner may separate from its binding. Its anchored
      // neighbours should not have to accompany a pure normal correction.
      shear.step(1/60,two(palette(.31,.05),palette(1)),0,null,waves)
      const projected=await shear.read('X')
      const movedBase=Math.max(...cell.node.slice(0,9).map((v,k)=>Math.abs(projected.X[k+Math.floor(k/3)]-v)))
      say('volume correction respects the pinned face and tangential glide',
        movedBase<1e-6 && Math.abs(projected.X[12]-.05)<1e-6 && ratio(projected.X,0)>=.32,
        'base '+movedBase.toExponential(2)+' m, apex '+projected.X[14].toFixed(3))
      // Only the apex is mobile. Its gradient is +Z and J = height.
      // Below the onset, each pass advances by (onset - J)^2 / onset.
      shear.reset(0);shear.reset(1)
      shear.step(1/60,two(palette(.36,.05),palette(1)),0,null,waves)
      const glide=await shear.read('BASE','SUPPORT')
      const once=z=>z+(.5-z)**2/.5
      const aim=once(once(.36))
      say('support follows the volume gradient and preserves tangential glide',
        Math.abs(glide.SUPPORT[14]-aim)<1e-6 && Math.abs(glide.SUPPORT[12]-.05)<1e-6 &&
        Math.abs(glide.BASE[14]-.36)<1e-6 && glide.SUPPORT.every((x,i)=>i===14||x===glide.BASE[i]),
        'original '+glide.BASE[14].toFixed(4)+', support '+glide.SUPPORT[14].toFixed(4))
      shear.reset(0);shear.reset(1)
      const squeezed=palette(.1,.05)
      shear.turn(R,1)
      shear.step(1/60,two(squeezed,after(R,squeezed)),0,null,waves)
      const bounded=await shear.read('BASE','SUPPORT')
      const relative=i=>bounded.SUPPORT[i]-bounded.BASE[i]
      say('support adjustment is bounded and rotates independently in a batch',
        Math.abs(relative(14)-.07)<1e-6 && Math.abs(relative(29)-.07)<1e-6 &&
        bounded.SUPPORT.every((x,i)=>i===14||i===29||x===bounded.BASE[i]),
        'apex shifts '+relative(14).toFixed(5)+' / '+relative(29).toFixed(5))
      shear.destroy()
      // Shortening the tissue support length must strengthen the passive
      // shear response without pinning the node or the other actor.
      const thin=simplex(6000,6000,0)
      thin.support=Float32Array.of(0,0,0,.5)
      const supported=await create(thin)
      supported.step(1/60,two(moving,palette(1)),4,null,waves)
      const result=await supported.read('X')
      say('shorter shear path resists sliding',result.X[12]>X[12] && result.X[12]<1.1 && Math.abs(result.X[28])<1e-6,
        'free apex '+X[12].toFixed(4)+' vs '+result.X[12].toFixed(4))
      // Both apexes receive the same diagonal perturbation. Split the
      // loaded actor's response into radial and tangent components by
      // hand. Its neighbour has no initial strain and keeps the wave.
      supported.reset(0);supported.reset(1)
      proposal.fill(0)
      for(const offset of [12,28])proposal.set([.004,.003,0,1],offset)
      device.queue.writeBuffer(waves,0,proposal)
      supported.step(1/60,two(palette(1,.32),palette(1)),4,null,waves)
      const out=await supported.read('X','BASE','SHOW')
      const strain=[0,1,2].map(j=>out.X[12+j]-out.BASE[12+j])
      const length=Math.hypot(...strain), axis=strain.map(v=>v/length)
      const k=(length/(.5*.28))**4
      const radial=axis.reduce((sum,x,j)=>sum+x*proposal[12+j],0)
      const along=radial/(1+5*k)
      let waveError=0,freeError=0
      for(let j=0;j<3;j++){
        const expected=along*axis[j]+(proposal[12+j]-radial*axis[j])/(1+k)
        waveError=Math.max(waveError,Math.abs(out.SHOW[12+j]-out.X[12+j]-expected))
        freeError=Math.max(freeError,Math.abs(out.SHOW[28+j]-out.X[28+j]-proposal[28+j]))
      }
      say('preloaded tissue resists radial waves more than tangential ones',
        k>.001 && waveError<1e-6 && freeError<1e-6,
        'relative stiffness '+k.toFixed(3)+', errors '+waveError.toExponential(2)+' / '+freeError.toExponential(2)+' m')
      supported.destroy();waves.destroy()
      return {rows,errors}
    }
    if(shared==='contact'){
      const sim=await createTissueGpu(device,tables,values,{people:2})
      const M=pose({})
      const coords=Array.from(tables.on,i=>tables.node[3*i+2])
      const high=Math.max(...coords), low=Math.min(...coords)
      for(const [scale,overlap] of [[1,-.12],[1,.012],[.92,.012]]){
        sim.reset(0);sim.reset(1);sim.size(1,scale)
        const distance=(high-overlap)/scale-low
        sim.turn(Float32Array.of(1,0,0,0, 0,1,0,0, 0,0,1,distance),1)
        const side=M.slice()
        for(let i=0;i<COUNT;i++)side[12*i+11]+=distance
        const start=performance.now()
        sim.step(1/60,two(M,side))
        const {PLANE,SHOW,met}=await sim.read('PLANE','SHOW')
        const elapsed=performance.now()-start
        const counts=met.map(m=>m.nodes)
        const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('')
        say('contact '+scale+' / '+mm(overlap),met.every(m=>!m.refused) && SHOW.every(Number.isFinite) &&
          (overlap>0?counts.every(v=>v>0):counts.every(v=>v===0)),
          counts.join('/')+' contacts in '+elapsed.toFixed(0)+' ms · planes '+await digest(PLANE)+' · positions '+await digest(SHOW))
      }
      sim.destroy()
      return {rows,errors}
    }
    if(shared==='forearms'){
      const {tissueMaterial,linkCount,trunkChannels}=await import(entry)
      const {instance:{exports:w}}=await WebAssembly.instantiate(await get('/src/engine/ana/controller.wasm'),{})
      w.ana_who(0);w.ana_body(2)
      if(!w.gpu_stand(1,0,0))throw Error('Missing rest skeleton')
      const rest=Array.from({length:linkCount},(_,b)=>[0,1,2].map(k=>w.ana_rest(b,k)))
      const {tables:material}=tissueMaterial(file,rest)
      const {families:{start,data},vol,grad,tet,T,muscles}=material
      const first=tables.muscles+trunkChannels.length
      const count=(muscles-first)/2
      if(count!==12)throw Error('Check forearm channel layout')
      const sim=await createTissueGpu(device,material,{...values,press:0,beat:[0,0,0]},{people:2})
      const buffer=size=>device.createBuffer({size,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
      const wave=buffer(32*N),work=buffer(8*muscles),fixed=two(pose({}),pose({}))
      async function sample(j){
        sim.reset(0);sim.reset(1)
        const active=new Float32Array(2*muscles)
        if(j>=0){
          active[first+j]=.35
          active[muscles+first+count+j]=.35
        }
        device.queue.writeBuffer(work,0,active)
        sim.step(1/60,fixed,2,work,wave)
        const {SHOW,met}=await sim.read('SHOW')
        if(met.some(m=>m.refused))throw Error('Refused forearm step')
        return SHOW
      }
      // Integrate axial strain over the muscle-volume share of one
      // compartment. Both actors receive the same effort on opposite arms.
      const off=await sample(-1)
      for(let j=0;j<count;j++){
        const on=await sample(j)
        for(let p=0;p<2;p++){
          const lane=first+p*count+j
          let total=0,shorter=0,leak=0
          for(let t=0;t<T;t++){
            const at=start[t]
            if(!at || data[at+1]<first)continue
            for(let k=0;k<data[at];k++){
              const row=at+1+5*k
              if(data[row]!==lane)continue
              const amount=vol[t]*file.a.made[2*t+1]/255*data[row+1]
              function length(x,actor){
                const d=[0,0,0]
                const a=4*(actor*N+tet[4*t])
                for(let h=1;h<4;h++){
                  const b=4*(actor*N+tet[4*t+h])
                  let g=0
                  for(let c=0;c<3;c++)g+=grad[12*t+3*h+c]*data[row+2+c]
                  for(let c=0;c<3;c++)d[c]+=g*(x[b+c]-x[a+c])
                }
                return Math.hypot(...d)
              }
              total+=amount
              shorter+=amount*(length(off,p)-length(on,p))
              leak+=amount*Math.abs(length(off,1-p)-length(on,1-p))
            }
          }
          say('Forearm '+(p?'L':'R')+' compartment '+j,shorter>0 && leak/total<1e-5,
            (total*1e6).toFixed(2)+' mL, shortened '+(100*shorter/total).toFixed(4)+'%, opposite strain '+(leak/total).toExponential(1))
        }
      }
      sim.destroy();wave.destroy();work.destroy()
      return {rows,errors}
    }
    if(shared==='elbow'){
      // Cut two rings around a deeply compressed elbow cell on this side.
      // Keep its actual neighbouring cells, SDF weights and passive materials.
      // No torso contact, motor, active fibres or injected waves in this test.
      const {tissueTables,measure}=await import(entry)
      const focus=left?21633:16544, ids=new Set([focus]), vertices=new Set()
      for(let layer=0;layer<2;layer++){
        for(const t of ids)for(const j of tables.tet.subarray(4*t,4*t+4))vertices.add(j)
        for(const j of vertices)for(let r=tables.round.start[j];r<tables.round.start[j+1];r++)ids.add(tables.round.all[r]>>2)
      }
      const cells=[...ids]
      const old=cells.flatMap(t=>Array.from(tables.tet.subarray(4*t,4*t+4)))
      const nodes=[...new Set(old)].sort((a,b)=>a-b)
      const pick=(a,n,indices=nodes)=>a.constructor.from(indices.flatMap(i=>Array.from(a.subarray(i*n,i*n+n))))
      const patch=tissueTables({node:pick(tables.node,3),bone:pick(tables.bone,4),share:pick(tables.share,4),
        hold:pick(tables.hold,1),way:pick(tables.way,4),limb:pick(tables.limb,1),
        tet:Uint32Array.from(old,j=>nodes.indexOf(j)),stuff:pick(tables.stuff,9,cells),
        matrices:COUNT,muscles:tables.muscles,skin:new Uint32Array()})
      patch.depth=pick(tables.depth,1)
      if(tables.support)patch.support=pick(tables.support,1)
      const sim=await createTissueGpu(device,patch,{...values,press:0},{people:2})
      const wave=device.createBuffer({size:32*patch.N,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
      const rest=pose({})
      const steps=extended?12:16
      for(const angle of extended?[130,140,145]:[115,125,135,145]){
        sim.reset(0);sim.reset(1)
        let raw=0,folds=0,compressed=0,deficit=0,least=1,at=0,firm=0,quiet=0,refused=0,slip=0,plain=1
        for(let step=1;step<=steps+8;step++){
          const u=Math.min(1,step/steps)
          const M=pose({[left?'fore/1':'fore']:[0,0,angle]},u)
          sim.step(1/60,two(M,rest),2,null,wave)
          const {SHOW,BASE,SUPPORT:support,met}=await sim.read('SHOW','BASE','SUPPORT')
          refused+=met[0].refused+met[1].refused
          checkSupports(patch,BASE,support,patch.N)
          const packed=a=>Float32Array.from(patch.node,(_,i)=>a[i+Math.floor(i/3)])
          const stats=measure(patch,packed(SHOW),packed(BASE))
          // Count and integrate severe compression over the entire bend.
          // The worst cell alone often sits on the solver's volume reserve.
          for(let t=0;t<patch.T;t++){
            raw+=cellRatio(patch,BASE,t)<=0
            folds+=cellRatio(patch,support,t)<=0
            const j=cellRatio(patch,SHOW,t)
            if(j<.5){
              compressed++
              deficit+=(.5-j)*patch.vol[t]
            }
          }
          if(stats.least<least){least=stats.least;at=step}
          plain=Math.min(plain,stats.plain.least)
          for(let i=0;i<patch.N;i++){
            const shift=j=>Math.hypot(...[0,1,2].map(k=>SHOW[4*j+k]-BASE[4*j+k]))
            if(patch.hold[i]>=40000)firm=Math.max(firm,shift(i))
            slip=Math.max(slip,shift(i));quiet=Math.max(quiet,shift(i+patch.N))
          }
        }
        say((left?'left':'right')+' elbow '+angle+' deg, '+cells.length+' tets',least>=.299 && slip<.035 && quiet<1e-5 && !refused && firm<.002 && folds<raw,
          'min J '+least.toFixed(5)+' at step '+at+', binding '+plain.toFixed(4)+', firm '+mm(firm)+', peak '+mm(slip)+', resting neighbour '+mm(quiet)+', refused '+refused+
          ', below half '+compressed+' cell-steps, mean deficit '+(1e6*deficit/(steps+8)).toFixed(4)+' mL, support folds '+raw+' → '+folds)
      }
      sim.destroy();wave.destroy()
      return {rows,errors}
    }
    if(shared){
      const {skinOf,createSwingGpu,swingTables,createTissueRun,tissueMaterial}=await import(entry)
      const skin=skinOf(file).node, live=shared==='live', size=live?1:1.12
      const buffer=size=>device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
      let actor, palette, primary, drive, body
      if(live && !replay){
        const {studioMotor,handRestFrames,tissueDrive,createFigurePlacement}=await import(entry)
        const runtime=(await WebAssembly.instantiate(await get('/src/engine/ana/controller.wasm'),{})).instance.exports
        const policy=custom?{kind:(await import(entry)).muscleKind,weights:new Float32Array(await get('/trial.bin'))}:undefined
        actor=await studioMotor(device,{len:size},runtime,'push',{policy,drill:fall==='balance'?'balance':fall?'fall':box?'box':'star'})
        if(fall==='oblique')actor.push(42,[0,1],128)
        const rig=await (await fetch('/src/engine/ana/bone-rig.json')).json()
        body=buffer(256*48)
        palette=await createLayerPalette(device,body,rig)
        primary=await createFigurePlacement(device,body,palette.shoulder,actor.rest,handRestFrames,size,actor.copyLinks)
        drive=tissueDrive(device,actor.copyActivation)
      }
      const {unit,world}=palette??{unit:buffer(48*COUNT),world:buffer(48*COUNT)}
      const shoulders=[]
      function recordShoulders(tick,M){
        const bone=(name,side=0)=>{
          const i=12*boneIndex(name,side)
          return Array.from(M.subarray(i,i+12))
        }
        shoulders.push([tick,bone('chest'),bone('clavicle'),bone('scapula'),bone('clavicle',1),bone('scapula',1)])
      }
      if(live && onlyScapula){
        // This isolates bone contact. None of the secondary tissue or
        // rendering passes can conceal a negative distance between bones.
        const dst=device.createBuffer({size:world.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
        for(let tick=8;tick<=752;tick+=8){
          await actor.advance(8/240)
          if(!actor.gpu || actor.fallen || actor.physicsTick!==tick)throw Error('Failed at tick '+actor.physicsTick)
          palette.update(null,actor.rest,null,0,primary)
          const cmd=device.createCommandEncoder()
          cmd.copyBufferToBuffer(world,0,dst,0,world.size)
          device.queue.submit([cmd.finish()])
          await dst.mapAsync(GPUMapMode.READ)
          recordShoulders(tick,new Float32Array(dst.getMappedRange()))
          dst.unmap()
        }
        dst.destroy();drive.close();primary.destroy();palette.destroy();body.destroy();actor.close()
        return {rows,errors,shoulders}
      }
      if(replay?.stress){
        // The original fixture recorded only regional means. Keep those
        // exact sums, alternating the most heavily loaded family each
        // update. This is an adversarial material test, not a live trace.
        const {instance:{exports:w}}=await WebAssembly.instantiate(await get('/src/engine/ana/controller.wasm'),{})
        w.ana_who(0);w.ana_body(2)
        if(!w.gpu_stand(1,0,0))throw Error('Missing rest skeleton')
        const {linkCount}=await import(entry)
        replay.linkRest=Array.from({length:linkCount},(_,b)=>[0,1,2].map(k=>w.ana_rest(b,k)))
        const {trunkChannels,trunkGroups}=await import(entry)
        const padded=(old,offset,values)=>{
          const bytes=new Uint8Array(values.buffer)
          return old.slice(0,offset)+String.fromCharCode(...bytes)+old.slice(offset)
        }
        const bones=atob(replay.initial[1])
        // The last three vec4s hold the scale and bounds of the actor.
        replay.initial[1]=btoa(padded(bones,bones.length-48,new Float32Array(trunkChannels.length)))
        for(const [index,{inputs}] of replay.frames.entries()){
          const old=atob(inputs[1])
          const work=new Float32Array(Uint8Array.from(old,c=>c.charCodeAt(0)).buffer)
          const paths=new Float32Array(trunkChannels.length)
          let lane=0
          for(const name of trunkGroups)for(const side of [0,1]){
            const sum=3*work[2*file.volume.groups.indexOf(name)+side]
            if(!(sum>=0 && sum<=3))throw Error('Invalid region mean')
            for(let k=0;k<3;k++)paths[lane+(index+k+side)%3]=Math.min(1,Math.max(0,sum-k))
            lane+=3
          }
          inputs[1]=btoa(padded(old,old.length,paths))
        }
      }
      const linkRest=actor?.linkRest??replay?.linkRest
      const {trunkChannels}=await import(entry)
      // Older captures have no separate forearm signals. Never invent them.
      const setup=tissueMaterial(file,linkRest,{forearms:!replay || !!replay.forearms})
      const sw=swingTables(file,undefined,setup.tables)
      const active=drive?await drive.bind(file.volume.groups):buffer(4*setup.tables.muscles)
      // Shadowbox captures use the reference body scale, so their world
      // palette also supplies the reference-metre transforms.
      const gpu=await createSwingGpu(device,sw,skin,active,replay?world:unit)
      const volume=await createTissueRun(device,file,gpu.field,active,{unit,world},actor?.rest??joints.rest??joints,setup)
      const rest=pose({}), star={upper:[-75,0,0],'upper/1':[75,0,0]}
      function advance(M,first=false){
        device.queue.writeBuffer(unit,0,M)
        device.queue.writeBuffer(world,0,M.map(x=>x*size))
        gpu.step(first?0:1/60,null,{size,volume,first})
      }
      // Classify the anterior surface once, in the standing SDF. Report
      // accepted movement, separating the wave from the bulk deformation.
      const front=skin.filter(i=>!tables.limb[i] && tables.node[3*i]>0 &&
        Math.abs(tables.node[3*i+2])<.15 && tables.node[3*i+1]>=.95 && tables.node[3*i+1]<1.4)
      const regions=['chest','abdomen'].map(region=>({
        region,group:2*file.volume.groups.indexOf(region),
        ids:front.filter(i=>(tables.node[3*i+1]>=1.2)===(region==='chest')),
      }))
      async function torso(label,show,base,bulk){
        const read=device.createBuffer({size:active.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
        const cmd=device.createCommandEncoder()
        cmd.copyBufferToBuffer(active,0,read,0,active.size)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ)
        const work=new Float32Array(read.getMappedRange().slice(0))
        read.destroy()
        for(const {region,group,ids} of regions){
          if(group<0 || ids.length<10)throw Error('Missing '+region+' samples')
          const rms=(a,b)=>Math.sqrt(ids.reduce((sum,i)=>{
            for(let k=0;k<3;k++)sum+=(a[4*i+k]-b[4*i+k])**2
            return sum
          },0)/ids.length)
          const act=[work[group],work[group+1]]
          if(!act.every(x=>x>=0 && x<=1))throw Error('Invalid recruitment')
          console.log(label+' '+region+' '+ids.length+' nodes, activation '+
            act.map(x=>x.toFixed(4)).join(' / ')+', RMS bulk '+mm(rms(bulk,base))+
            ', wave '+mm(rms(show,bulk))+', combined '+mm(rms(show,base)))
        }
      }
      function distance(a,b,i){
        const j=4*i
        return Math.hypot(a[j]-b[j],a[j+1]-b[j+1],a[j+2]-b[j+2])
      }
      async function sample(label){
        const {SHOW,BASE,TELL,X,WENT}=await volume.solver.read('SHOW','BASE','TELL','X','WENT')
        const measure=await volume.check(), way=await gpu.read(), motion=await gpu.readMotion()
        let mismatch=0, peak=0, position=0, speed=0, anchor=0
        const arms=[0,0], worst=[0,0]
        for(let j=0;j<skin.length;j++){
          const i=skin[j]
          mismatch=Math.max(mismatch,Math.abs(way[4*j+3]-1/size))
          for(let k=0;k<3;k++){
            const s=4*j+k, n=4*i+k
            mismatch=Math.max(mismatch,Math.abs(way[s]-size*TELL[n]),Math.abs(TELL[n]-SHOW[n]+BASE[n]))
          }
          peak=Math.max(peak,Math.hypot(...way.subarray(4*j,4*j+3)))
        }
        if(live)await torso(label,SHOW,BASE,X)
        if(motion.count!==N)throw Error('Incomplete bulk motion')
        for(let j=0;j<N;j++)for(let k=0;k<3;k++){
          position=Math.max(position,Math.abs(motion.world[4*j+k]-size*SHOW[4*j+k]))
          speed=Math.max(speed,Math.abs(motion.worldVelocity[4*j+k]))
        }
        for(let i=0;i<N;i++){
          const slip=Math.hypot(...TELL.subarray(4*i,4*i+3))
          const side=(tables.limb[i]%8)-1
          if((side===0 || side===1) && arms[side]<slip){arms[side]=slip;worst[side]=i}
          if(tables.hold[i]>=40000)anchor=Math.max(anchor,distance(SHOW,WENT,i))
        }
        if(box && compression)for(const i of worst){
          const gap=(a,b)=>Math.hypot(...[0,1,2].map(k=>a[4*i+k]-b[4*i+k]))
          const rest=[...tables.node.slice(3*i,3*i+3)].map(v=>Math.round(1000*v))
          console.log(label+' node '+i+' at '+rest+' mm · anchor depth '+mm(tables.depth[i])+', shear path '+mm(tables.support?.[i] || tables.depth[i])+', bulk '+mm(gap(X,BASE))+', wave '+mm(gap(X,SHOW)))
        }
        say(label+' · '+skin.length+' skin samples and '+motion.count+' mass nodes',
          mismatch<1e-6 && position<1e-6 && (label==='settled'?peak<1e-5:peak>1e-4) && Number.isFinite(speed) && measure.turned===0 && Math.max(...arms)<(live?.035:.06) && anchor<(live?.002:.015) &&
          measure.refused===0 && measure.least>=(live?.299:.20) && measure.volume>.95 && measure.volume<1.05,
          'errors '+mismatch.toExponential(1)+' / '+position.toExponential(1)+', peak '+mm(peak)+', '+speed.toFixed(2)+' m/s, arms '+arms.map(mm).join(' / ')+', bone '+mm(anchor)+', min J '+measure.least.toFixed(3)+', volume '+measure.volume.toFixed(4)+', refused '+measure.refused)
        return {way,speed}
      }
      if(shared==='fold'){
        // Drive the tissue boundary alone through the same arc on each side.
        // This omits the motor to separate passive folding from recruitment.
        const bent={upper:[-12,0,25],fore:[0,0,120],'upper/1':[12,0,25],'fore/1':[0,0,120]}
        advance(rest,true)
        for(let i=1;i<=48;i++){
          const angle=ease(Math.min(1,i/20,(48-i)/20))
          advance(pose(bent,angle))
          if([10,20,28,38,48].includes(i))await sample('fold '+i)
        }
        volume.close();gpu.destroy();unit.destroy();world.destroy();active.destroy()
        return {rows,errors}
      }
      if(live){
        // Sample the actual muscle lattice before skin clearance. Compare
        // each side with that corner's own skeletal binding in this frame.
        const {sides,count,a,muscles}=await muscleSides()
        const ids=new Set()
        for(const g of muscles.groups)if(['upper arm front','upper arm back','forearm'].includes(g.name)){
          for(const i of a.cell.subarray(8*g.first,8*(g.first+g.count)))ids.add(i)
        }
        const placed=buffer(32*count)
        const place=volume.lattice.bind(sides,placed)
        const dst=device.createBuffer({size:placed.size+world.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
        async function checkArms(tick){
          place(0)
          const cmd=device.createCommandEncoder()
          cmd.copyBufferToBuffer(placed,0,dst,0,placed.size)
          cmd.copyBufferToBuffer(world,0,dst,placed.size,world.size)
          device.queue.submit([cmd.finish()])
          await dst.mapAsync(GPUMapMode.READ)
          const data=new Float32Array(dst.getMappedRange()), M=data.subarray(placed.size/4)
          recordShoulders(tick,M)
          for(const [side,{rest,bones,shares}] of sides.entries()){
            const delta=[]
            for(const i of ids){
              const p=[0,0,0]
              for(let k=0;k<4;k++)for(let r=0;r<3;r++){
                const o=12*bones[4*i+k]+4*r
                p[r]+=(shares[4*i+k]/255)*(M[o]*rest[3*i]+M[o+1]*rest[3*i+1]+M[o+2]*rest[3*i+2]+M[o+3])
              }
              delta.push(Math.hypot(...p.map((x,k)=>x-data[4*(side*count+i)+k])))
            }
            delta.sort((x,y)=>x-y)
            const peak=delta.at(-1),p95=delta[Math.floor(delta.length*.95)]
            say((side?'left':'right')+' · '+ids.size+' arm corners',peak<.03 && p95<.02,'95th '+mm(p95)+', peak '+mm(peak))
          }
          dst.unmap()
        }
        // Test-only readback of one completed substep. Compare the same
        // four material points across the solve, including moving anchors.
        async function audit(tick){
          const {tet,vol,hold,node,T}=tables
          const {X,LAST,BASE,WENT,SUPPORT:support,SHOW,met}=await volume.solver.read('X','LAST','BASE','WENT','SUPPORT','SHOW')
          checkSupports(tables,WENT,support)
          const arms=[1,2].map(side=>{
            let raw=0,folds=0
            for(let t=0;t<T;t++){
              if(!tet.subarray(4*t,4*t+4).every(i=>tables.limb[i]%8===side))continue
              raw+=cellRatio(tables,BASE,t)<=0
              folds+=cellRatio(tables,support,t)<=0
            }
            return raw+' → '+folds
          })
          console.log((box?'Box':'Star')+' tick '+tick+' support folds R/L '+arms.join(' / '))
          const minima=[]
          for(const positions of [X,SHOW]){
            let bad=0,low=Infinity,cell=-1,deficit=0
            for(let t=0;t<T;t++){
              const J=cellRatio(tables,positions,t)
              if(J<low){low=J;cell=t}
              if(J<.5){bad++;deficit+=(.5-J)*vol[t]}
            }
            minima.push({cell,low,bad,deficit})
          }
          for(const cell of new Set(minima.map(m=>m.cell))){
            const corners=Array.from(tet.subarray(4*cell,4*cell+4))
            const stages=[LAST,BASE,X,SHOW].map(p=>cellRatio(tables,p,cell).toFixed(3))
            const centre=[0,1,2].map(r=>Math.round(250*corners.reduce((a,i)=>a+node[3*i+r],0)))
            const groupId=file.a.group[cell]
            const group=groupId===255?'passive':file.volume.groups[groupId>>1]+(groupId&1?' L':' R')
            console.log((box?'Box':'Star')+' tick '+tick+' cell '+cell+' '+group+' at '+centre+' mm, hold '+corners.map(i=>Math.round(hold[i]))+' N/m, J previous/binding/bulk/final '+stages.join('/')+', below half '+minima.map(m=>m.bad).join('/')+', deficit mL '+minima.map(m=>(m.deficit*1e6).toFixed(3)).join('/')+', refused '+met[0].refused)
          }
        }
        if(replay){
          // The recorded transforms, recruitment and incoming waves replace
          // upstream producers only. Every bulk step still runs on the GPU.
          const {advanceTissueBulk}=await import(entry)
          const {solver,lattice}=volume
          const restore=(buffers,inputs)=>{
            if(inputs.length!==buffers.length)throw Error('Missing replay inputs')
            for(const [i,b] of buffers.entries()){
              const bytes=Uint8Array.from(atob(inputs[i]),c=>c.charCodeAt(0))
              if(bytes.byteLength!==b.size)throw Error('Tissue replay buffer size changed')
              device.queue.writeBuffer(b,0,bytes)
            }
          }
          restore([solver.state,solver.bones],replay.initial)
          // Prime the finite differences from the preceding accepted
          // frame, so the first replayed step has a real velocity too.
          const copy=(src,offset,dst)=>{
            const cmd=device.createCommandEncoder()
            cmd.copyBufferToBuffer(src,offset,dst,0,dst.size)
            device.queue.submit([cmd.finish()])
          }
          copy(solver.bones,0,world)
          gpu.step(0,null,{size,first:true,volume:{update(){
            copy(solver.state,solver.shift.offset,gpu.field)
          }}})
          // Independent reference. Sum each oriented triangle once into
          // all three vertices, then rotate the initial unit normals with
          // the returned GPU quaternions and compare the end directions.
          async function checkRotation(tick,show,shift){
            const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
            const normals=solved=>{
              const sums=Array.from({length:N},()=>[0,0,0])
              const edge=(i,j)=>[0,1,2].map(k=>show[4*j+k]-show[4*i+k]-
                (solved?0:shift[4*j+k]-shift[4*i+k]))
              const faces=file.a.skin
              for(let i=0;i<faces.length;i+=3){
                const a=faces[i],b=faces[i+1],c=faces[i+2],n=cross(edge(a,b),edge(a,c))
                for(const j of [a,b,c])for(let k=0;k<3;k++)sums[j][k]+=n[k]
              }
              return sums.map(n=>n.map(x=>x/Math.hypot(...n)))
            }
            const start=normals(false), end=normals(true), tilt=await gpu.read(true)
            let checked=0,worst=0,turned=0
            skin.forEach((id,j)=>{
              const a=start[id],b=end[id],q=tilt.subarray(4*j,4*j+3)
              const l=Math.hypot(...q), w=Math.sqrt(1-l*l)
              if(!(l<=1))throw Error('Invalid skin rotation')
              const cosine=a.reduce((s,x,k)=>s+x*b[k],0)
              if(!(cosine>.25))return // unreliable folds taper toward identity
              const v=cross(q,cross(q,a).map((x,k)=>x+w*a[k]))
              worst=Math.max(worst,Math.hypot(...a.map((x,k)=>x+2*v[k]-b[k])))
              if(l>.00873)turned++ // over one degree
              checked++
            })
            say('Surface normals tick '+tick,checked>.95*skin.length && worst<.001 && turned>0,
              checked+' reliable samples, '+turned+' turned over 1 degree, max direction error '+worst.toExponential(2))
          }
          const reference=[]
          let last=replay.start, prior=(await solver.read('SHOW')).SHOW
          let previousBody=(await gpu.readMotion()).body
          for(const {tick,dt,inputs} of replay.frames){
            if(!Number.isInteger(tick) || tick<=last || tick-last>8 || !(dt>0 && dt<=.1))throw Error('Invalid replay timing')
            const [pose,work,waves]=inputs
            restore([world,active],[pose,work])
            // Replace the predicted waves at the same barrier as capture.
            // The real motion shader runs after the bulk solve and must
            // agree with the accepted positions, including attached nodes.
            gpu.step(dt,null,{size,volume:{update(){
              restore([gpu.field],[waves])
              lattice.pose(null,true,true)
              advanceTissueBulk(solver,dt,active,gpu.field)
              lattice.follow()
            }}})
            last=tick
            const {TELL,SHOW,BASE,X,met,WENT}=await solver.read('TELL','SHOW','BASE','X','WENT')
            if(replay.isolate)reference.push({SHOW,BASE,X})
            await torso('Box tick '+tick,SHOW,BASE,X)
            const motion=await gpu.readMotion()
            let pos=0,velocity=0,relative=0,peak=0
            for(let i=0;i<4*N;i++)if(i%4!==3){
              pos=Math.max(pos,Math.abs(SHOW[i]-motion.world[i]))
              const v=(SHOW[i]-prior[i])/dt
              const u=(motion.body[i]-previousBody[i])/dt
              velocity=Math.max(velocity,Math.abs(v-motion.worldVelocity[i]))
              relative=Math.max(relative,Math.abs(u-motion.bodyVelocity[i]))
              if(tables.hold[i>>2]>0)peak=Math.max(peak,Math.abs(v))
            }
            await checkRotation(tick,SHOW,TELL)
            prior=SHOW
            previousBody=motion.body
            say('Motion tick '+tick,motion.count===N && pos<1e-6 && velocity<.001 && relative<.001 && peak>0,
              N+' nodes, peak attached component '+peak.toFixed(3)+' m/s, errors '+pos.toExponential(1)+' m / '+
              velocity.toExponential(1)+' world / '+relative.toExponential(1)+' body m/s')
            let anchor=0,arm=0
            for(let i=0;i<N;i++){
              const d=Math.hypot(...TELL.subarray(4*i,4*i+3))
              if(tables.hold[i]>=40000)anchor=Math.max(anchor,distance(SHOW,WENT,i))
              if([1,2].includes(tables.limb[i]%8))arm=Math.max(arm,d)
            }
            const m=await solver.check()
            say('Box tick '+tick,!m.turned && m.least>=.299 && m.volume>.95 && m.volume<1.05 &&
              arm<.035 && anchor<.002 && !met[0].refused,
              'min J '+m.least.toFixed(5)+', arm '+mm(arm)+', bone '+mm(anchor)+', refused '+met[0].refused)
            await checkArms(tick)
            if(compression)await audit(tick)
          }
          const result=await showDigest()
          const interval=replay.start+'–'+last+' · '+replay.frames.length+' frame(s), '+N+' nodes'
          if(replay.stress)say('Redistributed effort changes the surface',last===replay.end && result!==replay.expected,interval)
          else say('Exact final tissue positions',last===replay.end && result===replay.expected,interval+' · '+result)
          if(replay.isolate){
            // Freeze incoming waves and bone trajectories. Measure only the
            // additional active stress in the bulk solver over this interval.
            // Equalise the signals within each side as a second
            // control. An unmodified pass checks exact state restoration.
            const {tet,grad,vol,stuff}=tables
            const arms=replay.armsOnly
            const armGroup=2*file.volume.groups.indexOf('forearm')
            const armStart=tables.muscles+trunkChannels.length
            const samples=arms?[0,1].map(side=>({
              group:armGroup+side,region:side?'left forearm':'right forearm',
              ids:skin.filter(i=>tables.limb[i]%8===side+1 &&
                tables.node[3*i+1]<=linkRest[side?9:3][1] && tables.node[3*i+1]>=linkRest[54+side][1]),
            })):regions
            function stretch(x,group){
              // Volume-weighted length of the deformed unit fibre F f.
              let total=0,sum=0
              for(let t=0;t<tables.T;t++){
                if((arms?file.a.group[t]!==group:(file.a.group[t]>>1)!==group/2) || !stuff[9*t+3])continue
                const v=vol[t]*file.a.made[2*t+1]/255
                const a=4*tet[4*t],first=volume.families?.start[t]
                const data=volume.families?.data
                for(let h=0;h<(first?data[first]:1);h++){
                  const row=first+1+5*h
                  const dir=first?data:stuff, offset=first?row+2:9*t+6
                  const f=[0,0,0]
                  for(let k=1;k<4;k++){
                    const b=4*tet[4*t+k]
                    let w=0
                    for(let c=0;c<3;c++)w+=grad[12*t+3*k+c]*dir[offset+c]
                    for(let c=0;c<3;c++)f[c]+=w*(x[b+c]-x[a+c])
                  }
                  const share=first?data[row+1]:1
                  total+=v*share
                  sum+=v*share*Math.hypot(...f)
                }
              }
              return sum/total
            }
            for(const control of (linkRest?['mute','equal','repeat']:['mute','repeat'])){
              restore([solver.state,solver.bones],replay.initial)
              for(const [j,{tick,dt,inputs}] of replay.frames.entries()){
                restore([world,active,gpu.field],inputs)
                if(arms && control!=='repeat'){
                  const work=new Float32Array(Uint8Array.from(atob(inputs[1]),c=>c.charCodeAt(0)).buffer)
                  if(work.length!==armStart+24)throw Error('Unexpected forearm material')
                  for(let s=0;s<2;s++){
                    const value=control==='mute'?0:work[armGroup+s]
                    work[armGroup+s]=value
                    work.fill(value,armStart+12*s,armStart+12*(s+1))
                  }
                  device.queue.writeBuffer(active,0,work)
                }else if(control==='mute'){
                  for(const {group} of regions)device.queue.writeBuffer(active,4*group,new Float32Array(2))
                  if(linkRest)device.queue.writeBuffer(active,4*tables.muscles,new Float32Array(trunkChannels.length))
                }else if(control==='equal'){
                  const work=new Float32Array(Uint8Array.from(atob(inputs[1]),c=>c.charCodeAt(0)).buffer)
                  let lane=tables.muscles
                  for(const {group} of regions)for(let side=0;side<2;side++){
                    const mean=work[group+side]
                    const paths=work.subarray(lane,lane+3)
                    if(!paths.every(v=>v>=0 && v<=1) || Math.abs(mean-paths.reduce((a,b)=>a+b,0)/3)>1e-6)
                      throw Error('Path / region mismatch at tick '+tick)
                    paths.fill(mean)
                    lane+=3
                  }
                  device.queue.writeBuffer(active,0,work)
                }
                lattice.pose(null,true,true)
                advanceTissueBulk(solver,dt,active,gpu.field)
                lattice.follow()
                const {SHOW,BASE,X,met}=await solver.read('SHOW','BASE','X'),ref=reference[j]
                const matched=BASE.every((x,k)=>x===ref.BASE[k]) && !met[0].refused
                if(control==='repeat'){
                  say('Matched control '+tick,matched && SHOW.every((x,k)=>x===ref.SHOW[k]) &&
                    X.every((x,k)=>x===ref.X[k]),'repeat bulk and surface positions')
                  continue
                }
                for(const {region,group,ids} of samples){
                  let sum=0,peak=0
                  for(const i of ids){
                    let d=0
                    for(let c=0;c<3;c++)d+=(SHOW[4*i+c]-ref.SHOW[4*i+c])**2
                    sum+=d
                    peak=Math.max(peak,d)
                  }
                  const shortening=100*(1-stretch(ref.X,group)/stretch(X,group))
                  say((control==='mute'?(arms?'Muted ':'Trunk '):'Equalised ')+tick+' '+region,matched && sum>0 && Number.isFinite(shortening),
                    'surface RMS '+mm(Math.sqrt(sum/ids.length))+', peak '+mm(Math.sqrt(peak))+
                    ', relative shortening '+shortening.toFixed(3)+'%')
                }
              }
            }
          }
          placed.destroy();dst.destroy();volume.close();gpu.destroy();active.destroy();world.destroy();unit.destroy()
          return {rows,errors}
        }
        async function showDigest(){
          const {SHOW}=await volume.solver.read('SHOW')
          const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',SHOW))
          return btoa(String.fromCharCode(...bytes))
        }
        // Live body, including torso sway. Isolate the cervical chain
        // by leaving expression landmarks and mandible in their rest frame.
        let scalp
        if(checkHead){
          const {headVolume,boundary,determinants}=await import(entry)
          const head=await readHeadSdf(await get('/public/characters/ana-head-volume.bin'))
          const face=await readHeadSdf(await get('/public/characters/ana-head-skin.bin'))
          const {nodes,neck}=boundary({volume:file,skin:skinOf(file)},null,head)
          const positions=buffer(face.a.base.byteLength)
          const uniform=device.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
          device.queue.writeBuffer(positions,0,face.a.base)
          device.queue.writeBuffer(uniform,0,new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0]))
          const tissue=await headVolume(device,head,nodes,neck,world,gpu.way,{moving:[positions],uniform,jawRow:0})
          const read=device.createBuffer({size:tissue.state.size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
          scalp={
            async check(tick){
              const cmd=device.createCommandEncoder(),pass=cmd.beginComputePass()
              tissue.solve(pass);pass.end()
              cmd.copyBufferToBuffer(tissue.state,0,read,0,read.size)
              device.queue.submit([cmd.finish()])
              await read.mapAsync(GPUMapMode.READ)
              const x=new Float32Array(read.getMappedRange())
              const {min,max,volume,flips,worst}=determinants(head.a,x.filter((_,i)=>i%12>=8 && i%12<11))
              read.unmap()
              say('Head tick '+tick,min>0 && Number.isFinite(max) && Math.abs(volume-1)<.06,
                'min J '+min.toFixed(4)+' at '+worst+', max '+max.toFixed(4)+', volume '+volume.toFixed(5)+', flipped '+flips)
            },
            close(){tissue.close();read.destroy();uniform.destroy();positions.destroy()}
          }
        }
        if(fall){
          // Sample the same organ lattice as the renderer. Compare the
          // thoracic corners to independent rib-frame positions including
          // a changing breath throughout impact. No renderer readback in play.
          const {organData,organWays,organBend}=await import(entry)
          const organs=organData(await readHeadSdf(await get('/public/characters/ana-organs.bin')))
          const {a:viscera,cavity}=organs
          const ribs=boneIndex('chest')
          const thorax=new Set()
          for(const g of organs.muscles.groups)if(['lungs','heart','diaphragm'].includes(g.name)){
            for(const i of viscera.cell.subarray(8*g.first,8*(g.first+g.count)))thorax.add(i)
          }
          const bones=Uint8Array.from(viscera.share,(_,i)=>viscera.bone[8*(i>>2)+(i&3)])
          const breath=breathField((await readHeadSdf(await get('/public/characters/ana-body-bones.bin'))).rest)
          const air={bones,ways:organWays(breath,organs.muscles,viscera),bend:organBend(breath,organs.muscles,viscera)}
          const out=buffer(16*cavity.length)
          const project=volume.lattice.bind([{rest:viscera.corner,bones,shares:viscera.share,cavity,air}],out)
          const read=device.createBuffer({size:out.size+world.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
          async function checkThorax(amount){
            project(amount)
            const cmd=device.createCommandEncoder()
            cmd.copyBufferToBuffer(out,0,read,0,out.size)
            cmd.copyBufferToBuffer(world,0,read,out.size,world.size)
            device.queue.submit([cmd.finish()])
            await read.mapAsync(GPUMapMode.READ)
            const data=new Float32Array(read.getMappedRange()), M=data.subarray(out.size/4)
            let max=0
            for(const i of thorax)for(let r=0;r<3;r++){
              const offset=12*ribs+4*r
              let p=M[offset+3]
              for(let k=0;k<3;k++){
                const j=3*i+k
                p+=M[offset+k]*(viscera.corner[j]+amount*(air.ways[j]+amount*air.bend[j]))
              }
              max=Math.max(max,Math.abs(data[4*i+r]-p))
            }
            read.unmap()
            return max
          }
          const cadence=fall==='back'?[12]:[4,8,6,10]
          const {tet,node,hold}=tables
          let tick=0,frame=0,landed=false
          const length=(a,i,j,stride)=>Math.hypot(a[stride*i]-a[stride*j],a[stride*i+1]-a[stride*j+1],a[stride*i+2]-a[stride*j+2])
          while(tick<600){
            const count=cadence[frame++%cadence.length]
            await actor.advance(count/240)
            tick+=count
            if(!actor.gpu || actor.physicsTick!==tick)throw Error('Fall failed at '+tick)
            landed ||= actor.fallen
            palette.update(null,actor.rest,null,0,primary)
            drive.update()
            gpu.step(actor.takeSeconds(),null,{first:frame===1,size,volume})
            const {SHOW,TELL,WENT,BASE}=await volume.solver.read('SHOW','TELL','WENT','BASE')
            const m=await volume.check()
            const surface=await gpu.read()
            let pin=0,slide=0,peak=0,edge=0,error=0,relative=0
            for(let i=0;i<N;i++){
              const d=Math.hypot(TELL[i*4],TELL[i*4+1],TELL[i*4+2])
              peak=Math.max(peak,d)
              relative=Math.max(relative,distance(SHOW,WENT,i))
              if(hold[i]>=40000){
                pin=Math.max(pin,distance(SHOW,WENT,i))
                slide=Math.max(slide,distance(BASE,WENT,i))
              }
            }
            for(let i=0;i<skin.length;i++)for(let k=0;k<3;k++){
              error=Math.max(error,Math.abs(surface[4*i+k]-size*TELL[4*skin[i]+k]))
            }
            for(let t=0;t<tet.length;t+=4)for(let a=t;a<t+3;a++)for(let b=a+1;b<t+4;b++){
              const i=tet[a],j=tet[b]
              edge=Math.max(edge,length(SHOW,i,j,4)/length(node,i,j,3))
            }
            const chestError=await checkThorax(.5-.5*Math.cos(2*Math.PI*tick/960))
            const label='Fall '+fall+' tick '+tick
            const msg='rib error '+mm(chestError)+' anchor '+mm(pin)+' slide '+mm(slide)+' strain '+mm(relative)+' peak '+mm(peak)+' longest ratio '+edge.toFixed(2)+' min J '+m.least.toFixed(3)+' flips '+m.turned+' volume '+m.volume.toFixed(3)+' refused '+m.refused
            console.log(label+' '+msg)
            say(label,thorax.size>0 && chestError<1e-6 && error<1e-6 && pin<.005 && slide<.07 && relative<.08 && peak<.08 && edge<3 && m.turned===0 && m.least>0 && Math.abs(m.volume-1)<.1,msg)
          }
          out.destroy();read.destroy()
          if(fall!=='balance')say('Reached ground',landed,'fall '+fall)
          placed.destroy();dst.destroy();volume.close();gpu.destroy();drive.close();primary.destroy();palette.destroy();body.destroy();actor.close()
          return {rows,errors}
        }
        // Stop on the exact observed frames, including the partial batch
        // at 9428. Never seek the motor or reset the volume between samples.
        const ticks=box?[8,32,72,120,248,488,728,968,1208,1448,1688,1928,1964,1972,1980,2168,2408,2564,2572,2580]:[72,88,120,168,248,328,408,488]
        if(!extended && !box){
          // First return at 30 Hz. On the second return split the batch
          // like ticks 10772–10808, two half frames bracketing four full ones.
          ticks.push(568,608,648,680,696,712,720,728,736,968,1208,1408,1412,1448)
        }
        if(extended && !box){
          for(let t=728;t<12332;t+=240)ticks.push(t)
          ticks.push(736,9428,10772,12332)
          ticks.sort((a,b)=>a-b)
        }
        // Test harness only. Snapshot bulk state at the start of a short
        // interval and the real GPU inputs before each bulk update. The field
        // here still contains the incoming waves, before lattice.follow().
        const {solver}=volume
        const snapshot=async buffers=>{
          const cmd=device.createCommandEncoder()
          const copies=buffers.map(b=>{
            const dst=device.createBuffer({size:b.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
            cmd.copyBufferToBuffer(b,0,dst,0,b.size)
            return dst
          })
          device.queue.submit([cmd.finish()])
          return Promise.all(copies.map(async b=>{
            await b.mapAsync(GPUMapMode.READ)
            const bytes=new Uint8Array(b.getMappedRange())
            let text=''
            for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384))
            b.destroy()
            return btoa(text)
          }))
        }
        let tick=0, capture=null, pending
        const recorder={
          update(dt,first){
            pending=snapshot([world,active,gpu.field])
            volume.update(dt,first)
          }
        }
        for(const target of ticks){
          if(guardOnly && target>120)break
          while(tick<target){
            const count=Math.min(8,target-tick)
            await actor.advance(count/240)
            if(!actor.gpu || (!box && actor.fallen) || actor.physicsTick!==tick+count)throw Error('Failed at tick '+actor.physicsTick)
            palette.update(null,actor.rest,null,0,primary)
            drive.update()
            const interval=windows.find(([start])=>start===tick)
            if(interval)capture={linkRest,forearms:true,start:tick,end:interval[1],initial:await snapshot([solver.state,solver.bones]),frames:[]}
            const dt=actor.takeSeconds()
            gpu.step(dt,null,{first:tick===0,size,volume:capture?recorder:volume})
            tick+=count
            if(capture){
              capture.frames.push({dt,tick,inputs:await pending})
              if(tick===capture.end){
                capture.result=await showDigest()
                await window.saveWindow(capture)
                capture=null
              }
            }
          }
          await sample((box?'Box':'Star')+' tick '+tick)
          await checkArms(tick)
          if(compression)await audit(tick)
          console.log(rows.at(-3).name+' · '+rows.slice(-3).map(row=>row.text).join(' · '))
          await scalp?.check(tick)
          if(guardOnly && rows.some(r=>!r.ok))break
        }
        scalp?.close()
        placed.destroy();dst.destroy();volume.close();gpu.destroy();drive.close();primary.destroy();palette.destroy();body.destroy();actor.close()
        return {rows,errors,shoulders}
      }
      advance(rest,true)
      for(let i=0;i<8;i++)advance(rest)
      const settled=await sample('settled')
      device.queue.writeBuffer(active,0,new Float32Array(tables.muscles).fill(.25))
      gpu.setSurfaceScale(.97)
      for(let i=1;i<=30;i++){
        advance(pose(star,ease(i/30)))
        if(i===15){
          const moving=await sample('raising both arms')
          say('mass in motion',moving.speed>.1,moving.speed.toFixed(2)+' m/s')
        }
      }
      for(let i=0;i<15;i++)advance(pose(star))
      await sample('after 0.25 s')
      for(let i=0;i<30;i++)advance(pose(star))
      const held=await sample('holding')
      volume.update(0,false)
      const paused=await sample('paused')
      say('paused field is unchanged',held.way.every((x,i)=>x===paused.way[i]),volume.stats.frames+' frames')
      // Reverse rapidly after the hold. Check both the armpit and the
      // arm near the trunk, where nearest points can belong to the torso.
      for(let cycle=0;cycle<3;cycle++){
        for(let i=1;i<=10;i++){
          advance(pose(star,ease(1-i/10)))
          if(!cycle && i<10)await sample('down '+i)
        }
        await sample('lowered '+cycle)
        for(let i=1;i<=10;i++){
          advance(pose(star,ease(i/10)))
          if(!cycle && i<10)await sample('up '+i)
        }
        await sample('raised '+cycle)
      }
      advance(rest,true)
      const reset=await gpu.readMotion()
      say('restart clears tissue and momentum',!volume.stats && reset.worldVelocity.every(x=>x===0),'initial speed '+settled.speed.toFixed(3)+' m/s')
      volume.close(); gpu.destroy(); unit.destroy(); world.destroy(); active.destroy()
      return {rows,errors}
    }
    if(onlyStart){
      const candidate=await createTissueGpu(device,tables,values)
      const baseline=await createTissueGpu(device,tables,values)
      const U=GPUBufferUsage,bytes=48*COUNT
      const unit=device.createBuffer({size:bytes,usage:U.COPY_DST|U.COPY_SRC})
      const history=device.createBuffer({size:bytes,usage:U.COPY_DST|U.MAP_READ})
      const chain=tissueChain(file,COUNT,setup.index,joints.rest ?? joints)
      const start=await candidate.starting(unit,chain)
      // In this check only, read back the generated matrices for a
      // conventional one-submission-per-step replay. Test the trajectories
      // independently of the nonlinear tissue contacts.
      const frames=device.createBuffer({size:8*bytes,usage:U.COPY_DST|U.MAP_READ})
      const probe=await createTissueStart(device,unit,chain,COUNT,(cmd,poses,count)=>{
        cmd.copyBufferToBuffer(poses,0,frames,0,count*bytes)
      })
      const limbs=[1,2,8,10,11,12,13,14,15,boneIndex('ulna'),boneIndex('ulna',1)]
      const rest=joints.rest ?? joints
      function jointError(m,expected){
        let peak=0
        for(const b of limbs){
          const p=rest[b===boneIndex('ulna')?3:b===boneIndex('ulna',1)?9:b]
          const d=[0,1,2].map(r=>{
            const o=12*b+4*r
            const at=M=>M[o]*p[0]+M[o+1]*p[1]+M[o+2]*p[2]+M[o+3]
            return at(m)-at(expected)
          })
          peak=Math.max(peak,Math.hypot(...d))
        }
        return peak
      }
      const upload=M=>device.queue.writeBuffer(unit,0,M)
      const historyError=async M=>{
        const cmd=device.createCommandEncoder()
        cmd.copyBufferToBuffer(candidate.bones,bytes,history,0,bytes)
        device.queue.submit([cmd.finish()])
        await history.mapAsync(GPUMapMode.READ)
        const actual=new Float32Array(history.getMappedRange())
        const peak=Math.max(...M.map((v,i)=>Math.abs(actual[i]-v)))
        history.unmap()
        return peak
      }
      const compare=async name=>{
        const a=await candidate.read('SHOW','BASE','V'),b=await baseline.read('SHOW','BASE','V')
        const [rms,peak]=far(three(a.SHOW),three(b.SHOW))
        const [,drift]=far(three(a.BASE),three(b.BASE))
        const result=await candidate.check()
        const finite=a.V.every(Number.isFinite) && result.off<.02 && result.refused===0 &&
          result.volume>.95 && result.volume<1.05
        say(name,finite && !result.turned && rms<.0001 && peak<.001 && drift<.00005,
          'rms '+mm(rms)+', max '+mm(peak)+', base '+mm(drift)+', inverted '+result.turned+', attachment '+mm(result.off)+', min cell '+result.least.toFixed(6)+', volume '+result.volume.toFixed(4)+', refused '+result.refused)
        return a
      }
      for(const [i,name] of ['deep knee bend','arm to the side, 150'].entries()){
        const M=beside(pose({...POSES[name],pelvis:[8,37,-5]}),i?-1.2:.9)
        // Interrupt a partially settled volume, then restart in a different
        // pose. Held frames and subsequent changes must not retarget it.
        upload(pose({}))
        start.reset()
        start.advance()
        upload(M)
        start.reset()
        baseline.reset()
        probe.reset()
        let drift=0
        let solved=0,passes=0
        for(;solved<60;){
          const last=start.advance()
          passes++
          probe.advance()
          await frames.mapAsync(GPUMapMode.READ)
          const batch=new Float32Array(frames.getMappedRange())
          for(let k=0;k<8 && solved<60;k++,solved++){
            const m=batch.subarray(k*12*COUNT,(k+1)*12*COUNT)
            drift=Math.max(drift,jointError(m,pose(POSES[name],(solved+1)/60)))
            baseline.step(1/60,m,4)
          }
          frames.unmap()
          if(last!==(solved===60))throw Error('Wrong settlement length')
          if(passes===1){
            await compare(name+' after 8 steps')
            upload(beside(pose({}),5))
          }
        }
        say(name+' joint arc',drift<.00005,'peak '+mm(drift))
        baseline.turn(M)
        const a=await compare(name+' at handoff')
        const e=await historyError(M)
        say(name+' frozen pelvis and history',passes===8 && e<2e-5 && a.V.every(v=>v===0),
          passes+' submissions, history error '+e)
        if(!start.advance())throw Error('Completed start ran again')
        // A moving first live step must see the world-space prior pose.
        const next=beside(M,.003)
        candidate.step(1/60,next);baseline.step(1/60,next)
        await compare(name+' on first live step')
      }
      frames.destroy();probe.destroy();start.destroy();candidate.destroy();baseline.destroy();history.destroy();unit.destroy()
      await device.queue.onSubmittedWorkDone()
      return {rows,errors}
    }
    const both = await createTissueGpu(device, tables, values, { people: 2 }), gpu = both, free = await createTissueGpu(device, tables, { ...values, press: 0 }, { people: 2 }), work = new Float32Array(tables.muscles).fill(0.3); gpu.work.set(work); free.work.set(work)
    async function muscleSides(){
      const {a,muscles,own}=ownCorners(await readHeadSdf(await get('/public/characters/ana-body-muscles.bin')))
      const info=(await readHeadSdf(await get('/public/characters/ana-body-bones.bin'))).rest
      const field=breathField(info)
      const [lean,low,high]=muscles.lean??[0,0,1], count=a.corner.length/3
      const sides=[1,-1].map(sign=>{
        const rest=a.corner.slice(),bones=new Uint8Array(4*count)
        for(let i=0;i<count;i++){
          rest[3*i+2]=sign*rest[3*i+2]+lean*Math.min(1,Math.max(0,(rest[3*i+1]-low)/(high-low)))
          for(let k=0;k<4;k++)bones[4*i+k]=a.bone[8*i+(sign<0?4:0)+k]
        }
        const back=broadBack({own,cell:a.cell,rest,bones,shares:a.share,side:sign})
        return {rest,bones,shares:a.share,back,air:wallWays(field,rest,bones,a.share)}
      })
      return {sides,count,a,muscles,info}
    }
    async function checkLattice(solver,M) {
      const {sides,count,a,muscles,info}=await muscleSides()
      const ref=tissueCarrier(file)
      const ties=sides.map(({rest,bones,shares})=>ref.bind(rest,bones,shares))
      const U=GPUBufferUsage,size=2*count*16
      const out=device.createBuffer({size,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
      const read=device.createBuffer({size,usage:U.COPY_DST|U.MAP_READ})
      // Compare every row, including the other actor, history and path work.
      const poseRead=device.createBuffer({size:solver.bones.size,usage:U.COPY_DST|U.MAP_READ})
      const poseRows=async()=>{
        const cmd=device.createCommandEncoder()
        cmd.copyBufferToBuffer(solver.bones,0,poseRead,0,solver.bones.size)
        device.queue.submit([cmd.finish()])
        await poseRead.mapAsync(GPUMapMode.READ)
        const rows=new Float32Array(poseRead.getMappedRange()).slice()
        poseRead.unmap()
        return rows
      }
      const history=await poseRows()
      const {TELL}=await solver.read('TELL')
      for(const actor of [0,1]){
        // Compare the standalone binding and the shared actor palette.
        const figure=actor?device.createBuffer({size:48*NM,usage:U.STORAGE|U.COPY_DST}):null
        const rig=actor?await createLayerPalette(device,figure,info):null
        const lattice=await createTissueLattice(device,file,tables,solver,actor,rig?.world)
        const place=lattice.bind(sides,out)
        const scale=actor ? .93 : 1.06
        const extra={
          right:pose({upper:[-150,0,0]}),
          left:pose({'upper/1':[150,0,0]}),
          twist:pose(POSES['trunk twist']),
          hanging:pose({}),
          paused:pose(POSES['trunk twist']),
        }
        for(const mode of ['cold','active','invalid','restored',...Object.keys(extra)]){
          const P=Float32Array.from(extra[mode]??M,v=>v*scale)
          const ready=mode!=='cold', invalid=mode==='invalid'
          const offset=solver.shift.offset+actor*16*N
          if(invalid)device.queue.writeBuffer(solver.state,offset,new Float32Array([.45]))
          if(mode==='restored')device.queue.writeBuffer(solver.state,offset,TELL.subarray(actor*4*N,actor*4*N+1))
          ref.take(ready&&!invalid?three(TELL,actor):null)
          ref.follow(P)
          const expected=new Float32Array(8*count), amount=mode==='cold'?0:.82
          const shifts=[]
          for(const [side,{rest,bones,shares}] of sides.entries()){
            for(let i=0;i<count;i++){
              const o=4*(i+side*count)
              for(let k=0;k<4;k++){
                const b=12*bones[4*i+k],w=shares[4*i+k]/255
                if(w)for(let j=0;j<3;j++){
                  const h=b+4*j
                  expected[o+j]+=w*(P[h]*rest[i*3]+P[h+1]*rest[i*3+1]+P[h+2]*rest[i*3+2]+P[h+3])
                }
              }
            }
            ref.move(ties[side],expected,side*count)
            const {back,air}=sides[side]
            const before=expected.slice(4*side*count,4*(side+1)*count)
            back.move(P,expected,side*count)
            shifts.push(before.reduce((peak,v,i)=>Math.max(peak,Math.abs(v-expected[4*side*count+i])),0))
            breathe(air,amount,P,air.bones,shares,expected,side*count)
          }
          const advancing=mode!=='paused'
          if(rig){
            const primary=P.subarray(0,12*NM)
            device.queue.writeBuffer(figure,0,primary)
            rig.update(primary,joints.rest??joints)
          }
          lattice.pose(rig?null:P,ready,advancing)
          if(ready && advancing){
            const rows=solver.poseRows(actor)
            history.set(extra[mode]??M,4*rows.first)
            history[4*rows.scale]=scale
          }
          lattice.follow()
          place(amount)
          const cmd=device.createCommandEncoder()
          cmd.copyBufferToBuffer(out,0,read,0,size)
          device.queue.submit([cmd.finish()])
          await read.mapAsync(GPUMapMode.READ)
          const actual=new Float32Array(read.getMappedRange())
          let peak=0
          for(let i=0;i<expected.length;i+=4)for(let j=0;j<3;j++)
            peak=Math.max(peak,Math.abs(actual[i+j]-expected[i+j]))
          read.unmap()
          const rows=await poseRows()
          const mismatch=rows.reduce((d,v,i)=>Math.max(d,Math.abs(v-history[i])),0)
          const arm=mode==='right'?0:mode==='left'?1:-1
          const moved=arm<0 || (shifts[arm]>.001 && shifts[1-arm]<1e-6)
          const settled=mode!=='hanging' || Math.max(...shifts)<1e-6
          say('actor '+actor+' '+mode+' · '+2*count+' muscle corners',
            peak<.000003 && mismatch<.000002 && moved && settled,
            (peak*1e6).toFixed(3)+' µm maximum error, pose '+mismatch.toExponential(1)+', glide '+shifts.map(mm).join(' / '))
        }
        lattice.destroy();rig?.destroy();figure?.destroy()
      }
      out.destroy();read.destroy();poseRead.destroy()
    }
    // Exercise the production path without passing CPU matrices to step().
    // Transform one settled body twice. Its previous pose must follow both
    // transforms, and the other body's history must remain untouched.
    async function checkHistory(){
      const reference=[0,1].map(()=>tissueReference(tables,{...values,press:0}))
      const matrices=[pose({upper:[-2,0,0]}),pose({'upper/1':[3,0,0]})]
      const bindings=[]
      free.work.fill(0)
      for(const actor of [0,1]){
        free.reset(actor)
        reference[actor].reset()
        bindings.push(await createTissueLattice(device,file,tables,free,actor))
      }
      const tick=()=>{
        for(const [i,M] of matrices.entries()){
          reference[i].step(1/60,M,2)
          bindings[i].pose(Float32Array.from(M,v=>v*(i ? .89 : 1.12)),true,true)
        }
        free.step(1/60,null)
      }
      tick()
      for(const R of [
        Float32Array.of(1,0,0,.12, 0,1,0,0, 0,0,1,-.04),
        Float32Array.of(0,0,1,0, 0,1,0,0, -1,0,0,.1),
      ]){
        free.turn(R,1)
        reference[1].turn(R)
        matrices[1]=after(R,matrices[1])
      }
      tick()
      const {SHOW}=await free.read('SHOW')
      for(const [i,ref] of reference.entries()){
        const [mean,peak]=far(three(SHOW,i),ref.show)
        say('actor '+i+' GPU pose history after consecutive turns',mean<.0001 && peak<.001,
          'mean '+mm(mean)+', most '+mm(peak))
        bindings[i].destroy()
      }
    }
    if(onlyLattice){
      await checkHistory()
      await checkLattice(free,pose(POSES['deep knee bend']))
      return {rows,errors}
    }
    // Feed the second body a different, entirely passive path vector.
    // Keep both CPU work arrays active so a stale upload cannot pass this check.
    const signals = device.createBuffer({size:2*work.byteLength,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
    device.queue.writeBuffer(signals,0,work)
    // Two people far from each other move as the reference does.
    // In a fold the nearest face can be another one after rounding, so with contact single nodes differ; without contact all must agree.
    for (const [name, k, press, independent = false] of [
      ['trunk bend', 30, 1], ['deep knee bend', 40, 0], ['deep knee bend', 40, 1],
      ['deep knee bend', 40, 0, true],
    ]) {
      // With contact off, run the different drives in the same local frame
      // to isolate recruitment from single-precision translation error.
      const separation = independent ? 0 : 5
      const gpu = press ? both : free, cpu = tissueReference(tables, press ? values : { ...values, press: 0 }); cpu.reset(); cpu.work.set(work); gpu.reset(0); gpu.reset(1); gpu.turn(Float32Array.from([1, 0, 0, separation, 0, 1, 0, 0, 0, 0, 1, 0]), 1)
      const second = !independent ? cpu : tissueReference(tables, { ...values, press: 0 })
      if (independent) second.reset()
      for (let i = 1; i <= k; i++) {
        const M = pose(POSES[name], ease(i / k))
        cpu.step(1 / 60, M, 2)
        if (independent) second.step(1 / 60, M, 2)
        gpu.step(1 / 60, two(M, beside(M, separation)), 2, independent ? signals : null)
      }
      if (independent) {
        await checkLattice(gpu,pose(POSES[name],1))
        const a = far(second.show, cpu.show)
        say('distinct work produces distinct reference deformation', a[0] > .0002, mm(a[0]))
      }
      const r = await gpu.read('SHOW', 'BASE'), a = far(three(r.SHOW), cpu.show), b = far(three(r.SHOW, 1), second.show, separation), c = await gpu.check(1), d = second.check(); say(name + (independent ? ' with independent activation' : '') + (press ? '' : ' without contact') + ', two people against the reference', a[0] < (press ? 0.001 : 0.0001) && b[0] < (press ? 0.001 : 0.0001) && a[1] < (press ? 0.02 : 0.001) && !c.turned && Math.abs(c.volume - d.volume) < 0.002, `mean ${mm(a[0])} and ${mm(b[0])}, most ${mm(a[1])} and ${mm(b[1])}; volume ${c.volume.toFixed(3)} / ${d.volume.toFixed(3)}, least ${c.least.toFixed(3)} / ${d.least.toFixed(3)}, skin in skin ${c.met.nodes} / ${d.met ?? cpu.met[0]}, refused ${c.refused}`)
    }
    signals.destroy()
    await checkHistory()
    // Side by side, the arms and hips press on each other.
    { gpu.reset(0); gpu.reset(1); gpu.turn(Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0.9]), 1); const M = pose({}), side = (z) => { const o = Float32Array.from(M); for (let i = 0; i < COUNT; i++) o[12 * i + 11] += z; return o }; let z = 0.9; const wide = () => { let lo = 9, hi = -9; for (const i of tables.on) { lo = Math.min(lo, tables.node[3 * i + 2]); hi = Math.max(hi, tables.node[3 * i + 2]) } return hi - lo }, w = wide(); z = w + 0.02
      gpu.reset(1); gpu.turn(Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, z]), 1); for (let i = 0; i < 40; i++) { z = Math.max(w - 0.012, z - 0.0012); gpu.step(1 / 60, two(M, side(z))) } const r = await gpu.read('SHOW', 'BASE', 'PLANE'), hit = [0, 1].map((p) => { let n = 0; for (let i = 0; i < N; i++) if (r.PLANE[4 * (N * p + i)] || r.PLANE[4 * (N * p + i) + 2]) n++; return n }), c = [await gpu.check(0), await gpu.check(1)]
      say('two people pressed together by 12 mm', hit[0] > 0 && hit[1] > 0 && !c[0].turned && !c[1].turned, `skin nodes in contact ${hit.join(' and ')}, deepest ${mm(Math.max(...r.met.map((m) => m.deepest)))}, volume ${c.map((q) => q.volume.toFixed(3)).join(' and ')}`) }
    // A box pressed into the side of the body.
    { const things = createSurroundings(device, 4), solo = await createTissueGpu(device, tables, values, { surroundings: things }), M = pose({}); let hi = -9; for (const i of tables.on) if (tables.node[3 * i + 1] > 0.8 && tables.node[3 * i + 1] < 0.95) hi = Math.max(hi, tables.node[3 * i]); for (let i = 0; i < 30; i++) { things.set([{ kind: 'box', at: [hi + 0.1 - 0.02 * ease(i / 20), 0.87, 0], half: [0.1, 0.1, 0.5] }]); solo.step(1 / 60, M) }
      const r = await solo.read('SHOW', 'WALL'); let deep = 0, n = 0; for (const i of tables.on) if (r.WALL[4 * i] && !tables.hold[i]) { n++; deep = Math.max(deep, r.WALL[4 * i] * -r.SHOW[4 * i] + r.WALL[4 * i + 3]) } const c = await solo.check(); say('a box pressed 20 mm into the body', n > 3 && deep < 0.006 && !c.turned, `${n} skin nodes on it, deepest ${mm(deep)}, volume ${c.volume.toFixed(3)}`); solo.destroy() }
    await device.queue.onSubmittedWorkDone(); const t = performance.now(), M = pose({}); for (let i = 0; i < 10; i++) gpu.step(1 / 60, two(M, beside(M, 5))); await device.queue.onSubmittedWorkDone(); return { rows, ms: (performance.now() - t) / 10, errors, adapter: adapter.info?.description }
  }, [entry,process.argv.includes('--lattice'),process.argv.includes('--start'),(boxing || replay || process.argv.includes('--live-star'))?'live':process.argv.includes('--contact')?'contact':process.argv.includes('--forearms')?'forearms':process.argv.includes('--elbow')?'elbow':process.argv.includes('--fold')?'fold':process.argv.includes('--shared'),process.argv.includes('--extended'),process.argv.includes('--compression'),process.argv.includes('--cell'), process.argv.includes('--scapula'),boxing||!!replay,cranial,guardOnly,captureDir?windows:[],replay,process.argv.includes('--left'),fall,!!weights])
  if (r.shoulders) {
    const { measured, count } = await scapularGap()
    const peaks=[0,0,0,0]
    for (const [tick,trunk,...bones] of r.shoulders) {
      const angles=bones.map((m,i)=>{
        const y=trunk[1]*m[1]+trunk[5]*m[5]+trunk[9]*m[9]
        const z=trunk[1]*m[2]+trunk[5]*m[6]+trunk[9]*m[10]
        return (i<2?1:-1)*Math.atan2(z,y)*180/Math.PI
      })
      for(const j of [1,3])angles[j]-=angles[j-1]
      angles.forEach((v,i)=>peaks[i]=Math.max(peaks[i],v))
      const gaps=[measured(0,trunk,bones[1]),measured(1,trunk,bones[3])]
      r.rows.push({name:'Scapula tick '+tick,ok:gaps.every(v=>v>.0005),
        text:'R/L gap (band limited mm), elevation and upward rotation (deg) '+
          [gaps[0]*1000,angles[0],angles[1],gaps[1]*1000,angles[2],angles[3]].map(v=>v.toFixed(4)).join(',')})
    }
    r.rows.push({name:'Both girdles move',ok:peaks.every(v=>v>5),
      text:count+' points per side, peak degrees '+peaks.map(v=>v.toFixed(2)).join(' / ')})
  }
  for (const { name, ok, text } of r.rows) { bad += !ok; console.log(ok ? 'ok  ' : 'FAIL', name + ':', text) }
  if (r.errors.length) { bad++; console.log('FAIL', r.errors[0].slice(0, 900)) } if(r.ms!=null)console.log('     one step of two people', r.ms.toFixed(0), 'ms in software (' + r.adapter + ')')
  await page.close()
}
try {
  for(const path of paths){
    if(path)console.log('Replay',String(path))
    await check(readReplay(path))
  }
} catch (e) { bad++; console.log('FAIL', e.stack) } finally { await browser.close() }
process.exit(bad ? 1 : 0)
