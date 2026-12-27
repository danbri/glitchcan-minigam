// Does the muscle body in the compute shader (solve-gpu.js) move as the reference in JavaScript (solve.js)?   node scripts/muscle-body-gpu-check.mjs [name of a case ...]
// Software WebGPU: the time says nothing about a phone. The shader has 32 bit numbers, so after a fall or hard contact the two drift apart: limits are per case. Record: docs/character-physics-gpu.md.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { chromium } from 'playwright'
const root = fileURLToPath(new URL('..', import.meta.url)), ID = 'virtual:muscle-body', only = process.argv.slice(2)
const made = await build({ root, configFile: false, publicDir: false, logLevel: 'error', plugins: [{ name: 'parts', resolveId: (id) => (id === ID ? id : null), load: (id) => (id === ID ? ['characters/muscle-body/model', 'characters/muscle-body/solve', 'characters/muscle-body/solve-gpu', 'field-program', 'muscle-footing'].map((p) => `export * from '${root}src/engine/${p}.js'`).join('\n') : null) }], build: { write: false, minify: false, target: 'esnext', modulePreload: false, rollupOptions: { input: ID, preserveEntrySignatures: 'strict', output: { format: 'es' } } } })
const chunks = new Map(made.output.map((o) => ['/' + o.fileName, o])), entry = [...chunks].find(([, o]) => o.isEntry)[0]
const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let bad = 0
try {
  const page = await browser.newPage(); page.setDefaultTimeout(110000); page.on('console', (m) => (m.type() === 'log' ? console.log(m.text()) : m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && (console.log('FAIL', m.text().slice(0, 900)), bad++)))
  await page.route('**/*', (r) => { const n = new URL(r.request().url()).pathname, c = chunks.get(n); return c?.code ? r.fulfill({ contentType: 'text/javascript', body: c.code }) : n === '/' ? r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }) : r.abort() }); await page.goto('https://soft.test/')
  bad += await page.evaluate(async ({ entry, only }) => {
    const { person, createPerson, createRoom, kinematics, createRoomsGpu, compileField, lucidSupports, requestFooting, LINK, PHASE } = await import(entry), device = await (await navigator.gpu.requestAdapter()).requestDevice(); device.onuncapturederror = (e) => console.error(e.error.message)
    const model = person(), one = (x = 0, z = 0) => { const s = createPerson(model); s.x = [s.x[0] + x, s.x[1], s.x[2] + z]; kinematics(s); return s }
    const ball = () => ({ at: [2, 0.5, 0], mass: 0.4, inertia: [0.002, 0.002, 0.002], caps: [[[0, 0, 0], [0, 0, 0], 0.11]] }), box = { kind: 'box', at: [0.55, 1, 0], half: [0.2, 1, 1] }, ground = { kind: 'ground' }
    // name, room, push (N s) of each person, steps, limit (mm)
    const cases = { stand: [() => ({ people: [one()] }), [[0, 0]], [1, 2, 20, 120], 1], push: [() => ({ people: [one()] }), [[11, 0]], [1, 30, 120, 240], 3], step: [() => ({ people: [one()] }), [[-45, 10]], [30, 120, 240], 10], fall: [() => ({ people: [one()] }), [[60, 50]], [30, 120, 240], 30],
      two: [() => ({ people: [one(), one(0.42)] }), [[50, 0], [0, 0]], [30, 120, 240], 30], room: [() => ({ people: [one()], things: [ball()], shapes: [ground, box] }), [[60, 0]], [30, 120, 240], 30] }
    // One compiled Lucid support for the planner, CPU and GPU. The scene chooses
    // once at tick 80. Only the voluntary request fields go into the shader.
    cases.footing = [() => ({ people: [one()], shapes: lucidSupports(compileField({
      fieldVersion: 1, root: { type: 'box', params: { size: [1, 0.1, 1] }, transform: { translate: [-0.52, -0.1, 0] } },
    })) }), [[0, 0]], [80, 110, 145, 175, 205], 5]
    let bad = 0
    for (const [name, [make, push, marks, limit]] of Object.entries(cases)) {
      if (only.length && !only.includes(name)) continue
      try {
        const cpu = createRoom(make()), gpu = await createRoomsGpu(device, make()); let time = 0
        for (let n = 0; n < marks.at(-1); n++) {
          if (name === 'footing' && n === 80) {
            const actor = cpu.people[0]
            const choice = requestFooting(cpu, actor, { leg: 0, strides: [0.22, 0.15], preview: true })
            if (choice?.stride !== 0.15) throw Error('Missed the far edge')
            const step = actor.stepper
            for (const key of ['phase', 'leg', 'led']) gpu.write(0, key, [+step[key]], true)
            gpu.write(0, 't', [step.t])
            gpu.write(0, 'ask', step.ask)
          }
          push.forEach(([x, z], p) => { if (n < 24 && (x || z)) { const e = [x / 24, 0, z / 24]; cpu.people[p].ext = e; gpu.write(p, 'ext', e) } })
          cpu.step(); const cmd = device.createCommandEncoder(); gpu.encode(cmd, 1); device.queue.submit([cmd.finish()])
          if (!marks.includes(n + 1)) continue
          const t = performance.now(); await device.queue.onSubmittedWorkDone(); time += performance.now() - t
          for (let p = 0; p < push.length; p++) {
            const g = await gpu.read(p), s = cpu.people[p]; let far = 0; s.kin.p.forEach((q, b) => q.forEach((v, k) => { far = Math.max(far, Math.abs(v - g.links[12 * b + k])) })); if (g.links.some((v) => !Number.isFinite(v))) far = NaN
            if (name === 'footing') {
              const ankle = g.links.subarray(12 * LINK.foot, 12 * LINK.foot + 3)
              if (n + 1 === 175 && (g.phase !== PHASE.swing || ankle[1] < 0.1)) throw Error('No swing')
              if (n + 1 === 205 && (g.phase !== PHASE.double || ankle[0] < 0.10 || ankle[1] > 0.09))
                throw Error('No touchdown at the selected foothold')
            }
            const ok = far * 1000 < limit && g.lost === 0 && !!s.tumble === !!g.down; bad += !ok
            console.log((ok ? 'ok   ' : 'FAIL ') + `${name} person ${p} step ${n + 1}: ${(1000 * far).toFixed(4)} mm; phase ${s.stepper?.phase} ${g.phase}; down ${!!s.tumble} ${!!g.down}; contacts ${cpu.contacts.length} ${g.contacts}; com ${s.kin.com.map((v) => v.toFixed(3))} | ${[...g.com].map((v) => v.toFixed(3))}`)
            if (!p) g.things.forEach((o, i) => { const d = 1000 * Math.hypot(...o.x.map((v, k) => v - cpu.things[i].x[k])); if (!(d < limit)) bad++; console.log(`     thing ${i}: ${d.toFixed(4)} mm`) })
          }
        }
        gpu.destroy(); console.log(`     ${name}: ${(time / marks.at(-1)).toFixed(1)} ms for one step in software`)
      } catch (e) { bad++; console.log('FAIL ' + name + ' ' + e.stack.slice(0, 900)) }
    }
    return bad
  }, { entry, only })
} catch (e) { bad++; console.log('FAIL', e.stack.slice(0, 900)) } finally { await browser.close() }
process.exit(bad ? 1 : 0)
