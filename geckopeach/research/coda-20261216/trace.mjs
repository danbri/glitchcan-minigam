import { readFileSync } from 'node:fs'
const R = '/home/user/glitchcan-minigam/.claude/worktrees/agent-ac8f814e0409a55bc/geckopeach'
const g2p = await import(R + '/src/g2p.js'); const { plan } = await import(R + '/src/planner.js')
const { renderScore } = await import(R + '/src/engine.js'); const { VOICES, vowelsFor } = await import(R + '/src/voices.js')
const core = await import(R + '/src/tract-core.js'); const ph = await import(R + '/src/phonemes.js')
g2p.loadLexicon(readFileSync(R + '/data/cmudict.txt', 'utf8'))
const vt = JSON.parse(readFileSync(R + '/data/vowels.json', 'utf8'))
const ov = process.argv[6] ? JSON.parse(process.argv[6]) : {}
for (const [k, v] of Object.entries(ov)) { const [t, key] = k.split('.'); ph[t][key] = v }
const V = VOICES[process.argv[3] || 'man']
const sc = plan(g2p.textToPhrases(process.argv[2]), V, vowelsFor(vt, V))
const [ta, tb] = [+process.argv[4], +process.argv[5]]
const orig = core.VoiceCore.prototype.setControl
let t = 0
core.VoiceCore.prototype.setControl = function (c) {
  orig.call(this, c); t += this.blockLen / this.fs
  if (t >= ta && t <= tb) console.log(t.toFixed(4), 'm', this.minArea.toFixed(4), 'P', this.oralPressure.toFixed(3), 'fric', this.fric.gain.toFixed(4), 'fat', this.fric.at, 'burst', this.burst.toFixed(3), 'ab', c.abduct.toFixed(2), 'exp', (c.expand||0).toFixed(2), 'vel', c.velum.toFixed(3), 'fg', c.fricGain.toFixed(2), 'jaw', c.jaw, 'teeth', c.teeth)
}
renderScore(sc, V, 48000)
console.log(sc.segments.map(s => s.p + ':' + s.t0.toFixed(3)).join(' '))
