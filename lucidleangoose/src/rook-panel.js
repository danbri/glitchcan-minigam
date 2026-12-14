import { unavailable } from './engine/world-xr.js'
import { watchRookPad } from './rook-gamepad.js'
import { towers } from './worlds/rook-towers.js'
import { rivals } from './worlds/rook-duel.js'
import { Vector3 } from 'three'
import './rook-panel.css'

const $ = (s) => document.querySelector(s)
const text = (el, s) => {
  if (el.textContent !== s) el.textContent = s
}
export function rookPanel(player, icon, report) {
  const faceButton = Symbol('A')
  let paired = false
  const actions = $('#rook-actions'),
    sound = $('#rook-sound'),
    camera = $('#rook-camera'),
    clash = $('#rook-clash')
  const cast = $('#rook-cast'),
    ward = $('#rook-guard'),
    xr = $('#rook-xr'),
    hud = $('#rook-hud')
  const result = $('#rook-result'),
    next = $('#rook-next'),
    guide = $('#rook-guide'),
    list = $('#rook-towers')
  const sides = [...hud.querySelectorAll('.rook-side')],
    cue = $('#rook-cue')
  const direction = new Vector3(),
    lateral = new Vector3(),
    up = new Vector3(0, 1, 0)
  let battle,
    game,
    enabled = false,
    drag,
    warning = '',
    timer,
    wasPaused = false,
    guidePlayer = null
  function reflect(on) {
    enabled = on
    sound.setAttribute('aria-pressed', on)
    icon(on)
  }
  function view() {
    const { shots, viewIndex: i } = battle
    text(camera.querySelector('span'), shots[i].label)
    camera.title = 'Switch to ' + shots[(i + 1) % shots.length].label
    camera.setAttribute('aria-label', camera.title)
  }
  function changed() {
    if (!battle || battle !== player.world?.rooks) return
    view()
    text(xr.querySelector('span'), battle.immersive ? 'Exit' : flatDefault ? '2D VR' : 'VR')
    xr.title = battle.immersive
      ? 'Exit VR'
      : flatDefault
        ? 'Play on a flat screen in VR'
        : 'Enter immersive WebXR'
    if (!battle.immersive) {
      Object.assign(player.view, { ground: 15.87 }, battle.shots[battle.viewIndex])
      player.home()
      const options = []
      if (!game) options.push('watch')
      if (battle.viewIndex) options.push('view=' + battle.shots[battle.viewIndex].label.toLowerCase())
      history.replaceState(null, '', '#rookstorm' + (options.length ? '?' + options.join('&') : ''))
    }
    frame()
  }
  camera.onclick = () => {
    if (!battle) return
    battle.viewIndex = (battle.viewIndex + 1) % battle.shots.length
    changed()
  }
  function play() {
    if (player.paused) $('#play').click()
  }
  clash.onclick = () => {
    if (!battle || game) return
    battle.flight.clash()
    play()
    frame()
  }
  // Start inside the user gesture. Once muted, casting must stay silent.
  sound.onclick = () => {
    if (!battle) return
    sound.toggleAttribute('data-user-muted', enabled)
    if (enabled) {
      battle.audio.disable()
      reflect(false)
    } else unlock()
  }
  async function unlock() {
    if (sound.hasAttribute('data-user-muted') || enabled || sound.disabled || !battle) return
    const current = battle
    sound.disabled = true
    try {
      const on = await current.audio.enable(current.flight.clouds)
      if (current === battle) {
        reflect(on)
        frame()
      }
    } catch (e) {
      if (current === battle) report(e)
    } finally {
      if (current === battle) sound.disabled = false
    }
  }
  function warn(e) {
    if (battle) battle.xrError = e.name + ' · ' + e.message
    warning =
      e.name === 'NotSupportedError'
        ? unavailable
        : e.name === 'NotAllowedError'
          ? 'Headset access declined. You can keep playing here.'
          : e.message
    clearTimeout(timer)
    timer = setTimeout(() => {
      warning = ''
      frame()
    }, 6500)
    frame()
  }
  const flatButton = $('#rook-screen')
  let flatDefault = false
  flatButton.hidden = !navigator.xr?.requestSession
  next.onclick = () => {
    if (!battle?.advance()) return
    play()
    changed()
  }
  function closeGuide() {
    if (guidePlayer && guidePlayer === battle) {
      player.paused = wasPaused
      player.last = null
    }
    guidePlayer = null
    if (guide.open) guide.close()
  }
  guide.querySelector('button').onclick = closeGuide
  guide.querySelector('a').onclick = closeGuide
  guide.onclose = closeGuide
  guide.onkeydown = (e) => e.stopPropagation()
  list.onclick = () => {
    if (!game || battle.immersive) return
    cancel()
    wasPaused = player.paused
    player.paused = true
    guidePlayer = battle
    text(
      $('#rook-bonus'),
      game.count + ' of 8 held · ' + (100 + game.wardBonus) + ' health · +' + game.bonus + ' damage',
    )
    guide.querySelector('ol').replaceChildren(
      ...towers.map(({ name, height }, i) => {
        const li = document.createElement('li')
        const held = i < game.count
        const selectable = i > 0 && i <= game.count && (i !== game.level + 1 || game.ended)
        const label = document.createElement(selectable ? 'button' : 'span')
        label.textContent =
          i === 0
            ? 'Held'
            : selectable
              ? (held ? 'Replay ' : 'Face ') + rivals[i - 1].name
              : held
                ? 'Held'
                : rivals[i - 1].name
        if (selectable)
          label.onclick = () => {
            closeGuide()
            if (!battle.advance(i - 1)) return
            play()
            changed()
          }
        li.classList.toggle('owned', held)
        li.append(name + ' · ' + Math.round(height) + ' m', label)
        return li
      }),
    )
    text($('#rook-pad-info'), battle.padStatus ?? 'A and B keyboard controls available')
    guide.showModal()
  }
  function cancel() {
    if (drag) game?.releaseHold()
    drag = null
  }
  function aim() {
    const { dx, dy } = drag
    const pull = Math.min(0.28, Math.max(0, -dy) * 0.0028)
    const power = 0.43 + pull
    direction.subVectors(game.roosts[1], game.roosts[0]).normalize()
    lateral.crossVectors(direction, up).normalize()
    direction.addScaledVector(lateral, Math.max(-1, Math.min(1, dx * 0.006))).normalize()
    return { power, direction }
  }
  function begin(id, x = 0, y = 0) {
    if (!game || drag || battle.immersive) return false
    play()
    if (!game.hold(0.43)) return
    // Some browsers do not count a polled gamepad as user activation.
    // Leave the speaker available instead of waiting on an autoplay block.
    if (id !== faceButton || navigator.userActivation?.hasBeenActive !== false) unlock()
    drag = { id, x, y, start: performance.now(), dx: 0, dy: 0 }
    frame()
    return true
  }
  cast.onpointerdown = (e) => {
    if (e.button === 0 && begin(e.pointerId, e.clientX, e.clientY)) cast.setPointerCapture(e.pointerId)
  }
  cast.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    drag.dx = e.clientX - drag.x
    drag.dy = e.clientY - drag.y
  }
  cast.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return
    cast.onpointermove(e)
    finish()
  }
  function finish() {
    const a = aim()
    const flick = Math.min(
      0.31,
      (Math.max(0, -drag.dy) / Math.max(64, performance.now() - drag.start)) * 0.47,
    )
    drag = null
    battle.audio.resumeGesture?.()
    if (!game.cast(Math.min(1, Math.max(game.power, a.power) + flick), undefined, a.direction))
      game.releaseHold()
    frame()
  }
  cast.onpointercancel = cast.onlostpointercapture = (e) => {
    if (e.pointerId === drag?.id) cancel()
  }
  window.addEventListener('blur', cancel)
  cast.oncontextmenu = (e) => e.preventDefault()
  cast.onkeydown = (e) => {
    if (e.code !== 'Space' && e.code !== 'Enter') return
    e.preventDefault()
    if (!e.repeat) begin(e.code)
  }
  cast.onkeyup = (e) => {
    if (!drag || drag.id !== e.code) return
    e.preventDefault()
    finish()
  }
  cast.onblur = () => {
    if (typeof drag?.id === 'string') cancel()
  }
  cast.onclick = (e) => {
    if (e.detail === 0 && game && !drag && !battle.immersive) {
      play()
      unlock()
      game.cast()
      frame()
    }
  }
  ward.onclick = () => {
    if (game) {
      play()
      game.guard()
      frame()
    }
  }
  function hint(s, r) {
    if (warning) return warning
    if (game.ended) return ''
    if (!game.ready) return game.rival.name + ' rises from ' + game.next.name
    if (game.danger < 1.34)
      return s.ward >= game.danger
        ? 'Ward raised'
        : s.guardCool
          ? 'Incoming flock'
          : 'Incoming flock · Ward now'
    if (game.charging)
      return !game.aimValid
        ? 'Aim back towards ' + game.rival.name
        : game.power >= 0.999
          ? 'Full power · Release to cast'
          : 'Release to cast'
    if (game.flashText) return game.flashText
    if (r.active) return 'Incoming flock · Get ready'
    if (game.clouds[1].charge > 0) return game.rival.name + ' is gathering a flock'
    if (r.ward) return game.rival.name + ' is shielded'
    if (game.phase === 'ready')
      return paired ? 'Hold A to cast · B to ward' : 'Hold Cast and flick up to throw'
    if (s.active) return 'Flock in flight'
    return game.home.name + '  →  ' + game.next.name
  }
  function frame() {
    if (!battle) return
    const { audio, flight, immersive } = battle
    if (enabled)
      audio.update(
        flight.time,
        immersive || (!document.hidden && !player.paused && !player.suspended),
        flight.clouds,
      )
    if (!game) {
      if (clash.disabled !== flight.clashing) {
        clash.disabled = flight.clashing
        text(clash.querySelector('span'), clash.disabled ? 'Clashing' : 'Clash')
      }
      return
    }
    if (drag) {
      if (!game.ready || player.paused) cancel()
      else {
        const a = aim()
        game.hold(a.power, undefined, a.direction)
      }
    }
    const [s, r] = game.spells
    sides.forEach((side, i) => {
      text(side.querySelector('b'), String(game.hp[i]))
      const bar = side.querySelector('i')
      const width = (100 * game.hp[i]) / game.limit[i] + '%'
      if (bar.style.getPropertyValue('--life') !== width) bar.style.setProperty('--life', width)
    })
    text(sides[1].querySelector('span'), game.rival.name)
    text(list.querySelector('span'), game.count + '/8')
    text(cue, hint(s, r))
    cue.classList.toggle('danger', !warning && game.danger <= 1.34 && s.ward < game.danger)
    cast.classList.toggle('gathering', game.charging)
    if (game.charging) cast.style.setProperty('--charge', Math.round(game.power * 100) + '%')
    cast.disabled = !game.ready || s.cool > 0
    ward.disabled = !game.ready || s.guardCool > 0
    text(
      cast.querySelector('span'),
      game.charging ? Math.round(game.power * 100) + '%' : s.cool > 0 ? s.cool.toFixed(1) + 's' : 'Cast',
    )
    text(
      ward.querySelector('span'),
      s.ward > 0 ? 'Safe' : s.guardCool ? s.guardCool.toFixed(1) + 's' : 'Ward',
    )
    ward.classList.toggle('urgent', game.danger <= 1.34 && !ward.disabled)
    result.hidden = !game.ended || immersive
    if (!result.hidden) {
      const lost = game.phase === 'lost',
        all = game.phase === 'complete'
      text(
        result.querySelector('.eyebrow'),
        lost ? 'Defeat' : all ? 'All eight towers held' : 'Tower claimed',
      )
      text(result.querySelector('h2'), lost ? game.rival.name + ' holds the roof' : game.next.name)
      text(
        result.querySelector('p'),
        (lost
          ? 'Your towers are safe.'
          : game.count +
            ' towers · ' +
            (100 + game.wardBonus) +
            ' health · +' +
            game.bonus +
            ' damage') + (game.stored ? '' : ' · Progress lasts this session'),
      )
      text(next, lost ? 'Try again' : all ? 'Play again' : 'Face ' + rivals[game.level + 1].name)
    }
  }
  return {
    warn,
    prepareVR() {
      warning = ''
      battle.xrError = ''
      cancel()
      if (navigator.xr?.requestSession) unlock()
    },
    onVR(start, flat) {
      xr.onclick = start
      flatButton.onclick = () => {
        closeGuide()
        flat()
      }
    },
    refreshXR(flat, pending) {
      flatDefault = flat
      if (!game) return
      xr.disabled = pending
      text(xr.querySelector('span'), battle.immersive ? 'Exit' : flat ? '2D VR' : 'VR')
      xr.title = battle.immersive
        ? 'Exit VR'
        : flat
          ? 'Play on a flat screen in VR'
          : 'Enter immersive WebXR'
    },
    duel: { update: frame, changed, unlock },
    set(world) {
      cancel()
      closeGuide()
      clearTimeout(timer)
      warning = ''
      battle = world.rooks
      game = battle?.duel
      actions.hidden = !battle
      hud.hidden = cast.hidden = ward.hidden = xr.hidden = !game
      clash.hidden = !!game
      result.hidden = true
      document.body.classList.toggle('rook-world', !!battle)
      document.body.classList.toggle('rook-duel', !!game)
      if (!battle) return
      const owner = battle
      sound.disabled = xr.disabled = false
      reflect(false)
      paired = false
      if (game)
        world.cleanup(
          watchRookPad({
            enabled: () =>
              world === player.world &&
              !player.paused &&
              !player.suspended &&
              !player.immersive &&
              !owner.immersive &&
              !xr.disabled,
            status(message, connected) {
              owner.padStatus = message
              paired = connected
            },
            begin() {
              if (!game.ended) return begin(faceButton)
              next.click()
              return false
            },
            finish() {
              if (drag?.id === faceButton) finish()
            },
            cancel() {
              if (drag?.id === faceButton) cancel()
            },
            ward: () => ward.click(),
          }),
        )
      view()
      frame()
    },
    mute() {
      if (drag?.id === faceButton) cancel()
      if (enabled && battle) battle.audio.update(battle.flight.time, false, battle.flight.clouds)
    },
    frame,
  }
}
