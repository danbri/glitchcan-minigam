import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import {
  castLines,
  castScript,
  compileCellar,
  compileEpisode,
  episodes,
  faces,
  packCastPly,
} from '../scripts/titan-media.mjs'
import { Story } from '../public/titan/ink/ink.js'
import { castFields, decodeCast } from '../public/magpie/splatweb/lib/lam-packed.js'
import { parseGlb } from '../public/magpie/splatweb/lib/gltf-splats.js'

const base = new URL('../public/', import.meta.url)
const read = (path) => readFileSync(new URL(path, base))
const text = (path) => read(path).toString('utf8')
const asArrayBuffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
const getEpisode = (name) => new Story(text('titan/story/' + name + '.json'))

function advance(story) {
  const tags = []
  while (story.canContinue) {
    story.Continue()
    tags.push(...story.currentTags)
  }
  return tags
}

test('Titan story data stays in sync with its static Ink blocks and both episodes are reachable', () => {
  for (const name of episodes) {
    assert.equal(
      compileEpisode(name),
      text('titan/story/' + name + '.json'),
      'Run node scripts/titan-media.mjs',
    )
  }
  for (const [index, name] of episodes.slice(1).entries()) {
    const menu = getEpisode('episodes')
    advance(menu)
    menu.ChooseChoiceIndex(index)
    assert.ok(advance(menu).includes('FINK: ' + name + '.fink.js'))
    const story = getEpisode(name)
    const tags = advance(story)
    assert.ok(tags.includes('WORLD: drift'))
    assert.ok(tags.includes(name === 'peraspera' ? 'place: street_1' : 'place: market_3'))
    assert.ok(story.currentChoices.length >= 4)
    const saved = story.state.toJson()
    const restored = getEpisode(name)
    restored.state.LoadJson(saved)
    assert.deepEqual(
      restored.currentChoices.map((c) => c.text),
      story.currentChoices.map((c) => c.text),
    )
    restored.ChooseChoiceIndex(1)
    const next = advance(restored)
    if (name === 'peraspera') {
      assert.ok(next.includes('place: cold_tap'))
      assert.ok(next.includes('speech: ../audio/cast/mags-1.mp3'))
    }
  }
})

test('Titan serves all recorded speech, tour and venue audio locally', () => {
  const lines = new Set()
  for (const name of episodes) {
    const source = text('titan/story/' + name + '.fink.js')
    for (const [, file] of source.replace(/^\s*\/\/.*$/gm, '').matchAll(/# speech:\s*(\S+?\.mp3)/g)) {
      const url = new URL(file, new URL('titan/story/', base))
      assert.ok(url.href.startsWith(new URL('titan/audio/', base).href))
      lines.add(url.href)
    }
  }
  for (let n = 0; n < 20; n++)
    lines.add(new URL('titan/audio/computer/' + String(n).padStart(2, '0') + '.mp3', base).href)
  for (const name of ['bar-a', 'bar-b', 'club', 'applause']) {
    lines.add(new URL('titan/audio/crowd/' + name + '.mp3', base).href)
  }
  for (const path of lines) assert.ok(readFileSync(new URL(path)).byteLength > 1024, path)
  for (const dir of ['cast', 'org', 'crowd', 'computer']) {
    const folder = new URL('titan/audio/' + dir + '/', base)
    for (const file of readdirSync(folder).filter((f) => f.endsWith('.mp3'))) {
      assert.ok(lines.has(new URL(file, folder).href), 'Unused clip ' + file)
    }
  }
  assert.equal(lines.size, 69)
})

test('Packed LAM heads align row-for-row with the shared skin and preserve finite channel values', () => {
  const art = 'magpie/splatweb/third_party/'
  const { json } = parseGlb(asArrayBuffer(read(art + 'lam-sample/skin.glb')))
  const prim = json.meshes[0].primitives[0]
  const count = json.accessors[prim.attributes.POSITION].count
  assert.equal(count, 20018)
  assert.ok(json.meshes[0].extras.targetNames.includes('jawOpen'))
  for (const face of faces) {
    const ab = asArrayBuffer(read(art + 'lam-synth-faces-tpdne/tpdne-' + face + '/offset.bin'))
    const decoded = decodeCast(ab)
    assert.equal(decoded.count, count)
    assert.ok(decoded.out.every(Number.isFinite))
    assert.equal(decoded.out.length, count * 14)
    assert.throws(() => decodeCast(ab.slice(0, 256)), /vertex count/)
  }
})

test('LAM1 packing handles constant channels, offset signs and reordered PLY properties', () => {
  const fields = ['nx', ...castFields.slice().reverse()]
  const header = Buffer.from(
    [
      'ply',
      'format binary_little_endian 1.0',
      'element vertex 3',
      ...fields.map((field) => 'property float ' + field),
      'end_header',
      '',
    ].join('\n'),
  )
  const values = Buffer.alloc(3 * fields.length * 4)
  const get = (i, k) => (k === 2 ? 3 : (i - 1) * (k + 1) + (i === 1 ? 0.33 : 0))
  for (let i = 0; i < 3; i++)
    fields.forEach((field, n) => {
      values.writeFloatLE(get(i, castFields.indexOf(field)), 4 * (i * fields.length + n))
    })
  const packed = packCastPly(Buffer.concat([header, values]))
  const { count, out } = decodeCast(asArrayBuffer(packed))
  assert.equal(count, 3)
  for (let i = 0; i < 3; i++)
    castFields.forEach((_, k) => {
      assert.ok(Math.abs(get(i, k) - out[i * castFields.length + k]) <= 0.00022)
    })
})

test('Companion pages use the same cast and take the reader through the Lantern Cellar', () => {
  assert.equal(text('titan/feed/cast.js'), castScript(), 'Run node scripts/titan-media.mjs')
  assert.equal(text('titan/feed/lines.json'), JSON.stringify(castLines()))
  assert.equal(Object.keys(castLines()).length, 45)
  assert.equal(text('titan/novel/cellar.json'), compileCellar())
  const story = new Story(compileCellar())
  assert.ok(advance(story).includes('panel: page'))
  story.ChooseChoiceIndex(0)
  assert.ok(advance(story).includes('panel: door'))
  story.ChooseChoiceIndex(0)
  assert.ok(advance(story).includes('panel: stage'))
  story.ChooseChoiceIndex(2)
  assert.ok(advance(story).includes('panel: street'))
  for (const path of ['novel/cellar.html', 'bible/index.html', 'feed/index.html']) {
    assert.match(text('titan/' + path), /href="\.\.\/\.\.\/#expedition"/)
    assert.doesNotMatch(text('titan/' + path), /(?:src|href)="https?:/)
  }
})
