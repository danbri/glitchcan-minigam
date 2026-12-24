// The live picture of a figure as the preview of the shared node editor (node-editor.js, option stage): the canvas of the page moves into the preview box and
// back again, so that the same camera, gestures and light work there. A tap on a shape chooses its node. part: an entry of world.shapeParts with its view and the node that is open at the start.
export function anaStage(player, character, { view = 'whole', edit = {} } = {}) {
  const first = ({ group, type }) => {
    const list = character.getGraph().defs[group].children, i = type ? list.findIndex((n) => (n.child ?? n).type === type) : 0
    return `/defs/${group}/children/${i}` + (list[i].child ? '/child' : '')
  }
  return (box, choose) => {
    const { canvas, world } = player, place = document.createComment('viewport'), shape = () => canvas.clientWidth / Math.max(1, canvas.clientHeight)
    const settle = (near) => { player.resize(); world.frameHead?.(shape(), near, view); player.last = null; player.stillFrame = null }
    canvas.before(place); box.append(canvas); player.suspended = false; settle(true)
    world.onTap = (hit) => { const id = character.pick(player.camera.position, hit.point); if (id) choose(id); return !!id }
    if (edit.first) setTimeout(() => canvas.parentNode === box && choose(first(edit.first)))
    return {
      update(doc) { character.setGraph(doc); player.stillFrame = null },
      select(id) { character.select(id); player.stillFrame = null },
      dispose() {
        world.onTap = null; character.select(null)
        if (canvas.parentNode === box) place.replaceWith(canvas); else place.remove()
        if (player.world === world) settle(false)
        player.suspended = !!document.querySelector('#node-editor[open]')
      },
    }
  }
}
