import { fieldStage } from './field-gpu.js'
import { glStage } from './gl-stage.js'
import { createRendererStatus, rendererPreference, startStage } from './renderer-choice.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { World } from './world.js'
import { createAssist } from './flight.js'

import { Resolution } from './resolution.js'
export { Resolution }

export class Player {
  constructor(canvas) {
    this.canvas = canvas
    this.outputCanvas = canvas
    this.camera = new T.PerspectiveCamera(45, 1, 0.08, 1200)
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.enableDamping = true
    // OrbitControls also updates directly during pointer events, before frame().
    this.controls.addEventListener('change', () => {
      this.stillFrame = null
    })
    this.controls.enablePan = false
    this.controls.maxPolarAngle = Math.PI * 0.5
    this.controls.minPolarAngle = 0.16
    this.controls.rotateSpeed = 0.45
    this.quality = new Resolution()
    // WebGPU, else WebGL2, else none: renderer-choice.js, docs/webgl2-fallback-20261215.md.
    this.renderer = createRendererStatus()
    this.missedFrames = 0
    this.workMs = 0
    this.speed = 1
    this.paused = false
    this.generation = 0
    this.resize()
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(canvas)
    const tick = (t) => {
      this.loop = requestAnimationFrame(tick)
      this.frame(t)
    }
    this.loop = requestAnimationFrame(tick)
  }
  resize() {
    this.stillFrame = null
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight
    if (!w || !h) return
    this.camera.aspect = w / h
    this.projection()
    this.camera.updateProjectionMatrix()
    const artwork = this.world?.objects.get('sdf')
    const full = this.paused || (this.view?.lucid && artwork && !artwork.lucidAnimated)
    const ratio = this.quality.ratio({
      width: w,
      height: h,
      dpr: devicePixelRatio,
      manual: this.scale,
      full,
      software: this.stage?.software,
      character: this.world?.atlas ? null : this.world?.character,
      minScale: this.view?.minScale,
    })
    const width = Math.max(1, Math.floor(w * ratio)),
      height = Math.max(1, Math.floor(h * ratio))
    if (this.canvas.width !== width) this.canvas.width = width
    if (this.canvas.height !== height) this.canvas.height = height
  }
  projection() {
    if (!this.view) return
    const a = this.camera.aspect
    if (this.world?.atlas) {
      this.camera.fov = 2 * Math.atan(this.world.atlas.lensFor(a)) * 180 / Math.PI
      this.camera.clearViewOffset()
      return
    }
    const portrait = Math.min(1, Math.max(0, (1.13 - a) / 0.68))
    this.camera.fov = (this.view.fov ?? 45) + portrait * (this.view.portraitZoom ?? 19)
    this.camera.clearViewOffset()
    const panel =
      this.liveInspector && !this.liveInspector.hidden ? this.liveInspector : this.view.inspector
    if (panel && !panel.hidden) {
      // Leave the focal point in the visible portion of the viewport when
      // the inspector is docked at the side or above the mobile transport.
      const box = panel.getBoundingClientRect()
      const h = this.canvas.clientHeight
      const below = box.width > this.canvas.clientWidth * 0.72
      const factor = below ? 0.84 : Math.min(1, Math.max(0.55, (a - box.right / h) / 1.46))
      this.camera.fov = T.MathUtils.radToDeg(
        2 * Math.atan(Math.tan(T.MathUtils.degToRad(this.camera.fov) / 2) / factor),
      )
      if (below) this.camera.setViewOffset(a, 1, 0, Math.max(0.12, 0.45 - box.top / (2 * h)), a, 1)
      else this.camera.setViewOffset(a, 1, (-0.5 * box.right) / h, 0.052, a, 1)
    } else if (portrait || this.view.lucid)
      this.camera.setViewOffset(
        a,
        1,
        0,
        this.view.lucid ? 0.052 + 0.089 * portrait : (this.view.portraitLift ?? 0.12) * portrait,
        a,
        1,
      )
  }
  async setWorld(setup, options) {
    const generation = ++this.generation
    const world = new World(options)
    try {
      let view = await setup(world)
      world.fieldView ??= () => ({ programs: [] })
      this.stagePromise ??= this.startStage().catch((e) => {
        this.stagePromise = null
        throw e
      })
      this.stage = await this.stagePromise
      this.outputCanvas = this.stage.canvas ?? this.canvas
      if (generation !== this.generation) {
        world.dispose()
        return
      }
      if (world.openAtlas) {
        view = await world.openAtlas(this.stage, this.canvas)
        if (generation !== this.generation) {
          world.dispose()
          return
        }
      }
      this.xr?.detach()
      this.world?.dispose()
      this.world = world
      this.followHeld = false
      this.view = view
      this.camera.coordinateSystem = T.WebGPUCoordinateSystem
      const heavy = this.quality.headset && (world.dragon || world.sparring)
      this.quality.begin(
        heavy ? 0.625 : view.lucid && world.objects.get('sdf')?.lucidAnimated ? 0.67 : 1,
      )
      if (heavy) this.quality.economy = true
      this.quality.rest = 1.5 // the first shaders and files
      this.missedFrames = 0
      this.workMs = 0
      this.resize()
      this.home()
      this.last = null
      world.step(0)
      return world
    } catch (error) {
      world.dispose()
      throw error
    }
  }
  startStage(prefer = rendererPreference(globalThis.location?.search, globalThis.location?.hash), why = null) {
    const report = (e) => this.onError?.(e)
    return startStage({
      prefer,
      why,
      status: this.renderer,
      webgpu: () => fieldStage(this.canvas, report, { atlas: true, onLost: (info) => this.stageLost(info) }),
      webgl2: (reason) => glStage(this.canvas, { report, reason }),
    })
  }
  // The WebGPU device was lost while drawing. Try WebGPU once more; a second loss within a minute, or a
  // failed restart, moves the page to WebGL2. The world and camera stay; only the stage changes. If no stage
  // starts (a browser that blocks WebGL2 too after its GPU process failed), the world goes on without drawing
  // (frame) and a new stage is tried again after 5, 10, 20, 40 and then every 60 s (retryStage).
  async stageLost(info) {
    if (this.recovering) return
    this.recovering = true
    const status = this.renderer
    const again = status.state.lastLost && Date.now() - status.state.lastLost < 60000
    status.lostOnce()
    console.info('[Lucid Goose] WebGPU device lost (' + (info?.reason ?? 'unknown') + ': ' + (info?.message ?? '') + ')')
    const old = this.stage
    this.stage = null
    this.stagePromise = null
    try {
      old?.dispose()
    } catch {}
    try {
      this.stagePromise = again && rendererPreference(globalThis.location?.search, globalThis.location?.hash)!=='webgpu'
        ? this.startStage('webgl2', 'WebGPU device lost twice within a minute (' + (info?.reason ?? 'unknown') + ')')
        : this.startStage()
      this.adoptStage(await this.stagePromise)
    } catch (e) {
      this.stagePromise = null
      console.warn('[Lucid Goose] no stage after the WebGPU device was lost: ' + String(e?.message ?? e).replace(/\.+$/, '') + '. The world goes on; a new stage is tried again.')
      this.retryStage(1)
    } finally {
      this.recovering = false
    }
  }
  // No stage (a lost device, a recovery under way or failed): the world goes on without drawing, so that a
  // story's glide or place still arrives and the story is not held by the renderer (stageLost).
  stepUndrawn(ms) {
    if (!this.view) return
    const elapsed = this.last == null ? 0 : (ms - this.last) * 0.001
    this.last = ms
    this.updateWorld(elapsed, true)
  }
  adoptStage(stage) {
    this.stage = stage
    this.outputCanvas = stage.canvas ?? this.canvas
    this.renderer.state.recovered++
    this.stillFrame = null
    this.last = null
    this.resize()
    // A world that holds the old device itself (Drift City) is opened again on the new stage.
    if (this.world?.expedition || this.world?.atlas) this.onStageReplaced?.(this.stage)
  }
  // Try a stage again after a failed recovery: WebGPU first (the browser restarts its GPU process), then WebGL2.
  retryStage(attempt) {
    clearTimeout(this.retryTimer)
    const generation = this.generation
    this.retryTimer = setTimeout(async () => {
      if (generation !== this.generation || this.stage || this.recovering) return
      this.recovering = true
      try {
        this.stagePromise = this.startStage(undefined, null)
        const stage = await this.stagePromise
        if (generation !== this.generation) return stage.dispose?.()
        this.adoptStage(stage)
        console.info('[Lucid Goose] a stage started again after ' + attempt + ' attempt' + (attempt > 1 ? 's' : ''))
      } catch (e) {
        this.stagePromise = null
        this.retryStage(attempt + 1)
      } finally {
        this.recovering = false
      }
    }, Math.min(60000, 5000 * 2 ** (attempt - 1)))
  }
  get suspended() {
    return this._suspended
  }
  set suspended(value) {
    this._suspended = value
    this.onPlaybackChange?.()
  }
  get trackingCamera() {
    // a placed scene's own camera (the rooftop stand: worlds/placed.js lend sceneCamera) first
    return this.world.sceneCamera ?? this.world.sparring?.camera ?? this.world.crumble?.camera ?? this.world.wildlife?.camera
  }
  home() {
    // A two-finger slide lets go of the character (src/navigation.js); home takes it again.
    this.followHeld = false
    this.world.whaleRun?.home()
    this.world.patrol?.home()
    this.trackingCamera?.home()
    this.world.stream?.reset()
    this.world.drift?.reset()
    this.stillFrame = null
    const { camera, target, min, max, near = 0.08, far = 1200 } = this.view
    const c = this.controls
    c.enableDamping = false
    c.update()
    c.enableDamping = true
    this.camera.position.fromArray(camera)
    c.target.fromArray(target)
    const d = c.getDistance()
    c.maxPolarAngle = this.view.free
      ? Math.PI - 0.1
      : Math.PI * 0.5 + Math.atan2(c.target.y - (this.view.ground ?? 0.4), d)
    c.minDistance = min ?? d * 0.14
    c.maxDistance = max ?? d * 2.6
    this.world.whaleRun?.follow(this.camera, c)
    this.world.patrol?.follow(this.camera, c)
    if (!this.world.patrol?.riding) this.trackingCamera?.follow(this.camera, c)
    this.camera.near = near
    this.camera.far = far
    this.projection()
    this.camera.updateProjectionMatrix()
    c.update()
  }
  get economy() {
    return this.scale == null && this.quality.economy && (!this.paused || this.quality.forced)
  }
  // Shared by the window and the XR spectator camera, including streamed cells.
  updateWorld(elapsed, economy) {
    this.world.sparring?.quality(economy)
    if (this.stage?.atlas?.held || this.stage?.atlas?.mode === 'survey') return this.controls.update(Math.min(0.2, elapsed))
    const dt = this.paused ? 0 : Math.min(0.2, elapsed) * this.speed
    if (!this.paused) this.world.step(dt)
    // Riding with Squibb (#moglob's patrol, worlds/moglob-patrol.js) takes the view from Crumble's street camera.
    const riding = this.world.patrol?.riding ?? false
    const follows = !this.followHeld && (this.world.whaleRun || riding || this.trackingCamera)
    if (follows) {
      this.world.whaleRun?.follow(this.camera, this.controls)
      this.world.patrol?.follow(this.camera, this.controls)
      if (!riding) this.trackingCamera?.follow(this.camera, this.controls)
    }
    const { target, free, ground = 0.4 } = this.view
    if (!free)
      this.controls.maxPolarAngle =
        Math.PI * 0.5 +
        (follows
          ? Math.asin(
              Math.min(1, Math.max(-1, (this.controls.target.y - ground) / this.controls.getDistance())),
            )
          : Math.atan2(target[1] - ground, this.controls.getDistance()))
    const moved = this.controls.update(Math.min(0.2, elapsed))
    this.world.drift?.update(this.camera, this.controls, dt)
    this.world.stream?.update(this.camera, this.controls, dt)
    if (follows) this.assistView(elapsed)
    return moved
  }
  // Drift's camera assist on the shared engine (flight.js createAssist; docs/flight-20261215.md): while the view
  // follows something that moves (a character walking, the patrol drone, the whale), the VIEW turns a little toward
  // something worth framing ahead (a landmark pin, the world's flight subjects), never the eye. At most 0.15 rad
  // of yaw and 0.12 of pitch, eased; a third while the person steers; off with reduced motion, in a headset and
  // during a flight (the flight's gaze does it there).
  assistView(elapsed) {
    const reduce = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const on = !reduce && !this.immersive && !this.flight && !this.paused && this.assistOn !== false
    if (!on && !this.assist) return
    this.assist ??= createAssist({ aspect: this.camera.aspect || 0.46 })
    const s = this.assistScale?.() ?? 1
    const c = this.camera
    const up = c.up.clone().normalize()
    const look = this.controls.target.clone().sub(c.position)
    const fwd = look.clone().addScaledVector(up, -look.dot(up))
    if (fwd.lengthSq() < 1e-12) return
    fwd.normalize()
    const right = new T.Vector3().crossVectors(fwd, up).normalize()
    const north = up.clone().cross(right).normalize()
    const B = { up: up.toArray(), east: right.toArray(), north: north.toArray() }
    const eye = c.position.toArray().map((v) => v / s)
    const subjects = []
    const v = new T.Vector3()
    for (const pin of this.world.pins ?? []) {
      if (String(pin.layer ?? '').startsWith('place:') || !pin.position) continue
      v.fromArray(pin.position)
      if (pin.object?.isObject3D) pin.object.localToWorld(v)
      subjects.push({ point: v.toArray().map((x) => x / s), name: pin.title, h: 60, r: 20 })
    }
    for (const x of this.world.flightSubjects?.() ?? []) if (x.point) subjects.push({ point: x.point.map((y) => y / s), name: x.name, h: x.size_m ?? 60, r: 20 })
    // the person steered within 1.5 s (navigation.js counts their moves on the controls)
    const moves = this.controls.personMoves ?? 0
    if (moves !== this.assistMoves) (this.assistMoves = moves), (this.assistSteerAt = performance.now())
    const steering = performance.now() - (this.assistSteerAt ?? -1e9) < 1500
    const pitch = Math.asin(Math.max(-1, Math.min(1, look.clone().normalize().dot(up))))
    const a = this.assist.step({ eye, forward: fwd.toArray(), B, subjects, steering, on, dt: Math.min(0.2, elapsed), pitch })
    this.assistState = a
    if (Math.abs(a.yaw) < 1e-5 && Math.abs(a.pitch) < 1e-5) return
    // a turn of the view only: yaw about the local up, then pitch about the camera's own right (no roll)
    c.rotateOnWorldAxis(up, -a.yaw)
    c.rotateX(a.pitch)
    c.updateMatrixWorld()
  }
  frame = (ms) => {
    if (!this.world || this.suspended || this.immersive || (this.quality.headset && document.hidden))
      return
    if (this.world.expedition) {
      try { this.world.expedition.frame?.(ms) }
      catch (error) { this.suspended = true; this.onError?.(error) }
      return
    }
    if (!this.stage) return this.stepUndrawn(ms)
    if (this.stage.busy || (this.quality.headset && this.stage.headsetBusy)) {
      this.missedFrames++
      return
    }
    const started = performance.now()
    const economy = this.economy
    const elapsed = this.last == null ? 0 : (ms - this.last) * 0.001
    this.last = ms
    const scale = this.quality.scale
    const artwork = this.view.lucid && this.world.objects.get('sdf')
    const still = this.stage.atlas?.held || this.stage.atlas?.mode === 'survey' || (artwork && !artwork.lucidAnimated) || (this.paused && !this.world.stream)
    if (this.scale == null && !still && !this.paused) this.quality.sample(elapsed)
    if (this.wasPaused !== this.paused) {
      this.wasPaused = this.paused
      if (this.scale == null) this.resize()
    }
    if (scale !== this.quality.scale || economy !== this.economy) this.resize()
    const moved = this.updateWorld(elapsed, this.economy)
    // Keep the last presented frame while inspecting static or paused fields.
    // A camera move, resize, edit, playback or layer change invalidates it.
    const stamp = still
      ? this.world.revision + '-' + (artwork?.editRevision ?? 0) + '-' + this.paused
      : null
    if (still && !moved && stamp === this.stillFrame) {
      // Let a live pan settle on an exact render before retaining the frame.
      const stats = this.world.atlas?.stats
      if (this.stage.atlas?.mode !== 'live' || !(
        this.stage.galleryLayer?.stats.pending || stats?.layer?.pending || stats?.layers?.some((layer) => layer.pending)
      )) return
    }
    this.stillFrame = stamp
    try {
      // drawCamera: the compositor's camera for the main view (vertical exaggeration, telephoto, a drone ride).
      this.stage.render(this.world, this.drawCamera?.() ?? this.camera, this.economy)
    } catch (e) {
      this.suspended = true
      this.onError?.(e)
      return
    }
    this.workMs = performance.now() - started
    this.afterFrame?.(elapsed, this)
  }
  dispose() {
    ++this.generation
    this.xr?.exit()
    cancelAnimationFrame(this.loop)
    clearTimeout(this.retryTimer)
    this.stage?.dispose()
    this.observer.disconnect()
    this.controls.dispose()
    this.world?.dispose()
  }
}
