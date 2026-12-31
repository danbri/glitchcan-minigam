// When the mouth opens after P T K B D G CH JH, and how hard it was shut, from the picture that the network of this voice makes.
// Data: data/new-voice-stops-<name>.json. How to make them, and why: research/text-side-20261231/README.md
const STEP = 0.01 // s between two rows of the picture
const GRID = 0.0025 // s
const WIDE = 5 // of the grid: over how much time the level may rise
const VOICED = new Set(['B', 'D', 'G', 'JH'])
const clip = (v, low, high) => Math.max(low, Math.min(high, v))
const sum = (list) => list.reduce((a, b) => a + b, 0)

const kindOf = (p, consonants) => {
  if (!p || p === '_') return '_'
  if (/^(M|N|NG)$/.test(p)) return 'N'
  if (/^[LRWY]$/.test(p)) return 'G'
  if (consonants[p]) return consonants[p].kind === 'hiss' || p === 'HH' ? 'F' : 'S'
  return 'V'
}

export class Stops {
  // sounds: as in MouthNetwork. rowOf(i): 40 numbers of the picture at step i.
  constructor(data, sounds, consonants, rowOf) {
    Object.assign(this, { data, sounds, consonants, rowOf, k: 0 })
    this.levels = []
  }
  // The level over 1.5 kHz at a step, dB
  level(i) {
    const { band, mean, spread } = this.data
    return (this.levels[i] ??= 10 * Math.log10(sum(mean.map((m, j) => 10 ** ((this.rowOf(i)[band + j] * spread[j] + m) / 10))) + 1e-7))
  }
  // Where the level rises most between two times (s), by how much (dB), and the level before that.
  rise(from, to) {
    const count = Math.ceil((to - from) / GRID - 1e-9)
    const v = Array.from({ length: count }, (_, n) => {
      const u = Math.max(0, (from + n * GRID) / STEP)
      const i = Math.floor(u)
      return this.level(i) + (u - i) * (this.level(i + 1) - this.level(i))
    })
    const g = v.slice(WIDE).map((x, n) => x - v[n])
    const top = Math.max(...g)
    const k = g.indexOf(top)
    const first = Math.max(0, k - 2)
    const w = g.slice(first, k + 3).map((x) => Math.max(0, x - 0.5 * Math.max(1e-9, top)))
    const middle = sum(w) > 0 ? first + sum(w.map((x, n) => x * n)) / sum(w) : k
    return { rise: top, at: from + (middle + WIDE / 2) * GRID, level: v[k] }
  }
  // The stops that start before a time (s) and are not given yet: [{ from, open, voiced, depth }]
  next(until) {
    const { data, sounds, consonants } = this
    const found = []
    for (; this.k < sounds.length && sounds[this.k].t0 <= until; this.k++) {
      const { p, t0, t1, stress, first } = sounds[this.k]
      const row = data.table[p]
      if (!row) continue
      const [q, next] = [sounds[this.k - 1]?.p, sounds[this.k + 1]?.p]
      const after = kindOf(next, consonants)
      const [usual, a, b] = row[(/^[RWY]$/.test(q) ? 'V' : kindOf(q, consonants)) + after + stress + first] || row[after]
      const length = t1 - t0
      const most = Math.max(0.012, length - 0.002)
      const guess = clip(a + b * length, 0.012, most)
      const { rise, at, level } = this.rise(t0 - 0.01, t1 + 0.02)
      const [seen, sure] = [(at - t0) * 100, clip(rise / 10, 0, 2)]
      const x = [1, guess * 100, length * 10, seen, rise / 10, level / 10, usual / 10, clip(seen, 0, length * 100) * sure, Math.min(guess, length) * 100 * sure]
      const voiced = VOICED.has(p) ? 1 : 0
      const line = (name) => sum(data.lines[name + voiced].map((v, j) => v * x[j]))
      const depth = clip(10 * line('depth'), 0, 40)
      if (depth >= 6) found.push({ from: t0, open: t0 + clip(line('open') / 100, 0.012, most), voiced, depth })
    }
    return found
  }
}
