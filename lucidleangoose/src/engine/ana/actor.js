// Ana as one actor: solver state in, pictures out. No page and no DOM. A world gives the device and the frame uniform, opens the passes and puts things
// round her. Interface and rules: docs/one-platform.md.
import { createMix } from './expression-mix.js'
import { planOf } from '../person-layers.js'
import { PEOPLE } from '../../../docs/studies/rummage/people.js'
import { STUDIO, anaLight } from './light.js'
import { createPerson } from './person.js'
import { breathClock, effort } from '../characters/breathing.js'
import { beatRing } from './ring.js'
import { LEVELS_LAYERED, UNFILM, layered } from './look.js'
import { heldThings } from './things.js'
import { HAS_TISSUE, createSoftBody } from './soft-body.js'
import { headTurn } from './head-turn.js'

const tasks = { push: async (...a) => (await import('./push.js')).push(...a), dance: async (...a) => (await import('./dance.js')).dance(...a), hands: async (...a) => (await import('./hands.js')).hands(...a), face: async (...a) => (await import('./face.js')).face(...a), speak: async (...a) => (await import('./speak.js')).speak(...a), bin: async (...a) => (await import('./bin.js')).bin(...a), pick: async (...a) => (await import('./pick.js')).pick(...a) }
/** Name, label and first view of each task. */
export const TASKS = [['push', 'Balance', 'whole'], ['dance', 'Dance', 'whole'], ['hands', 'Hands', 'hands'], ['face', 'Moods', 'face'], ['speak', 'Speak', 'face'], ['bin', 'Bin', 'whole'], ['pick', 'Pick apples', 'whole']]
export const SAMPLES = 4

/** host: { device, format, frame (uniform buffer), asset, make }. options: { task, phone, calm, light (the values of the place, light.js) } and the options of the task. */
export async function createAna(host, { task: first = 'push', phone = false, calm = false, hairShadow = true, light: lamps = STUDIO, ...options } = {}) {
  const who = PEOPLE[0], light = anaLight(host.device, host.frame, lamps)
  let now = await tasks[first](who, options)
  const person = await createPerson({ ...host, light }, who, now.rest, { phone, real: now.real, hairShadow })
  person.calm = calm
  const calmFace = person.live.reflex.resting, mix = createMix(); let asked = {}
  let met = false // before the first picture the eyes find the viewer
  const quiet = { ...person.live.reflex.signal }
  const things = heldThings(host.device, host.format, light, host.make, SAMPLES)
  const ring = await beatRing(host.device, host.format, light, host.make, SAMPLES)
  const BODY = ['skin', 'fat', 'muscle', 'bone'], want = {}
  const breath = breathClock()
  let passed = 0, air = 0, held = null, view = [4, 4], bare = null, loading = null, field = null, inner = null, flesh = null, nodes = null, ring2 = null, ready = {}, painted = null, skinTable = null
  // The soft body loads beside the first pictures; until it is there she moves without it.
  let soft = null; const softly = HAS_TISSUE ? createSoftBody(host, { calm }).then(async (s) => { await person.soften(s); return (soft = s) }).catch((e) => { console.warn(e); return null }) : Promise.resolve(null)
  const plan = (list, body) => planOf(list, { bones: !!inner, muscles: !!flesh, body })
  const open = () => bare && (nodes?.body || person.shows.clothes < 1)
  const loadBody = () => (loading ??= import('./body.js').then((m) => m.createBody({ ...host, light }, now.rest, person.bones)).then((b) => (bare = b)))
  // The links that are drawn: the solved ones, with the head turned to the viewer.
  const turned = () => { const e = person.live.head.face.eyes, k = [0, 1, 2].map((i) => (e[0].at[i] + e[1].at[i]) / 2); return headTurn(now.rest[16], [k[0] - 0.085, k[1] - 0.09, 0]) }
  let turn = turned(), drawn = null, eye = null
  const links = () => drawn ?? now.links, follow = (dt) => { drawn = turn.step(dt, now.links, eye && !now.ownHead && !now.signals.look && !now.signals.down ? eye.map((v) => v / who.len) : null) }
  const place = (b, p) => { const o = 12 * b, s = links(); return [0, 1, 2].map((i) => who.len * (s[o + i] + s[o + 3 + 3 * i] * p[0] + s[o + 4 + 3 * i] * p[1] + s[o + 5 + 3 * i] * p[2])) }
  // Without a task for her eyes she looks at the viewer (meet in faces/body.js), who is at eye in the world.
  const seen = (eye) => { const s = links(), d = eye.map((v, i) => v / who.len - s[192 + i]); person.live.seenFrom([0, 1, 2].map((k) => s[195 + k] * d[0] + s[198 + k] * d[1] + s[201 + k] * d[2] + now.rest[16][k]), !now.ownHead) }
  let analytic = null, garment = true, bodied = true
  const functions = async () => (analytic ??= await (await import('./analytic-head.js')).createAnalyticHead({ ...host, light, samples: SAMPLES }, person.surface, person.face, () => person.surface.chest))
  // The middle of both hands.
  const hold = () => { if (now.focus) return now.focus.map((v) => v * who.len); const l = place(4, [0, -0.05, 0]), r = place(9, [0, -0.32, 0]); return l.map((v, i) => (v + r[i]) / 2) }
  const ana = {
    who, light, samples: SAMPLES, triangles: person.triangles,
    get task() { return now },
    /** Go to another task: the same person, light and camera, another skill. */
    async change(name, options = {}) { const next = await tasks[name](who, options); await person.wear(next.rest, next.real); now.close?.(); now = next; turn = turned(); drawn = null; Object.assign(person.live.reflex.signal, quiet); asked = {}; ana.advance(0) },
    close() { now.close?.() },
    /** Where the skin of head and neck comes from: 'mesh' or 'analytic' (analytic-head.js). */
    async skinFrom(name) {
      if (!['mesh', 'analytic'].includes(name)) throw Error('No such form of the head: ' + name)
      person.skinForm = name === 'analytic' ? await functions() : null
    },
    /** What she wears: { shirt, trousers, shoes } with the names of wardrobe.js. Resolves when the picture has it. */
    dress: (choice) => person.dress(choice),
    /** f: called when the clothes went to another body. */
    onFit(f) { person.onFit = f },
    get wearing() { return person.wearing },
    /** Load the head from distance functions and give it back; the picture does not change. */
    functions,
    /** Her toes for an editor: { set(toes), settled(), stats } (foot-editor.js). changed(): a new picture is necessary. */
    async toes(changed) { if (!skinTable) throw Error('Her feet need the picture by layers.'); await person.bodyForm('skin', skinTable); return person.editFeet(changed) },
    feetRays: (a, b) => person.feetRays(a, b),
    get skinForm() { return person.skinForm ? 'analytic' : 'mesh' }, get analytic() { return analytic },
    /** The picture parts that are drawn: clothes, head, hair. */
    layers: {
      /** clothes, head, hair; skin, fat, muscle, bone (body.js, loaded when it is first needed). Returns when the change can be seen. */
      async set(name, value) {
        if (name === 'field') { // the head and neck as signed distance in place of the mesh of the face (a proof: head-field.js)
          if (+value && !field) field = await (await import('./head-field.js')).createHeadField({ ...host, light }, person, now.rest)
          if (+value && painted) await (ready.field ??= field.paintWith(painted))
          person.shows.field = field && +value ? 1 : 0; return
        }
        want[name] = +value
        if ((BODY.includes(name) || (name === 'clothes' && +value < 1)) && !bare) await loadBody()
        for (const [k, v] of Object.entries(want)) { if (k in person.shows && k !== 'clothes') person.shows[k] = v; if (bare && (BODY.includes(k) || k === 'clothes')) bare.layers.set(k, v) }
        if (bare) { const s = bare.layers.shows; Object.assign(person.shows, { clothes: s.clothes, hands: s.hands, head: Math.min(s.head, want.head ?? 1) }) } else if ('clothes' in want) person.shows.clothes = want.clothes
      },
      get shows() { return { ...person.shows, ...bare?.layers.shows } },
      /** Cut plane and picture of the steps for the distance field, see skin-shell.js. */
      look(o) { field?.look(o) },
      get field() { return field },
      /** Load the bones below the neck (body-bones.js). They are drawn when a layer over them is away. */
      async bones() { inner ??= await (await import('./body-bones.js')).createBodyBones({ ...host, light }, now.rest) },
      get bodyBones() { return inner },
      /** Load the muscles, tendons and fascia below the head; they need the bones. */
      async muscles(what) { flesh ??= await (await import('./body-bones.js')).createBodyMuscles({ ...host, light }, { ...what, breath: inner?.breath }) },
      get bodyMuscles() { return flesh },
      get tissue() { return bare?.tissue ?? null },
      /** The soft body, when it is loaded: { stats } (soft-body.js); softly: a promise of it. */
      get soft() { return soft }, softly,
    },
    /** The picture by layers, for the part nodes of the compositor. table: { layout, targets } of look.js. body: also the layers under the clothes. form: the source of the skin of the head, 'mesh' or 'analytic'. */
    nodes: {
      async prepare({ layout, targets }, body, form = 'mesh', list = null) {
        const own = { wgsl: layered(2), layout, targets, hair: { wgsl: layered(1) + UNFILM, layout, targets } }; skinTable = own
        await (ready.person ??= Promise.all([person.paintWith(own), things.paintWith(own)]))
        // Pictures go on while this waits: the head changes its form in show(), when all shaders are there.
        if (form === 'analytic') await (await functions()).paintWith({ ...own, wgsl: layered(3) })
        ring2 = await (ready.ring ??= beatRing(host.device, targets[0].format, light, host.make, SAMPLES, { out: LEVELS_LAYERED, more: targets.slice(1) }))
        painted = { wgsl: layered(3), layout, targets }
        if (person.shows.field) await (ready.field ??= field.paintWith(painted))
        if (inner) await (ready.inner ??= inner.paintWith(painted))
        if (flesh) await (ready.flesh ??= flesh.paintWith(painted))
        if (body) { await loadBody(); await (ready.body ??= bare.layers.paintWith(own)) }
        // The stored forms of her body load with the first picture that needs them. After the inside, because that decides which ones.
        if (list) { const p = plan(list, body); await Promise.all([(p.skin || p.shade === 'skin') && 'skin', p.fat && 'fat', p.linen && 'underwear'].filter(Boolean).map((kind) => person.bodyForm(kind, own).catch((e) => { if (kind === 'underwear') garment = false; else if (kind === 'skin') bodied = false; throw e }))) }
      },
      /** False when the file of the underwear, or that of her skin, did not load: then the world says so, and her clothes stay on (resolveFigure). */
      get garment() { return garment }, get bodied() { return bodied },
      /** What of her body is in the picture now. */
      get drawn() { return { skin: !!person.body, fat: !!person.fat, underwear: !!person.linen } },
      /** True when she holds something: then the layer of carried items has data. */
      get carries() { return things.carried },
      /** list: resolveFigure(), the same as for prepare(); null: back to the usual picture. The bare skin and the fat of the body are held back (docs/one-platform.md). */
      show(list, body) {
        if (!list) { if (nodes) { nodes = null; person.skinForm = null; person.body = person.fat = person.linen = person.shade = null; bare?.layers.show(null); Object.assign(person.shows, { clothes: 1, hands: 1, head: 1, hair: 1, bald: false }) } return }
        const p = plan(list, body), { on } = p; nodes = { on, body, inside: p.inside }
        person.skinForm = list.find((l) => l.id === 'skin').ops.form ? analytic : null
        analytic?.look({ parts: list.find((l) => l.id === 'skin').ops.form?.parts >= 0.5 })
        { const uncut = (id) => { const l = list.find((x) => x.id === id); return l.clear > 0 && !l.ops.cut }; person.wholeSkin = uncut('skin'); person.wholeLinen = uncut('underwear'); person.wholeFat = uncut('fat') }
        person.body = p.skin; person.fat = p.fat; person.linen = p.linen; person.shade = p.shade; person.shirtCut = !!list.find((l) => l.id === 'shirt').ops.cut
        if (body) bare.layers.show({ skin: 0, fat: 0, underwear: 0, muscle: on.muscles, sheet: on.sinew, bone: Math.max(on.bones, on.joints, on.sinew) })
        Object.assign(person.shows, { clothes: Math.max(on.shirt, on.trousers) > 0.6 ? 1 : 0, hands: +(on.skin > 0.6), head: +(on.skin > 0.6), hair: on.hair, bald: on.hair <= 0 })
      },
      render(pass, table) { person.renderLayered(pass, nodes.on, table, person.shows.field && field.layered && !person.skinForm ? field : null); if (nodes.inside && inner.painted) { inner.renderLayered(pass, nodes.on, table); flesh?.renderLayered(pass, nodes.on, table) } things.renderLayered(pass, table); if (nodes.body) { pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(2, table); bare.layers.renderLayered(pass) } },
      after(pass, table) { if (now.beat) ring2.draw(pass); things.afterLayered(pass, table); if (nodes.on.hair) person.renderLoose(pass, table) },
    },
    /** Physics, reflexes and face. */
    advance(dt) { passed += dt; now.advance(dt); { const own = now.expression ?? asked, rest = now.resting ?? calmFace; person.live.reflex.resting = rest; person.live.reflex.extra = mix.step(dt, own, rest) ?? own } person.mesh.userData.signal = now.mood; person.use = now.use ?? 0; follow(dt); if (eye) seen(eye); person.move(dt, links(), now.signals, now.fingers); bare?.advance(dt) },
    get state() { return now },
    /** Her breath, one for all layers and for the clothes, also in the usual picture: one number for the shaders. It stops with the pause. hold: for checks, stay at this amount; null: breathe. */
    breath: { get air() { return air }, get rate() { return breath.rate }, hold(amount) { held = amount } },
    /** Activation of face muscles (0 to 1, or [left, right]); the reflexes go on. */
    express(set) { asked = { ...set } },
    /** Several expressions together, over the face of any task: { held, set({ name: amount }), flash(name) } (expression-mix.js). */
    mix,
    get face() { return person.live },
    /** A push along [x, z]; the face is startled. */
    push(size, way) { now.push(size, way); person.live.push(Math.min(1, (size / 70) * 1.2)) },
    /** The point that a camera looks at, in metres of the world. */
    pivot(part) { if (part === 'face') return place(16, [0.02, 0.06, 0]); if (part === 'hands') { const h = hold(); h[1] += 0.27; return h } // between hands and face
      if (part === 'trunk') return place(0, [0, 0.24, 0])
      if (part === 'feet') { const a = place(12, [0.04, 0, 0]), b = place(15, [0.04, 0, 0]); return a.map((v, i) => (v + b[i]) / 2) }
      const c = place(0, [0, 0, 0]); c[1] = Math.max(0.35, c[1] * 0.74); return now.beside ? c.map((v, i) => v + now.beside[i]) : c },
    point: place,
    /** Where the front of the head points on the floor, in rad, without the turn to the viewer: a camera placed with it does not chase the head. */
    get heading() { return Math.atan2(-now.links[201], now.links[195]) },
    /** The place between her eyes, in the world: a camera at this height sees the eyes level. */
    eyesAt() { const e = person.live.head.face.eyes; return place(16, [0, 1, 2].map((k) => (e[0].at[k] + e[1].at[k]) / 2 - now.rest[16][k])) },
    /** The turn of the head to the viewer: to her right, up, in rad (head-turn.js). */
    get turned() { return turn.angles },
    /** Buffers for this picture. frame: { eye, rt, up, fw, f }. */
    pose(frame, width, height) { view = [width, height]; eye = frame.eye.slice(0, 3); if (!met) { met = true; for (let i = 0; i < 40; i++) follow(0.05); seen(eye); person.move(0, links(), now.signals, now.fingers); for (let i = 0; i < 12; i++) person.live.live(0.05, links(), now.signals) } seen(eye); const c = ana.pivot('body'); light.follow(eye, c[0], c[2]); light.aim(c[0], c[2]); const dt = passed; passed = 0; air = breath.advance(dt, effort(now.muscles)); air = held ?? now.breathe?.(air) ?? air; person.update(frame, width, height, air); things.update(now.things ?? [], who.len); if (open()) bare.update(person.matrices, now.muscles); if (person.shows.field) field.update(); { const all = nodes?.inside ? inner.update(person.matrices, !!now.real, nodes.on.shoes > 0, air) : null; soft?.update(person.matrices, all, now.rest, dt, nodes ? +(nodes.on.trousers > 0.6) : 1); if (all) flesh?.update(all, now.muscles, dt, person.matrices, air, nodes.on) } if (now.beat) (nodes ? ring2 : ring).update([0, 0], now.beat) },
    shadow(cmd, table = null) { person.skinForm?.update(cmd); if (nodes) person.placeSuit(cmd, table, view); if (nodes?.inside) flesh?.settle(cmd); const pass = light.open(cmd); if (nodes && table) person.shadowLayered(pass, nodes.on, table); else person.shadow(pass); if (nodes?.inside && nodes.on.skin < 1) { inner.shadow(pass, nodes.on); flesh?.shadow(pass, nodes.on) } if (nodes && nodes.on.bones > 0 && nodes.on.skin < 1 && person.shows.field) field.shadow(pass); if (!nodes || nodes.on.carried > 0.6) things.shadow(pass); if (open()) bare.layers.shadow(pass); pass.end(); if (person.shows.field) field.prepare(cmd, ...view) },
    /** In a pass of the format of the host, depth32float ('greater'), four samples. */
    /** start: with the tone of the start look (look.js). */
    render(pass, start) { person.render(pass, person.shows.field && !person.skinForm ? field : null, start); things.draw(pass); if (open()) bare.layers.render(pass) },
    /** What the task shows on the floor; call it after the floor. */
    after(pass) { if (now.beat) ring.draw(pass); things.after(pass); if (person.shows.head && person.shows.hair) person.renderLoose(pass) },
    measure: () => person.measure(),
    /** The mesh at rest and the matrices of the figure, for checks. */
    get mesh() { return person.mesh },
    get personMatrices() { return person.matrices },
    get strands() { return person.hair.count2 },
  }
  ana.advance(0)
  return ana
}
