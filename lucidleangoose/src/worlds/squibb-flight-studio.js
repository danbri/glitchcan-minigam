// Squibb's muscle-driven wings in the #dragon studio (view=flight, view=flight-front): the dragon held in the air
// as in a wind tunnel, the rooftop flyer (src/engine/characters/flyer.js) flying a gentle weave at cruise speed
// and giving the demand (power, air speed, bank), the wing model (squibb-body.js on wing.js) beating from muscle
// activation and writing the skin's Stroke, WingLag and airfoil channels; the legs, neck and tail keep the
// flight pose (flight-pose.js). The anatomy panel follows it as 'dragon'. Other uses of the dragon (the patrol,
// placed scenes, the plain studio) do not load it. Docs: docs/squibb-anatomy-20261215.md.
import { createFlyer, autopilot, steer, stepFlyer, wingFromModel } from '../engine/characters/flyer.js'
import { registerAnatomy } from '../engine/characters/anatomy-xray.js'
import { applyFlightPose } from './flight-pose.js'
import { createSquibbWings } from './squibb-body.js'

const { sin, PI } = Math
export const FLIGHT_VIEWS = ['flight', 'flight-front']

/** The studio camera for a flight view (the span is about 23 m). */
export function flightCamera(view) {
  const front = view === 'flight-front'
  return {
    camera: front ? [0, 13.5, 46] : [22, 11.5, 1],
    target: [0, 10.6, 0],
    fov: 38.5,
    ground: 0.65,
    max: 90,
    min: 6.65,
    near: 0.08,
    far: 520,
    portraitZoom: 29,
  }
}

/**
 * Set up the flight studio on a dragon's actor. doc: the field document; actor: the Group of the skin;
 * getSkin(): the skin (implicit.js object); signals: the skin's channels. Returns { step(dt, signals, pose),
 * clock, wings, flyer, anatomy }; step returns the dt the character took (the panel's clock may pause it).
 */
export function squibbFlightStudio(world, { doc, actor, getSkin, signals }) {
  const wings = createSquibbWings(doc)
  // the flyer's mass, centre of mass, inertia and lift arm from the model (physics.mass): the body pitches by them
  const flyer = createFlyer(wingFromModel(doc.physics?.mass), [0, 0, 0], [0, 0, 22])
  const lift = 8
  let hidden = false,
    time = 0
  actor.position.y = lift
  const anatomy = registerAnatomy(world, {
    id: 'dragon',
    name: 'Squibb',
    height: wings.spec.height,
    object: actor,
    read: () => wings.read(signals),
    skins: () => [getSkin()?.program],
    hideSkin(on) {
      hidden = on
      const skin = getSkin()
      if (skin) skin.visible = !on
    },
  })
  function step(dt, pose) {
    time += dt
    if (dt > 0) {
      // a gentle weave at 22 m/s: the flyer's autopilot turns it into bank, CL and power (the demand)
      const dir = [0.35 * sin(time / 6), 0.06 * sin(time / 4.3), 1]
      stepFlyer(flyer, dt, autopilot(flyer, steer(flyer, dir, 22)))
      flyer.p = [0, 0, 0]
      wings.step(dt, flyer, signals)
    }
    const w = wings.sim.wings[0]
    applyFlightPose(signals, pose, { air: 1, flap: 2 * PI * w.phase, power: wings.demand.power, bank: 0, time })
    wings.write(signals)
    actor.position.y = lift + wings.sim.heave
    // the pitch the lift's arm about the centre of mass gives (nose up +; three.js turns +x nose down)
    actor.rotation.x = -(flyer.upset[1] + flyer.trim)
    // a new graph (an edit) makes a new skin: keep it hidden while the panel asks for that
    const skin = getSkin()
    if (hidden && skin) skin.visible = false
    anatomy.frame()
  }
  return { step, clock: anatomy.clock, anatomy, wings, flyer }
}
