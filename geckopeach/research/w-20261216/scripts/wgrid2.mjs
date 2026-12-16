const R = '/home/user/glitchcan-minigam/.claude/worktrees/agent-a0c5de9e54e8012ba/geckopeach'
const { formantsCPU } = await import(R + '/src/transfer.js')
const { sectionsFor } = await import(R + '/src/tract-core.js')
const { shapeDiameters, diametersToAreas, NEUTRAL } = await import(R + '/src/articulators.js')
const { vowelTargets } = await import(R + '/src/planner.js')
const { VOICES, vowelsFor } = await import(R + '/src/voices.js')
const fs = await import('fs')
const VT = JSON.parse(fs.readFileSync(R + '/data/vowels.json'))
const vn = process.argv[2] || 'man', V = VOICES[vn], table = vowelsFor(VT, V), FS = 48000, n = sectionsFor(V.tractCm, FS)
const geom = V.pharynx ? { pharynx: V.pharynx } : null
const F = (st) => formantsCPU(diametersToAreas(shapeDiameters({ ...NEUTRAL, ...st }, n, undefined, geom)), FS, 3).map(Math.round)
const T = vn === 'woman' ? [400, 1100, 2750] : [340, 850, 2600]
const res = []
for (const la of [0.2, 0.25, 0.3, 0.35, 0.45]) for (const ll of [0.08, 0.1, 0.13, 0.15]) for (const bp of [0.5, 0.53, 0.56, 0.6, 0.63]) for (const bd of [0.35, 0.5, 0.6, 0.7, 0.8]) {
  const f = F({ ...vowelTargets(table, 'UW'), lipAp: la, lipLen: ll, bodyPlace: bp, bodyDeg: bd })
  const e = Math.abs(Math.log(f[0] / T[0])) + 2 * Math.abs(Math.log(f[1] / T[1])) + 2 * Math.abs(Math.log(f[2] / T[2]))
  res.push([e, la, ll, bp, bd, f.join(' ')])
}
res.sort((a, b) => a[0] - b[0]); for (const r of res.slice(0, 15)) console.log(r.map((x) => (typeof x === 'number' ? +x.toFixed(3) : x)).join('  '))
