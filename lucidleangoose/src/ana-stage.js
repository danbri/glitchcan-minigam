// The live picture of Ana as the preview of the shared node editor (node-editor.js, option stage): the canvas of the page moves into the preview box and
// back again, so that the same camera, gestures and light work there. A tap on the head chooses its node.
export function anaStage(player, character) {
  return (box, choose) => {
    const { canvas, world } = player, place = document.createComment('viewport'), shape = () => canvas.clientWidth / Math.max(1, canvas.clientHeight)
    const settle = (near) => { player.resize(); world.frameHead?.(shape(), near); player.last = null; player.stillFrame = null }
    canvas.before(place); box.append(canvas); player.suspended = false; settle(true)
    world.onTap = (hit) => { const id = character.pick(player.camera.position, hit.point); if (id) choose(id); return !!id }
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
