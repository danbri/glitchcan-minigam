// Run with scripts/metal-study.mjs <directory> --distance. A stereo comparison at
// nominal receding thresholds. Use the same two cameras on both sides of a change.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'

export async function comparePack(page, record, out) {
  const ipd = 0.064, threshold = 6, meshScale = process.argv.includes('--raw-light') ? 1 : Math.PI
  const oblique = process.argv.includes('--oblique')
  const setup = await page.evaluate(async ({ spec, ipd, meshScale, oblique }) => {
    const { Scene, PerspectiveCamera, Vector3, DirectionalLight, AmbientLight } = await import('three')
    const { fieldStage } = await import('/src/engine/field-gpu.js')
    const { dressPerson, FEATURE } = await import('/src/engine/characters/person-field.js')
    const { poseInto, JOINT_COUNT } = await import('/src/engine/characters/gait.js')
    const { createCharacters, placeIndex } = await import('/src/engine/characters/system.js')
    const { createBodies, pxPerMetre, FADE } = await import('/src/engine/characters/body.js')
    const { crowdTier } = await import('/src/worlds/titan-crowd.js')
    const tier = 'quest', { nearPx, midPx } = crowdTier(tier).lod
    const [width, height] = spec.sizePx
    const canvas = Object.assign(document.createElement('canvas'), { width, height })
    let fault
    const stage = await fieldStage(canvas, e => { fault = e })
    if (!stage.readback) throw Error('Need WebGPU offscreen readback')
    const model = spec.subjects.pack
    const places = placeIndex([{ id: 'studio', kind: 'home', x: 0, z: 0 }])
    const cast = createCharacters({ seed: spec.seed, count: model.person + 1, places })
    const p = dressPerson(cast.people[model.person], 'titan')
    const features = p.dress.features
    if (p.dress.outfit !== model.kind || !(features & FEATURE.Pack)) throw Error('Expected a worker with a pack')
    p.palette.coat = model.coatRGB
    const bones = new Float32Array(JOINT_COUNT * 3)
    poseInto(bones, p.body, { t: spec.time, phase: spec.phase, walk: 0, speed: 0 })
    Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vz: 0, world: bones, lastPose: 0, slot: -1,
      indoors: false, speed: 0, heading: 0, phase: spec.phase, lod: 'near' })
    // Cross the centre line, shift the worker well away from the
    // origin, and light the suit from the other side.
    if (oblique) {
      p.x = 153.602
      p.z = 158.955
      for (let i = 0; i < bones.length; i += 3) {
        bones[i] += p.x
        bones[i + 2] += p.z
      }
    }
    const sun = new Vector3().fromArray(oblique ? model.rake : model.key).normalize()
    const light = { ...spec.light, sun: sun.toArray() }
    const crowd = createBodies({ people: [p], time: spec.time, lanterns: [], props: [] },
      { tier, setting: 'titan', light: () => light })
    // litMesh divides the sum by pi. Match Titan's DRIFT_LIGHT convention.
    // --raw-light repeats the deliberately unscaled control.
    const scene = new Scene(), direct = new DirectionalLight(0xffffff, meshScale)
    direct.color.fromArray(light.key)
    direct.position.copy(sun)
    scene.add(crowd.root, direct, new AmbientLight(0xffffff, light.ambient * meshScale))
    const camera = new PerspectiveCamera(spec.verticalFovDeg, width / height, 0.02, 100)
    const target = new Vector3(p.x, p.body.H / 2, p.z)
    const back = new Vector3().fromArray(oblique ? model.turnM : model.eyeM).sub(new Vector3().fromArray(model.targetM)).normalize()
    const focus = pxPerMetre(camera, height)
    const shot = { width, height, tier, ipd, focus, heightM: p.body.H, nearPx, midPx, meshScale,
      fieldMode: stage.fieldMode, halfFields: stage.halfFields,
      back: back.toArray(), targetM: target.toArray(), sun: sun.toArray(),
      tests: [{ pixels: nearPx * 0.9, levels: ['near', 'mid'] }, { pixels: midPx * 0.9, levels: ['mid', 'far'] }] }
    window.packFrame = async ({ pixels, eye, level, pack, dt, start, register }) => {
      const distance = p.body.H * focus / pixels
      camera.position.copy(target).addScaledVector(back, distance)
      camera.lookAt(target)
      camera.translateX(eye * ipd / 2)
      if (register) camera.setViewOffset(width, height, -eye * ipd * focus / (2 * distance), 0, width, height)
      camera.updateMatrixWorld()
      p.px = pixels
      if (start) {
        p.lod = start
        crowd.update({ dt: 0 })
        crowd.update({ dt: FADE })
      }
      p.lod = level
      p.dress.features = pack ? features : features & ~FEATURE.Pack
      if (dt == null) crowd.update({ dt: 0 })
      const counts = crowd.update({ dt: start ? FADE / 2 : (dt ?? FADE) })
      for (const child of crowd.root.children) if (child.fieldFleet) child.fieldFleet.lights[0] = spec.light.lamp
      if (level === 'hidden' ? counts.people !== 0 : counts.people !== 1 || p.dl !== level || (!start && dt == null && (counts[level] !== 1 || counts.fading))) throw Error(JSON.stringify(counts))
      const ch = stage.timing.channel('page')
      ch.draws.reset()
      ch.triangles.reset()
      stage.render({ scene, time: spec.time }, camera)
      const end = performance.now() + 120000
      while (stage.pending) {
        if (performance.now() > end) throw Error('Timed out waiting for pack readback')
        await new Promise(resolve => setTimeout(resolve, 5))
      }
      if (fault) throw fault
      if (window.packSequence) {
        window.packSequence.push(canvas.getContext('2d').getImageData(0, 0, width, height).data)
        return { progress: p.fa, fading: counts.fading, draws: ch.draws.summary().max, triangles: ch.triangles.summary().max }
      }
      return { image: canvas.toDataURL(), distance, eyeM: camera.position.toArray(), draws: ch.draws.summary().max,
        triangles: ch.triangles.summary().max, regions: counts.regions }
    }
    return shot
  }, { spec: record.shot, ipd, meshScale, oblique })
  if (process.argv.includes('--quest-pipeline') && (setup.fieldMode !== 'portable' || !setup.halfFields))
    throw Error('Expected the portable half-resolution field pipeline')
  record.setup = { ...setup, threshold }
  if (process.argv.includes('--pan')) {
    const { measureMotion } = await import('./pack-motion.mjs')
    return measureMotion(page, record, out)
  }
  if (process.argv.includes('--fade')) {
    const { measureFade } = await import('./pack-fade.mjs')
    return measureFade(page, record, out)
  }
  record.changesOfLevel = []
  const points = {}
  for (const { pixels, levels } of setup.tests) for (const eye of [-1, 1]) for (const level of levels) {
    const name = Math.round(pixels) + '-' + (eye < 0 ? 'left' : 'right') + '-' + level
    const hashes = [], pair = []
    for (const pass of ['on', 'off', 'again']) {
      const { image, ...frame } = await page.evaluate(a => window.packFrame(a), { pixels, eye, level, pack: pass !== 'off' })
      const png = Buffer.from(image.split(',')[1], 'base64')
      hashes.push(createHash('sha256').update(png).digest('hex'))
      if (pass !== 'again') {
        pair.push(image)
        await writeFile(join(out, name + '-' + pass + '.png'), png)
      }
      if (pass === 'on') record.frames.push({ name, eye, pixels, level, ...frame, hashes })
    }
    if (hashes[0] !== hashes[2]) throw Error('Unstable repeated render at ' + name)
    if (hashes[0] === hashes[1]) throw Error('Missing pack at ' + name)
    const empty = await page.evaluate(a => window.packFrame(a), { pixels, eye, level: 'hidden', pack: true })
    const { changed, rows } = await page.evaluate(async ({ pair, threshold, background }) => {
      const [on, off, blank] = await Promise.all([...pair, background].map(async url => {
        const img = new Image()
        img.src = url
        await img.decode()
        const context = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d')
        context.drawImage(img, 0, 0)
        return context.getImageData(0, 0, img.width, img.height).data
      }))
      const pixels = [], rows = []
      for (let i = 0; i < on.length; i += 4) {
        if (Math.max(Math.abs(on[i] - blank[i]), Math.abs(on[i + 1] - blank[i + 1]), Math.abs(on[i + 2] - blank[i + 2])) > threshold)
          rows.push(i / 4)
        if (Math.max(Math.abs(on[i] - off[i]), Math.abs(on[i + 1] - off[i + 1]), Math.abs(on[i + 2] - off[i + 2])) > threshold)
          pixels.push([i / 4, on[i], on[i + 1], on[i + 2]])
      }
      return { changed: pixels, rows }
    }, { pair, threshold, background: empty.image })
    record.frames.at(-1).silhouette = silhouette(rows, setup.width)
    const mask = measurePack(changed, setup.width)
    record.frames.at(-1).mask = mask
    points[name] = changed.map(p => p[0])
    if (level === levels[1]) {
      const from = record.frames.at(-2)
      record.changesOfLevel.push({ from: from.name, to: name, ...compareMasks(from.mask, mask, points[from.name], points[name]) })
    }
    console.log(name, mask.area, mask.yMean, record.frames.at(-1).silhouette.gaps)
    await writeFile(join(out, 'capture.json'), JSON.stringify(record, null, 2) + '\n')
  }
}

const round = x => +x.toFixed(4)
function linear(v) {
  const c = v / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

// Each row holds the linear pixel index and its three sRGB bytes with the pack on.
// The mask includes every pixel changed by the pack, even a specular highlight.
export function measurePack(rows, width) {
  const area = rows.length
  if (!area) throw Error('Empty pack mask')
  let x = 0, y = 0, luminance = 0, red = 0
  for (const [i, r, g, b] of rows) {
    x += i % width + 0.5
    y += Math.floor(i / width) + 0.5
    luminance += 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
    if (r > Math.max(g, b) + 24) red++
  }
  return { area, red, cx: round(x / area), cy: round(y / area), yMean: round(luminance / area) }
}

export function compareMasks(a, b, before, after) {
  const mask = new Set(before)
  const intersection = after.filter(i => mask.has(i)).length
  return { intersection, iou: round(intersection / (before.length + after.length - intersection)),
    dx: round(b.cx - a.cx), dy: round(b.cy - a.cy) }
}

// Compare with an empty stage, including any contact shadow under this person.
// An empty scan line inside a figure shows a break. A continuous set of rows
// alone cannot prove that two surfaces touch in 3D.
export function silhouette(indices, width) {
  if (!indices.length) throw Error('Empty silhouette')
  const occupied = new Set(indices.map(i => Math.floor(i / width)))
  const first = Math.min(...occupied), last = Math.max(...occupied), gaps = []
  for (let y = first; y <= last; y++) if (!occupied.has(y)) gaps.push(y)
  return { first, last, gaps }
}
