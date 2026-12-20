import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { Texture } from 'three'
import { buildPictureHouse, pictureHouseContent, screen } from '../src/worlds/picture-house.js'
import { PLACED, placedLink } from '../src/engine/placed-scenes.js'
import { films, lab, studies, thumbnail } from '../scripts/picture-house/programme.mjs'

const pier = new URL('../docs/studies/picture-house/', import.meta.url)
const venue = readFileSync(new URL('index.html', pier), 'utf8')

test('the Heath, programme and fallback label the complete film archive', () => {
  const archive = 'lucid-goose-films.zip'
  const links = [...venue.matchAll(/<a [^>]*href="lucid-goose-films\.zip"[^>]*>(.*?)<\/a>/g)]
  assert.equal(links.length, 3)
  for (const [, label] of links) assert.ok(label.includes(films.length + ' films'), label)
  const size = statSync(new URL(archive, pier)).size
  const sizeLabel = 'ZIP · ' + (size / 1e6).toFixed(1) + ' MB'
  assert.ok(venue.includes(sizeLabel))
  const guide = readFileSync(new URL('../05-figures/README.md', pier), 'utf8')
  const downloads = [...guide.matchAll(/\[([^\]]+)\]\([^)]*\/lucid-goose-films\.zip\)/g)]
  assert.ok(downloads.length)
  for (const [, label] of downloads) {
    assert.ok(label.includes(films.length + ' films') && label.includes(sizeLabel), label)
  }
})

test('the Heath sends visitors back to its own Earth -1 exterior without re-entering', () => {
  const link = placedLink(PLACED.find(p => p.id === 'picture-house'))
  assert.ok(venue.includes('app/' + link.replaceAll('&', '&amp;') + '"'))
  assert.ok(link.includes('body=earth-1'))
  assert.ok(!link.includes('panel='))
})

test('each exhibit, fragment and still resolves from the clearing and has a unique key', () => {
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
    'reply', 'shift', 'glass', 'pressure', 'step', 'catch', 'lamp', 'plant', 'turn', 'lift', 'return', 'recovery', 'descent', 'entry', 'strike', 'weight', 'inertia',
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
  for (const { projection, poster } of [{ projection: true }, {}, { poster: new Texture() }]) {
    const root = buildPictureHouse({ projection, poster, reverseSign: !projection })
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

test('the film and sign face the same way on both sides of the mirror', () => {
  const poster = new Texture()
  for (const reverseSign of [true, false]) {
    const [mesh] = buildPictureHouse({ poster, reverseSign }).children
    assert.equal(mesh.material.map, poster)
    const { position, uv } = mesh.geometry.attributes
    assert.equal(uv.count, position.count)
    assert.equal(uv.normalized, true)
    assert.ok(uv.array instanceof Uint8Array)
    let screenVertices = 0
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      if (u === 0 && v === 0) continue
      screenVertices++
      const x = position.getX(i), y = position.getY(i) - screen.y
      assert.ok(Math.abs(Math.abs(x) - screen.width / 2) < 1e-5)
      assert.ok(Math.abs(Math.abs(y) - screen.height / 2) < 1e-5)
      assert.ok(Math.abs(position.getZ(i) - screen.z) < 1e-5)
      assert.equal(u > 0.5, reverseSign ? x < 0 : x > 0)
      assert.equal(v < 0.5, y > 0)
    }
    assert.equal(screenVertices, 4)
  }
  const [inside] = buildPictureHouse({ projection: true, poster }).children
  assert.equal(inside.material.map, null)
  assert.equal(inside.geometry.attributes.uv, undefined)
})

test('righting Earth -1 turns the marquee and poster together without changing geometry', () => {
  let root, step
  const host = { mirror: { on: false } }
  pictureHouseContent({
    add: (_, group) => (root = group),
    animate: fn => { step = fn },
  }, { host })
  const original = root.children[0].geometry
  for (const mirrored of [false, true, false]) {
    host.mirror.on = mirrored
    step()
    assert.equal(root.scale.x, mirrored ? 1 : -1)
    assert.equal(root.children[0].geometry, original)
  }
})
