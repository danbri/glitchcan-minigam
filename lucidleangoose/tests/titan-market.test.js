// Drift's night market on the engine (src/worlds/titan-market.js; docs/compositor-20261215.md, section 15).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { BLOCK_LOTS, planBlock } from '../src/worlds/titan-city-plan.js'
import { MARKET_LAMPS, marketPieces } from '../src/worlds/titan-market.js'
import PLACES from '../src/worlds/titan-places.json' with { type: 'json' }

const gen = createDriftGen()
const S0 = BLOCK_LOTS * gen.C
const at = (x, z) => planBlock(gen, Math.floor(x / S0), Math.floor(z / S0), { tubes: false })

test("market_1 stands on its lot's centre, as Drift's marketSDF, 16.6 m in front of Drift's address", () => {
  const pl = PLACES.find((p) => p.id === 'market_1')
  const plan = at(pl.x, pl.z + 16)
  const m = plan.markets.find((m) => Math.hypot(m.x - pl.x, m.z - pl.z) < 30)
  assert.ok(m, 'a market near market_1')
  assert.equal(m.x, (Math.floor(m.x / gen.C) + 0.5) * gen.C)
  assert.equal(m.z, (Math.floor(m.z / gen.C) + 0.5) * gen.C)
  // Drift's tales.js facing(): the eye C/2 + 3.6 m from the lot's centre, facing it
  assert.ok(Math.abs(Math.hypot(m.x - pl.x, m.z - pl.z) - (gen.C / 2 + 3.6)) < 1e-6)
})

test('the lamp grid of the mesh pass is where the stall lamps are drawn', () => {
  const plan = at(-221, 65)
  const m = plan.markets[0]
  const pieces = marketPieces({ ...plan, markets: [m], stalls: plan.stalls.slice(m.first, m.first + m.count) }, 0, 0)
  const L = MARKET_LAMPS
  const grid = []
  for (let c = -L.half; c <= L.half; c++) for (const z of [-L.rowZ, L.rowZ]) for (const s of [-1, 1]) grid.push([m.x + c * L.pitch + s * L.side, L.y, m.z + z])
  // every two-lamp stall's lamps are grid lamps (the tea stall has one lamp at its middle)
  const lamps = pieces.lamps.filter((l) => l.sx < 0.3)
  assert.ok(lamps.length >= 8)
  for (const l of lamps) assert.ok(grid.some((g) => Math.hypot(g[0] - l.x, g[1] - l.y, g[2] - l.z) < 1e-6), JSON.stringify([l.x, l.y, l.z]))
  // the awnings are their own pieces (cloth lit from behind)
  assert.equal(pieces.awnings.length % 12, 0)
  assert.ok(pieces.awnings.length >= 12)
})

test('The fruit stall view faces the stocked crates at market_1 and the rotated stand carries the same stacks', () => {
  const stall = at(-221, 65).stalls.find(s => s.kind === 'crates')
  assert.deepEqual([stall.x, stall.z, stall.ry], [-217.9, 61.4, 0])
  const stock = (ry) => marketPieces({ stalls: [{...stall,ry}] },stall.x,stall.z).produce
  const items = stock(0), opposite = stock(Math.PI)
  assert.equal(items.length, 3 * (12 + 6))
  items.forEach(({x,y,z,sx,sy,sz}, i) => {
    assert.ok(Math.abs(x + opposite[i].x) < 1e-6)
    assert.ok(Math.abs(z + opposite[i].z) < 1e-6)
    assert.ok(Math.abs(x) + sx / 2 < 1.25 && Math.abs(z) + sz / 2 < .55)
    assert.ok(y - sy / 2 >= 1.24 && y + sy / 2 < 1.6)
  })
})
