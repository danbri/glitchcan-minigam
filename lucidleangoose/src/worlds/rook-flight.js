// The two staffs each command 48 moving groups. Only the group guides cross
// the CPU/GPU boundary. Individuals keep position and velocity on the GPU.
import { Vector3 } from 'three'
import { random } from '../engine/nature.js'

export const squads = 48
export const birdsPerSquad = 32
export const liteSquads = 16
export const roof = 15.68
export const roosts = [new Vector3(-6.05, roof + 0.1, 25.37), new Vector3(-1.04, roof + 0.1, 26.1)]
const { sin, cos, PI, min, max, exp } = Math
const clamp = (x) => min(1, max(0, x))
const smooth = (x) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
const pulse = (age, duration) => exp(-((age / duration) ** 2))
const wrap = (n) => n - 8 * Math.floor(n / 8)

// Periodic Catmull-Rom paths in the frame of the caster. Forward is measured
// as a fraction of the distance between roofs, rise and crosswind in world units.
// Each party follows a different arc and comes back around a different flank.
const routes = [
  [
    [0.06, 1.21, 0.02],
    [0.49, 2.16, -0.21],
    [0.91, 1.06, 0.03],
    [1.04, 1.83, -0.27],
    [0.84, 3.04, -0.68],
    [0.31, 2.46, -1.3],
    [-0.135, 1.89, -0.77],
    [-0.19, 1.6, 0.44],
  ],
  [
    [0.06, 1.16, 0.04],
    [0.48, 1.48, 0.33],
    [0.91, 1.03, 0.04],
    [1.12, 1.42, 0.66],
    [0.82, 2.41, 1.7],
    [0.47, 2.26, 1.27],
    [0.15, 3.1, 0.52],
    [-0.21, 2.24, -0.25],
  ],
]
function spline(a, b, c, d, t) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}
function centre(out, i, f, time, clash) {
  const route = routes[i]
  const n = Math.floor(f),
    t = f - n
  const a = route[(n + 7) % 8],
    b = route[n],
    c = route[(n + 1) % 8],
    d = route[(n + 2) % 8]
  const u = spline(a[0], b[0], c[0], d[0], t)
  const cross = spline(a[2], b[2], c[2], d[2], t)
  const surge = sin(time * 0.87 + 2 * i) * sin(PI * f) ** 2
  const shift = clash * pulse(f - 1, 0.48)
  out.lerpVectors(roosts[i], roosts[1 - i], u)
  out.y += spline(a[1], b[1], c[1], d[1], t) + 0.13 * surge + shift * (i ? 0.37 : -0.31)
  out.z += cross * (1 - shift) + 0.11 * surge
  return out
}

export function createFlight() {
  const guides = new Float32Array(squads * 2 * 8)
  const seed = random(372464)
  const params = Array.from({ length: 2 * squads }, (_, n) => ({
    lag: (n % 3 === 0 ? 0.77 : 1.48) * seed() ** 1.55,
    az: seed() * PI * 2,
    speed: 2 + seed() * 1.85,
    radius: 0.2 + 0.83 * Math.sqrt(seed()),
    offset: seed() * PI * 2,
  }))
  const phases = [1.58, 0.76]
  const clocks = [1, 0.905]
  const before = guides.slice()
  let start = -100,
    now = 0
  const clouds = [0, 1].map(() => ({
    center: new Vector3(),
    flight: 0,
    cast: 0,
    charge: 0,
    hit: 0,
    near: 0,
    pan: 0,
  }))
  const p = new Vector3(),
    last = new Vector3()
  function formation(time, clash, interval) {
    const pull = smooth((time - start) / 1.1)
    for (let i = 0; i < 2; i++) {
      const age = wrap(phases[i]),
        c = clouds[i]
      c.center.setScalar(0)
      c.charge = clamp(smooth((age - 6.2) / 1.55) + 1 - smooth(age / 0.45))
      c.cast = pulse(age - 0.155, 0.34) + pulse(age - 8.155, 0.34)
      c.hit = pulse(age - 2.31, 0.44)
      c.flight = 0.16 + 0.84 * smooth((age + 0.08) / 0.63) * (1 - smooth((age - 2.55) / 1.54))
      for (let k = i * squads; k < (i + 1) * squads; k++) {
        const { lag, az, speed, radius, offset } = params[k]
        const f = wrap(phases[i] - lag * (1 - 0.56 * clash))
        const angle = az + speed * time + 1.5 * sin(f * PI * 0.5 + offset)
        const impact = pulse(f - 2.62, 0.58)
        const wave = 0.72 + 0.26 * cos(f * PI * 0.75 + offset) + 0.26 * impact
        const spread = radius * wave
        const flare = clash * pulse(f - 1.44, 0.38)
        centre(p, i, f, time, clash)
        // A loose spiral in the wind, a narrow jet at the tip, then the
        // leading groups bank sharply around the ward on the opposing roof.
        const taper = 0.47 + 0.53 * smooth(min(f, 8 - f) / 0.78)
        p.x += taper * spread * (0.56 * sin(az + time * 1.35) + 0.15 * sin(f * PI * 0.5 + az))
        p.y +=
          taper * spread * cos(angle) * 0.7 +
          flare * (0.2 + 0.68 * sin(offset)) +
          0.14 * sin(time * 1.8 + offset)
        p.z += taper * spread * sin(angle) * 1.04 + flare * 0.57 * cos(offset)
        p.y = max(roof + 0.49, p.y)
        const j = 8 * k
        if (pull < 1) p.lerp(last.fromArray(before, j), 1 - pull)
        c.center.add(p)
        if (interval > 0) {
          last.fromArray(guides, j)
          last
            .subVectors(p, last)
            .multiplyScalar(1 / interval)
            .clampLength(0, 5)
          last.toArray(guides, j + 4)
        }
        p.toArray(guides, j)
        guides[j + 3] = 0.76 + 0.34 * impact + 0.32 * flare
        guides[j + 7] = 0.65 * impact + 0.94 * flare + 0.27 * c.cast
      }
      c.center.multiplyScalar(1 / squads)
    }
  }
  formation(-0.02, 0, 0)
  formation(0, 0, 0.02)
  return {
    guides,
    clouds,
    get time() {
      return now
    },
    get clashing() {
      return now - start < 4.5
    },
    get flash() {
      return pulse(now - start - 2.51, 0.31)
    },
    clash() {
      if (now - start < 4.5) return false
      before.set(guides)
      start = now
      phases.fill(6.78)
      return true
    },
    step(time, dt) {
      now = time
      const lock = 1 - smooth((time - start - 3.7) / 1.45)
      for (let i = 0; i < 2; i++)
        phases[i] = wrap(
          phases[i] + dt * (lock + (1 - lock) * (clocks[i] + 0.104 * sin(0.67 * time + i * 3.2))),
        )
      formation(time, lock, dt)
    },
  }
}
