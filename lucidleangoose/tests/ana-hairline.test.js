import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// grown() of skin.js leaves out its three noises where the hair mask is .12 or less. This is right only while the whole formula gives 0 there.
test('the hairline is 0 for a mask up to .12, for every noise and every place, so its early end changes nothing', () => {
  const text = readFileSync(new URL('../src/engine/ana/skin.js', import.meta.url), 'utf8'), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  // the numbers below are those of the shader
  for (const part of ['if(i.more.y<=.12){ return 0.; }', 'smoothstep(.5,1.+.12*back,i.more.y+back*(.12*smoothstep(.8,1.,i.more.y)+.38*(f-.5)*(1.-smoothstep(.85,1.,i.more.y))))', 'smoothstep(.55,1.15,i.more.y+.30*(f-.5)+.34*(slow-.5))', '.85*e+.10*smoothstep(.12,.7,i.more.y)*(1.-e)']) assert.ok(text.includes(part), part)
  for (const y of [0, 0.05, 0.12]) for (const back of [0, 0.5, 1]) for (const f of [0, 0.5, 1]) for (const slow of [0, 1]) {
    const g = smooth(0.5, 1 + 0.12 * back, y + back * (0.12 * smooth(0.8, 1, y) + 0.38 * (f - 0.5) * (1 - smooth(0.85, 1, y)))), e = smooth(0.55, 1.15, y + 0.3 * (f - 0.5) + 0.34 * (slow - 0.5))
    assert.equal((0.85 * e + 0.1 * smooth(0.12, 0.7, y) * (1 - e)) * (1 - back) + g * back, 0)
  }
})
