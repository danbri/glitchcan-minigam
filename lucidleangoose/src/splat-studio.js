import { Group, Color, Matrix4, Vector3 } from 'three'
import {
  createElement,
  Plus,
  Copy,
  Trash2,
  Undo2,
  Redo2,
  Download,
  X,
  FolderOpen,
  Blend,
  Scissors,
  Crosshair,
  Check,
  ArrowDown,
  Wind,
  MessageCircle,
  ArrowUp,
  RotateCcw,
  ChevronRight,
  RotateCw,
  Camera,
  Layers,
} from 'lucide'
import { createSplats, decodeSplat, decodeCompressedPly } from './engine/splats.js'
import { MAX_SPLATS, decodeSplatCsv, encodeSplat } from './engine/splat-formats.js'
import { decodeSog } from './engine/splat-sog.js'
import { splatLibrary, splatAsset } from './engine/splat-library.js'
import {
  magpieViews,
  magpieLibrary,
  createMagpieScene,
  createMagpieMotion,
  importMagpieModel,
  CLIP_NAMES,
  effects,
} from './engine/magpie.js'
import { scrubNumber } from './scalar-scrub.js'
import './splat-studio.css'

function framing(view) {
  if (view === 'critters') return { camera: [1.14, 2.85, 8.74], target: [0, -0.1, 0] }
  if (['ghost', 'garden', 'chorus'].includes(view))
    return { camera: [0, 0.21, 8.75], target: [0, 0.12, 0] }
  return { camera: [0.8, 0.35, 10.4], target: [0.12, 0.17, 0] }
}
let pendingBake
export function queueSplatBake(doc) {
  pendingBake = doc
}

export async function buildSplats(world, doc) {
  const library = magpieLibrary()
  const view = new URLSearchParams(globalThis.location?.hash.split('?')[1]).get('view')
  const bake = view === 'bake' ? pendingBake : undefined
  if (bake) pendingBake = undefined
  if (Object.hasOwn(magpieViews, view)) doc = await createMagpieScene(view, library)
  else if (doc) await library.prepare(doc)

  const group = world.add('Gaussian splats', new Group())
  world.scene.background = new Color(0x101e33)
  let mesh,
    motion,
    elapsed = 0
  world.studio = splatLibrary(doc, (data, doc, instances) => {
    const nextMotion = createMagpieMotion(doc, { instances, rest: data, library })
    if (nextMotion.moving) data = nextMotion.update(0)

    // One sorted cloud ensures correct overlap, even across asset boundaries.
    if (mesh?.splatCount === data.length / 14) mesh.setData(data)
    else {
      const next = createSplats(data)
      if (mesh) {
        group.remove(mesh)
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      group.add(next)
      mesh = next
    }
    motion?.dispose()
    motion = nextMotion
    elapsed = 0
    world.scene.background.set(
      doc.view === 'critters'
        ? 0x0b2635
        : doc.view === 'garden'
          ? 0x0e2426
          : ['ghost', 'chorus'].includes(doc.view)
            ? 0x0a1021
            : 0x101e33,
    )
    world.revision++
  })
  if (bake) world.studio.replace(bake)
  world.cleanups.push(() => motion.dispose())
  world.studio.library = library
  world.studio.motion = () => motion
  world.studio.pushPose = (index, packet) => motion.pushPose(index, packet)
  world.studio.stopPhysics = () => {
    motion.stop()
    mesh.setData(motion.data)
    world.revision++
  }
  // Find a projected centre rather than a mesh triangle. Work directly
  // from the renderer's packed records, with no duplicate CPU cloud.
  world.studio.pick = (camera, x, y, width, height) => {
    if (!group.visible) return
    mesh.updateWorldMatrix(true, false)
    camera.updateMatrixWorld()
    const mvp = new Matrix4()
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(mesh.matrixWorld)
    const p = new Vector3()
    const rows = mesh.material.uniforms.gaussians.value.image.data
    let nearest = -1,
      best = 18 ** 2
    for (let i = 0; i < mesh.splatCount; i++) {
      const j = i * 16
      if (rows[j + 15] < 0.015) continue
      p.fromArray(rows, j).applyMatrix4(mvp)
      if (p.z < 0 || p.z > 1) continue
      const d = (((1 + p.x) * width) / 2 - x) ** 2 + (((1 - p.y) * height) / 2 - y) ** 2
      if (d < best) {
        best = d
        nearest = i
      }
    }
    if (nearest < 0) return
    const { assets, objects } = world.studio.scene
    for (const [index, obj] of objects.entries()) {
      const count = assets[obj.asset].data.length / 14
      if (nearest < count * obj.copies) return { index, start: nearest % count }
      nearest -= count * obj.copies
    }
  }
  world.animate((t, dt) => {
    // Limit skinning and re-uploads independently of camera and headset FPS.
    if (motion.moving && group.visible) {
      elapsed += dt
      const rate = mesh.splatCount > 45000 ? 18 : mesh.splatCount > 12000 ? 24 : 60
      if (elapsed >= 1 / rate - 1e-6) {
        mesh.setData(motion.update(elapsed))
        elapsed = 0
      }
    }
    group.rotation.y = motion.angle + 0.08 * Math.sin(0.74 * t)
    group.position.y = 0.034 * Math.sin(1.4 * t)
  })
  world.fieldView = () => ({ environment: 'portrait', programs: [] })
  return {
    ...framing(world.studio.scene.view),
    fov: 41,
    portraitZoom: 25,
    near: 0.01,
    far: 150,
    min: 0.3,
    max: 100,
    free: true,
    lucid: true,
  }
}

function el(tag, text) {
  const node = document.createElement(tag)
  if (text != null) node.textContent = text
  return node
}
function button(id, icon, label, fn, show = false) {
  const b = el('button')
  b.id = 'splat-' + id
  b.setAttribute('aria-label', label)
  b.title = label
  b.append(createElement(icon, { 'aria-hidden': true }))
  if (show) b.append(el('span', label))
  b.onclick = fn
  return b
}

export function splatStudio(player, report) {
  let studio,
    range = null
  const panel = el('section')
  panel.className = 'ss-panel glass'
  panel.id = 'splat-studio'
  panel.setAttribute('aria-label', 'Splat studio')
  panel.hidden = true
  const toggle = button('toggle', Blend, 'Splat studio', () => show(panel.hidden), true)
  toggle.className = 'glass'
  toggle.setAttribute('aria-controls', panel.id)
  toggle.hidden = true
  const actions = el('div')
  actions.id = 'splat-actions'
  actions.hidden = true
  const views = Object.keys(magpieViews)
  const nextView = button('next', ChevronRight, 'Next splat scene', () => {
    const i = views.indexOf(studio.scene.view)
    loadScene(views[(i + 1) % views.length])
  })
  function animate(fn) {
    if (!studio) return
    run(() => {
      fn(studio.motion())
      if (player.paused) document.getElementById('play')?.click()
    }, true)
  }
  const gust = button('gust', Wind, 'Toss critters', () => animate((m) => m.toss()))
  const turn = button('turn', RotateCw, 'Next speaker', () => animate((m) => m.next()))
  for (const b of [gust, turn, nextView]) b.className = 'glass'
  actions.append(toggle, gust, turn, nextView)
  document.querySelector('footer .title').append(actions)
  document.body.append(panel)
  const toolbar = el('div'),
    contents = el('div'),
    bar = el('div')
  toolbar.className = bar.className = 'ss-bar'
  contents.className = 'ss-contents'
  const undo = button('undo', Undo2, 'Undo', () => run(() => studio.undo()))
  const redo = button('redo', Redo2, 'Redo', () => run(() => studio.redo()))
  const close = button('close', X, 'Close studio', () => show(false))
  toolbar.append(el('h2', 'Splat studio'), undo, redo, close)
  const pick = button('pick', Crosshair, 'Pick nearest splat on canvas', () => {
    picking(!panel.classList.contains('ss-pick'))
  })
  function picking(on) {
    panel.classList.toggle('ss-pick', on)
    pick.setAttribute('aria-pressed', String(on))
    document.body.classList.toggle('ss-crosshair', on)
  }
  player.canvas.addEventListener('click', (e) => {
    if (!studio || !panel.classList.contains('ss-pick') || player.suspended) return
    const r = player.canvas.getBoundingClientRect()
    const hit = studio.pick(player.camera, e.clientX - r.left, e.clientY - r.top, r.width, r.height)
    if (!hit) return
    studio.select(hit.index)
    range = { start: hit.start, count: 1 }
    picking(false)
    draw()
  })
  let busy = false,
    last,
    lastRequest = 0
  async function loadScene(view, append = false) {
    if (!studio || busy) return
    const current = studio,
      token = ++lastRequest
    busy = true
    nextView.disabled = true
    const title = toolbar.querySelector('h2')
    title.textContent = 'Loading…'
    try {
      const doc = await createMagpieScene(view, current.library)
      if (current !== studio || token !== lastRequest) return
      run(() => {
        if (append) studio.append(doc)
        else {
          studio.replace(doc)
          if (location.hash.startsWith('#splats')) history.replaceState(null, '', '#splats?view=' + view)
        }
      })
    } catch (e) {
      if (current === studio) report(e)
    } finally {
      busy = false
      title.textContent = 'Splat studio'
      nextView.disabled = false
    }
  }
  const file = el('input')
  file.id = 'splat-file'
  file.type = 'file'
  file.accept = '.splat,.ply,.json,.csv,.vrm,.glb,.sog,.webp'
  file.multiple = true
  file.hidden = true
  file.onchange = async () => {
    const inputs = Array.from(file.files)
    const input = inputs[0],
      current = studio
    file.value = ''
    if (!input || !current) return
    try {
      if (inputs.length > 1 || /\.sog$/i.test(input.name)) {
        const split = inputs.length > 1
        const data = await decodeSog(split ? inputs : await input.arrayBuffer(), { maxCount: 200000 })
        if (studio === current)
          run(() => studio.import(splatAsset(split ? 'SOG scene' : input.name, data)))
        return
      }
      const payload = await input.arrayBuffer()
      if (studio !== current) return
      if (/\.json$/i.test(input.name)) {
        const doc = JSON.parse(new TextDecoder().decode(payload))
        if (doc.meridianWorld === 'splats') {
          await current.library.prepare(doc)
          if (studio === current) run(() => studio.replace(doc))
        } else run(() => studio.import(splatAsset(input.name, doc.data ?? doc)))
      } else if (/\.(glb|vrm)$/i.test(input.name)) {
        const asset = await importMagpieModel(input.name, payload)
        if (studio === current) run(() => studio.import(asset))
      } else {
        const data = /\.ply$/i.test(input.name)
          ? decodeCompressedPly(payload)
          : /\.csv$/i.test(input.name)
            ? decodeSplatCsv(new TextDecoder().decode(payload))
            : decodeSplat(payload)
        run(() => studio.import(splatAsset(input.name, data)))
      }
    } catch (e) {
      report(e)
    }
  }
  const open = button('import', FolderOpen, 'Import', () => file.click(), true)
  open.title = 'Open a JSON scene or add a .splat, compressed PLY, SOG v2, 3DGS CSV, GLB or VRM'
  const save = button(
    'save',
    Download,
    'Save JSON',
    () => {
      try {
        const a = el('a')
        a.download = 'splat-studio.json'
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify(studio.scene)], { type: 'application/json' }),
        )
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 30000)
      } catch (e) {
        report(e)
      }
    },
    true,
  )
  const shot = button('snapshot', Camera, 'Export current pose as .splat', () => {
    try {
      const a = el('a')
      a.download = 'lucid-goose.splat'
      a.href = URL.createObjectURL(new Blob([encodeSplat(studio.motion().data)]))
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    } catch (e) {
      report(e)
    }
  })
  bar.append(open, save, shot)
  panel.append(toolbar, contents, file, bar)
  function show(visible) {
    picking(false)
    panel.hidden = !visible
    toggle.setAttribute('aria-expanded', String(visible))
    document.body.classList.toggle('ss-open', visible)
    if (player.view && (visible || player.view.inspector === panel)) {
      player.view.inspector = visible ? panel : null
      player.resize()
    }
    if (visible) {
      draw()
      close.focus({ preventScroll: true })
    }
  }
  function run(fn, keep = false) {
    try {
      fn()
      if (!keep) range = null
      if (!panel.hidden) draw(keep)
      player.stillFrame = null
    } catch (e) {
      report(e)
      draw(true)
    }
  }
  function draw(keep = false) {
    const y = keep ? contents.scrollTop : 0
    contents.replaceChildren()
    undo.disabled = !studio.canUndo
    redo.disabled = !studio.canRedo
    const { objects, assets } = studio.scene
    const obj = studio.object,
      asset = assets[obj.asset],
      count = asset.data.length / 14
    const total = objects.reduce((s, o) => s + (o.copies * assets[o.asset].data.length) / 14, 0)
    const row = (title, ...controls) => {
      const line = el('div')
      line.className = 'ss-row'
      if (title) line.append(el('span', title))
      line.append(...controls)
      contents.append(line)
      return line
    }
    function select(id, label, items, fn) {
      const menu = el('select')
      menu.id = 'splat-' + id
      menu.setAttribute('aria-label', label)
      items.forEach((name, index) => menu.add(new Option(name, String(index))))
      menu.onchange = () => fn(menu.selectedIndex)
      return menu
    }
    function heading(name, info) {
      const head = el('div')
      head.className = 'ss-heading'
      head.append(el('span', name), el('small', info))
      contents.append(head)
      return head
    }
    const active = studio.motion()
    const menu = select(
      'view',
      'Splat scene',
      views.map((k) => magpieViews[k]),
      (i) => loadScene(views[i]),
    )
    menu.selectedIndex = views.indexOf(studio.scene.view)
    if (menu.selectedIndex < 0) {
      menu.add(new Option(studio.scene.title || 'Custom', 'custom'))
      menu.selectedIndex = views.length
      menu.lastElementChild.disabled = true
    }
    row('Scene', menu).classList.add('ss-scene')
    if (active.critters.length || asset.rig || active.speaker != null) {
      const opts = []
      if (active.critters.length)
        opts.push(button('toss', Wind, 'Toss', () => animate((m) => m.toss()), true))
      if (active.speaker != null)
        opts.push(button('speaker', RotateCw, 'Next voice', () => animate((m) => m.next()), true))
      if (asset.rig || active.speaker != null)
        opts.push(
          button(
            'talk',
            MessageCircle,
            'Talk',
            () => animate((m) => m.talk(m.speaker ?? studio.index)),
            true,
          ),
        )
      if (opts.length) row('', ...opts)
    }
    if (asset.rig === 'vrm') {
      const clip = select('clip', 'Motion clip', CLIP_NAMES, (i) =>
        run(() => studio.edit({ clip: CLIP_NAMES[i] }), true),
      )
      clip.selectedIndex = CLIP_NAMES.indexOf(obj.clip || 'wave')
      row('Gesture', clip)
    }
    heading('Composition', total.toLocaleString() + ' splats')
    const source = select(
      'object',
      'Object',
      objects.map(
        (o, i) => i + 1 + ' · ' + assets[o.asset].name + (o.copies > 1 ? ' × ' + o.copies : ''),
      ),
      (i) => run(() => studio.select(i)),
    )
    source.selectedIndex = studio.index
    const del = button('delete', Trash2, 'Remove object', () => run(() => studio.remove()))
    del.disabled = objects.length === 1
    row(
      '',
      source,
      button('duplicate', Copy, 'Duplicate object', () => run(() => studio.duplicate())),
      del,
    )
    const add = select(
      'asset',
      'Asset library',
      assets.map((a) => a.name),
      () => {},
    )
    add.selectedIndex = obj.asset
    row(
      '',
      add,
      button('add', Plus, 'Add', () => run(() => studio.add(add.selectedIndex)), true),
    )

    heading('Selection', count.toLocaleString() + ' in asset').classList.add('ss-selection')
    const ranges = [...asset.parts]
    for (const edit of obj.edits)
      if (!ranges.some((r) => r.start === edit.start && r.count === edit.count))
        ranges.push({
          start: edit.start,
          count: edit.count,
          name: 'Splats ' + (edit.start + 1) + '–' + (edit.start + edit.count),
        })
    const scope = select(
      'scope',
      'Edit selection',
      ['Whole object', ...ranges.map((r) => r.name), 'Custom range…'],
      (i) => {
        range = i === 0 ? null : (ranges[i - 1] ?? { start: 0, count: 1 })
        draw(true)
      },
    )
    if (range) {
      const i = ranges.findIndex((r) => r.start === range.start && r.count === range.count)
      scope.selectedIndex = i < 0 ? ranges.length + 1 : i + 1
    }
    row('', scope, pick)
    function number(id, label, value, { step, min, max, ...drag }) {
      const n = el('input')
      n.type = 'number'
      n.id = 'splat-' + id
      n.setAttribute('aria-label', label)
      n.title = label
      n.step = step
      if (min != null) n.min = min
      if (max != null) n.max = max
      n.value = Number.isInteger(value) ? value : Number(value.toPrecision(6))
      n.onkeydown = (e) => {
        if (e.key === 'Enter') n.blur()
      }
      n.onchange = () => {
        if (!Number.isFinite(n.valueAsNumber) || n.validity.rangeUnderflow || n.validity.rangeOverflow) {
          n.value = value
          return
        }
        drag.commit(n.valueAsNumber)
      }
      scrubNumber(n, drag)
      return n
    }
    if (range) {
      // Keep the focused field mounted during a drag. Selecting a range is
      // local UI state, so only its final bounds need to redraw the panel.
      const start = number('start', 'First splat', range.start + 1, {
        step: 1,
        min: 1,
        max: count,
        preview: (v) => (amount.value = Math.min(range.count, count - v + 1)),
        cancel: () => (amount.value = range.count),
        commit(n) {
          const first = Math.round(n) - 1
          range = { start: first, count: Math.min(range.count, count - first) }
          draw(true)
        },
      })
      const amount = number('count', 'Selection count', range.count, {
        step: 1,
        min: 1,
        max: count - range.start,
        commit(n) {
          range = { start: range.start, count: Math.round(n) }
          draw(true)
        },
      })
      row('First', start, el('span', 'Count'), amount)
    }
    const current = range
      ? obj.edits.find((e) => e.start === range.start && e.count === range.count)
      : obj
    const fields = current
      ? { ...Object.fromEntries(effects.map((k) => [k, 0])), ...current }
      : {
          position: [0, 0, 0],
          rotation: [0, 0, 0],
          scale: 1,
          size: 1,
          tint: '#ffffff',
          opacity: 1,
        }
    const change = (key, value) => run(() => studio.edit({ [key]: value }, range), true)
    const preview = (key, value) => {
      try {
        studio.edit({ [key]: value }, range, true)
        player.stillFrame = null
      } catch (e) {
        report(e)
      }
    }
    function editing(key, toField = (v) => v) {
      return {
        interval: key === 'copies' || total > 50000 ? 100 : 32,
        preview: (v) => preview(key, toField(v)),
        commit: (v) => change(key, toField(v)),
        cancel() {
          if (studio?.object !== obj) return
          studio.cancelPreview()
          player.stillFrame = null
        },
      }
    }
    for (const key of ['position', 'rotation']) {
      const title = key === 'position' ? 'Move' : 'Rotate °'
      row(
        title,
        ...['X', 'Y', 'Z'].map((axis, k) =>
          number(key + '-' + axis, title + ' ' + axis, fields[key][k], {
            step: key === 'position' ? 0.01 : 1,
            span: key === 'position' ? 4 : 180,
            ...editing(key, (value) => {
              const next = fields[key].slice()
              next[k] = value
              return next
            }),
          }),
        ),
      )
    }
    function slider(key, title, min, max, step) {
      const input = el('input')
      input.id = 'splat-' + key
      input.setAttribute('aria-label', title)
      input.type = 'range'
      input.min = min
      input.max = Math.max(fields[key], max)
      input.step = step
      input.value = fields[key]
      const drag = editing(key)
      const exact = number(key + '-value', title + ' value', fields[key], {
        step,
        min,
        max: key === 'opacity' || effects.includes(key) ? 1 : undefined,
        span: Number(input.max) - min,
        ...drag,
        preview(v) {
          input.value = v
          drag.preview(v)
        },
        cancel() {
          input.value = fields[key]
          drag.cancel()
        },
      })
      const initial = exact.value
      const move = (v) => {
        exact.value = v
        drag.preview(v)
      }
      input.oninput = () => move(input.valueAsNumber)
      input.onchange = () => drag.commit(input.valueAsNumber)
      scrubNumber(input, {
        ...drag,
        preview: move,
        cancel() {
          exact.value = initial
          drag.cancel()
        },
      })
      row(title, input, exact)
    }
    slider('scale', 'Scale', 0.001, 3, 0.001)
    slider('size', 'Splat size', 0.01, 3, 0.01)
    slider('opacity', 'Opacity', 0, 1, 0.01)
    const tint = el('input')
    tint.type = 'color'
    tint.id = 'splat-tint'
    tint.setAttribute('aria-label', 'Tint')
    tint.value = fields.tint
    tint.oninput = () => preview('tint', tint.value)
    tint.onchange = () => change('tint', tint.value)
    row(
      'Tint',
      tint,
      button('clear', Check, 'Original', () => change('tint', '#ffffff'), true),
    )
    if (range) {
      const reset = button(
        'reset',
        Undo2,
        'Reset part',
        () => run(() => studio.edit(null, range), true),
        true,
      )
      reset.disabled = !current
      row(
        '',
        reset,
        button('extract', Scissors, 'New asset', () => run(() => studio.extract(range)), true),
      )
    } else {
      heading('Physics', 'Live preview')
      const modes = ['rigid', 'soft', 'static', 'none']
      const mode = select('physics', 'Physics mode', ['Rigid', 'Soft cage', 'Static', 'Off'], (i) =>
        change('physics', modes[i]),
      )
      mode.selectedIndex = modes.indexOf(obj.physics ?? 'rigid')
      const drop = active.simulating
        ? button('stop', RotateCcw, 'Reset', () => run(() => studio.stopPhysics(), true), true)
        : button('drop', ArrowDown, 'Drop', () => animate((m) => m.drop()), true)
      const kick = button('kick', ArrowUp, 'Kick', () => animate((m) => m.kick(studio.index)), true)
      kick.disabled = !active.simulating || ['static', 'none'].includes(obj.physics)
      row('', mode, drop, kick)
      heading('Magpie effects', 'Per object')
      for (const effect of effects) slider(effect, effect[0].toUpperCase() + effect.slice(1), 0, 1, 0.01)
      heading('Swarm', 'Shared prototype')
      const available = Math.floor((MAX_SPLATS - total) / count)
      row(
        'Copies',
        number('copies', 'Copies', obj.copies, {
          step: 1,
          min: 1,
          max: Math.min(4096, obj.copies + available),
          span: Math.max(8, obj.copies),
          ...editing('copies'),
        }),
        el('span', 'Seed'),
        number('seed', 'Seed', obj.seed, { step: 1, span: 64, ...editing('seed') }),
      )
      slider('spread', 'Radius', 0, 8, 0.05)
    }
    heading('Reuse', 'Keep this scene')
    const mix = select(
      'mix',
      'Scene to merge',
      views.map((k) => magpieViews[k]),
      () => {},
    )
    mix.selectedIndex = studio.scene.view === 'critters' ? 0 : 1
    row(
      '',
      mix,
      button('append', Layers, 'Merge', () => loadScene(views[mix.selectedIndex], true), true),
    )
    const info = el(
      'p',
      'Import JSON, .splat, compressed PLY, SOG v2, 3DGS CSV, GLB or VRM. The camera saves the current pose as .splat.',
    )
    info.className = 'ss-help'
    contents.append(info)
    const credits = [...new Set(assets.map((a) => a.credit).filter(Boolean))]
    if (credits.length) {
      const p = el('p', credits.join(' · '))
      p.className = 'ss-help'
      contents.append(p)
    }
    contents.scrollTop = y
  }
  window.addEventListener('keydown', (e) => {
    if (!studio || panel.hidden || player.suspended) return
    if (e.key === 'Escape') show(false)
    if (!(e.ctrlKey || e.metaKey) || e.target.matches('input,select')) return
    if (['z', 'y'].includes(e.key.toLowerCase())) {
      e.preventDefault()
      run(() => (e.shiftKey || e.key.toLowerCase() === 'y' ? studio.redo() : studio.undo()))
    }
  })
  return {
    close() {
      if (!panel.hidden) show(false)
    },
    set(next) {
      show(false)
      studio = next
      last = null
      actions.hidden = !studio
      gust.hidden = !studio?.motion().critters.length
      turn.hidden = studio?.motion().speaker == null
      range = null
      toggle.hidden = !studio
      document.body.classList.toggle('ss-world', !!studio)
    },
    update() {
      if (!studio || last === studio.scene) return
      if (last && last.view !== studio.scene.view) {
        Object.assign(player.view, framing(studio.scene.view))
        player.home()
        const key = studio.scene.view
        if (location.hash.startsWith('#splats'))
          history.replaceState(
            null,
            '',
            Object.hasOwn(magpieViews, key) ? '#splats?view=' + key : '#splats',
          )
      }
      last = studio.scene
      gust.hidden = !studio.motion().critters.length
      turn.hidden = studio.motion().speaker == null
      const heading = document.querySelector('footer h1')
      if (heading) heading.textContent = last.title || 'Splats'
      nextView.title = 'Next · ' + magpieViews[views[(views.indexOf(last.view) + 1) % views.length]]
    },
  }
}
