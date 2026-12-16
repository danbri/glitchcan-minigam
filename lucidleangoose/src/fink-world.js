// Lucid Goose as the WORLD beside a FINK story in foafos (`# WORLD: goose place=<id>`): the guest adapter.
// The shell opens this page in its stage frame with ?world=1 (and the story's place=); the story plays in the
// foafos story runner. This file is the DOM half (the finkgame SDK, the world tools, the page's story variables);
// the rules are in engine/story-world.js (no DOM, Node tests). Registry row: inklet/finkapp/apps/goose.jsonld.
// Model: the story-game-sync skill (model C). Design and lessons: docs/multiverse-20261215.md, section 0e.
// Outside a foafos frame (no parent, or no world=1) it does nothing.

import { storyVars } from './engine/story-vars.js'
import { gateState } from './engine/gateway.js'
import { attachDriftWorld } from './fink-drift.js'
import { EVENT_VARS, GOOSE_READS, GOOSE_WRITES, STORY_PLACES, beatCommands, beatScene, createStoryLink, placeAt, storyPlace } from './engine/story-world.js'

/** The shared SDK file, packages/finkgame/src/minigame-sdk.js at the repository root, whatever the build folder. */
function sdkUrl() {
  const p = location.pathname
  const i = p.indexOf('/lucidleangoose/')
  const path = i >= 0 ? p.slice(0, i) + '/packages/finkgame/src/minigame-sdk.js' : '../../packages/finkgame/src/minigame-sdk.js'
  return new URL(path, location.href).href
}
function loadSdk() {
  if (typeof globalThis.MinigameSDK === 'function') return Promise.resolve(globalThis.MinigameSDK)
  return new Promise((ok, no) => {
    const s = document.createElement('script')
    s.src = sdkUrl()
    s.onload = () => (typeof globalThis.MinigameSDK === 'function' ? ok(globalThis.MinigameSDK) : no(Error('no MinigameSDK')))
    s.onerror = () => no(Error('the finkgame SDK did not load: ' + s.src))
    document.head.appendChild(s)
  })
}

/**
 * Called once by main.js before its first navigate(). In world mode it puts the story's place in the address
 * (history.replaceState, so no hashchange) and connects the SDK. Returns the adapter's state for tests
 * (window.lucidGoose.finkWorld), or null outside a foafos world frame.
 */
export function attachFinkWorld({ tools, player, sticks = null }) {
  const q = new URLSearchParams(location.search)
  if (window.parent === window || q.get('world') !== '1') return null
  // the `drift` world (inklet/finkapp/apps/drift.jsonld url ?drift=1): Drift City's protocol on #titancity
  if (q.get('drift') === '1') return attachDriftWorld({ tools, player, loadSdk, sticks })
  // a story drives the world: the gateway at the rank stays shut until the story opens it (engine/gateway.js)
  gateState.story = true
  const start = storyPlace(q.get('place') ?? '') ?? STORY_PLACES[0]
  history.replaceState(null, '', location.pathname + location.search + start.link)

  const state = { on: true, sdk: null, scene: null, here: null, body: null, beats: 0, events: [], done: [], skipped: [], errors: [], queue: [] }
  // The world's story events (story-world.js): #moglob's placed scenes, or a world's own (#titancity's tours)
  const events = () => player.world?.storyEvents ?? player.world?.moglob?.placed ?? null
  const ready = () => !!(window.ready && events())
  // the view with the looked-at point and the body: #titancity's own get_view (titan_get_view), else the shared one
  const viewTool = () => (player.world?.titanCity ? 'titan_get_view' : 'get_view')
  let link = null
  let busy = false
  let placed = null
  let unEvent = null

  async function run(c) {
    if (c.kind === 'place') {
      // Not again to where the person already is: a re-entered scene sends its tags again.
      const view = await tools.call(viewTool(), {})
      if (placeAt(view) === c.id) return 'here already'
      return tools.call('go_to', { link: c.link })
    }
    if (c.kind === 'body') {
      if (c.id === 'titan') return player.world?.titanCity ? 'on titan already' : tools.call('go_to', { link: '#titancity' })
      if (player.world?.body === c.id) return 'on ' + c.id + ' already'
      // Moglob: the gateway's crossing (the dip and Parkie's line; engine/gateway.js), the story's own
      if (player.world?.cross) return player.world.cross(c.id, { by: 'story' })
      return tools.call('go_to', { body: c.id })
    }
    if (c.kind === 'event') return events().request(c.scene, c.event)
    // Drift City's looks (day, dusk, dawn, night, snow) are its own tool's
    if (c.kind === 'time') return tools.call(player.world?.titanCity ? 'titan_set_time' : 'set_time', { time: c.value })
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
          console.warn('fink-world:', c, e)
        }
      }
    } finally {
      busy = false
    }
  }

  // An event seen here: its story variable, then the reader's scene again (as Drift City does with a clue).
  function onEvent({ id, event }) {
    state.events.push(id + '.' + event)
    const name = EVENT_VARS[id + '.' + event]
    if (!name || storyVars.get(name) === true) return
    link?.found(name, true)
    // Before the story's first beat the scene is not known yet: re-enter when it is.
    if (state.scene) state.sdk?.reenterScene(state.scene)
    else state.reenter = true
  }
  // Arrival and the body, once a second; a new world (a link to another scene and back) is subscribed again.
  async function look() {
    if (!ready()) return
    const p = events()
    if (p !== placed) {
      unEvent?.()
      placed = p
      unEvent = p.onEvent(onEvent)
    }
    pump()
    let view
    try {
      view = await tools.call(viewTool(), {})
    } catch {
      return
    }
    const here = placeAt(view) ?? ''
    const body = view?.globe?.body ?? ''
    if (here !== state.here) {
      state.here = here
      link?.found('goose_here', here)
      const at = STORY_PLACES.find((p) => p.id === here)
      state.sdk?.setStatus?.([{ id: 'at', label: 'Place', value: at ? at.name : 'between places' }])
    }
    if (body && body !== state.body) {
      state.body = body
      link?.found('goose_body', body)
    }
  }

  loadSdk()
    .then((MinigameSDK) => {
      const sdk = (state.sdk = new MinigameSDK())
      link = createStoryLink({ reads: GOOSE_READS, writes: GOOSE_WRITES, store: storyVars, send: (n, v) => sdk.setVariable(n, v) })
      sdk.onInit((config, vars) => {
        for (const [n, v] of Object.entries(vars ?? {})) link.fromStory(n, v)
      })
      sdk.onPause(() => (player.paused = true))
      sdk.onResume(() => (player.paused = false))
      // the host's two sticks (on-screen, or a gamepad's) move the view: the shared navigation (navigation.js)
      // with the controls contract, or the shell retracts its pad (fink-minigames.js _probeConformance)
      if (sticks) sdk.onControls(() => {})
      if (sticks) sdk.onSticks((s) => sticks(s.l, s.r))
      sdk.onVariableChanged((n, v) => link.fromStory(n, v))
      sdk.onStoryBeat((lines, meta) => {
        state.beats++
        state.scene = beatScene(lines) ?? state.scene
        if (state.reenter && state.scene) {
          state.reenter = false
          sdk.reenterScene(state.scene)
        }
        const { commands, skipped } = beatCommands(lines)
        state.skipped.push(...skipped)
        // A replay rebuilds the world after a restore: the place and the body again, not the events.
        state.queue.push(...(meta?.replay ? commands.filter((c) => c.kind !== 'event') : commands))
        pump()
      })
      setInterval(look, 1000)
    })
    .catch((e) => {
      state.on = false
      state.errors.push({ error: String(e?.message || e) })
      console.warn('fink-world:', e)
    })
  return state
}
