import * as T from 'three'

const width = 1024,
  height = 168
const mint = '#9afae3',
  ember = '#ffbc84',
  white = '#f4f8ff',
  dim = '#c1cede'

// Prioritise the counterspell when there is still time to intercept.
// A premature ward expires after 1.38 s, before a long throw arrives.
function prompt(game) {
  const [self, enemy] = game.spells
  const rival = game.rival.name
  const grip = self.ward > 0 ? 'Ward raised' : self.guardCool > 0 ? 'Ward recovering' : 'Grip to ward'
  switch (game.phase) {
    case 'complete':
      return ['Victory  ·  All towers claimed', 'Pull the trigger to play again', mint]
    case 'won':
      return [`Victory  ·  ${game.next.name} claimed`, 'Pull the trigger for the next tower', mint]
    case 'lost':
      return [`${rival} holds ${game.next.name}`, 'Pull the trigger to try again', ember]
    case 'rising':
      return [`${rival} rises from ${game.next.name}`, 'Hold the trigger to gather a flock', white]
  }
  if (game.danger <= 1.34) {
    if (self.ward >= game.danger) return ['Ward raised', 'Your shield will turn the flock', mint]
    return [
      'Flock incoming',
      self.guardCool > 0 ? 'Ward recovering' : 'Squeeze the grip now to ward',
      ember,
    ]
  }
  if (enemy.active) return ['Flock approaching', 'Get ready to ward', ember]
  if (game.charging)
    return [
      game.aimValid ? 'Swing and release the trigger' : `Aim at ${rival}`,
      `${game.power >= 0.999 ? 'Full power' : 'Draw back for power'}  ·  ${grip}`,
      game.aimValid ? mint : ember,
    ]
  if (game.flashText) return [game.flashText, grip, white]
  if (game.clouds[1].charge > 0)
    return [`${rival} gathers a flock`, 'Wait for the flock before you ward', ember]
  if (self.active)
    return [self.progress < 0.72 ? 'Point to guide your flock' : 'Flock closing in', grip, mint]
  if (self.cool > 0) return ['Flock returning', grip, white]
  return ['Hold the trigger and draw back', `Swing and release to cast  ·  ${grip}`, white]
}

export function createHUD(screenMode = false) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  // gpu-mesh reads these pixels back only when the texture version changes.
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const map = new T.CanvasTexture(canvas)
  map.generateMipmaps = false
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearFilter
  const root = new T.Group()
  root.name = 'Rook · headset display'
  const material = new T.MeshBasicMaterial({
    map,
    fog: false,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
  material.userData.nightLit = true
  const panel = new T.Mesh(new T.PlaneGeometry(1.72, (1.72 * height) / width), material)
  if (screenMode) {
    panel.position.set(0, 0.602, -1.95)
    panel.scale.setScalar(0.91)
  } else {
    panel.position.set(0, 1.0, -1.95)
    panel.rotation.x = Math.atan2(-panel.position.y, -panel.position.z)
  }
  panel.renderOrder = 1000
  root.add(panel)

  function box(x, y, w, h, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  function label(value, x, y, max, color, size, align = 'center', font = '600') {
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.font = font === 'mono' ? `${size}px Plex, monospace` : `${font} ${size}px Inter, sans-serif`
    ctx.fillText(value, x, y, max)
  }
  function meter(i, tower, hp, limit) {
    const tint = i ? ember : mint
    const left = i ? 584 : 24,
      right = left + 416
    label(tower, i ? right : left, 30, 344, tint, 26, i ? 'right' : 'left')
    label(String(hp), i ? left : right, 30, 64, white, 27, i ? 'left' : 'right', 'mono')
    box(left, 52, 416, 10, 5, '#38485e')
    const length = Math.round((416 * hp) / limit)
    if (length > 0) box(i ? right - length : left, 52, length, 10, 5, tint)
  }
  let last = '',
    sampleAt = 0,
    rate = 0
  function update(game, camera, units, fps) {
    // One pose for both eyes. The quad keeps its physical depth and size
    // through changes in duel scale and interpupillary distance.
    camera.getWorldPosition(root.position)
    camera.getWorldQuaternion(root.quaternion)
    root.scale.setScalar(units)
    if (game.time >= sampleAt && Number.isFinite(fps) && fps > 0) {
      rate = Math.round(fps)
      sampleAt = game.time + 1
    }
    let [cue, hint, color] = prompt(game)
    if (screenMode) {
      if (game.ended) hint = 'Press A to continue'
      else if (game.danger <= 1.34) {
        if (!game.spells[0].ward && !game.spells[0].guardCool) hint = 'Press B to ward'
      } else if (game.charging) {
        cue = game.power >= 0.999 ? 'Full power' : 'Gathering · ' + Math.round(100 * game.power) + '%'
        hint = 'Release A to cast  ·  B to ward'
      } else {
        if (game.phase === 'ready') cue = 'Hold A to gather a flock'
        else if (game.spells[0].active) cue = 'Flock in flight'
        hint = 'A to cast  ·  B to ward'
      }
    }
    const key = `${game.level}/${game.count}/${game.hp}/${rate}/${cue}/${hint}`
    if (key === last) return
    last = key
    ctx.clearRect(0, 0, width, height)
    box(4, 4, width - 8, height - 8, 28, 'rgba(7,16,31,0.84)')
    meter(0, `You  ·  ${game.home.name}`, game.hp[0], game.limit[0])
    meter(1, `${game.rival.name}  ·  ${game.next.name}`, game.hp[1], game.limit[1])
    label(`${game.count} ${game.count === 1 ? 'tower' : 'towers'}`, width / 2, 26, 126, white, 24)
    if (rate) label(`${rate} FPS`, width / 2, 55, 125, '#a7b9cf', 21, 'center', 'mono')
    label(cue, width / 2, 96, width - 72, color, 35)
    label(hint, width / 2, 137, width - 72, dim, 27, 'center', '500')
    map.needsUpdate = true
  }
  function dispose() {
    panel.geometry.dispose()
    material.dispose()
    map.dispose()
  }
  return { root, update, dispose }
}
