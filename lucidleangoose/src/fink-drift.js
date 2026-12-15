// Lucid Goose's #titancity as the `drift` WORLD beside a Drift story in foafos (`# WORLD: drift`): the DOM half.
// The shell opens this page with the registry row's url (inklet/finkapp/apps/drift.jsonld: ?drift=1) and adds
// world=1; the story plays in the foafos story runner. The rules (tags, variables, here, the clue dwell) are in
// engine/drift-world.js (no DOM, Node tests); this file connects them to the finkgame SDK and to the city
// (world.driftProps, driftEye, driftWeather, driftSnowing, titanSound in worlds/titan-city.js). It does what Drift
// City's own page did in world mode (drift-city/src/host.js, tales.js worldBeat, worldVar, taleSync, taleHotspots,
// taleFound). Docs: docs/titan-world-20261214.md section 11.12.4; the story-game-sync skill.

import { DRIFT_PLACES, HOUR_OF_LOOK, createDriftStory, createDwell, hereOf, hotDir, nearestHot } from './engine/drift-world.js'

/** Drift's cast (src/expedition/heads.js HEAD_CAST): who speaks a recorded line, by the file's name. */
const CAST = {
  mags: 'Mags · the Cold Tap',
  dex: 'Dex · the Low Orbit',
  oskar: 'Oskar · the Lantern Cellar',
  nuala: 'Nuala Fenn',
  pell: 'Clerk Pell · gate three',
  ruth: 'Ruth · the Warmhouse',
  elder: 'Elder Harriet',
  org: 'The Org',
}
const speakerOf = (url) => CAST[(String(url).split('/').pop().match(/^([a-z]+)-/) ?? [])[1]] ?? null

/**
 * Called by fink-world.js in world mode when the page's address has drift=1. loadSdk: fink-world.js's loader.
 * Returns the adapter's state for tests (window.lucidGoose.finkWorld).
 */
export function attachDriftWorld({ tools, player, loadSdk, sticks = null }) {
  // Drift's worldStart: the city, home (Drift hops to its home destination; #titancity opens on it)
  history.replaceState(null, '', location.pathname + location.search + '#titancity')
  const story = createDriftStory()
  const state = { on: true, drift: true, sdk: null, story: story.state, done: [], errors: [], queue: [], sent: {}, found: [], posts: [], speech: [], faces: [], opened: [], here: null, sound: null }
  const world = () => (player.world?.titanCity ? player.world : null)
  const ready = () => !!(window.ready && world())
  let busy = false

  async function run(c) {
    const w = world()
    if (c.kind === 'place' || c.kind === 'fly') {
      if (!c.id || !DRIFT_PLACES.has(c.id)) {
        // Drift's destinations (`# fly:`) are #titancity's places too (titan-sites.js)
        if (c.kind === 'place') return 'no place ' + c.id
      }
      const eye = w.driftEye()
      if (eye && !eye.moving && (eye.room ?? hereOf(eye)) === c.id) return 'here already'
      return tools.call('titan_go_to', { place: c.id })
    }
    if (c.kind === 'time') {
      // Drift's tale times: dawn is its dusk look (tales.js taleTags)
      const time = { day: 'day', dusk: 'dusk', dawn: 'dusk', night: 'night', snow: 'snow' }[c.value]
      return time ? tools.call('titan_set_time', { time }) : 'no time ' + c.value
    }
    if (c.kind === 'weather') return w.driftWeather(c.value === 'snow' ? true : c.value === 'clear' ? false : null)
    if (c.kind === 'props') return w.driftProps(story.state.props)
    // `# morse:` (Drift's MORSE.override): the masts and the radio key the story's message
    if (c.kind === 'morse') return w.driftMorse?.set(c.value)
  }
  async function pump() {
    if (busy || !ready()) return
    busy = true
    try {
      while (state.queue.length) {
        const c = state.queue.shift()
        try {
          await run(c)
          state.done.push(c)
        } catch (e) {
          state.errors.push({ command: c, error: String(e?.message || e) })
          console.warn('fink-drift:', c, e)
        }
      }
    } finally {
      busy = false
    }
  }

  // ---- recorded lines: one queue, played by the shell (SDK speak), as Drift's taleSpeech in foafos ----
  const lines = { q: [], cur: null, n: 0 }
  function speak(file, text) {
    let url
    try {
      // relative to the story file in Drift's own tree (titan/story/), kept to the page's titan/audio/
      url = new URL(file, new URL('titan/story/x.fink.js', document.baseURI)).href
      if (!url.startsWith(new URL('titan/audio/', document.baseURI).href)) return
    } catch {
      return
    }
    lines.q.push({ url, text })
    if (!lines.cur) nextLine()
  }
  function nextLine() {
    const it = lines.q.shift()
    if (!it) {
      if (lines.cur) state.sdk?.endLive?.()
      lines.cur = null
      return
    }
    lines.cur = { ...it, id: ++lines.n }
    state.speech.push(it.url)
    const who = speakerOf(it.url)
    if (who) post(who, it.text)
    // the speaker's face (Drift's heads.js comms feed): the shell's talkinghead app, opened as this world's companion
    // (SDK openApp; drift.jsonld `companions`); it plays the clip muted for the mouth, the shell plays the sound
    const clip = it.url.split('/').pop().replace(/\.mp3$/, '')
    if (who && /^[a-z]+-[a-z0-9-]{1,40}$/.test(clip)) {
      state.faces.push(clip)
      state.sdk.openApp?.('talkinghead', { line: clip, voice: 'shell' }, lines.cur.id)
    }
    state.sdk.speak(new URL(it.url).pathname.slice(new URL('.', document.baseURI).pathname.length), lines.cur.id)
  }
  function post(who, text) {
    state.posts.push({ who, text })
    state.sdk?.post({ who, text, verb: 'says' })
  }

  // ---- the city to the story: here, hour, snowing; only a change is sent (worldSet) ----
  function set(name, v) {
    if (state.sent[name] === v) return
    state.sent[name] = v
    state.sdk?.setVariable(name, v)
  }
  function sync() {
    const w = world()
    if (!ready() || !state.sdk) return
    pump()
    const eye = w.driftEye()
    if (!eye) return
    // Drift's taleSync: the place nearest the eye now, on the way there too
    const here = eye.room ?? hereOf(eye)
    const was = state.here
    state.here = here
    set('here', here)
    set('hour', HOUR_OF_LOOK[w.titanCity.clock.look] ?? 'day')
    set('snowing', !!w.driftSnowing())
    // a # live scene is read again when you move to another place by yourself (taleSync)
    if (was !== null && was !== here && story.state.live && story.state.scene) state.sdk.reenterScene(story.state.scene)
  }

  // ---- the city's menu and readout in the shell (Drift's host.js hostMenuPublish, hostStatus): sent on a change ----
  const menu = { acts: new Map(), sent: '', status: '' }
  const LOOK_LABEL = { day: 'Amber day', dusk: 'Saturnshine', night: 'Moonglow night', snow: 'Methane snow' }
  function menuTree(w) {
    const acts = new Map()
    const row = (id, label, act, extra = {}) => (acts.set(id, act), { id, label, ...extra })
    const look = w.titanCity.clock.look
    const sound = w.titanSound
    const places = [...DRIFT_PLACES.values()].filter((p) => !p.room)
    const rooms = [...DRIFT_PLACES.values()].filter((p) => p.room)
    const name = (p) => String(p.name ?? p.id).slice(0, 80)
    const items = [
      { id: 'menu/time', label: 'Time of day', detail: LOOK_LABEL[look] ?? look, items: Object.entries(LOOK_LABEL).map(([k, l]) => row('menu/time/' + k, l, () => tools.call('titan_set_time', { time: k }), { checked: look === k })) },
      { id: 'menu/go', label: 'Go to', items: places.slice(0, 120).map((p) => row('menu/go/' + p.id, name(p), () => tools.call('titan_go_to', { place: p.id }), { closes: true })) },
      { id: 'menu/rooms', label: 'Bars and halls', items: rooms.map((p) => row('menu/rooms/' + p.id, name(p), () => tools.call('titan_go_to', { place: p.id }), { closes: true })) },
    ]
    if (sound) items.push(row('menu/sound', 'Sound', () => sound.set(!sound.on), { checked: !!sound.on }))
    // Drift's City map (map.js): the shared compositor's minimap, a top-down view north up (comp=minimap)
    const comp = globalThis.lucidGoose?.compositor
    if (comp) {
      const mapShown = () => comp.get().outputs.some((o) => o.type === 'minimap')
      items.push(row('menu/map', 'City map', () => {
        if (mapShown()) return comp.set(menu.beforeMap ?? 'default')
        menu.beforeMap = comp.get().short
        comp.set('minimap')
      }, { checked: mapShown() }))
    }
    return { items, acts }
  }
  function shell() {
    const w = world()
    if (!ready() || !state.sdk?.setActions) return
    const tree = menuTree(w)
    menu.acts = tree.acts
    const json = JSON.stringify(tree.items)
    if (json !== menu.sent) {
      menu.sent = json
      state.sdk.setActions(tree.items)
      state.menuSent = (state.menuSent ?? 0) + 1
    }
    // the readout: the place, the time of day, where the eye is on Titan (IAU_2015:60600) to about 100 m
    tools
      .call('titan_get_view', {})
      .then((v) => {
        const t = v?.target ?? v?.camera
        const lat = t?.lat ?? t?.latitude,
          lon = t?.lon ?? t?.longitude
        const items = []
        const pl = state.here ? DRIFT_PLACES.get(state.here) : null
        if (pl) items.push({ id: 'where', value: String(pl.name ?? pl.id) })
        items.push({ id: 'time', label: 'Time', value: LOOK_LABEL[w.titanCity.clock.look] ?? w.titanCity.clock.look })
        if (Number.isFinite(lat) && Number.isFinite(lon)) items.push({ id: 'at', label: 'Titan', value: Math.abs(lat).toFixed(3) + '°' + (lat >= 0 ? 'N' : 'S') + ' ' + Math.abs(lon).toFixed(3) + '°' + (lon >= 0 ? 'E' : 'W') })
        const sj = JSON.stringify(items)
        if (sj === menu.status) return
        menu.status = sj
        state.sdk.setStatus(items)
        state.status = items
      })
      .catch(() => {})
  }

  // ---- the clues: a glint where to look, found by looking at it (0.12 rad for 0.8 s) or a tap ----
  let glint = null
  const dwell = createDwell()
  function found(h) {
    const r = story.found(h.v)
    if (!r) return
    state.found.push(h.v)
    state.sent[h.v] = true
    state.sdk.setVariable(h.v, true)
    post('Drift City', 'You notice ' + r.label + '.')
    // Drift's chime on a found clue (audio.js audioChime: four notes from 660 Hz, on the cue bus)
    if (world()?.titanSound?.chime?.()) state.chimes = (state.chimes ?? 0) + 1
    world()?.driftProps(story.state.props)
    if (r.reenter) state.sdk.reenterScene(r.reenter)
  }
  let last = 0
  function hotStep(now) {
    requestAnimationFrame(hotStep)
    const dt = Math.min(0.1, (now - (last || now)) / 1000)
    last = now
    const w = world()
    const hide = () => {
      if (glint) glint.hidden = true
      dwell(null, dt)
    }
    if (!w || !state.sdk || player.paused) return hide()
    const eye = w.driftEye()
    const here = eye && !eye.moving ? eye.room ?? hereOf(eye) : null
    const hot = story.state.hot.filter((h) => h.place === here)
    if (!hot.length) return hide()
    const near = nearestHot(hot, eye.f, (id) => DRIFT_PLACES.get(id)?.yaw ?? 0)
    if (!near || near.angle > 0.6) return hide()
    // the glint on the screen (Drift's #glint): the clue's direction projected by the camera
    const cam = player.camera
    const p = w.driftDirToFrame(eye.x, eye.z, near.dir).multiplyScalar(10).add(cam.position).project(cam)
    if (!glint) {
      glint = document.createElement('button')
      glint.className = 'drift-glint'
      glint.setAttribute('aria-label', 'Something here')
      Object.assign(glint.style, { position: 'fixed', width: '28px', height: '28px', margin: '-14px 0 0 -14px', borderRadius: '50%', border: '0', background: 'radial-gradient(circle, rgba(255,240,200,0.95) 0, rgba(255,210,140,0.5) 35%, rgba(255,200,120,0) 70%)', zIndex: 15, cursor: 'pointer' })
      document.body.append(glint)
    }
    glint.onclick = (e) => {
      e.stopPropagation()
      found(near.h)
    }
    glint.style.left = ((p.x + 1) / 2) * innerWidth + 'px'
    glint.style.top = ((1 - p.y) / 2) * innerHeight + 'px'
    glint.style.opacity = String(Math.max(0, Math.min(1, (0.6 - near.angle) / 0.35)) * 0.9)
    glint.hidden = p.z > 1
    const h = dwell(near, dt)
    if (h) found(h)
  }

  // the direction (frame axes) to look for a clue from where you are: for tools and tests (e2e-titancity-drift.mjs)
  state.hotDir = (v) => {
    const w = world(),
      h = story.state.hot.find((x) => x.v === v),
      eye = w?.driftEye()
    return h && eye ? w.driftDirToFrame(eye.x, eye.z, hotDir(h, DRIFT_PLACES.get(h.place)?.yaw ?? 0)).toArray() : null
  }

  loadSdk()
    .then((MinigameSDK) => {
      const sdk = (state.sdk = new MinigameSDK())
      const apply = (c) => {
        if (!c) return
        if (c.kind === 'voice') {
          if (c.text) post(c.who.charAt(0).toUpperCase() + c.who.slice(1), c.text)
        } else if (c.kind === 'speech') speak(c.src, c.text)
        else state.queue.push(c)
      }
      sdk.onInit((config, vars) => {
        for (const [n, v] of Object.entries(vars ?? {})) apply(story.variable(n, v))
        pump()
      })
      sdk.onVariableChanged((n, v) => {
        apply(story.variable(n, v))
        pump()
      })
      sdk.onStoryBeat((beat, meta) => {
        for (const c of story.beat(beat, meta)) apply(c)
        pump()
      })
      // the shell's answer to openApp (a face for a line): kept for tests and the failed state
      sdk.onOpenApp?.((r) => state.opened.push({ id: r?.id ?? null, ok: !!r?.ok, reason: r?.reason ?? null }))
      sdk.onSpeech((st) => {
        if (!st || !lines.cur || st.id !== lines.cur.id) return
        if (st.error || st.ended) nextLine()
      })
      // pause stops the frames and the city's sound; the master volume sets the sound's level (Drift's host.js)
      sdk.onPause(() => {
        player.paused = true
        world()?.titanSound?.hold?.(true)
      })
      sdk.onResume(() => {
        player.paused = false
        world()?.titanSound?.hold?.(false)
      })
      sdk.onAudio((a) => {
        state.level = a && a.level !== undefined ? a.level : 1
        world()?.titanSound?.setLevel(state.level)
      })
      // the host's two sticks (the drift row's controls: sticks; on-screen, or a gamepad's) move the view, as they
      // steered Drift's drone (Drift's host.js onSticks): the shared navigation (navigation.js, engine/nav-drive.js)
      // The shell's pad needs the controls contract too (fink-minigames.js _probeConformance): without it the shell
      // retracts its pad after the grace period, as for a guest with its own (Drift's host.js answered it).
      if (sticks) sdk.onControls((c) => (state.controls = c ? { provider: c.provider, scheme: c.scheme } : null))
      if (sticks)
        sdk.onSticks((s) => {
          state.sticks = { l: [...s.l], r: [...s.r] }
          sticks(s.l, s.r)
        })
      // Drift's snapshot (its own story saves) is empty in world mode: the runner keeps the story's saves
      sdk.onSnapshot(() => ({ v: 1, saves: {} }))
      sdk.onRestore(() => {})
      setInterval(sync, 500)
      setInterval(shell, 1000)
      // the city's menu as the shell's actions (Drift's host.js hostMenuPublish, hostMenuRun)
      const runAction = (id) => {
        const act = menu.acts.get(id)
        if (act) return Promise.resolve(act()).catch((e) => console.warn('fink-drift menu:', e)).finally(() => ((menu.sent = ''), setTimeout(shell, 60)))
      }
      sdk.onAction(runAction)
      // for the e2e: the shell's action, run as the shell runs it
      state.runAction = runAction
      requestAnimationFrame(hotStep)
      // the registry row's autoplay: the city's sound starts without a tap in this frame (Drift's worldStart)
      const start = setInterval(() => {
        const s = world()?.titanSound
        if (!s) return
        clearInterval(start)
        s.set(true)
          .then(() => (state.sound = 'on'))
          .catch((e) => (state.sound = String(e?.message || e)))
      }, 500)
    })
    .catch((e) => {
      state.on = false
      state.errors.push({ error: String(e?.message || e) })
      console.warn('fink-drift:', e)
    })
  return state
}
