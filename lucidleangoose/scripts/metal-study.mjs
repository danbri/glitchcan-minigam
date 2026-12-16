// Capture two near SDF characters using the field stage and the crowd's own programs.
// CHROMIUM=/usr/bin/chromium node scripts/metal-study.mjs <output directory> [--turntable | --distance [--oblique] [--quest-pipeline] [--raw-light | --pan | --fade [--film] [--check]]]
import { chromium } from 'playwright'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const root = new URL('../', import.meta.url)
const shot = JSON.parse(await readFile(new URL('docs/studies/02-metal/shot.json', root)))
const out = process.argv[2]
const distance = process.argv.includes('--distance')
if (process.argv.includes('--fade') && !distance) throw Error('Use --distance --fade')
if (distance && process.argv.includes('--turntable')) throw Error('Choose one study')
if (distance) shot.sizePx = [256, 320]
if (process.argv.includes('--turntable')) {
  shot.sizePx = [576, 720]
  shot.turntable = { subject: 'pack', fps: 24, frames: 72, yawDeg: -64 }
}
if (!out) throw Error('Give an output directory')
await mkdir(out, { recursive: true })
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const record = {
    revision: git('rev-parse', 'HEAD'),
    changes: git('status', '--porcelain', '--', 'src', 'scripts/metal-study.mjs', 'scripts/pack-distance.mjs', 'scripts/pack-fade.mjs', 'scripts/pack-motion.mjs', 'docs/studies/02-metal/shot.json'),
    browser: browser.version(), shot, frames: [],
  }
  const page = await browser.newPage()
  page.on('console', (msg) => { if (msg.type() === 'error') console.error(msg.text()) })
  page.on('pageerror', (e) => console.error(e))
  await page.route('**/*', async (r) => {
    const p = new URL(r.request().url()).pathname
    if (p === '/') return r.fulfill({
      contentType: 'text/html',
      body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>',
    })
    if (!/^\/(src|node_modules\/three|lucid\/core)\/[a-z0-9_./-]+\.m?js$/i.test(p)) return r.abort()
    const file = new URL((p.startsWith('/lucid/core/') ? '..' : '.') + p, root)
    return r.fulfill({ contentType: 'application/javascript', body: await readFile(file) })
  })
  const questPipeline = process.argv.includes('--quest-pipeline')
  if (questPipeline && !distance) throw Error('Use --distance --quest-pipeline')
  await page.goto('https://studio.test/?offscreen' + (questPipeline ? '&tier=quest&fields=portable' : ''))
  if (distance) {
    const { comparePack } = await import('./pack-distance.mjs')
    await comparePack(page, record, out)
  } else await captureStudy(page, record)
} finally {
  await browser.close()
}

async function captureStudy(page, record) {
  await page.evaluate(async (spec) => {
    const { Scene, PerspectiveCamera, Vector3 } = await import('three')
    const { fieldStage } = await import('/src/engine/field-gpu.js')
    const { fleetObject } = await import('/src/engine/field-fleet.js')
    const { crowdProgram, dressPerson, personSignals } = await import('/src/engine/characters/person-field.js')
    const { poseInto, JOINT_COUNT } = await import('/src/engine/characters/gait.js')
    const { createCharacters, placeIndex } = await import('/src/engine/characters/system.js')
    const [width, height] = spec.sizePx
    const canvas = Object.assign(document.createElement('canvas'), { width, height })
    let error
    const stage = await fieldStage(canvas, (e) => (error = e))
    if (!stage.readback) throw Error('Need WebGPU offscreen readback')
    const camera = new PerspectiveCamera(spec.verticalFovDeg, width / height, 0.02, 20)
    const places = placeIndex([{ id: 'studio', kind: 'home', x: 0, z: 0 }])
    const count = Math.max(...Object.values(spec.subjects).map((s) => s.person)) + 1
    const system = createCharacters({ seed: spec.seed, count, places })
    let uploadBytes = 0
    const write = GPUQueue.prototype.writeBuffer
    GPUQueue.prototype.writeBuffer = function (buffer, offset, data, start = 0, size) {
      const stride = data.BYTES_PER_ELEMENT ?? 1
      uploadBytes += size == null ? data.byteLength - start * stride : size * stride
      return write.apply(this, arguments)
    }
    const subjects = {}
    for (const [name, model] of Object.entries(spec.subjects)) {
      if (!/^[a-z0-9_-]+$/i.test(name)) throw Error('Invalid subject name')
      const p = dressPerson(system.people[model.person], 'titan')
      if (p.dress.outfit !== model.kind) throw Error('Unexpected outfit on ' + name)
      if (model.coatRGB) p.palette.coat = model.coatRGB
      const bones = new Float32Array(JOINT_COUNT * 3)
      const pose = { t: spec.time, phase: spec.phase, walk: 0, speed: 0 }
      poseInto(bones, p.body, pose)
      const params = personSignals({}, bones, p.body, { ...pose, seed: p.k, ground: 0, look: p.dress, palette: p.palette })
      const { program, slots } = crowdProgram('near', 1)
      for (const [key, value] of Object.entries(params)) program.signals['p0_' + key] = value
      program.visibleGroups = slots[0].groups.filter((g) => !g.feature || g.feature & p.dress.features).map((g) => g.group)
      program.update()
      const actor = fleetObject(program, 1)
      actor.fieldFleet.count = 1
      actor.fieldFleet.lights[0] = spec.light.lamp
      const scene = new Scene()
      scene.add(actor)
      subjects[name] = { actor, scene, model, p, pose, bones, program }
    }
    window.capture = async ({ name, angle, frame }) => {
      const { scene, actor, model, p, pose, bones, program } = subjects[name]
      if (frame != null) {
        // Rotate the skeleton and recompute the field transforms. The camera, lights and pose clock stay fixed.
        const { frames, yawDeg } = spec.turntable
        const heading = yawDeg * Math.PI / 180 * (1 - Math.cos(2 * Math.PI * frame / frames)) / 2
        const rotated = bones.slice()
        const sh = Math.sin(heading), ch = Math.cos(heading)
        for (let j = 0; j < bones.length; j += 3) {
          rotated[j] = ch * bones[j] + sh * bones[j + 2]
          rotated[j + 2] = ch * bones[j + 2] - sh * bones[j]
        }
        const params = personSignals({}, rotated, p.body, { ...pose, seed: p.k, ground: 0, look: p.dress, palette: p.palette, heading })
        for (const [key, value] of Object.entries(params)) program.signals['p0_' + key] = value
        program.update()
      }
      camera.position.fromArray(angle === 'turn' ? model.turnM : model.eyeM)
      camera.lookAt(...model.targetM)
      const sun = new Vector3().fromArray(angle === 'rake' ? model.rake : model.key).normalize().toArray()
      actor.fieldFleet.light = { ...spec.light, sun }
      const ch = stage.timing.channel('page')
      ch.draws.reset()
      ch.triangles.reset()
      uploadBytes = 0
      stage.render({ scene, time: spec.time }, camera)
      const stop = performance.now() + 180000
      while (stage.pending) {
        if (performance.now() > stop) throw Error('Field readback timed out for ' + name + ' ' + angle)
        await new Promise((r) => setTimeout(r, 5))
      }
      if (error) throw error
      return {
        url: canvas.toDataURL(), fieldMode: stage.fieldMode, regions: actor.program.visibleGroups.length,
        draws: ch.draws.summary().max, triangles: ch.triangles.summary().max, uploadBytes,
      }
    }
  }, shot)
  const jobs = shot.turntable
    ? Array.from({ length: shot.turntable.frames + 1 }, (_, frame) => ({ name: shot.turntable.subject, angle: 'key', frame }))
    : Object.keys(shot.subjects).flatMap(name => ['key', 'turn', 'rake'].map(angle => ({ name, angle })))
  for (const { name, angle, frame } of jobs) {
    const view = frame != null ? 'turn-' + String(frame).padStart(3, '0') : angle === 'key' ? name : name + '-' + angle
    const { url, ...info } = await page.evaluate((args) => window.capture(args), { name, angle, frame })
    const png = Buffer.from(url.split(',')[1], 'base64')
    await writeFile(join(out, view + '.png'), png)
    record.frames.push({ view, ...info, sha256: createHash('sha256').update(png).digest('hex') })
    await writeFile(join(out, 'capture.json'), JSON.stringify(record, null, 2) + '\n')
    console.log(view, info)
    if (frame === shot.turntable?.frames && frame != null && record.frames[0].sha256 !== record.frames.at(-1).sha256) throw Error('Turn did not close on its original frame')
  }
}
