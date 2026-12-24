import { createModelAPI } from './engine/live-model.js'
import { installWebMCP } from './webmcp.js'
import { livePanel } from './live-panel.js'
import { catalog } from './catalog.js'

export function currentCharacter(world) {
  return world?.crumble?.camera.companion ? world.bramble : world?.character
}
const models = [
  ['dragon', 'Squibb'],
  ['donkey', 'Bramble'],
  ['patrol', 'Squibb · Canary Wharf'],
  ['crumble', 'Crumble'],
  ['brambleStreet', 'Bramble · Canary Wharf'],
  ['fox', 'Red fox'],
  ['sparring', 'Rivals · Red fox'],
  ['sparringSilver', 'Rivals · Silver fox'],
  ['gull', 'Herring gull'],
  ['ana', 'Ana'],
  ...catalog.map((entry) => ['lucid/' + entry.slug, entry.title]),
].map(([id, name]) => ({ id, name }))

export function liveSession({ player, edits, entry, gallery, refreshLayers, open, prepare = null }) {
  function read() {
    const world = player.world
    const character = currentCharacter(world)
    if (character) {
      const doc = character.anatomy.lucidDocument
      return {
        id: world.patrol ? 'patrol' : (character.editKey ?? doc.meridianWorld),
        name: doc.title,
        key: character,
        version: doc,
        document: character.getGraph,
      }
    }
    const art = world?.objects.get('sdf')
    if (art?.toLucid && world.replaceLucid) {
      return {
        id: entry() ? 'lucid/' + entry().slug : 'local',
        name: art.lucidDocument.title || 'Lucid scene',
        key: art,
        version: art.editRevision,
        document: art.toLucid,
      }
    }
    return { id: world?.preset?.id ?? null, name: world?.preset?.name || 'No model', key: world }
  }
  function apply(next, before, changes, mode) {
    const world = player.world
    const character = currentCharacter(world)
    if (character) {
      // Keep the actor, navigation, physical pose and clock. Replace only
      // its compiled field and expressions, just like Apply in Nodes.
      const old = character.anatomy
      try {
        if (world.sparring && next.sparringActor !== before.sparringActor)
          throw Error('Keep the currently selected fox')
        character.setGraph(next, world.sparring ? changes : undefined)
      } catch (error) {
        if (old !== character.anatomy) character.setGraph(before)
        throw error
      }
      if (!mode) edits.set(character.editKey ?? next.meridianWorld, next)
    } else {
      const art = world.objects.get('sdf')
      if (changes?.every((c) => c.parameter)) {
        // Reuse the pipeline and the simulation on ordinary uniform edits.
        const names = new Set(changes.map((c) => c.parameter))
        const state = art.lucidState
        try {
          for (const name of names) state.set(name, next.params[name].value)
        } catch (error) {
          for (const name of names) state.set(name, before.params[name].value)
          throw error
        }
      } else {
        const view = world.replaceLucid(next)
        Object.assign(player.view, view)
        if (JSON.stringify(next.camera) !== JSON.stringify(before.camera)) player.home()
      }
      if (mode !== 'preview') {
        const active = world.objects.get('sdf')
        gallery.edit(active.lucidDocument, active.lucidState, entry())
        document.querySelector('h1').textContent = next.title || 'Lucid scene'
        document.title = (next.title || 'Lucid scene') + ' · Lucid Goose'
      }
    }
    world.revision++
    player.stillFrame = null
    if (mode !== 'preview') refreshLayers()
  }
  const api = createModelAPI({
    read,
    apply,
    models,
    open,
    prepare,
    blocked() {
      if (!window.ready) return 'Wait for the scene to finish loading.'
      if (document.querySelector('dialog[open]'))
        return 'Close the current dialog to edit the visible model.'
      return null
    },
  })
  const webmcp = installWebMCP(api)
  const panel = livePanel(api, webmcp)
  player.liveInspector = document.getElementById('live-panel')
  new ResizeObserver(() => player.resize()).observe(player.liveInspector)
  Object.assign(window.lucidGoose, { api, webmcp })
  return { api, panel }
}
