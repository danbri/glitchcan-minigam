import { Vector3, Euler, Group } from 'three'
import { reactiveTrees } from './reactive-trees.js'
import { patrolShadow } from './patrol-shadow.js'
import { dragonMind } from './dragonMind.js'
import { implicit } from '../engine/implicit.js'
import { compileField } from '../engine/field-program.js'
import { characterClock } from '../engine/characters/anatomy-xray.js'
import { squibbFlightStudio, flightCamera, FLIGHT_VIEWS } from './squibb-flight-studio.js'
import { squibbDrivenWings } from './squibb-body.js'
import squibb from '../../public/dragon/squibb.json' with { type: 'json' }
export { squibb }

// Preserve previously exported instinct/lure edits when upgrading the v4 graph.
export function completeDragon(doc) {
  if (doc.fieldVersion === 1) return doc
  return {
    ...squibb,
    params: { ...squibb.params, ...doc.params },
    rig: doc.rig ?? squibb.rig,
    defs: { ...squibb.defs, ...doc.defs, lure: doc.root },
  }
}
export function lureScene(doc) {
  const root = doc.defs?.lure
  if (!root) throw Error('Keep the lure definition to run the encounter')
  return {
    ...doc,
    meridianWorld: undefined,
    root,
    camera: { distance: 4.2, theta: 0.2, phi: 1.1, target: [0, 0, 0] },
  }
}
function inFlight(doc) {
  const local = lureScene(doc)
  return compileField({
    ...local,
    channels: { ...local.channels, flight: [0, 0, 0], spin: [0, 0, 0] },
    root: {
      type: 'transform',
      transform: { translate: { var: 'flight' }, rotate: { var: 'spin' }, scale: 0.245 },
      child: local.root,
    },
  })
}
// view: the studio's viewpoint (main.js passes ?view=); 'flight' and 'flight-front' hold Squibb in the air with
// the muscle-driven wings (squibb-flight-studio.js) and the anatomy panel on him
export function dragon(world, source = squibb, view = null) {
  const initial = completeDragon(source)
  const mind = dragonMind(initial)
  const patrol = world.patrol
  const landscape = patrol ? null : world.add('caldera', new Group()),
    actor = world.add('dragon', new Group())
  const effects = world.add('embers', new Group()),
    beacon = world.add('beacon', new Group())
  // a flight driver of another scene (the rooftop stand: patrol.ground false) flies over no landing deck or trees
  const shadow = patrol && patrol.ground !== false ? patrolShadow(actor) : null
  const trees = patrol && patrol.ground !== false ? reactiveTrees(world.scene) : null
  const posed = { head: new Vector3(), aim: new Vector3() }
  const eye = new Vector3(),
    centre = new Vector3(),
    mouth = new Vector3(),
    turn = new Euler(),
    deg = 180 / Math.PI
  let anatomy, lureProgram
  const signals = { head: [], headTurn: [], neck: [], flight: [], spin: [] }
  for (let i = 0; i < mind.pose.tail.length; i++) signals['tail' + i] = []
  function setGraph(doc) {
    const next = implicit(doc),
      field = inFlight(doc)
    mind.setGraph(doc)
    if (anatomy) anatomy.dispose()
    actor.add(next)
    anatomy = next
    lureProgram = field
    world.revision++
    move(clock?.time ?? world.time, 0)
  }
  const move = function (t, dt) {
    const p = mind.advance(dt)
    Object.assign(signals, mind.signals)
    for (const key of [
      'jaw',
      'blink',
      'lookX',
      'lookY',
      'fire',
      'alert',
      'breath',
      'beat',
      'spread',
      'wind',
    ])
      signals[key] = p[key]
    p.neck.toArray(signals.neck)
    p.head.toArray(signals.head)
    signals.headTurn[0] = p.pitch * deg
    signals.headTurn[1] = p.yaw * deg
    signals.headTurn[2] = p.roll * deg
    p.tail.forEach((q, i) => q.toArray(signals['tail' + i]))
    patrol?.step(actor, signals, p, mind.lure, t, dt)
    // a driver's flight (the patrol, the rooftop stand): the muscle wing beats in the air over the driver's pose
    if (driven) {
      let distance = 0
      const camera = world.simulationEye ? null : globalThis.player?.camera
      if (camera?.getWorldPosition && patrol.flight?.air > 0 && dt > 0) {
        actor.getWorldPosition(centre)
        camera.getWorldPosition(eye)
        // Patrol and rooftop scenes use different scales and can each have a transformed parent.
        const scale = actor.matrixWorld.getMaxScaleOnAxis()
        if (scale > 0) distance = eye.distanceTo(centre) / scale
      }
      const heave = driven.step(dt, signals, patrol.flight, distance)
      if (heave) actor.position.y += heave * actor.scale.y
    }
    studio?.step(dt, p)
    anatomy.setChannels(signals)
    shadow?.(signals, patrol?.flight)
    trees?.step(dt, actor, signals)
    // Fire, lighting and audio use the final articulated pose. Keep the
    // feedback loop separate from the data read by the renderer.
    const [pitch, yaw, roll] = signals.headTurn
    turn.set(pitch / deg, yaw / deg, roll / deg, 'YXZ')
    posed.head.fromArray(signals.head)
    for (const key of ['jaw', 'fire', 'alert', 'beat', 'breath']) posed[key] = signals[key]
    posed.state = p.state
    posed.time = p.time
    posed.aim.copy(p.aim)
    if (patrol?.flight?.fire > 0 || (patrol?.flight?.air > 0 && posed.fire > 0)) {
      posed.aim.set(0, 0.7, 15).applyEuler(turn).add(posed.head)
    }
    mouth
      .set(0, -0.375 - 1.001 * Math.sin(0.724 * signals.jaw), 1.95)
      .applyEuler(turn)
      .add(posed.head)
    if (mind.lure.visible) {
      mind.lure.pos.toArray(signals.flight)
      signals.spin[0] = t * 113
      signals.spin[1] = t * 175
      signals.spin[2] = t * 26
      lureProgram.update(signals)
    }
  }
  // every dragon a driver flies gets the muscle wing (squibb-body.js on wing.js; docs/squibb-anatomy-20261215.md 11);
  // the caldera's dragon stands (his wings folded by the mind) and the flight studio runs its own
  const driven = patrol ? squibbDrivenWings(initial) : null
  const studio = !patrol && FLIGHT_VIEWS.includes(view) ? squibbFlightStudio(world, { doc: initial, actor, getSkin: () => anatomy, signals }) : null
  // head on, the caldera's spires stand between the camera and the dragon: the front view is against the sky
  if (studio && view === 'flight-front' && landscape) landscape.visible = false
  // One clock runs the whole dragon (the mind, the flight driver, the wing model, the lure's spin): the anatomy
  // panel's in the flight studio (pause, step, rate), else his own; a flight driver may hold it (the rooftop stand's
  // pause). Time is the clock's, not the world's: paused, nothing of him moves, and he resumes where he stopped.
  const clock = studio?.clock ?? characterClock(world.time)
  if (patrol?.held) clock.held = patrol.held
  setGraph(initial)
  world.animate((t, dt) => {
    const step = clock.tick(dt)
    move(clock.time, step)
  })
  world.dragon = world.character = {
    mind,
    setGraph,
    getGraph: () => structuredClone(anatomy.lucidDocument),
    get anatomy() {
      return anatomy
    },
    mouth,
    flight: studio,
    wings: driven,
    clock,
  }
  world.fieldView = () => ({
    environment: patrol ? 'docklands' : 'caldera',
    actor,
    lureProgram,
    programs: [
      ...(actor.visible && anatomy.visible ? [anatomy.program] : []),
      ...(beacon.visible && mind.lure.visible ? [lureProgram] : []),
    ],
    pose: patrol ? posed : mind.pose,
    mouth,
    lure: mind.lure,
    crystal: mind.signals.crystal,
    shadow: actor.visible,
    showLure: beacon.visible,
    landscape: landscape?.visible,
    effects: effects.visible,
  })
  if (studio) return flightCamera(view)
  return {
    camera: [5.6, 4.55, 16.7],
    target: [0, 3.22, 1.35],
    fov: 38.5,
    ground: 0.65,
    max: 23,
    min: 6.65,
    near: 0.08,
    far: 520,
    portraitZoom: 29,
  }
}
