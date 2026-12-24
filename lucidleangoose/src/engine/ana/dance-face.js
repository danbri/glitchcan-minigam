// The face of Ana while she dances: made by hand, not learned. It gives pulls for the present face muscles (docs/studies/faces/face.js) and a direction for the
// eyes; the reflexes of docs/studies/faces/drive.js (blinks, small eye movements, effort, tiredness) go on. Record: docs/people-body/dance.md, "Her face".
// The corners of the mouth go up by the lifter of the corner more than by the large cheek muscle: that one alone makes the mouth wide and thin, with a dark fold at each corner that reads as sad.
export const SURE = { zygomaticusMajor: [0.24, 0.28], zygomaticusMinor: 0.15, levatorAnguli: [0.58, 0.64], orisOuter: 0.16, oculiOrbital: 0.11, frontalisOuter: 0.12, levatorPalpebrae: 0.4 }
const near = (v, to, dt, tau) => v + (to - v) * (1 - Math.exp(-dt / tau)), two = (v) => (Array.isArray(v) ? v : [v ?? 0, v ?? 0])
/** rest: the resting face of the person { muscle: pull or [left, right] }. */
export function dancingFace(rest = {}, random = Math.random) {
  let glad = 0, heed = 0, size = 0.85, wanted = 0.85, side = 0, other = 0, wait = 0, fresh = 0, phrase = null, look = null, away = 10
  return {
    /** sure: 0 to 1, how sure she is of the beat; loud: level of the music; heard: there is sound; style: anything that changes with a new phrase. */
    step(dt, { sure, loud, heard, style }) {
      glad = near(glad, sure * (0.55 + 0.45 * Math.min(1, loud)), dt, 1.2); heed = near(heed, heard ? 1 - sure : 0, dt, 0.6)
      // A face is never the same for long: each 2 to 5 s another size of the smile, and a little more of it on one side.
      if ((wait -= dt) <= 0) { wait = 2 + 3 * random(); wanted = wanted > 0.9 ? 0.68 + 0.16 * random() : 0.96 + 0.16 * random(); other = random() - 0.5 }
      size = near(size, wanted, dt, 0.6); side = near(side, other, dt, 0.8)
      // A new phrase of the music: lids and brows go up a little for about a second.
      if (style !== phrase) { if (phrase !== null) fresh = 1; phrase = style } else fresh *= Math.exp(-dt / 0.8)
      // About three times a minute she looks round, 14 to 26 degrees to one side, for about a second.
      if (look) { if ((look.left -= dt) <= 0) look = null } else if (glad > 0.3 && (away -= dt) <= 0) { away = 12 + 14 * random(); look = { left: 0.8 + 0.8 * random(), at: [(random() < 0.5 ? -1 : 1) * (0.25 + 0.2 * random()), 0.12 * random()] } }
    },
    get resting() {
      const sum = {}, k = Math.min(1, glad * 1.15), more = { levatorPalpebrae: 0.08 * fresh * k, frontalisOuter: 0.12 * fresh * k + 0.12 * heed, frontalisInner: 0.05 * fresh * k + 0.16 * heed }
      for (const id of new Set([...Object.keys(rest), ...Object.keys(SURE), ...Object.keys(more)])) {
        const a = two(rest[id]), b = two(SURE[id]), smile = id === 'zygomaticusMajor' || id === 'levatorAnguli', s = id === 'levatorPalpebrae' || id === 'frontalisOuter' ? 1 : size
        sum[id] = [0, 1].map((n) => a[n] + (b[n] * s * (smile ? 1 + (n ? 0.4 : -0.4) * side : 1) - a[n]) * k + (more[id] ?? 0))
      }
      return sum
    },
    get mood() { return { busy: 0.55 * heed + 0.1 * glad } },
    /** Where the eyes go: [yaw to the right, down] in rad, or null: to the viewer. */
    get look() { return look?.at ?? null },
    get glad() { return glad }, get heed() { return heed },
  }
}
