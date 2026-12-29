// The controls of #ana: a row of tasks, the few buttons of the present task, a strip that the task can draw, and its settings. A task (src/engine/ana/) says
// what it has: actions [{ id, label(), on?(), run(ana) }] and settings [{ id, label, range | choices | check | file | write (a line of text, its greatest length; enter(ana): the key Enter) | nothing (a button), get, set | run }, or { id, text }: one line to read].
import { describe, Speaker } from './ana-words.js'
const make = (tag, set = {}, ...kids) => { const e = Object.assign(document.createElement(tag), set); e.append(...kids); return e }

export function setupAna(player, { live, setView }) {
  const $ = (id) => document.getElementById('ana-' + id)
  let route = null, task = null, buttons = [], fields = [], notice = null
  const tell = (text) => { notice = { text, until: performance.now() + 8000 } }
  const wake = () => { live(); if (player.paused) document.getElementById('play').click() }
  // What lies over the middle of the screen, where she stands: the bar at the top; the buttons and an open sheet at the bottom.
  const ABOVE = ['header .tools'], BELOW = ['#ana-actions', '#scene-footer', '#person-layers', '#live-panel', '#anat-panel']
  // Said only when it takes a while: most changes are there in the next picture.
  let slow = 0
  const busy = (on) => { clearTimeout(slow); if (on) slow = setTimeout(() => { $('loading').hidden = false }, 300); else $('loading').hidden = true }
  let looked = 0
  // The list of layers lies over the picture, is not clear, and on a phone goes from side to side down to the end: nothing under it needs to be drawn. 2 % and its round corners stay.
  const sheet = () => document.getElementById('person-layers')
  let covered = 1
  function cover() {
    const r = sheet()?.getBoundingClientRect(), c = player.canvas.getBoundingClientRect()
    covered = r?.height && c.height && r.left <= c.left + 1 && r.right >= c.right - 1 && r.bottom >= c.bottom - 1 ? Math.min(1, (r.top - c.top) / c.height + Math.max(0.02, 18 / c.height)) : 1
    player.stillFrame = null // a still picture is drawn again
  }
  const watch = globalThis.ResizeObserver && new ResizeObserver(cover); let watched = null
  // The browser shows the picture without its lower part until the first whole one is ready. So the closed list stays in sight until then (.leaving in person-panel.css).
  let leaving = 0
  const gone = () => { clearTimeout(leaving); leaving = 0; watched?.classList.remove('leaving') }
  const closes = globalThis.MutationObserver && new MutationObserver(() => {
    if (!watched.hidden) return gone()
    if (covered < 1 && player.canvas.isConnected) { player.stillFrame = null; watched.classList.add('leaving'); clearTimeout(leaving); leaving = setTimeout(gone, 700) }
  })
  let asked = 0
  const whole = () => { if (!leaving || asked === leaving) return 1; const mine = (asked = leaving); setTimeout(() => player.stage.device.queue.onSubmittedWorkDone().catch(() => {}).then(() => requestAnimationFrame(() => requestAnimationFrame(() => mine === leaving && gone())))); return 1 }
  function measure() {
    const now = performance.now(); if (now - looked < 200 || player.immersive || document.querySelector('#node-editor[open]')) return // the picture is in the editor
    looked = now
    const { left, top, width, height } = player.canvas.getBoundingClientRect(); if (!height) return
    const middle = (q) => { const e = document.querySelector(q), r = e && !e.hidden && e.getBoundingClientRect(); return r && r.height && r.left < left + width * 0.58 && r.right > left + width * 0.42 ? r : null }
    const ends = (list, side) => list.map(middle).filter(Boolean).map((r) => (r[side] - top) / height)
    const free = { top: Math.max(0, ...ends(ABOVE, 'bottom')), bottom: Math.min(1, ...ends(BELOW, 'top')) }, old = route.free
    if (free.bottom - free.top < 0.2 || (old && Math.abs(old.top - free.top) + Math.abs(old.bottom - free.bottom) < 0.01)) return
    const seen = route.seen
    route.refit(free, player.camera.position, player.controls.target)
    if (route.seen !== seen) player.resize()
  }
  // The same in words: a live line for her state, a description of the scene on the 3D view.
  const speaker = new Speaker((text) => { $('said').textContent = text })
  function words() {
    const text = describe({ task: route.ana.state.cleanup ? 'picnic' : route.ana.state.name, place: route.place, view: route.part, trial: route.ana.state.trial })
    if ($('scene').textContent !== text) $('scene').textContent = text
  }
  function refresh() {
    words()
    for (const [b, a] of buttons) {
      const text = a.label()
      if (b.textContent !== text) b.textContent = text
      if (a.on) b.setAttribute('aria-pressed', String(!!a.on()))
    }
    // a task can change a value itself, for example the tempo with a new song
    for (const [input, s] of fields) if (input !== document.activeElement && !(performance.now() - input.touched < 2000) && input.value !== String(s.get())) input.value = s.get()
  }
  function setting(s, ana) {
    if (s.text) return make('p', { id: 'ana-' + s.id, textContent: s.text })
    if (s.run) return make('button', { id: 'ana-' + s.id, textContent: s.label, onclick: () => { wake(); s.run(ana) } })
    const label = make('label', {}, make('span', { textContent: s.label }))
    let input
    if (s.choices) {
      input = make('select', {}, ...s.choices.map(([value, text]) => new Option(text, value)))
      input.value = s.get(); input.onchange = () => { s.set(input.value); refresh() }
    } else if (s.write) {
      input = make('input', { type: 'text', maxLength: s.write, autocomplete: 'off', enterKeyHint: 'go' }); input.value = s.get(); input.oninput = () => s.set(input.value)
      input.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { input.blur(); wake(); s.enter?.(ana); refresh() } } // blur: the keyboard of a phone goes away
    } else if (s.file) { input = make('input', { type: 'file', accept: s.file }); input.onchange = () => input.files[0] && s.set(input.files[0]) }
    else if (s.range) { const [min, max, step] = s.range; input = make('input', { type: 'range', min, max, step }); input.value = s.get(); input.oninput = () => { input.touched = performance.now(); s.set(+input.value) } }
    else { input = make('input', { type: 'checkbox', checked: s.get() }); input.onchange = () => s.set(input.checked) }
    if (s.choices || s.range || s.write) fields.push([input, s])
    input.id = 'ana-' + s.id; label.append(input); return label
  }
  /** Several expressions together, in every task: a slider for each, and a button that shows it for half a second. */
  let mixOpen = false
  function mixer(ana) {
    const box = make('details', { id: 'ana-mix', open: mixOpen, ontoggle: () => { mixOpen = box.open } }, make('summary', { textContent: 'Mix expressions' }))
    for (const n of route.expressions) {
      const id = 'mix-' + n.toLowerCase().replaceAll(' ', '-')
      box.append(make('div', { className: 'ana-mix-row' }, setting({ id, label: n, range: [0, 1, 0.05], get: () => ana.mix.held[n] ?? 0, set: (v) => { wake(); route.express({ [n]: v }) } }, ana), make('button', { textContent: 'Flash', ariaLabel: n + ', for half a second', onclick: () => { wake(); ana.mix.flash(n) } })))
    }
    box.append(make('button', { id: 'ana-mix-clear', textContent: 'All to zero', onclick: () => { route.express(Object.fromEntries(route.expressions.map((n) => [n, 0]))); refresh() } }))
    return box
  }
  function build() {
    const { ana } = route
    task = ana.state; fields = []
    $('tasks').replaceChildren(...route.tasks.map(([id, text, view]) => { const b = make('button', { textContent: text, onclick: async () => { await route.choose(id); if (route.ana.state.name === id) setView(view) } }); b.dataset.task = id; b.setAttribute('aria-pressed', String(id === task.name)); return b }))
    // On a phone the row slides: the present task is in sight.
    { const row = $('tasks'), b = row.querySelector('[aria-pressed="true"]'); if (b) row.scrollLeft = b.offsetLeft + b.offsetWidth / 2 - row.clientWidth / 2 }
    const face = { id: 'face', label: () => (route.part === 'face' ? 'Body' : 'Face'), on: () => route.part === 'face', run: () => setView(route.part === 'face' ? 'whole' : 'face') }
    // The list of her layers (person-panel.js).
    const layers = { id: 'layers', label: () => 'Anatomy', run: () => document.getElementById('layers').click() }
    buttons = [...task.actions, face, layers].map((a) => [make('button', { className: 'glass', id: 'ana-' + a.id, onclick: async () => { if (a !== face && a !== layers) wake(); await a.run(ana); refresh() } }), a])
    const main = task.settings.filter((s) => s.main).map((s) => { const e = setting(s, ana); e.className = 'glass'; return e })
    $('buttons').replaceChildren(...main, ...buttons.map(([b]) => b))
    const where = setting({ id: 'place', label: 'Place', choices: route.places, get: () => route.place, set: (v) => route.move(v) }, ana)
    $('settings').replaceChildren(...(task.note ? [make('p', { id: 'ana-note', textContent: task.note })] : []), where, ...task.settings.filter((s) => !s.main).map((s) => setting(s, ana)), mixer(ana), ...Object.entries(route.wardrobe).map(([k, w]) => setting({ id: 'wear-' + k, label: w.label, choices: w.choices, get: () => ana.wearing[k], set: (v) => route.wear({ [k]: v }) }, ana)), setting({ id: 'slow', label: 'Slow', check: true, get: () => !!route.slow, set: (v) => (route.slow = v) }, ana), setting({ id: 'field', label: 'Head skin as distance field', check: true, get: () => !!ana.layers.shows.field, set: async (v) => { try { await ana.layers.set('field', +v) } catch (e) { console.error(e); tell('The distance field did not load') } player.world.revision++ } }, ana))
    $('strip').hidden = !task.strip
    refresh()
  }
  document.addEventListener('visibilitychange', () => route?.ana.state.awake?.(!document.hidden && !player.paused))
  document.getElementById('play').addEventListener('click', () => setTimeout(() => route?.ana.state.awake?.(!player.paused)))
  return (next) => {
    route = next?.ana ? next : null
    $('actions').hidden = $('settings').hidden = !route
    for (const id of ['tasks', 'buttons', 'settings']) $(id).replaceChildren()
    buttons = []; fields = []; notice = null
    busy(false)
    if (route) player.canvas.setAttribute('aria-describedby', 'ana-scene')
    else { player.canvas.removeAttribute('aria-describedby'); $('said').textContent = $('scene').textContent = '' }
    if (!route) return
    build()
    route.onLoading = busy
    if (watch && watched !== sheet()) { watched = sheet(); if (watched) { watch.observe(watched); watch.observe(player.canvas); closes?.disconnect(); closes?.observe(watched, { attributeFilter: ['hidden'] }) } }
    // The share of the height, from the top, that must be drawn. All of it for a picture that somebody keeps, in a headset, in the editor and for another size than that of the page.
    route.cover = (w, h) => (covered >= 1 || route.whole || player.immersive || !watched || watched.hidden || w !== player.canvas.width || h !== player.canvas.height || !player.canvas.isConnected || document.querySelector('#node-editor[open]') ? whole() : covered)
    route.onAsk = (view, there) => { if (!there) { setView(view); refresh() } }
    route.onTask = () => { notice = null; build() }
    route.onView = refresh
    route.onFault = (name) => { tell((route.tasks.find(([id]) => id === name)?.[1] ?? 'The ' + name) + ' did not load') }
    if (route.notice) tell(route.notice)
    // The camera and its pivot go with her, so that a step or a fall stays in the picture.
    route.onStep = (d) => { for (const v of [player.camera.position, player.controls.target]) v.set(v.x + d[0], v.y + d[1], v.z + d[2]) }
    route.onState = (state) => {
      const place = document.getElementById('place')
      if (notice?.until < performance.now()) notice = null
      const text = notice?.text ?? state.status ?? state.says
      if (place.textContent !== text) { place.textContent = text; refresh() }
      if (!state.quiet) speaker.step(text, performance.now() / 1000) // not over her own voice
      state.strip?.($('strip'))
      measure()
    }
  }
}
