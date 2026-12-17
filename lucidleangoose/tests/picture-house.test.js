import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { buildPictureHouse, screen } from '../src/worlds/picture-house.js'
import { PLACED, placedLink } from '../src/engine/placed-scenes.js'
import { films, lab, studies, thumbnail } from '../scripts/picture-house/programme.mjs'

const pier = new URL('../docs/studies/picture-house/', import.meta.url)
const venue = readFileSync(new URL('index.html', pier), 'utf8')

test('the dock sends visitors back to its own Earth -1 exterior without re-entering', () => {
  const link = placedLink(PLACED.find(p => p.id === 'picture-house'))
  assert.ok(venue.includes('app/' + link.replaceAll('&', '&amp;') + '"'))
  assert.ok(link.includes('body=earth-1'))
  assert.ok(!link.includes('panel='))
})

test('each exhibit, fragment and still resolves from the pier and has a unique key', () => {
  const ids = new Set()
  for (const item of [...films, ...lab, ...studies]) {
    if (typeof item === 'string' || item.external) continue
    assert.ok(item.id && !ids.has(item.id), item.id)
    ids.add(item.id)
    for (const name of [item.url, item.image].filter(Boolean)) {
      let path = new URL(name, pier)
      assert.ok(existsSync(path), name)
      const fragment = path.hash.slice(1)
      if (statSync(path).isDirectory()) path = new URL('index.html', path)
      assert.ok(statSync(path).size > 0, name)
      if (fragment) assert.ok(readFileSync(path,'utf8').includes('id="' + fragment + '"'), name)
    }
  }
  assert.deepEqual(films.map(f => f.id), [
    'reply', 'shift', 'glass', 'pressure', 'step', 'catch', 'lamp', 'plant', 'turn', 'lift', 'return', 'strike', 'weight',
  ])
  for (const film of films) {
    assert.ok(existsSync(new URL('../' + film.page, pier)), film.page)
  }
  assert.equal(new Set(films.map(f => f.name)).size, films.length)
})

test('programme previews together fit under 256 KiB and leave the full plates in the studies', () => {
  let bytes = 0
  for (const item of [...films, ...studies]) {
    if (item.image) bytes += statSync(new URL(thumbnail(item), pier)).size
  }
  assert.ok(bytes > 0 && bytes < 256 * 1024, bytes + ' bytes')
})

test('the house fits its globe reservation and leaves the projector unobstructed', () => {
  for (const projection of [true,false]) {
    const root = buildPictureHouse({ projection, reverseSign: !projection })
    assert.equal(root.children.length, 1)
    const { geometry, userData } = root.children[0]
    assert.ok(userData.pictureHouse)
    const pos = geometry.attributes.position
    assert.ok(pos.count <= 8000)
    const storage = Object.values(geometry.attributes).reduce((n, a) => n + a.array.byteLength, geometry.index.array.byteLength)
    assert.ok(storage <= 320000)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
      assert.ok(Number.isFinite(x + y + z))
      if (projection && Math.abs(x) < screen.width/2 && Math.abs(y-screen.y) < screen.height/2)
        assert.ok(z < screen.z)
    }
  }
})
