import { PerspectiveCamera, WebGPUCoordinateSystem, Vector3 } from 'three'
import { createDuelView, createRig } from './rook-xr.js'
import { createPresentation } from './rook-present.js'
import { createXRMenu } from './xr-menu.js'
import { sourcesOf, visibleCredits } from './sources.js'
import { tourControls, xrPacing } from './xr-navigation.js'
import { XR_DEPTH } from './depth.js'
import { chooseXRPath, foveationChoice, frameRateChoice, wantsXRAdapter } from './quest-xr.js'
import { gpuFailure, openPresentation, rememberGPUFailure } from './xr-gpu-layer.js'
import { COMFORT, comfortFade } from './xr-control.js'

export const unavailable = 'Open this page in a WebXR headset browser with WebGPU enabled.'

export async function enterWorldXR(player, ui, screenMode) {
  if (!navigator.xr?.requestSession) throw Error(unavailable)
  // No world yet (the multiverse map opened by its link): ui.openWorld() loads one once the session is granted, so
  // the session is still requested inside the tap (docs/xr-everywhere-20261215.md, "The multiverse map").
  if (player.xr || (!player.world && !ui.openWorld)) return
  const { quality } = player
  const headset = quality.headset
  player.xrError = ''
  player.xrDisplay = 'Requesting headset'
  // The WebXR/WebGPU binding (xr-gpu-layer.js) where the browser has it; else the WebGPU-to-WebGL copy path.
  // Feature detection only. Why and what is untested: skills/quest-webxr. With no stage yet, the stage that will
  // start asks for an xrCompatible adapter exactly when wantsXRAdapter() (field-gpu.js).
  const plan = chooseXRPath({
    hasXR: !!navigator.xr,
    hasBinding: typeof globalThis.XRGPUBinding === 'function',
    xrCompatible: player.stage ? !!player.stage.xrCompatible : wantsXRAdapter(),
    failed: gpuFailure(),
  })
  const session = await navigator.xr.requestSession('immersive-vr', {
    optionalFeatures: plan.path === 'gpu' ? ['local-floor', 'webgpu'] : ['local-floor'],
  })
  if (!player.world) {
    try {
      player.xrDisplay = 'Opening a scene'
      await ui.openWorld()
    } catch (e) {
      session.end().catch(() => {})
      throw e
    }
    if (!player.world || !player.stage) {
      session.end().catch(() => {})
      throw Error('No scene to show in VR')
    }
  }
  const { stage } = player
  const starting = player.world
  const controls = tourControls()
  const menu = {
    items: ui.items,
    current: -1,
    selected: 0,
    open: false,
    screenMode,
    toast: '',
    detail: '',
    perf: '',
    // Source names for the panel's credit line, and the short credit a clause asks to keep visible (engine/sources.js).
    sources: '',
    credit: '',
  }
  const head = new PerspectiveCamera()
  const eye = new PerspectiveCamera(),
    rig = createRig()
  // The comfort setting "Stereo motion: Fixed place" (xr-ui.js, kept in this browser): in stereo, the XR origin
  // stays where it is while the scene camera animates. It moves only on the right stick (one step per flick), B,
  // a stick press (recentre) or a scene change, with a short dark blink in place of continuous motion.
  // Default: follow the camera.
  const fixedOrigin = !!ui.fixedOrigin?.()
  const timing = stage.timing
  timing?.reset('headset')
  eye.coordinateSystem = WebGPUCoordinateSystem
  let space, display, overlay, world, duel, pace
  let ended = false,
    loading = false,
    align = true,
    last = null,
    rendered = null
  let settings = '',
    retryRate = 0
  let toastUntil = 0,
    clock = 0,
    scale = 1,
    screenStill = false,
    nextStatus = 0,
    stickArmed = true,
    leftArmed = true,
    blinkUntil = 0,
    // Comfort in stereo (docs/xr-everywhere-20261215.md, "Comfort"): the person's own stick moves the origin
    // smoothly under a vignette until steerUntil; any other motion of the scene camera (a flight, a tour's glide, a
    // follow camera) is not shown as motion: once it settles, or every COMFORT.snap ms while it goes on, the view
    // fades to the camera's new place (xr-control.js comfortFade).
    steerUntil = 0,
    sceneMovedAt = 0,
    snappedAt = 0,
    autoRotated = false
  const followed = { position: new Vector3(), target: new Vector3(), last: new Vector3() }
  const xr = {
    menu,
    detach,
    exit,
    // A camera cut (a go_to or fly_to in a headset is a jump, never a flight: quest-webxr comfort) behind a short
    // dark blink, as a stop of the tour; with the fixed origin the user goes with it.
    blink() {
      if (fixedOrigin && !screenMode && display) return snapOrigin()
      // follow mode in stereo: the origin goes to the cut at once, re-centred with its scale (sceneMotion's fade)
      if (!screenMode && display) return fadeToScene()
      blinkUntil = clock + 150
      screenStill = false
    },
    // The two eyes as one stereo camera in the camera registry (cameras.js).
    eye,
    views: 2,
    get screenMode() {
      return screenMode
    },
    get stats() {
      return display.stats
    },
    get originFixed() {
      return fixedOrigin && !screenMode
    },
    get settings() {
      return settings
    },
    // For the headset test (src/bench/headset.js): what this session uses, a scene by menu id, the eye size.
    get path() {
      return presentation
    },
    get frameRate() {
      return session.frameRate ?? null
    },
    get pace() {
      return pace
    },
    visitId(id) {
      const item = menu.items.find((i) => i.id === id)
      return item ? visit(item) : Promise.reject(Error('No scene ' + id + ' in the headset menu'))
    },
    setEyeCap(px) {
      display?.setCap?.(px)
      display?.reset(false)
    },
  }
  let presentation = null
  const label = () => (screenMode ? 'Screen' : 'Stereo')
  function toast(title, detail, duration = 3200) {
    if (!headset && !Array.from(session.inputSources).some((src) => src.handedness === 'left')) return
    menu.toast = title
    menu.detail = detail
    toastUntil = clock + duration
  }
  function announce() {
    const action = ui.action(world)
    toast(
      (menu.items[menu.current]?.name ?? 'Lucid Goose') + '  ·  ' + label(),
      'X  Scenes' +
        (world.expedition || world.atlas ? '' : '     Y  ' + (screenMode ? 'Stereo' : 'Screen')) +
        (action ? '     A  ' + action.label : '') +
        (menu.credit ? '     ' + menu.credit : ''),
      4200,
    )
  }
  function pause() {
    last = rendered = null
    screenStill = false
    pace?.reset()
    duel?.pause()
    ui.mute()
  }
  function interrupt() {
    pause()
    controls.reset()
    display?.reset(false)
  }
  function reset() {
    interrupt()
    align = true
    duel?.reset()
    display?.reset()
  }
  function detach() {
    if (!world) return
    pause()
    if (autoRotated) player.controls.autoRotate = true
    autoRotated = false
    world.expedition?.steer?.([])
    duel?.dispose()
    world = duel = null
  }
  function attach() {
    world = player.world
    const list = sourcesOf(world)
    menu.sources = 'Sources: ' + list.filter((x) => x.id !== 'software').map((x) => x.name).join(' · ')
    menu.credit = visibleCredits(list).map((v) => v.text).join(' ')
    world.expedition?.enterVR?.()
    if ((world.expedition || world.atlas) && !screenMode) {
      screenMode = true
      display.setScreenMode(true)
    }
    screenStill = false
    const id = ui.current()
    menu.current = ui.items.findIndex((i) => i.id === id)
    menu.selected = Math.max(0, menu.current)
    menu.open = false
    menu.screenMode = screenMode
    display.reset()
    align = true
    rendered = last = null
    nextStatus = 0
    scale = 1
    display.setScale(scale)
    pace = xrPacing(headset, screenMode, session.frameRate || 72)
    // No turning the person round in stereo: the orbit's auto-rotation waits until the screen view or the exit.
    if (!screenMode && player.controls?.autoRotate) {
      player.controls.autoRotate = false
      autoRotated = true
    }
    if (world.rooks?.duel) duel = createDuelView(world, { screenMode, exit, ...ui.duel })
    announce()
    status()
  }
  function status() {
    const rates = pace.fps + ' scene FPS · ' + pace.tracking + ' XR callbacks/s'
    player.xrDisplay =
      label() +
      (fixedOrigin && !screenMode ? ' · origin fixed' : '') +
      ' · ' +
      display.status +
      settings +
      ' · ' +
      rates +
      ' · ' +
      display.stats.reprojects +
      ' reprojections'
    if (world?.rooks) world.rooks.xrDisplay = player.xrDisplay
    nextStatus = clock + 1000
  }
  function cleanup() {
    if (ended) return
    ended = true
    session.removeEventListener('end', cleanup)
    session.removeEventListener('visibilitychange', interrupt)
    space?.removeEventListener?.('reset', reset)
    player.xrProbe?.end?.(xr)
    if (player.xr === xr) {
      if (world) status()
      const wasPlaying = !!duel
      detach()
      player.xr = null
      player.immersive = false
      player.last = player.stillFrame = null
      quality.reset()
      player.resize()
      if (wasPlaying) ui.duel.changed()
      ui.refresh()
    }
    overlay?.dispose()
    display?.dispose()
  }
  function exit() {
    if (ended) return
    cleanup()
    session.end().catch(() => {})
  }
  session.addEventListener('end', cleanup)
  try {
    player.xrDisplay = 'Local tracking'
    space = await session.requestReferenceSpace('local')
    if (ended) return
    // Quest Browser starts WebXR at 72 Hz. Ask for 90 Hz where the session
    // lists it (?xrhz=<n> for another listed rate, ?xrhz=native to leave it).
    // Best effort; some browsers only permit a change while presenting, so a
    // refused request is tried once more after the first presented frame.
    const hz = frameRateChoice(session.supportedFrameRates, session.frameRate, location.search)
    if (hz) {
      try {
        await session.updateTargetFrameRate(hz)
      } catch {
        retryRate = hz
      }
    }
    if (ended) return
    const buffered = new URLSearchParams(location.search).get('xr') === 'buffer'
    player.xrDisplay = 'Setting up display'
    const opened = await openPresentation({
      session,
      plan,
      device: stage.device,
      format: stage.format,
      options: { screenMode, timing },
      createCopy: () => createPresentation(session, stage.device, stage.format, buffered, screenMode, timing),
    })
    display = opened.display
    presentation = { path: opened.path, why: opened.note }
    if (ended) {
      display.dispose()
      return
    }
    if (player.world !== starting) return exit()
    if (headset) display.setDeferred(true)
    // Fixed foveation of the compositor layer (?xrfov=0..1, default 0.4 on a
    // headset). It does not reduce the WebGPU scene work, only the layer's.
    const foveation = foveationChoice(location.search, headset)
    if (foveation != null && typeof display.layer.fixedFoveation === 'number') {
      try {
        display.layer.fixedFoveation = foveation
      } catch {}
    }
    settings =
      ' · ' +
      (session.frameRate ? session.frameRate + ' Hz' : 'rate unknown') +
      (session.supportedFrameRates?.length ? ' of ' + Array.from(session.supportedFrameRates).join('/') : '') +
      (typeof display.layer.fixedFoveation === 'number' ? ' · foveation ' + display.layer.fixedFoveation : '') +
      ' · path ' +
      opened.path +
      (opened.path === 'copy' && plan.path === 'copy' ? '' : ' (' + opened.note + ')')
    overlay = display.gpu ? null : createXRMenu(display.gl, display.layer, display.restore)
    session.updateRenderState({ depthNear: XR_DEPTH.near, depthFar: XR_DEPTH.far })
    session.addEventListener('visibilitychange', interrupt)
    space.addEventListener?.('reset', reset)
    player.xr = xr
    player.immersive = true
    attach()
    // From the multiverse map: the headset's scene list is the map in VR, open at the start.
    if (ui.startWithMenu?.()) {
      menu.open = true
      navigation('open')
    }
    ui.refresh()
    session.requestAnimationFrame(tick)
  } catch (error) {
    if (error?.gpuSession || display?.gpu) rememberGPUFailure(error?.message ?? error)
    exit()
    throw error
  }

  async function visit(item) {
    menu.open = false
    loading = true
    pause()
    toast('Opening ' + item.name, item.place, Infinity)
    try {
      await ui.visit(item)
      if (!ended) {
        if (world !== player.world) {
          detach()
          attach()
        } else announce()
      }
    } catch (e) {
      if (!ended) {
        toast('Could not open ' + item.name, 'X  Choose another scene')
        player.xrError = String(e)
        ui.report(e)
      }
    } finally {
      loading = false
    }
  }
  function navigation(input) {
    switch (input) {
      case 'open':
        pause()
        menu.detail = pace.tracking ? pace.fps + ' scene FPS · ' + pace.tracking + ' Hz XR' : label()
        menu.perf = timing?.brief('headset') ?? ''
        break
      case 'close':
        menu.open = false
        menu.toast = ''
        pause()
        break
      case 'mode':
        if (world?.atlas) {
          toast('Atlas', 'Screen view')
          break
        }
        if (world?.expedition) {
          toast('Drift City', 'Screen view     A  Next stop')
          break
        }
        detach()
        screenMode = !screenMode
        display.setScreenMode(screenMode)
        attach()
        break
      case 'visit':
        visit(menu.items[menu.selected])
        break
      case 'recenter':
        reset()
        announce()
        break
      case 'act':
        if (!duel && !menu.open) {
          ui.action(world)?.run?.()
          screenStill = false
          // #titancity's A is a stop of the tour, a cut in stereo: with the fixed origin, go with it behind a blink
          if (world.titanCity?.nextStop && fixedOrigin && !screenMode) snapOrigin()
        }
        break
      case 'back':
        if (!duel && !menu.open) {
          if (world.expedition) world.expedition.next?.(true)
          // #titancity: B is the last stop of the tour (Drift's B), then the view recentres
          else if (world.titanCity?.nextStop) world.titanCity.nextStop({ back: true, instant: !screenMode })
          else player.home()
          reset()
          announce()
        }
        break
    }
  }
  // A flat panel gets the same authored lens as the full-width desktop
  // view, independent of the size and CSS offsets of the browser window.
  const offset = new Vector3()
  function prepareScene(dt) {
    const { camera, controls, view } = player
    player.updateWorld(dt, true)
    ui.update(world)
    if (screenMode) {
      eye.position.copy(camera.position)
      eye.quaternion.copy(camera.quaternion)
      eye.fov = view.fov ?? 45
      eye.aspect = 16 / 9
      eye.near = camera.near
      eye.far = camera.far
      eye.updateProjectionMatrix()
    } else if (!fixedOrigin) {
      if (clock < steerUntil) {
        rig.followScene(camera, controls.target)
        mark()
      } else sceneMotion(camera, controls.target)
    }
  }
  // The origin's last place from the scene camera (follow mode, stereo).
  function mark() {
    const { camera, controls } = player
    followed.position.copy(camera.position)
    followed.target.copy(controls.target)
    followed.last.copy(camera.position)
  }
  // The scene moved the camera by itself: no continuous motion in stereo. A fade to the new place once the camera
  // has settled, or every COMFORT.snap ms while it keeps moving; small drifts are ignored (xr-control.js comfortFade).
  function sceneMotion(camera, target) {
    const units = Math.max(1e-9, rig.units)
    if (camera.position.distanceTo(followed.last) / units > 0.002) sceneMovedAt = clock
    followed.last.copy(camera.position)
    const driftM = Math.max(camera.position.distanceTo(followed.position), target.distanceTo(followed.target)) / units
    if (!comfortFade({ driftM, stillMs: clock - sceneMovedAt, sinceSnapMs: clock - snappedAt })) return
    fadeToScene()
  }
  // align: the next XR frame re-centres on the camera with its scale (rig.centerScene), as on a scene change
  function fadeToScene() {
    align = true
    display.reset(false)
    blinkUntil = clock + 150
    snappedAt = clock
    screenStill = false
  }
  // Fixed origin only: move the user to the scene camera now, and hide the
  // change behind a dark blink until a pair from the new place is ready.
  function snapOrigin() {
    rig.followScene(player.camera, player.controls.target)
    mark()
    display.reset(false)
    blinkUntil = clock + 150
    screenStill = false
  }
  // The left stick moves over the ground, in every world: the shared navigation's move (navigation.js xrMove, through
  // ui.move: rate-limited speeds, reduced motion respected, nothing while following a character). It is what Drift
  // City's drone did with its left stick (#expedition's steer) on the shared camera. With the fixed origin in stereo:
  // one step per flick and a blink, as the right stick's, no continuous motion.
  function walk(dt) {
    for (const source of session.inputSources) {
      if (source.handedness !== 'left') continue
      const axes = source.gamepad?.axes
      if (!axes || !ui.move) continue
      const x = axes[2] ?? axes[0] ?? 0,
        y = -(axes[3] ?? axes[1] ?? 0)
      if (fixedOrigin && !screenMode) {
        if (Math.abs(x) < 0.3 && Math.abs(y) < 0.3) leftArmed = true
        else if (leftArmed && (Math.abs(x) > 0.6 || Math.abs(y) > 0.6)) {
          leftArmed = false
          const want = Math.abs(y) >= Math.abs(x) ? { fwd: Math.sign(y), side: 0 } : { fwd: 0, side: Math.sign(x) }
          if (ui.move(want, 0, { step: STEP_S })) snapOrigin()
        }
        continue
      }
      const dz = (v) => (Math.abs(v) > 0.23 ? v : 0)
      if (ui.move({ fwd: dz(y), side: dz(x) }, dt)) {
        screenStill = false
        // smooth move in stereo: the origin goes with it, under the vignette (tick, display.setVignette)
        if (!screenMode) steerUntil = clock + COMFORT.steer
      }
    }
  }
  function orbit(dt) {
    if (duel || menu.open) return
    if (world.expedition) return world.expedition.steer?.(session.inputSources)
    walk(dt)
    // the orbit's axis: the scene camera's up (the body's normal on a globe: #titancity, #moglob; +Y elsewhere)
    up.copy(player.camera.up).normalize()
    for (const source of session.inputSources) {
      if (source.handedness !== 'right') continue
      const axes = source.gamepad?.axes
      if (!axes) continue
      const x = axes[2] ?? axes[0] ?? 0,
        y = axes[3] ?? axes[1] ?? 0
      if (!screenMode) {
        // Stereo, either origin setting: snap turns. One orbit step (30 degrees) or zoom step per flick, then a
        // snap with a short blink; no smooth turning (comfort: docs/xr-everywhere-20261215.md).
        if (Math.abs(x) < 0.3 && Math.abs(y) < 0.3) stickArmed = true
        else if (stickArmed && (Math.abs(x) > 0.6 || Math.abs(y) > 0.6)) {
          stickArmed = false
          const { camera, controls } = player
          offset.subVectors(camera.position, controls.target)
          if (Math.abs(x) >= Math.abs(y)) offset.applyAxisAngle(up, -Math.sign(x) * (Math.PI / 6))
          else offset.multiplyScalar(Math.exp(Math.sign(y) * 0.25))
          camera.position.copy(controls.target).add(offset)
          controls.update()
          snapOrigin()
        }
        return
      }
      if (Math.abs(x) < 0.23 && Math.abs(y) < 0.23) return
      const { camera, controls } = player
      offset.subVectors(camera.position, controls.target)
      if (Math.abs(x) > 0.23) offset.applyAxisAngle(up, -x * dt * 0.85)
      if (Math.abs(y) > 0.23) offset.multiplyScalar(Math.exp(y * dt * 0.8))
      camera.position.copy(controls.target).add(offset)
      controls.update()
      screenStill = false
    }
  }
  function draw(view, surface) {
    if (!screenMode) (duel ?? rig).eye(eye, view)
    if (world.expedition) world.expedition.frame(performance.now(), surface)
    else stage.render(world, eye, true, surface)
  }
  function tick(ms, frame) {
    if (ended) return
    try {
      if (!clock && toastUntil) toastUntil += ms
      clock = ms
      session.requestAnimationFrame(tick)
      const pose = frame.getViewerPose(space)
      if (
        !pose ||
        session.visibilityState === 'hidden' ||
        session.visibilityState === 'visible-blurred'
      ) {
        if (last != null) interrupt()
        return
      }
      if (!loading && player.world !== world) {
        detach()
        attach()
      }
      if (!loading) navigation(controls.sample(session.inputSources, ms, menu))
      let submit = false
      if (!loading && !menu.open && world) {
        const dt = last == null ? 0 : Math.min(0.1, Math.max(0, (ms - last) * 0.001))
        last = ms
        if (align) {
          rig.centerScene(pose.transform, player.camera, player.controls.target)
          mark()
          align = false
        }
        orbit(dt)
        if (duel) duel.step(frame, space, pose, ms, dt)
        const due = pace.tick(ms)
        const available = !stage.busy && !(headset && stage.headsetBusy) && !display.pending
        submit = !world.expedition?.waiting() && available && due && (!screenStill || !display.stats.width)
        if (submit) {
          timing?.beginGroup('headset')
          if (scale !== pace.scale) {
            scale = pace.scale
            display.setScale(scale)
          }
          if (duel) duel.prepare(eye, pace.fps)
          else {
            prepareScene(rendered == null ? 0 : Math.min(0.2, (ms - rendered) * 0.001))
            // The sun and sky from the head's place in the scene, not the
            // window camera the stream update used (sun-sky.js; #moglob).
            if (!screenMode && world.updateSky) {
              rig.pose(head, pose.transform)
              world.updateSky(head, player.controls)
            }
          }
        }
      }
      // Always redraw from the newest pose. The GPU can produce a new
      // scene image less often than the headset compositor requests poses.
      let presented
      try {
        presented = display.present(frame, pose.views, submit ? draw : null, pose.transform)
      } finally {
        timing?.endGroup()
      }
      if (!menu.open && clock > toastUntil) menu.toast = ''
      // The comfort vignette while the left stick moves the origin in stereo (both presentation paths).
      display.setVignette?.(!screenMode && clock < steerUntil ? COMFORT.vignette : 0)
      if (display.gpu) display.compose(pose.views, menu, clock < blinkUntil)
      else if (clock < blinkUntil) {
        const gl = display.gl
        gl.bindFramebuffer(gl.FRAMEBUFFER, display.layer.framebuffer)
        gl.clearColor(0.012, 0.022, 0.043, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      if (presented && retryRate) {
        const rate = retryRate
        retryRate = 0
        session
          .updateTargetFrameRate(rate)
          .then(() => {
            if (!ended && pace) pace = xrPacing(headset, screenMode, session.frameRate || rate)
          })
          .catch(() => {})
      }
      if (presented) {
        pace.submit(ms)
        rendered = ms
        screenStill = !!(
          screenMode &&
          !duel &&
          !player.controls.autoRotate &&
          (player.paused || (player.view.lucid && world.objects.get('sdf')?.lucidAnimated === false))
        )
      }
      overlay?.draw(pose.views, menu)
      if (!menu.open && !loading && clock >= nextStatus) status()
      // The headset test samples every XR callback (src/bench/headset.js); nothing is set in normal use.
      player.xrProbe?.frame?.(ms, presented, xr, loading)
    } catch (error) {
      if (display?.gpu) rememberGPUFailure(error?.message ?? error)
      exit()
      ui.report(error)
    }
  }
}
const up = new Vector3(0, 1, 0)
// one flick of the left stick with the fixed origin: this many seconds of the move at full speed
const STEP_S = 0.8
