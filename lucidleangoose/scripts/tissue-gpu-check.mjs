// The compute shader of the tissue volume (src/engine/characters/tissue-gpu.js) against the same steps in JavaScript (tissue-solve.js), for two people; then contact between them and with a box; and its time.
//   Add --lattice for just history, scaling and bilateral field placement.
//   node scripts/tissue-gpu-check.mjs        Software WebGPU, so the time says nothing about a phone.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, sep } from 'node:path'
import { build } from 'vite'
import { chromium } from 'playwright'
const root = fileURLToPath(new URL('..', import.meta.url)), browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let bad = 0
const parts = ['src/engine/characters/skin-shell', 'src/engine/characters/tissue', 'src/engine/characters/tissue-solve', 'src/engine/characters/tissue-gpu', 'src/engine/characters/tissue-lattice', 'src/engine/characters/tissue-bind', 'src/engine/characters/broad-back', 'src/engine/characters/breathing', 'src/engine/characters/surroundings', 'src/engine/characters/layer-rig', 'src/engine/characters/layer-rig-gpu', 'scripts/layers/body-poses'], ID = 'virtual:tissue-check'
const made = await build({ root, configFile: false, publicDir: false, logLevel: 'error', plugins: [{ name: 'parts', enforce: 'pre', resolveId: (id) => (id === ID ? id : id === 'node:fs' ? '\0fs' : null), load: (id) => (id === '\0fs' ? 'export const readFileSync = null' : id === ID ? parts.map((p) => `export * from '${root}${p}.${p.startsWith('scripts') ? 'mjs' : 'js'}'`).join('\n') : null) }], build: { write: false, minify: false, target: 'esnext', modulePreload: false, assetsInlineLimit: 0, rollupOptions: { input: ID, preserveEntrySignatures: 'strict', output: { format: 'es' } } } })
const chunks = new Map(made.output.map((o) => ['/' + o.fileName, o])), entry = [...chunks].find(([, o]) => o.isEntry)[0]
try {
  const page = await browser.newPage(); page.setDefaultTimeout(100000); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ERR_|Failed to load|powerPreference/.test(m.text()) && (console.log('FAIL', m.text().slice(0, 500)), bad++))
  await page.route('**/*', (r) => { const n = decodeURIComponent(new URL(r.request().url()).pathname), p = resolve(root, n.slice(1)), c = chunks.get(n); return c?.code ? r.fulfill({ contentType: 'text/javascript', body: c.code }) : n === '/' ? r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }) : p.startsWith(resolve(root) + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() }); await page.goto('https://soft.test/')
  const r = await page.evaluate(async ([entry,onlyLattice]) => {
    const { readHeadSdf, tissueSetup, tissueReference, after, createTissueGpu, createTissueLattice, tissueCarrier, ownCorners, broadBack, wallWays, breathField, breathe, createSurroundings, POSES, poser, restOf, COUNT, NM, createLayerPalette } = await import(entry), get = async (f) => (await fetch(f)).arrayBuffer(), joints = await (await fetch('/scripts/layers/ana-poses.json')).json()
    const file = await readHeadSdf(await get('/public/characters/ana-tissue.bin')), fillPose = poser((await readHeadSdf(await get('/public/characters/ana-body-bones.bin'))).rest, joints.rest ?? joints), adapter = await navigator.gpu.requestAdapter(), device = await adapter.requestDevice(), errors = []; device.onuncapturederror = (e) => errors.push(e.error.message)
    // layerRig reuses its output. Capture independent poses for both actors and each arm.
    const pose=(...args)=>fillPose(...args).slice()
    const { tables, values } = tissueSetup(file, COUNT), N = tables.N, rows = [], say = (name, ok, text) => rows.push({ name, ok, text }), mm = (v) => (1000 * v).toFixed(2) + ' mm'
    const two = (a, b) => { const o = new Float32Array(24 * COUNT); o.set(a); o.set(b, 12 * COUNT); return o }, beside = (M, x) => { const o = Float32Array.from(M); for (let i = 0; i < COUNT; i++) o[12 * i + 3] += x; return o }, ease = (u) => { u = Math.min(1, u); return u * u * (3 - 2 * u) }
    const three = (lane, p = 0) => Float32Array.from({ length: 3 * N }, (_, i) => lane[4 * (N * p + Math.floor(i / 3)) + (i % 3)]), far = (a, b, x = 0) => { let m = 0, s = 0; for (let i = 0; i < 3 * N; i += 3) { const d = Math.hypot(a[i] - b[i] - x, a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]); m = Math.max(m, d); s += d * d } return [Math.sqrt(s / N), m] }
    const both = await createTissueGpu(device, tables, values, { people: 2 }), gpu = both, free = await createTissueGpu(device, tables, { ...values, press: 0 }, { people: 2 }), work = new Float32Array(tables.muscles).fill(0.3); gpu.work.set(work); free.work.set(work)
    async function checkLattice(solver,M) {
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
  }, [entry,process.argv.includes('--lattice')])
  for (const { name, ok, text } of r.rows) { bad += !ok; console.log(ok ? 'ok  ' : 'FAIL', name + ':', text) }
  if (r.errors.length) { bad++; console.log('FAIL', r.errors[0].slice(0, 900)) } if(r.ms!=null)console.log('     one step of two people', r.ms.toFixed(0), 'ms in software (' + r.adapter + ')')
} catch (e) { bad++; console.log('FAIL', e.stack) } finally { await browser.close() }
process.exit(bad ? 1 : 0)
