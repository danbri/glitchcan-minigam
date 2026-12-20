// Reduced muscle + series tendon for a moving skeleton. SI. The joint
// controller still owns the actual torque. Do not add this reaction twice.
// One free coordinate, the position of the myotendinous junction on a
// tension line. Read the Hill path excursion, not a gait-phase animation.
const { max, min, sqrt, PI, sin } = Math

// Half-sine spindle. Redistribute area toward the middle on activation.
// Integral of r² = peakRestRadius² * restLength / 2 after axial scaling.
// For weight sin², mean(sin²)=3/4 and variance(sin²)=1/16.
export function sectionRadius(t, strainRatio, focus) {
  if (t <= 0 || t >= 1) return 0
  const s = sin(PI * t)
  return s * (1 + focus * (s * s - .75)) / sqrt(strainRatio * (1 + focus * focus / 16))
}

export function muscleBelly(m, span, fraction, contractileFraction = 1, {tensionOnly=false} = {}) {
  if (!(span > 0 && fraction > 0 && fraction < 1 && m.fmax > 0 && m.radius > 0 &&
        m.optimal > 0 && contractileFraction >= 0 && contractileFraction <= 1 &&
        Number.isFinite(span + m.fmax + m.radius + m.optimal))) throw RangeError('Invalid muscle material')
  const L = span * fraction, slack = span - L
  const peak = m.fmax, stiffness = 3 * peak / L, viscous = .055 * peak / L
  const tendonK = peak / (.06 * slack)
  const volume = PI * m.radius ** 2 * L / 2
  const mass = volume * 1060 / 3 // effective junction mass for linear axial velocity
  const material = {
    id: m.name, restLength: L, peakForce: peak, contractileFraction,
    passiveStiffness: stiffness, tensionOnly, dashpot: viscous, radius: m.radius, volume,
    mass, tendonRestLength: slack, tendonStiffness: tendonK,
  }
  return {
    material, length: L, path: span, rate: 0, tension: 0, activation: 0, focus: 0, scale: 1,
    reset() {
      this.path = span
      this.length = L
      this.tension = this.rate = this.activation = this.focus = 0
      this.scale = 1
    },
    step(h) {
      if (h === 0) return
      if (!(h > 0 && h <= .1 && Number.isFinite(m.a + m.lnorm))) return this.reset()
      const x = this.length
      const path = span + m.optimal * (m.lnorm - 1)
      const a = max(0, min(1, m.a)) * contractileFraction
      // v44 tissue law, evaluated at the old length. Only the active
      // component pulls. Implicit Euler in velocity, including the unilateral
      // spring of the tendon. The rate multiplier is piecewise linear.
      const pull = peak * a * max(0, 1 - ((x / L - 1) / .35) ** 2)
      const drive = mass * this.rate / h - stiffness * (x - L)
      const drag = mass / h + viscous + h * stiffness
      const extension = path - slack - x
      let v = solveJunction(drive, drag, pull, L, h, tendonK, extension)
      // Under compression the parallel fibre can yield. The force
      // residual increases monotonically with velocity and both laws
      // agree at rest length. A root below rest stays on that side.
      // Re-solve from the same incoming state, including tendon slack.
      if (tensionOnly && x + h*v < L)
        v = solveJunction(mass * this.rate / h, mass / h + viscous, pull, L, h, tendonK, extension)
      this.length = max(.55 * L, min(1.45 * L, x + h * v))
      this.rate = (this.length - x) / h
      this.path = path
      this.tension = tendonK * max(0, path - this.length - slack)
      this.activation = a
      // Contractile fibres bunch toward the middle. The sheath follows
      // more slowly. These art parameters do not alter the applied torque.
      this.focus += (.65 * a - this.focus) * h / (.038 + h)
      this.scale = sectionRadius(.5, this.length / L, this.focus)
    },
  }
}

function solveJunction(drive, drag, pull, L, h, tendonK, extension) {
  const v = solveRate(drive + tendonK * extension, drag + h * tendonK, pull, L)
  return extension < v * h ? solveRate(drive, drag, pull, L) : v
}

function solveRate(force, damping, pull, length) {
  const v = (force - pull) / (damping + pull / (3 * length))
  if (v < -3 * length) return force / damping
  if (v > 1.5 * length) return (force - 1.5 * pull) / damping
  return v
}

// Order within each pair is left then right. The street needs only
// the two calf fields. The close study also resolves their antagonists,
// the knee extensors and the hamstrings.
export function legBellies(person, detailed = false, fraction = 1) {
  const { sim, body } = person
  const segments = body.limbs.find(l => l.name === 'hindL').segments
  const shin = segments[1].length, thigh = segments[0].length
  const paths = []
  function pair(id, span, belly) {
    for (const side of ['L', 'R']) {
      const m = sim.muscles.find(m => m.name === id + side)
      paths.push(muscleBelly(m, span, belly, fraction))
    }
  }
  pair('calf', .88 * shin, .57)
  if (detailed) {
    pair('tib', .90 * shin, .62)
    pair('vas', .95 * thigh, .78)
    pair('ham', .92 * thigh, .71)
  }
  return {
    paths,
    step(h) {
      for (let i = 0; i < paths.length; i++) paths[i].step(h)
    },
    reset() {
      for (const p of paths) p.reset()
    },
  }
}
