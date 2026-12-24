// The live picture of Ana as the preview of the shared node editor (node-editor.js, option stage): the canvas of the page moves into the preview box and
// back again, so that the same camera, gestures and light work there. A tap on the head or on a bare toe chooses its node. part: 'toes' starts at her feet, with the first toe open.
export function anaStage(player, character, part) {
  const view = part === 'toes' ? 'feet' : 'face'
  return (box, choose) => {
    const { canvas, world } = player, place = document.createComment('viewport'), shape = () => canvas.clientWidth / Math.max(1, canvas.clientHeight)
    const settle = (near) => { player.resize(); world.frameHead?.(shape(), near, view); player.last = null; player.stillFrame = null }
    canvas.before(place); box.append(canvas); player.suspended = false; settle(true)
    world.onTap = (hit) => { const id = character.pick(player.camera.position, hit.point); if (id) choose(id); return !!id }
    if (part === 'toes') setTimeout(() => canvas.parentNode === box && choose('/defs/toes/children/0/child'))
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
