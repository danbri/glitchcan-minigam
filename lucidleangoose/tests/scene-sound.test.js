import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement, Volume2, VolumeX, LoaderCircle } from 'lucide'
import { sceneSound } from '../src/scene-sound.js'

const mapping = {
  patrol: 'patrol-sound',
  dragon: 'dragon-sound',
  speaker: 'portrait-sound',
  whaleRun: 'whale-sound',
  sparring: 'spar-sound',
  rooks: 'rook-sound',
  titanSound: 'titan-sound',
}

// Only the attributes and SVG nodes used by the transport. The browser suite
// exercises real audio sessions, activation and touch.
function setup(t) {
  const prev = { document: globalThis.document, MutationObserver: globalThis.MutationObserver }
  t.after(() => {
    for (const [name, value] of Object.entries(prev))
      if (value === undefined) delete globalThis[name]
      else globalThis[name] = value
  })
  function node(id) {
    const attrs = new Map()
    return {
      id,
      children: [],
      attrs,
      setAttribute(key, value) {
        attrs.set(key, String(value))
        if (this.watcher?.attrs.includes(key)) this.watcher.update()
      },
      getAttribute: (key) => attrs.get(key),
      toggleAttribute: (key, on) => (on ? attrs.set(key, '') : attrs.delete(key)),
      click() {
        if (!this.disabled) this.onclick?.()
      },
      replaceChildren(...children) {
        this.children = children
      },
      appendChild(child) {
        this.children.push(child)
      },
    }
  }
  globalThis.MutationObserver = class {
    constructor(update) {
      this.update = update
    }
    observe(target, options) {
      this.attrs = options.attributeFilter
      this.target = target
      target.watcher = this
    }
    disconnect() {
      if (this.target) delete this.target.watcher
    }
  }
  const controls = new Map(['scene-sound', ...Object.values(mapping)].map((id) => [id, node(id)]))
  const get = (id) => controls.get(id)
  globalThis.document = { getElementById: get, createElementNS: (_, tag) => node(tag) }
  const button = get('scene-sound')
  const paths = (svg) => svg.children.map((child) => child.getAttribute('d'))
  const checkIcon = (glyph) => assert.deepEqual(paths(button.children[0]), paths(createElement(glyph)))
  return { ui: sceneSound(), button, get, checkIcon }
}

test('one sound toggle routes to the current scene, including patrol, and never starts a new scene automatically', (t) => {
  const { ui, button, get, checkIcon } = setup(t)
  const calls = []
  for (const [flag, id] of Object.entries(mapping)) {
    const active = get(id)
    active.onclick = () => {
      calls.push(id)
      active.setAttribute('aria-pressed', active.getAttribute('aria-pressed') !== 'true')
    }
    const n = calls.length
    ui.set({ [flag]: {}, ...(flag === 'patrol' ? { dragon: {} } : {}) })
    assert.equal(button.hidden, false)
    assert.ok(Object.values(mapping).every((id) => get(id).hidden))
    assert.equal(calls.length, n)
    checkIcon(VolumeX)
    button.click()
    assert.equal(button.getAttribute('aria-pressed'), 'true')
    checkIcon(Volume2)
    button.click()
    checkIcon(VolumeX)
    assert.deepEqual(calls.slice(n), [id, id])
  }
  ui.set({ drift: {} })
  assert.equal(button.hidden, true)
  assert.equal(button.getAttribute('aria-pressed'), 'false')
})

test('automatic cast audio, startup, mute, voice errors and stale completions reflect only the active scene', (t) => {
  const { ui, button, get, checkIcon } = setup(t)
  const whale = get('whale-sound'),
    rook = get('rook-sound'),
    voice = get('portrait-sound')
  ui.set({ whaleRun: {} })
  whale.setAttribute('aria-busy', 'true')
  whale.setAttribute('aria-pressed', 'true')
  checkIcon(LoaderCircle)
  assert.equal(button.disabled, true)
  ui.set({ rooks: {} })
  whale.setAttribute('aria-busy', 'false')
  assert.equal(button.disabled, false)
  checkIcon(VolumeX)
  rook.setAttribute('aria-pressed', 'true')
  checkIcon(Volume2)
  assert.equal(button.title, 'Mute sound')
  rook.onclick = () => rook.setAttribute('aria-pressed', 'false')
  button.click()
  ui.set({ speaker: {} })
  assert.ok(rook.attrs.has('data-user-muted'))
  voice.title = 'Browser voice unavailable. Try again'
  voice.setAttribute('aria-pressed', 'false')
  assert.equal(button.title, voice.title)
  checkIcon(VolumeX)
  button.click()
  assert.equal(rook.attrs.has('data-user-muted'), false)
})
