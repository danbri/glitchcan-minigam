// Explicit allow-lists keep voice content, scene documents, device and camera
// data out of the reporting surface. All locations below are simulation data.
const xyz = (v, scale = 1) => [v.x * scale, v.y * scale, v.z * scale]

export function speakerSignals(speaker, world) {
  const { pose, emotion, speaking } = speaker
  return {
    state: speaking ? 'Speaking' : 'Listening',
    emotion,
    speaking,
    look: [pose.lookX, pose.lookY],
    blink: pose.blink,
    jaw: pose.jaw,
    smile: pose.smile,
    ears: [pose.earLeft, pose.earRight],
    ...(world?.bramble
      ? {
          speed: world.bramble.speed,
          alert: world.bramble.alert,
          ...surroundings(world, 'bramble', world.bramble.yaw),
        }
      : {}),
  }
}

// Only the handful of named actors participate. The instanced flocks have
// independent budgets. Positions are in the map's local metre frame.
function wharfLocation(world, id) {
  if (id === 'bramble') return world.bramble ? xyz(world.bramble.position) : null
  if (id === 'squibb') return world.patrol ? xyz(world.patrol.position, 10) : null
  const position =
    id === 'crumble' ? world.crumble?.position : world.wildlife?.actors[id]?.motion.position
  return position ? xyz(position) : null
}
function surroundings(world, id, yaw) {
  const position = wharfLocation(world, id)
  if (!position) return {}
  const nearby = []
  for (const other of ['squibb', 'crumble', 'bramble', ...Object.keys(world.wildlife?.actors ?? {})]) {
    if (other === id) continue
    const p = wharfLocation(world, other)
    if (!p) continue
    const obj = world.objects?.get(other === 'squibb' ? 'dragon' : other)
    const actor =
      other === 'squibb'
        ? world.dragon
        : other === 'crumble'
          ? world.character
          : other === 'bramble'
            ? world.bramble
            : world.wildlife.actors[other]
    if (obj?.visible === false || actor?.anatomy?.program?.visibleGroups?.length === 0) continue
    const dx = p[0] - position[0],
      dz = p[2] - position[2]
    const distance = Math.hypot(dx, p[1] - position[1], dz)
    if (distance > 40) continue
    const offset = Math.atan2(dx, dz) - yaw
    nearby.push({ agent: other, distance, bearing: Math.atan2(Math.sin(offset), Math.cos(offset)) })
  }
  nearby.sort((a, b) => a.distance - b.distance)
  return { position, yaw, nearby }
}

export function dragonSignals(world) {
  const { pose, lure, signals } = world.dragon.mind
  const actual = world.fieldView?.()?.pose ?? pose
  const flight = world.patrol?.flight
  return {
    state: flight?.label ?? pose.state,
    heat: pose.heat,
    impact: pose.impact,
    fury: signals.fury,
    alert: actual.alert,
    fire: actual.fire,
    jaw: actual.jaw,
    blink: pose.blink,
    lure: lure.visible ? { position: xyz(lure.pos), bounces: lure.bounces, age: lure.age } : null,
    ...(flight ? { air: flight.air, landing: flight.impact } : {}),
    ...surroundings(world, 'squibb', world.patrol?.yaw),
  }
}

export function animalSignals(world, id, motion) {
  return {
    state: motion.label,
    alert: motion.alert,
    ...(id === 'crumble'
      ? {
          distance: motion.distance,
          impact: motion.impact,
          heavy: motion.heavy,
          landing: motion.landing && {
            age: motion.landing.age,
            impact: motion.landing.impact,
            hand: motion.landing.hand,
            heavy: motion.landing.heavy,
          },
          footing: motion.footing?.(),
        }
      : {}),
    ...(motion.speed != null ? { speed: motion.speed } : {}),
    ...(motion.fold != null ? { fold: motion.fold, bank: motion.bank } : {}),
    ...surroundings(world, id, motion.yaw),
  }
}
