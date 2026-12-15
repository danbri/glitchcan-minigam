import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compileMaterials, MaterialError } from '../src/engine/material-ir.js'
import {
  library,
  materialSource,
  materialVersion,
  finishId,
  finishNames,
  useMaterials,
  resetMaterials,
  withMaterials,
} from '../src/engine/materials.js'
import { sceneToSexpr, sexprToScene, sexprToMaterialLibrary } from '../src/engine/lucid-sexpr.js'
import { createModelAPI } from '../src/engine/live-model.js'
import { compileField } from '../src/engine/field-program.js'
import parkie from '../public/characters/parkie.json' with { type: 'json' }

test('the material library compiles to WGSL and GLSL with the same functions', () => {
  const wgsl = compileMaterials(library, 'wgsl'),
    glsl = compileMaterials(library, 'glsl')
  for (const name of ['m_surfaceColor', 'm_shadeCharacter', 'm_shadeHard', 'm_surface_hair', 'm_surface_rust']) {
    assert.match(wgsl, new RegExp('fn ' + name + '\\('))
    assert.match(glsl, new RegExp(' ' + name + '\\('))
  }
  assert.doesNotMatch(glsl, /\bfn |vec3f|let /)
  assert.doesNotMatch(wgsl, /\bfloat |vec3\(/)
})

test('finish names and ids come from the library', () => {
  assert.deepEqual(finishNames('character').slice(0, 10), [
    'plain', 'scale', 'horn', 'belly', 'wing', 'flesh', 'gem', 'fur', 'toasted', 'hair',
  ])
  // the people's finishes follow the hard surfaces' (Drift's walkers: docs/drift-crowd-port-20261215.md, section 7)
  assert.deepEqual(finishNames('hard'), ['paint', 'glass', 'chrome', 'rubber', 'lamp', 'rust', 'suit', 'suitLeg', 'boot', 'visor', 'shell', 'mask', 'band', 'cape', 'fitting', 'cloth'])
  assert.equal(finishId('rust'), 21)
  assert.equal(finishId('cloth'), 31)
  assert.equal(finishId('nothing'), -1)
})

test('a material fault names the material and leaves the library unchanged', () => {
  const v = materialVersion()
  const bad = sexprToMaterialLibrary('(library (materials (bad :model hard :surface (do (set s.albedo (nope 1))))))')
  assert.throws(() => useMaterials(bad.materials), MaterialError)
  assert.equal(materialVersion(), v)
  assert.equal(finishId('bad'), -1)
})

test('a new material takes the next free id and both shaders change', () => {
  try {
    const lib = sexprToMaterialLibrary(
      '(library (materials (moss :model hard :surface (do (set s.albedo (mix s.albedo (vec3 0.1 0.4 0.1) 0.5))))))',
    )
    const v = materialVersion()
    assert.deepEqual(useMaterials(lib.materials), ['moss'])
    assert.equal(finishId('moss'), 32)
    assert.ok(materialVersion() > v)
    assert.match(materialSource('wgsl'), /fn m_surface_moss\(/)
    assert.match(materialSource('glsl'), /m_surface_moss\(/)
    // the same definition again changes nothing
    const v2 = materialVersion()
    assert.deepEqual(useMaterials({ moss: { ...lib.materials.moss, id: 32 } }), [])
    assert.equal(materialVersion(), v2)
  } finally {
    resetMaterials()
  }
})

test('a model s-expression carries the materials it uses, and round-trips', () => {
  const doc = withMaterials(parkie)
  assert.ok(doc.materials.rust, 'Parkie uses rust')
  const text = sceneToSexpr(doc)
  assert.match(text, /\(materials/)
  assert.match(text, /\(rust\s+:id 21\s+:model hard/)
  const back = sexprToScene(text)
  assert.deepEqual(back.materials, doc.materials)
  // an unchanged library entry changes nothing when compiled
  const v = materialVersion()
  compileField(back)
  assert.equal(materialVersion(), v)
})

test('an agent edits a material through the live model source', async () => {
  let doc = parkie
  const api = createModelAPI({
    read: () => ({ key: 'parkie', version: doc, id: 'parkie', name: doc.title, document: () => doc }),
    apply: (next) => {
      compileField(next)
      doc = next
    },
  })
  try {
    const { source, revision } = await api.request('GET', '/source', { limit: 2 ** 21 })
    assert.match(source, /\(rust\s+:id 21/)
    const edited = source.replace(/\(vec3\s+0?\.46\s+0?\.16\s+0?\.045\)/, '(vec3 0.71 0.16 0.045)')
    assert.notEqual(edited, source, 'the rust colour is in the source')
    const v = materialVersion()
    await api.request('PUT', '/source', { source: edited, revision })
    assert.ok(materialVersion() > v)
    assert.match(materialSource('wgsl'), /0\.71/)
    assert.match(materialSource('glsl'), /0\.71/)
  } finally {
    resetMaterials()
  }
})

test('a hard surface carries its lamps as HDR light: emission after the roll-off, in both languages', () => {
  for (const lang of ['wgsl', 'glsl']) {
    const src = compileMaterials(library, lang)
    const body = (name) => {
      const i = src.indexOf(name + '(')
      return src.slice(i, src.indexOf('\n}', i))
    }
    // the lamps' radiance (L.lamp) is not added before tone (which clamps at 1) ...
    assert.doesNotMatch(body('m_shadeHard'), /\.lamp/)
    // ... but over the toned surface, in linear light, with no clamp
    assert.match(body('m_surfaceColor'), /m_emitOver\(m_tone\(m_shadeHard\(/)
    assert.match(body('m_emitOver'), /m_srgbEncode\(\(m_srgbDecode\(display\)\+light\)\)/)
    assert.doesNotMatch(body('m_srgbEncode'), /clamp|min\(/)
  }
})
