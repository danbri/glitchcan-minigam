import { MathUtils } from 'three'
import { random } from '../engine/nature.js'
import { createSplats, FLOATS_PER_SPLAT } from '../engine/splats.js'

const { sin, cos, PI, exp, min } = Math
const { smoothstep, clamp } = MathUtils

// One 256-record splat page. Neighbours share an eddy so the jet rolls
// into distinct wisps. Larger liquid drops separate and fall under gravity.
export function createWhalePlume() {
  const rand = random(18407)
  const rows = new Float32Array(256 * FLOATS_PER_SPLAT)
  const plume = createSplats(rows)
  plume.name = 'Humpback · exhalation'
  plume.frustumCulled = false
  plume.renderOrder = 3
  plume.visible = false

  const particles = []
  for (let i = 0; i < 32; i++) {
    const drop = i >= 24
    const angle = i * 2.4
    const radius = Math.sqrt(rand())
    const dx = cos(angle) * radius
    const dz = sin(angle) * radius
    const phase = rand() * PI * 2
    const birth = (i % 24) / 24
    const head = 3.92 - 1.54 * birth ** 2 - 0.69 * radius
    for (let k = 0; k < 8; k++) {
      const j = particles.length * FLOATS_PER_SPLAT
      const light = drop ? 1 : clamp(0.47 + 0.19 * dx - 0.24 * dz + 0.45 * rand(), 0, 1)
      const tilt = -0.18 * dx
      rows[j + 5] = sin(tilt)
      rows[j + 6] = cos(tilt)
      rows[j + 10] = 0.73 + 0.27 * light
      rows[j + 11] = 0.84 + 0.15 * light
      rows[j + 12] = 0.93 + 0.07 * light
      particles.push({
        j,
        drop,
        birth: drop ? rand() * 0.31 : 0.55 * (birth + rand() / 24),
        phase,
        dx: dx + 0.53 * (rand() - 0.5),
        dz: dz + 0.53 * (rand() - 0.5),
        rise: drop ? 4.4 + 3.6 * rand() : head * (0.76 + 0.26 * rand()),
        size: drop ? 0.008 + 0.013 * rand() : 0.075 + 0.136 * rand(),
        opacity: drop ? 0.75 : 0.08 + 0.14 * rand(),
      })
    }
  }

  // Absolute age also makes a cold seek and a replay identical. The nozzle
  // moves with the whale during emission. Air drag then rapidly entrains the
  // vapour in a crosswind while the heavier drops retain more momentum.
  plume.update = (age, origin, velocity) => {
    plume.visible = age >= 0 && age < 3.5
    if (!plume.visible) return
    plume.position.copy(origin)
    const fade = 1 - smoothstep(age, 1.18, 3.5)
    const vertical = clamp(velocity.y, -0.4, 0.8)
    for (const p of particles) {
      const { j, drop, birth, dx, dz, rise, size, opacity, phase } = p
      const t = age - birth
      // Expired records must not carry positions from another pass into the bounds.
      rows[j] = rows[j + 1] = rows[j + 2] = 0
      rows[j + 7] = rows[j + 8] = rows[j + 9] = rows[j + 13] = 0
      if (t <= 0) continue
      const f = 1 - exp(-3.35 * t)
      const travel = birth + (drop ? 0.67 * t : 0.24 * f)
      const turn = phase + 2.74 * t
      const spread = drop ? 1.84 * t : (0.21 + 0.3 * min(t, 1.45)) * rise * f
      const drift = drop ? 0 : t - 0.3 * f
      const y =
        birth * vertical +
        (drop ? (rise - 4.905 * t) * t : rise * f + 0.18 * sin(turn) * f - 0.17 * t * t)
      if (y <= -0.03) continue
      const r = drop ? size : size * (0.27 + 0.77 * f + 0.53 * t)
      rows[j] = velocity.x * travel + spread * dx + drift * (1.33 + 0.23 * cos(turn))
      rows[j + 1] = y
      rows[j + 2] = velocity.z * travel + spread * dz - drift * (0.35 + 0.22 * sin(turn))
      rows[j + 7] = r
      rows[j + 8] = r * (drop ? 1 + 0.33 * Math.abs(rise - 9.81 * t) : 2.23 - 1.04 * f)
      rows[j + 9] = r
      rows[j + 13] =
        opacity *
        fade *
        smoothstep(t, 0, 0.04) *
        smoothstep(y, -0.03, 0.14) *
        (drop ? 1 : 1 / (1 + 0.87 * t * t))
    }
    plume.setData(rows)
  }
  return plume
}
