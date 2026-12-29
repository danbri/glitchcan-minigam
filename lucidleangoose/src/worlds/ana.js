// The world of Ana's skills: #ana?do=push&place=studio. The task (do) is what she does, the place is where: ana-places.js. The camera places; the actor is src/engine/ana/actor.js.
import { FIRST_PART, SHAPE_PARTS } from '../engine/ana/shape-parts.js'
import { BufferGeometry, Mesh, MeshBasicMaterial } from 'three'
import { SAMPLES, TASKS, createAna } from '../engine/ana/actor.js'
import { LAYER, LEVELS, LEVELS_LAYERED, LIGHT, changesPicture, personPasses } from '../engine/ana/look.js'
import { ANA_FILES } from '../engine/ana/files.js'
import { encodeWGSL } from '../engine/ana/light.js'
import { NEEDS, PLACES, placeOf } from './ana-places.js'
import { anaAnatomy } from '../engine/ana/anatomy.js'
import { anaEntity } from '../engine/ana/entity.js'
import { LOOKS } from '../engine/looks.js'
import { FILM_START, filmNumbers } from '../engine/film.js'
import { SMALL_TIERS, sharedGovernor } from '../engine/governor.js'
import { NAMES, mixText, readMix } from '../engine/ana/expression-mix.js'
import { reshape } from '../engine/ana/suit-body.js'
import { startShapes } from '../engine/ana/start-body.js'
import { spareTime } from '../engine/ana/face-buffers.js'
import { LAYER_PARTS, ORGANS, clearOf, resolveFigure } from '../engine/person-layers.js'
import { WARDROBE, wearText, wearing } from '../engine/ana/wardrobe.js'

const resolveCode = `
@group(0) @binding(0) var many:texture_depth_multisampled_2d;
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); }
@fragment fn first(@builtin(position) pos:vec4f)->@builtin(frag_depth) f32{ return textureLoad(many,vec2i(pos.xy),0); }
`
const YAW = -0.75, PITCH = 0.1, LENS = Math.tan((17 * Math.PI) / 180)
const parts = { whole: 'body', above: 'body', trunk: 'trunk', face: 'face', voice: 'voice', hands: 'hands', feet: 'feet' }
// For taps: capsules along the links [link, from, to, radius], in the frame of each link.
const BODY = [[0, [0, -0.05, 0], [0, 0.1, 0], 0.16], [1, [0, 0, 0], [0, 0.36, 0], 0.15], [2, [0, 0, 0], [0, -0.28, 0], 0.055], [3, [0, 0, 0], [0, -0.3, 0], 0.045], [8, [0, 0, 0], [0, -0.28, 0], 0.055], [9, [0, 0, 0], [0, -0.42, 0], 0.045], [10, [0, 0, 0], [0, -0.42, 0], 0.085], [11, [0, 0, 0], [0, -0.42, 0], 0.06], [13, [0, 0, 0], [0, -0.42, 0], 0.085], [14, [0, 0, 0], [0, -0.42, 0], 0.06], [12, [-0.03, -0.04, 0], [0.13, -0.05, 0], 0.05], [15, [-0.03, -0.04, 0], [0.13, -0.05, 0], 0.05]]
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** Distance along the ray to a thick line, or null (nearest points of ray and line; exact enough for a finger). */
function strike(o, d, a, b, r) {
  const u = sub(b, a), w = sub(o, a), uu = dot(u, u), du = dot(d, u), dw = dot(d, w), uw = dot(u, w), k = uu - du * du
  const s = Math.min(1, Math.max(0, k > 1e-9 ? (uw - du * dw) / k : 0)), q = a.map((v, i) => v + s * u[i]), t = dot(sub(q, o), d), m = Math.hypot(...sub(o.map((v, i) => v + t * d[i]), q))
  return t > 0 && m < r ? t - Math.sqrt(r * r - m * m) : null
}

export async function anaWorld(canvas, host, q, route, world) {
  const { device, format } = host, U = GPUBufferUsage, T = GPUTextureUsage
  const make = (label, size, usage) => device.createBuffer({ label, size, usage: usage | U.COPY_DST })
  const asset = (label, data, usage) => { const b = make(label, (data.byteLength + 3) & ~3, usage); device.queue.writeBuffer(b, 0, data); return b }
  const frame = make('Ana · view', 192, U.UNIFORM), media = (s) => !!globalThis.matchMedia?.(s).matches
  const keys = new URLSearchParams(q), task = TASKS.some(([k]) => k === keys.get('do')) ? keys.get('do') : 'push'
  // One more draw of half of the strands: not on a phone or a headset.
  const small = media('(pointer: coarse)') || SMALL_TIERS.includes(sharedGovernor().stats().tier)
  const picnic = task === 'bin' && keys.get('story') === 'picnic'
  const calm = media('(prefers-reduced-motion: reduce)'), site = placeOf(NEEDS[task] ?? keys.get('place') ?? (picnic ? 'orchard' : 'studio')), scene = await site[2]()
  // What she says is in the address too (say=). A link never starts the sound.
  const speech = () => ({ say: keys.get('say'), keep(text) { keys.set('say', text); const now = new URLSearchParams(location.hash.split('?')[1]); now.set('say', text); history.replaceState(null, '', '#ana?' + now) } })
  reshape(startShapes()) // the body when the address has no design (shape=)
  const ana = await createAna({ device, format, frame, asset, make }, { task, picnic, walk: keys.get('solver') === 'walk', drill: keys.get('drill'), quick: keys.get('quick') === '1', respond: keys.get('respond') === 'trained' ? 'trained' : keys.get('respond') === '1', light: scene.light, phone: media('(pointer: coarse)'), calm, hairShadow: !small, ...speech() })
  const depthModule = device.createShaderModule({ label: 'Ana · one depth', code: resolveCode })
  const place = await scene.build({ device, asset }, ana)
  // The clothes: the address first, then the choice of the place, then what she wears at the start. They load while the place makes its pipelines.
  const start = wearing(place.wear), choice = wearing(keys.get('wear'), start), dressed = wearText(choice) ? ana.dress(choice).then(() => true, (e) => { console.error(e); return false }) : true
  const [usual, single] = await Promise.all([
    place.paint(LEVELS, [{ format }]),
    device.createRenderPipelineAsync({ layout: 'auto', vertex: { module: depthModule, entryPoint: 'whole' }, fragment: { module: depthModule, entryPoint: 'first', targets: [] }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'always' } }),
  ])
  const stats = (route.stats = { triangles: ana.triangles })
  route.ana = ana
  route.place = site[0]; route.places = PLACES.map(([id, name]) => [id, name])
  route.clearLayers = () => place.clear?.()
  if (place.stats) stats.place = stats.layer = place.stats // layer: player.js draws on while its picture is not ready
  route.views = Object.keys(parts)
  route.view = Object.hasOwn(parts, q.get('view')) ? q.get('view') : TASKS.find(([k]) => k === task)[2]
  // The face view holds the whole head and all of the hair in any shape of picture: 0.29 m above her eyes and 0.24 m to each side.
  route.far = (view, shape = canvas.width / canvas.height) => { return view === 'face' ? Math.max(0.29, 0.24 / shape) / LENS : view === 'voice' ? Math.max(0.135, 0.087 / shape) / LENS : view === 'trunk' ? 1.7 * Math.max(1, 0.62 / shape) : view === 'hands' ? 1.96 * Math.max(1, 0.54 / shape) : view === 'feet' ? 0.95 * Math.max(1, 0.68 / shape) : 3.5 * Math.max(1, 0.67 / shape) }
  // The part of the screen that nothing covers (ana-controls.js measures it), as shares of the height: { top, bottom }. The whole body always fits in it; her face and hands only leave the middle for an open sheet.
  route.free = null; let fitted = null, close = false
  const HALF = { get body() { return ana.state.tall?.[0] ?? 0.96 }, trunk: 0.36, face: 0.18, voice: 0.12, hands: 0.36, feet: 0.16 }, LIFT = { get body() { return ana.state.tall?.[1] ?? 0.17 }, trunk: 0, face: 0.095, voice: 0, hands: 0, feet: 0 } // half the height that must be seen, and its middle over the pivot, m
  const fit = (part, free) => {
    const r = route.far(part === 'body' ? 'whole' : part); if (close) return part === 'feet' ? { r: r * 0.8, y: 0 } : { r: r * 0.62, y: 0.065 }; if (!free || (part !== 'body' && free.bottom > 0.62)) return { r, y: 0 }
    const far = Math.max(r, HALF[part] / (LENS * Math.max(0.15, free.bottom - free.top))); return { r: far, y: (free.top + free.bottom - 1) * far * LENS + LIFT[part] }
  }
  /** Other things cover the screen now: move the camera by the difference, so that the turn and the zoom of the person stay. */
  route.refit = (free, camera, target) => {
    const a = fit(route.part, fitted), b = fit(route.part, free); route.free = fitted = free; route.seen = free.bottom < 0.62 ? Math.max(0.3, free.bottom - free.top) : 1
    camera.sub(target).multiplyScalar(b.r / a.r).add(target); camera.y += b.y - a.y; target.y += b.y - a.y
  }
  route.pose = () => { const target = ana.pivot(parts[route.view]), { r, y } = fit(parts[route.view], route.free); fitted = route.free; target[1] += y; return { target, camera: around(route.view, target, r) } }
  /** A camera for a picture of a part in this shape; the view of the page stays. */
  route.frame = (view, shape) => { const target = ana.pivot(parts[view]); return { target, eye: around(view, target, route.far(view, shape)) } }
  const around = (view, target, r) => { const [yaw, pitch] = ana.state.from?.[view] ?? place.from?.[view] ?? { face: [ana.heading - 0.16, -0.02], voice: [ana.heading + Math.PI / 2, 0], hands: [ana.heading + 0.12, 0.16], whole: [YAW, PITCH], above: [YAW, 0.8], trunk: [YAW, PITCH], feet: [ana.heading - 0.35, 0.72] }[view]; return [target[0] + r * Math.cos(pitch) * Math.cos(yaw), target[1] + r * Math.sin(pitch), target[2] - r * Math.cos(pitch) * Math.sin(yaw)] }
  route.lensFor = () => LENS
  // The page adds the step of the pivot to its camera (atlas-controls.js).
  let was = ana.pivot(parts[route.view]), eye = route.pose().camera
  route.part = parts[route.view]
  // The Anatomy panel can pause her, make one step and slow her down.
  const anatomy = anaAnatomy(world, ana); let still = false
  // The camera goes with her. In a place with a stored picture (place.still, m) it rests while she stays near, so that the picture can stay; then it follows softly.
  let goal = was
  const follow = (at, dt) => {
    if (Math.hypot(...sub(at, goal)) > (place.still?.[route.part] ?? 0)) goal = at
    const left = sub(goal, was), k = place.still && Math.hypot(...left) < 0.001 ? 1 : 1 - Math.exp(-dt / LAG[route.part]), d = left.map((v) => v * k)
    if (!d.some(Boolean)) return
    was = was.map((v, i) => v + d[i]); route.onStep?.(d)
  }
  // Begin the trial after the skin and garments are bound to the tissue.
  // Reduced motion still uses the same damped solver. Failed loads resolve to null.
  route.slow = keys.get('slow') === '1'
  let preparing = task !== 'dance'
  ana.layers.softly.then(soft => {
    if (!soft && preparing) route.onFault?.('Soft tissue')
    preparing = false
  })
  world.animate((t, dt) => { if (preparing) return; if (still !== anatomy.clock.paused) { still = !still; ana.state.awake?.(!still) } dt = anatomy.clock.tick(dt); ana.advance(route.slow ? dt / 4 : dt); anatomy.frame(); follow(ana.pivot(route.part), dt) })
  route.look = (part) => { route.part = part; was = goal = ana.pivot(part); route.onView?.() }
  route.tasks = TASKS
  // An address with a task that does not exist: say so and correct the address.
  if (keys.has('do') && task !== keys.get('do')) { route.notice = 'No task “' + keys.get('do').slice(0, 24) + '”. This is ' + TASKS[0][1] + '.'; q.set('do', task); history.replaceState(null, '', '#ana?' + q) }
  let going = null
  /** Another place is another address, so that a link keeps it; the world opens again there. */
  route.move = (to, name = ana.state.name) => {
    const now = new URLSearchParams(location.hash.split('?')[1]); if (name !== ana.state.name) { now.delete('view'); now.delete('respond'); now.delete('story'); now.delete('say') }
    if (picnic && to === 'studio') now.delete('story')
    now.set('do', (NEEDS[name] ?? to) === to ? name : TASKS[0][0]); if (to === PLACES[0][0]) now.delete('place'); else now.set('place', to)
    location.hash = '#ana?' + now
  }
  /** Another task without a new world: the address changes with it. */
  route.choose = async (name) => {
    if (going || name === ana.state.name) return
    if ((NEEDS[name] ?? site[0]) !== site[0]) return route.move(NEEDS[name], name)
    going = name
    try { await ana.change(name, name === 'speak' ? speech() : {}); const now = new URLSearchParams(location.hash.split('?')[1]); now.set('do', name); if (name !== 'speak') now.delete('say'); now.delete('respond'); now.delete('story'); history.replaceState(null, '', '#ana?' + now); was = goal = ana.pivot(route.part); route.onTask?.(); route.onView?.() } catch (e) { console.error(e); route.onFault?.(name) } finally { going = null }
  }
  route.wardrobe = WARDROBE
  /** Several expressions of her face together (expression-mix.js): { name: 0 to 1 }. The address keeps them (mix=). */
  route.expressions = NAMES
  ana.mix.set(readMix(keys.get('mix')))
  route.express = (choice) => {
    ana.mix.set({ ...ana.mix.held, ...choice })
    const now = new URLSearchParams(location.hash.split('?')[1]), text = mixText(ana.mix.held); if (text) now.set('mix', text); else now.delete('mix')
    history.replaceState(null, '', '#ana?' + now)
  }
  /** Other clothes: { shirt, trousers, shoes } or one of them (wardrobe.js). The address changes with them. */
  route.wear = async (choice) => {
    try { await ana.dress(choice) } catch (e) { console.error(e); route.onFault?.('clothes'); return }
    const now = new URLSearchParams(location.hash.split('?')[1]), text = wearText(ana.wearing, start); if (text) now.set('wear', text); else now.delete('wear')
    history.replaceState(null, '', '#ana?' + now); world.revision++; route.onView?.()
  }
  if (!(await dressed)) route.notice = 'Her other clothes did not load'
  // A dancer moves about her place all the time, so the camera follows slowly; a face is followed at once.
  const LAG = { body: 0.45, trunk: 0.45, face: 0.12, voice: 0.12, hands: 0.3, feet: 0.3 }
  ana.shove = (size) => { const c = ana.pivot('body'); ana.push(size, [c[0] - eye[0], c[2] - eye[2]]) }
  // Taps meet capsules on the solved links. On the head the view goes to the middle of the face.
  const body = new Mesh(new BufferGeometry(), new MeshBasicMaterial())
  body.name = 'Ana'; body.frustumCulled = false; body.userData.cardName = 'Ana'
  body.raycast = (caster, hits) => {
    const o = caster.ray.origin.toArray(), d = caster.ray.direction.toArray(), face = ana.pivot('face'); let best = null, on = null
    for (const [b, p, e, r] of BODY) { const t = strike(o, d, ana.point(b, p), ana.point(b, e), r); if (t != null && (best == null || t < best)) { best = t; on = 'body' } }
    const t = strike(o, d, face, sub(face, [0, 1e-4, 0]), 0.14); if (t != null && (best == null || t < best + 0.1)) { best = t; on = 'face' }
    body.userData.on = on
    if (best != null && best >= caster.near && best <= caster.far) hits.push({ distance: best, point: caster.ray.at(best, caster.ray.origin.clone()), object: body })
  }
  body.userData.focus = () => { if (body.userData.on === 'face') fitted = null; route.look(body.userData.on === 'face' ? 'face' : 'body'); return body.userData.on === 'face' ? { point: ana.pivot('face'), range: route.far('face') } : null }
  world.entities = [anaEntity(route, { object: body, needs: NEEDS })]
  // ---------- the shared editors (live-session.js, node-editor.js) on her head: engine/ana/edit.js
  Object.assign(world, { figure: 'ana', shapeParts: SHAPE_PARTS, firstPart: FIRST_PART })
  // ---------- the design of her body in words and tape measures (design-panel.js). The address keeps it (shape=).
  const designed = async () => (world.bodyDesign ??= (await import('../engine/ana/design.js')).createDesign(world, (text, done) => { if (!done) return; const now = new URLSearchParams(location.hash.split('?')[1]); if (text) now.set('shape', text); else now.delete('shape'); history.replaceState(null, '', '#ana?' + now) }))
  world.openDesign = designed
  if (keys.get('shape')) (await designed()).text(keys.get('shape'))
  world.makeEditable = async (saved) => (await import('../engine/ana/edit.js')).makeEditable(world, ana, saved)
  /** A view of her face, or of her feet, in a picture of this shape (width to height). near: the head fills it, for the small picture of an editor. */
  world.frameHead = (shape, near = false, view = 'face') => { canvas.width = Math.round(canvas.height * shape); route.free = null; close = near; try { route.onAsk?.(view, false) } finally { close = false } }
  ana.onFit(() => world.revision++)
  world.scene.add(body)
  world.cleanup(() => ana.close())

  // ---------- the layers of Ana (engine/person-layers.js): the part nodes of the compositor change them here
  const live = ['eyes', 'mouth', 'facehair', 'hair', 'shirt', 'trousers', 'belt', 'shoes']
  const states = Object.fromEntries([...live.map((k) => [k, 'live']), ['skin', 'live'], ['underwear', 'live'], ['jewellery', 'live'], ...['bones', 'joints', 'sinew', 'muscles', 'fat'].map((k) => [k, 'none'])])
  const headBones = !!(ANA_FILES['ana-head-bones.bin'] && ANA_FILES['ana-head-skin.bin']) // skull, jaw and neck (ana/head-field.js), loaded when they can be seen
  const bodyBones = headBones && !!ANA_FILES['ana-body-bones.bin'] // the rest of the bones (ana/body-bones.js), loaded in the same way
  // Muscles, tendons and fascia below the head.
  const bodyMuscles = bodyBones && !!ANA_FILES['ana-body-muscles.bin']
  const bodyOrgans = bodyBones && !!ANA_FILES['ana-organs.bin'] // simple shapes of our own, scripts/layers/organs.py
  world.personLayers = () => ({ ana: { ...states, ...(headBones ? { bones: bodyBones ? 'live' : 'part' } : {}), ...(bodyBones ? { joints: 'part' } : {}), ...(bodyMuscles ? { muscles: 'part', sinew: 'part', voice: 'live', airway: 'live', ...(ANA_FILES['ana-skin.bin'] ? { fat: 'part' } : {}) } : {}), ...(bodyOrgans ? Object.fromEntries(ORGANS.map((k) => [k, 'live'])) : {}), carried: ana.nodes.carries ? 'live' : 'none', ...(ana.nodes.garment ? {} : { underwear: 'none' }), ...(ana.nodes.bodied ? {} : { body: 'none' }) } })
  /** How each layer is made, in a few words for the list. */
  const STORED = 'Distance field', KINDS = { eyes: 'Mesh', mouth: 'Mesh', hair: 'Strands', facehair: 'Lashes: strands. Brows: colour', shirt: 'Mesh', trousers: 'Mesh', belt: 'Mesh', shoes: 'Mesh', jewellery: 'Mesh', carried: 'Mesh', underwear: STORED, fat: STORED, bones: STORED, joints: STORED, muscles: STORED, sinew: STORED, voice: 'Forms from formulas', airway: 'Forms from formulas', ...Object.fromEntries(ORGANS.map((k) => [k, STORED])) }
  world.personKinds = () => ({ ana: { ...KINDS, skin: world.personLook?.ana?.skin?.form?.analytic >= 0.5 ? 'Head: distance functions. Body: distance field. Hands: mesh' : ana.layers.shows.field ? 'Head and body: distance field. Hands: mesh' : 'Head and hands: mesh. Body: distance field' } })
  /** The bones of the head need the distance field of the head. It goes on when they can be seen, and off again if nobody else put it on. */
  let ownField = false
  const headField = async (list) => {
    const at = (id) => list?.find((l) => l.id === id), flesh = list && [...(bodyMuscles ? ['sinew', 'muscles', 'voice', 'airway', ...LAYER_PARTS.map((p) => p.id)] : []), ...(bodyOrgans ? ORGANS : [])].some((id) => clearOf(list)[id] > 0), need = headBones && (at('bones')?.clear > 0 || flesh) && (at('skin').clear < 1 || !!at('skin').ops.cut)
    if (bodyBones && need && !ana.layers.bodyBones) await ana.layers.bones()
    if (need && flesh && !ana.layers.bodyMuscles) await ana.layers.muscles({ muscles: bodyMuscles })
    if (need && !ana.layers.shows.field) { await ana.layers.set('field', 1); ownField = true } else if (!need && ownField) { ownField = false; await ana.layers.set('field', 0) }
  }
  // On phones and headsets the start look is only a tone in the usual picture. With changed layers it stays that tone, so that nothing jumps; light through and contact shade need the whole look.
  const simple = (l) => !!route.simple && !l.some((x) => x.ops.scatter || x.ops.contact)
  let asked = null, held = false, finished = null, list = null, person = null, painted = null, loading = null
  /** The figure for this picture, or null for the usual picture. While its shaders and data load, the last picture stays. */
  function layers() {
    const parts = world.personLook?.ana ?? null
    const start = !route.plain, linear = (route.light ? 2 : 0) + (start && !route.simple) // the start look needs the layers; plain without a change is the picture without them
    if ((parts === asked && held === ana.nodes.carries && linear === finished) || loading) return list
    asked = parts; finished = linear; held = ana.nodes.carries
    const next = (parts || linear) && resolveFigure('ana', parts ?? {}, { tier: sharedGovernor().stats().tier, live: world.personLayers().ana })
    if (!next || !(linear || changesPicture(next))) { list = null; ana.nodes.show(null); headField(null); return null }
    const targets = [{ format: LIGHT }, { format: LAYER }]
    person ??= personPasses(device, encodeWGSL)
    route.onLoading?.(true)
    loading = (async () => {
      painted ??= await place.paint(LEVELS_LAYERED, targets)
      await headField(next)
      await ana.nodes.prepare({ layout: person.layout, targets }, next.find((l) => l.id === 'skin').ops.form ? 'analytic' : 'mesh', next)
      person.set(next, !start); ana.nodes.show(next); list = next; stats.layersError = null
    })().catch((e) => { stats.layersError = e.message; console.error(e); if ((!ana.nodes.garment && next.find((l) => l.id === 'underwear').state !== 'none') || (!ana.nodes.bodied && !next.some((l) => l.stuck))) finished = null /* once more, with her clothes on */ }).finally(() => { loading = null; route.onLoading?.(false); world.revision++; // a still picture is drawn again
      stats.passes = list ? person.passes : 0 })
    return list
  }
  /** The finish node can take over the tone: near and far of the depth, m. */
  route.ownFilm = FILM_START // the film node, while the graph has none
  route.finishes = { near: 0.018, far: 1e6, looks: { day: 'portrait', morning: 'portrait', dusk: 'portrait-dusk' } }
  /** The list of layers asks for a view that shows what it changed (ana-controls.js). */
  world.viewLayers = (view) => route.onAsk?.(view, parts[view] === route.part && (view === 'above') === (route.view === 'above'))
  /** Build the shaders of the layers before the first change: the list calls it when a finger goes down on a row. Not while pictures are slow or the page is new; the change itself builds them then. */
  const spare = spareTime()
  world.warmLayers = async (now = spare.now) => { if (!now) return; const targets = [{ format: LIGHT }, { format: LAYER }]; person ??= personPasses(device, encodeWGSL); await ana.nodes.prepare({ layout: person.layout, targets }) }
  /** Resolves when the picture shows the layers that the compositor asks for. */
  route.layersReady = async () => { for (layers(); loading; layers()) await loading }

  let many, colour, z, one
  route.render = (view) => {
    const { width, height } = canvas, output = host.context.getCurrentTexture()
    if (z?.width !== width || z.height !== height) {
      for (const t of [many, colour, z]) t?.destroy()
      const size = [width, height]
      many = device.createTexture({ label: 'Ana · depth', size, sampleCount: SAMPLES, format: 'depth32float', usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING })
      colour = device.createTexture({ label: 'Ana · colour', size, sampleCount: SAMPLES, format, usage: T.RENDER_ATTACHMENT })
      z = device.createTexture({ label: 'Ana · one depth', size, format: 'depth32float', usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING | T.COPY_SRC | T.COPY_DST })
      one = device.createBindGroup({ layout: single.getBindGroupLayout(0), entries: [{ binding: 0, resource: many.createView() }] })
    }
    eye = view.eye; spare.picture()
    const shown = layers()
    // The rows of the picture that an open sheet leaves free (ana-controls.js); 0: all. A layer with a picture of its own can reach over the edge.
    const free = shown && person.passes > 1 ? 1 : route.cover?.(width, height) ?? 1, rows = free < 1 ? Math.max(1, Math.ceil(free * height)) : 0
    const only = (pass) => { if (rows) pass.setScissorRect(0, 0, width, rows); return pass }
    const tier = sharedGovernor().stats().tier, film = { node: route.film ?? FILM_START, time: world.time, still: calm }
    const data = new Float32Array(48); data.set([...view.eye, world.time, ...view.fw, view.f, ...view.rt, width / height, ...view.up, 0]); data.set([width, height, +!route.plain, 0], 44); if (!route.plain) data.set(filmNumbers(film.node, { ...film, height, tier }).film, 40)
    device.queue.writeBuffer(frame, 0, data); ana.pose(view, width, height)
    const cmd = device.createCommandEncoder({ label: 'Ana' }); place.at?.(world.time, calm, ana.state); ana.shadow(cmd, shown && person.group); place.prepare(cmd, view, width, height)
    if (shown) {
      const t = person.targets(width, height), clear = [0.155, 0.14, 0.127, 1].map((v, i) => (i < 3 ? (v + 0.031) / 1.0747 : v))
      const pass = only(cmd.beginRenderPass({ colorAttachments: [{ view: t.light.createView(), resolveTarget: t.one.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: clear }, { view: t.number.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }], depthStencilAttachment: { view: many.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } }))
      ana.nodes.render(pass, person.group); place.draw(pass, painted); ana.nodes.after(pass, person.group); pass.end()
    } else {
    const pass = only(cmd.beginRenderPass({ colorAttachments: [{ view: colour.createView(), resolveTarget: output.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [0.43, 0.41, 0.392, 1] }], depthStencilAttachment: { view: many.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } }))
    ana.render(pass, !route.plain); place.draw(pass, usual); ana.after(pass); pass.end()
    }
    const flat = only(cmd.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: z.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } }))
    flat.setPipeline(single); flat.setBindGroup(0, one); flat.draw(3); flat.end()
    if (shown) person.finish(cmd, route.light ?? output, z, { linear: !!route.light, view: simple(shown) ? null : view, sun: ana.light.place.sun.to, tone: route.plain ? null : LOOKS.portrait, tier, film, rows, draw: (pass, table) => ana.nodes.render(pass, table) })
    device.queue.submit([cmd.finish()])
    route.lit = !!(shown && route.light)
    Object.assign(stats, { strands: ana.strands, says: ana.state.says, fallen: ana.state.fallen })
    route.onState?.(ana.state)
    return z
  }
  return route.pose()
}
