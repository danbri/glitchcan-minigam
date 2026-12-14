import { MathUtils, Vector3 } from 'three'

export function duelShots(game) {
  const {
    roosts: [a, b],
    distance,
    scale,
  } = game
  const along = b.clone().sub(a).setY(0).normalize()
  const side = new Vector3(-along.z, 0, along.x)
  const centre = a.clone().lerp(b, 0.5)
  centre.y += 0.8 * scale
  const ground = Math.min(a.y, b.y) + 0.09

  function shot(label, camera, target, fov, portraitZoom, floor = ground) {
    return {
      label,
      camera: camera.toArray(),
      target: target.toArray(),
      fov,
      portraitZoom,
      ground: floor,
    }
  }
  function close(label, base, sign) {
    const camera = base
      .clone()
      .addScaledVector(along, sign * 1.68 * scale)
      .addScaledVector(side, 1.72 * scale)
    camera.y += 0.82 * scale
    const target = base.clone().addScaledVector(along, sign * 0.13 * scale)
    target.y += 0.59 * scale
    return shot(label, camera, target, 42, 32, base.y + 0.09)
  }
  // Slide toward the higher end so the lower wizard stays above the HUD.
  // Crossing into and out of the Wardian pair, lift over the access cores.
  const slide = MathUtils.clamp((b.y - a.y) / distance, -0.15, 0.45)
  const lift = game.next.lot === 1069 || game.home.lot === 1068 ? 0.52 : 0.04
  const camera = centre
    .clone()
    .addScaledVector(side, distance * 1.44)
    .addScaledVector(along, slide * distance)
  camera.y = Math.max(a.y, b.y) + 0.98 * scale + lift * distance
  const overhead = centre
    .clone()
    .addScaledVector(side, distance * 0.45)
    .addScaledVector(along, -0.26 * distance)
  overhead.y += distance * 1.37
  return [
    shot('Rooftops', camera, centre, 43, 51),
    close('Frost', a, 1),
    close(game.rival.name, b, -1),
    shot('Above', overhead, centre, 53, 41),
  ]
}
