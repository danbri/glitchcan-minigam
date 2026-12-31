import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { breathWay } from '../src/engine/ana/suit-body.js'
import { REACH } from '../src/engine/ana/breath-reach.js'
import { clothesBreath } from '../src/engine/ana/clothes-breath.js'
import { BELT } from '../src/engine/ana/belt-bone.js'
import { bodyWGSL, castLayersWGSL, castWGSL } from '../src/engine/ana/skin.js'

const SHIRT = 2, TROUSERS = 3, BELTS = 4
/** list: [place in mm, part, [[bone, weight], ...]] -> ways in mm at the amount 1. */
const ways = (list) => {
  const n = list.length, a = { n, pos: new Float32Array(3 * n), wt: new Float32Array(6 * n), bone: new Uint8Array(6 * n), part: new Uint8Array(n) }
  list.forEach(([p, part, w], i) => { a.pos.set(p.map((v) => v / 1000), 3 * i); a.part[i] = part; w.forEach(([b, s], k) => { a.bone[6 * i + k] = b; a.wt[6 * i + k] = s }) })
  const out = clothesBreath(a); return list.map((_, i) => [0, 1, 2].map((k) => (out[4 * i + k] * REACH) / 127))
}
test('the clothes on the trunk go as the skin goes, also the belt', () => {
  const navel = [130, 1060, 0], side = [0, 1200, 150], list = [[navel, SHIRT, [[0, 0.5], [1, 0.5]]], [navel, BELTS, [[BELT, 1]]], [side, SHIRT, [[1, 1]]], [navel, SHIRT, [[0, 0.5], [10, 0.5]]]]
  const got = ways(list), want = [breathWay(navel), breathWay(navel), breathWay(side), breathWay(navel, 0.5)]
  got.forEach((w, i) => w.forEach((v, k) => assert.ok(Math.abs(v - want[i][k]) <= REACH / 254 + 1e-6, i + ': ' + v + ' for ' + want[i][k]))); assert.ok(got[0][0] > 5, 'the front of the belly goes forward')
})
test('sleeve, trouser leg, collar, hands, shoes and the skin of this mesh stay', () => {
  for (const w of ways([[[0, 1200, 230], SHIRT, [[2, 1]]], [[0, 600, 90], TROUSERS, [[10, 1]]], [[60, 1450, 40], SHIRT, [[1, 0.7], [16, 0.3]]], [[60, 1300, 0], 1, [[1, 1]]], [[60, 30, 90], 5, [[12, 1]]]])) assert.deepEqual(w.map(Math.abs), [0, 0, 0])
})
test('no way of the body is longer than a byte can hold', async () => {
  const { points } = (await readHeadSdf(readFileSync(new URL('../public/characters/ana-skin.bin', import.meta.url)))).a
  let most = 0; for (let i = 0; i < points.length; i += 12) most = Math.max(most, ...breathWay([points[i], points[i + 1], points[i + 2]], points[i + 3]).map(Math.abs)); assert.ok(most > 5 && most < REACH, most + ' mm')
})
test('skin follows the tissue like both shadows, only cloth takes the extra breath and hem offsets', () => {
  const stage = (code, name) => { const at = code.indexOf('@vertex fn ' + name + '('); assert.ok(at >= 0, name); const end = code.indexOf('@', code.indexOf('{', at)); return code.slice(at, end < 0 ? undefined : end) }
  const picture = bodyWGSL('', null, [0.5, 0.3, 0.2])
  for (const code of [picture, castWGSL(''), castLayersWGSL('')]) { assert.equal(code.match(/fn breathed\(/g).length, 1); assert.match(code, /fn hung\(p:vec3f,way:vec4f\)->vec3f\{[^}]*breathed\(p,way\)/) }
  assert.match(stage(picture, 'clothVertex'), /@location\(8\) way:vec4f[^]*hung\(i\.p,way\)/)
  for (const code of [castWGSL(''), castLayersWGSL('')]) assert.match(stage(code, 'castBody'), /@location\(8\) way:vec4f[^]*hung\(p,way\)/)
  const skin = stage(picture, 'bodyVertex')
  assert.doesNotMatch(skin, /@location\(8\)|breathed|hung/)
  assert.match(skin, /bodyAt\(i,i.p,swayed\(sn,sk\),layer\)/)
  for (const code of [castWGSL(''), castLayersWGSL('')]) assert.match(stage(code, 'castBody'), /swayed\(s,k\)/)
})
