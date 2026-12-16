// A kinematic right arm. The reference pose is the top of the greeting.
// All points use the same local units. +Y up, +Z forward. Input angles
// are changes from the raised pose to the lowered pose, in degrees.
import { Euler, Quaternion, Vector3 } from 'three'

const rad = Math.PI / 180
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1)
const point = p => new Vector3().fromArray(p)
const rotation = (q, axis, degrees) => q.setFromAxisAngle(axis, rad * degrees)

export function createArmLift({ joints, angles, pins = {}, spans = {} }) {
  const sternum = point(joints.sternum), acromion = point(joints.acromion)
  const shoulder = point(joints.shoulder), elbow = point(joints.elbow), wrist = point(joints.wrist)
  const upperAxis = elbow.clone().sub(shoulder).normalize()
  const foreAxis = wrist.clone().sub(elbow).normalize()
  const hinge = new Vector3().crossVectors(upperAxis, foreAxis).normalize()
  const flexion = upperAxis.angleTo(foreAxis) / rad
  const down = rotation(new Quaternion(), Z, angles.lower)
  const axis = upperAxis.clone().applyQuaternion(down)
  const carried = hinge.clone().applyQuaternion(down)
  const forward = new Vector3().crossVectors(axis, Z).normalize()
  // Rotate the humerus about its long axis. At the bottom the elbow
  // bends towards the front. At the top use the authored hinge plane.
  const roll = Math.atan2(new Vector3().crossVectors(carried, forward).dot(axis), carried.dot(forward)) / rad
  const channels = {}, frames = {}
  const temp = new Quaternion(), turn = new Euler(0, 0, 0, 'YXZ')
  function degrees(q, a) {
    turn.setFromQuaternion(q, 'YXZ')
    a[0] = turn.x / rad
    a[1] = turn.y / rad
    a[2] = turn.z / rad
  }
  function frame(name) {
    const q = new Quaternion(), shift = new Vector3()
    const translate = channels[name + 'Shift'] = [0, 0, 0]
    const rotate = channels[name + 'Turn'] = [0, 0, 0]
    return frames[name] = {
      q,
      anchor(rest, target) {
        shift.copy(rest).applyQuaternion(q).negate().add(target).toArray(translate)
        degrees(q, rotate)
      },
      move(out, p) { return out.copy(p).applyQuaternion(q).add(shift) },
    }
  }
  const collar = frame('collar'), blade = frame('blade'), arm = frame('arm'), fore = frame('fore')
  const tip = new Vector3(), centre = new Vector3(), bend = new Vector3(), hand = new Vector3()
  const outputs = { acromion: tip, shoulder: centre, elbow: bend, wrist: hand }
  const anchors = Object.entries(pins).map(([name, { frame, at }]) => {
    const space = frames[frame], start = point(at), value = new Vector3()
    const out = channels[name] = [0, 0, 0]
    outputs[name] = value
    return () => space.move(value, start).toArray(out)
  })
  const connections = Object.entries(spans).map(([name, { a, b, rotate }]) => {
    const start = typeof a === 'string' ? outputs[a] : point(a)
    const end = typeof b === 'string' ? outputs[b] : point(b)
    const original = new Quaternion().setFromEuler(turn.set(rotate[0] * rad, rotate[1] * rad, rotate[2] * rad, 'YXZ'))
    const along = Y.clone().applyQuaternion(original)
    const direction = new Vector3()
    const angles = channels[name + 'Turn'] = [0, 0, 0]
    const location = channels[name + 'Mid'] = [0, 0, 0]
    let sign
    return () => {
      direction.addVectors(start, end).multiplyScalar(0.5).toArray(location)
      direction.subVectors(end, start)
      channels[name + 'Half'] = direction.length() * 0.5
      // Determine the sign once at the reference pose. Reversing it at
      // horizontal would snap an asymmetric muscle to another orientation.
      sign ??= direction.dot(along) < 0 ? -1 : 1
      direction.normalize().multiplyScalar(sign)
      degrees(temp.setFromUnitVectors(along, direction).multiply(original), angles)
    }
  })
  function pose(lift) {
    if (!Number.isFinite(lift)) throw new TypeError('Expected a finite arm lift')
    const t = 1 - Math.max(0, Math.min(1, lift))
    // The sternoclavicular joint anchors the clavicle. The blade rotates
    // about its moving lateral end. Its orientation is relative to the
    // thorax, so the clavicle rotation must not be added a second time.
    rotation(collar.q, Y, t * angles.forward).multiply(rotation(temp, Z, t * angles.drop))
    collar.anchor(sternum, sternum)
    collar.move(tip, acromion)
    rotation(blade.q, X, t * angles.tilt).multiply(rotation(temp, Z, t * angles.blade))
    blade.anchor(acromion, tip)
    blade.move(centre, shoulder)
    rotation(arm.q, Z, t * angles.lower).multiply(rotation(temp, upperAxis, t * roll))
    arm.anchor(shoulder, centre)
    arm.move(bend, elbow)
    fore.q.copy(arm.q).multiply(rotation(temp, hinge, t * (angles.flexion - flexion)))
    fore.anchor(elbow, bend)
    fore.move(hand, wrist)
    for (let i = 0; i < anchors.length; i++) anchors[i]()
    for (let i = 0; i < connections.length; i++) connections[i]()
    return channels
  }
  pose(1)
  return { pose, channels, frames, outputs, flexion, roll }
}
