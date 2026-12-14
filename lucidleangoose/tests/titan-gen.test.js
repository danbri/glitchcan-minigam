// The engine's Drift generator (src/engine/titan-gen.js) against the reference
// drift-city/src/world.js, evaluated in a VM with its design table and the
// Titan features of drift-city/src/titan.js, as the Drift page loads them.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import { createDriftGen, TITAN_FEATURES } from '../src/engine/titan-gen.js'

const ref = new URL('../../drift-city/src/', import.meta.url)
const read = (f) => readFileSync(new URL(f, ref), 'utf8')

function reference() {
  const titan = read('titan.js')
  // The FEATURES table and its GEO.feats line, as titan.js runs them after world.js.
  const a = titan.indexOf('const FEATURES = [')
  const b = titan.indexOf('\n', titan.indexOf('GEO.feats = FEATURES.map'))
  const code =
    read('gen/design.js') +
    '\n' +
    read('world.js') +
    '\nconst DEG = Math.PI / 180;\nfunction llDir(lat, lonW) { const f = lat * DEG, l = -lonW * DEG; return [Math.cos(f) * Math.cos(l), Math.sin(f), Math.cos(f) * Math.sin(l)]; }\n' +
    titan.slice(a, b) +
    '\nthis.api = { terrainAt, cellAt, computeBase, zoneAt, heightAt, farInfo, citySdf, SIGN, GEO, FEATURES };'
  const ctx = {}
  vm.runInNewContext(code, ctx)
  return ctx.api
}

test('the Titan features match drift-city/src/titan.js', () => {
  const R = reference()
  assert.deepEqual(
    TITAN_FEATURES.map((f) => [f.name, f.lat, f.lon, f.r, f.type]),
    JSON.parse(JSON.stringify(R.FEATURES.map((f) => [f.name, f.lat, f.lon, f.r, f.type]))),
  )
  const G = createDriftGen()
  assert.deepEqual(G.GEO.feats, JSON.parse(JSON.stringify(R.GEO.feats)))
  assert.deepEqual({ ...G.SIGN }, { ...R.SIGN })
})

test('terrain, districts and every lot of the city match the reference generator', () => {
  const R = reference()
  const G = createDriftGen()
  // Landscape: a 49 x 49 grid over 24 km, and the city edge.
  for (let j = -24; j <= 24; j++)
    for (let i = -24; i <= 24; i++) {
      const x = i * 500 + 13,
        z = j * 500 - 7
      assert.deepEqual(G.terrainAt(x, z), [...R.terrainAt(x, z)], 'terrainAt ' + x + ',' + z)
    }
  // Every lot within 1.3 km of the centre (the core, the neon strip, Chinatown, the crystal gardens),
  // plus a strip along the harbour arm.
  let n = 0
  const cells = []
  for (let cz = -50; cz <= 50; cz++) for (let cx = -50; cx <= 50; cx++) cells.push([cx, cz])
  for (let k = 0; k < 140; k++) cells.push([60 + k, -60 - k], [-200 + 3 * k, 150 - 2 * k])
  for (const [cx, cz] of cells) {
    const a = G.cellAt(cx, cz),
      b = R.cellAt(cx, cz)
    assert.deepEqual({ ...a }, { ...b }, 'cell ' + cx + ',' + cz)
    assert.equal(G.zoneAt(cx, cz), R.zoneAt(cx, cz))
    const far = R.farInfo(cx, cz)
    assert.deepEqual(G.farInfo(cx, cz), far ? [...far] : null)
    n++
  }
  assert.ok(n > 10000)
  for (const [x, z] of [[-221, 48.4], [-523.6, -117], [13, -230.4], [728, -175], [1157, -3228], [-4283, -5724]])
    assert.equal(G.heightAt(x, z), R.heightAt(x, z))
})
