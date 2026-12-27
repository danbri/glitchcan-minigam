import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { CURVES, FINISH_TIERS, LOOKS, LOOK_RULES, finishSettings, lookFor, timeOfDay } from '../src/engine/looks.js'
import { fromShort, lint, normalise, presetGraph, toShort, plan } from '../src/engine/compositor.js'
import { finishUniforms } from '../src/engine/gpu-finish.js'
import { isHdrFormat, sceneOutputWGSL, sceneTarget } from '../src/engine/scene-output.js'

test('looks are data: every look is complete and every rule names a look', () => {
  for (const [id, L] of Object.entries(LOOKS)) {
    assert.ok(CURVES.includes(L.curve), id)
    assert.ok(L.exposure > 0 && L.gain.length === 3 && L.sat > 0, id)
    assert.ok(L.haze.color.length === 3 && L.haze.share >= 0, id)
    if (L.glow) assert.ok(L.glow.threshold > 0 && L.glow.knee > 1 && L.glow.tint.length === 3, id)
  }
  for (const r of LOOK_RULES) assert.ok(LOOKS[r.look], r.look)
  assert.deepEqual(LOOK_RULES.at(-1).when, {})
})

test('auto looks: Titan amber, London dusk and night, Greenwich morning, Earth -1 glitch', () => {
  assert.equal(lookFor({ world: 'titancity', body: 'titan', time: 'day' }), 'titan-day')
  assert.equal(lookFor({ world: 'titancity', body: 'titan', time: 'night' }), 'titan-night')
  assert.equal(lookFor({ world: 'moglob', body: 'earth', time: 'dusk', lat: 51.505, lon: -0.02 }), 'london-dusk')
  assert.equal(lookFor({ world: 'moglob', body: 'earth', time: 'night' }), 'london-night')
  assert.equal(lookFor({ world: 'moglob', body: 'earth', time: 'morning', lat: 51.4826, lon: -0.0005 }), 'greenwich-morning')
  // morning far from Greenwich is a day
  assert.equal(lookFor({ world: 'moglob', body: 'earth', time: 'morning', lat: 51.505, lon: -0.06 }), 'day')
  assert.equal(lookFor({ world: 'moglob', body: 'earth-1', time: 'dusk' }), 'earth-1-glitch')
  assert.equal(lookFor({ world: 'dragon', body: 'earth', time: 'day' }), 'day')
  assert.equal(lookFor({ world: 'london', body: 'earth', time: 'night' }), 'london-night')
  assert.equal(lookFor({ world: 'gallery', time: 'night' }), 'night')
})

test('time of day: from a named look or the sun, with the morning by the solar hour', () => {
  assert.equal(timeOfDay({ look: 'dusk' }), 'dusk')
  assert.equal(timeOfDay({ look: 'snow' }), 'day')
  assert.equal(timeOfDay({ sunUp: Math.sin((30 * Math.PI) / 180), solarHour: 9 }), 'morning')
  assert.equal(timeOfDay({ sunUp: Math.sin((30 * Math.PI) / 180), solarHour: 14 }), 'day')
  assert.equal(timeOfDay({ sunUp: Math.sin((2 * Math.PI) / 180), solarHour: 16 }), 'dusk')
  assert.equal(timeOfDay({ sunUp: Math.sin((-12 * Math.PI) / 180) }), 'night')
  assert.equal(timeOfDay({}), 'day')
})

test('finish settings follow the tier: no contact shade on phones (the cheap focus stays), none of the screen effects in a headset', () => {
  const node = normalise(presetGraph('default')).nodes.find((n) => n.type === 'finish')
  const desk = finishSettings(node, 'titan-day', 'desktop')
  assert.ok(desk.glow && desk.ao > 0 && desk.focus && desk.vignette > 0)
  const phone = finishSettings(node, 'titan-day', 'phone')
  assert.ok(phone.glow && phone.ao === 0 && phone.focus)
  assert.ok(!finishSettings(node, 'titan-day', 'quest').focus && !finishSettings(node, 'titan-day', 'phone-low').focus)
  const xr = finishSettings(node, 'earth-1-glitch', 'xr')
  assert.equal(xr.glow, null)
  assert.equal(xr.vignette, 0)
  assert.equal(xr.ao, 0)
  // the glitch's hue turn stays (the same in both eyes); its moving band and colour split do not
  assert.ok(xr.glitch.hue !== 0 && xr.glitch.band === 0 && xr.glitch.chroma === 0)
  const low = finishSettings(node, 'london-night', 'phone-low')
  assert.equal(low.glow, null)
  // the bare transform: the neutral curve, nothing else
  const bare = finishSettings(null, 'neutral')
  assert.equal(bare.curve, 0)
  assert.ok(!bare.glow && bare.vignette === 0 && bare.haze === 0 && !bare.split)
  // the uniform block of the output pass: 17 vec4 (the last four: the underwater fog, off unless s.water, and film.js, off without a film node)
  const u = finishUniforms(desk, { width: 390, height: 844 })
  assert.equal(u.length, 68)
  assert.equal(u[55], 0)
  assert.deepEqual([...u.slice(60)], [0, 0, 0, 1, 0, 0, 0, 0])
  const wet = finishUniforms({ ...desk, water: { color: [0.1, 0.2, 0.3], sigma: [1, 2, 3] } }, { width: 390, height: 844 })
  assert.deepEqual([...wet.slice(52, 59)].map((x) => +x.toFixed(3)), [0.1, 0.2, 0.3, 1, 1, 2, 3])
  assert.equal(u[9], 3) // drift curve
  assert.ok(u.every(Number.isFinite))
  // an 8-bit scene target (Quest) has nothing over 1: its glow starts lower
  const q = finishUniforms(finishSettings(node, 'titan-day', 'quest'), { width: 10, height: 10, linearInput: false })
  assert.ok(Math.abs(q[44] - 0.55) < 1e-6 && q[7] === 0)
})

test('the finish node: looks in the deep link, exposure in per cent, no lens node, version 2', () => {
  const g = fromShort('main@person.finish:london-dusk:x150')
  const f = g.nodes.find((n) => n.type === 'finish')
  assert.equal(f.look, 'london-dusk')
  assert.equal(f.exposure, 1.5)
  assert.equal(toShort(g), 'main@person.finish:london-dusk:x150')
  assert.throws(() => fromShort('main@person.lens'), /Unknown step/)
  assert.throws(() => normalise({ nodes: [{ id: 'c', type: 'camera' }, { id: 'f', type: 'finish', grade: 'amber', in: ['c'] }, { id: 'm', type: 'main', in: ['f'] }] }), /no parameter grade/)
  assert.equal(plan(presetGraph('default')).outputs[0].finish.look, 'auto')
  // layers: clouds and street smog are layer settings now (no ?clouds=0, ?smog=0)
  const l = fromShort('L.noclouds.nosmog~main@person')
  assert.equal(l.nodes[0].clouds, false)
  assert.equal(l.nodes[0].smog, false)
  assert.equal(toShort(l), 'L.noclouds.nosmog~main@person')
  // Titan's height haze (no ?haze=0)
  const h = fromShort('L.nohaze~main@person')
  assert.equal(h.nodes[0].haze, false)
  assert.equal(toShort(h), 'L.nohaze~main@person')
})

test('the linter counts the bare transform of a float scene target', () => {
  const warn = (id, tier) => lint(presetGraph(id), { tier }).filter((x) => x.level === 'warning').map((x) => x.message)
  assert.deepEqual(warn('default', 'phone'), [])
  assert.deepEqual(warn('default', 'quest'), [])
  assert.match(warn('paint', 'phone')[0], /3 full-screen passes/)
  assert.deepEqual(warn('pixel', 'phone'), [])
})

test('scene target: float where the tier affords it, 8-bit on the Quest tier', () => {
  const f = new Set(['rg11b10ufloat-renderable'])
  assert.deepEqual([sceneTarget({ tier: 'phone', features: f }).format, sceneTarget({ tier: 'phone' }).format], ['rg11b10ufloat', 'rgba16float'])
  const q = sceneTarget({ tier: 'quest', displayFormat: 'bgra8unorm', features: f })
  assert.equal(q.hdr, false)
  assert.equal(q.format, 'bgra8unorm')
  assert.ok(isHdrFormat('rgba16float') && isHdrFormat('rg11b10ufloat') && !isHdrFormat('bgra8unorm'))
  for (const hdr of [true, false]) for (const fn of ['sceneOut', 'sceneOutLinear', 'sceneLinear', 'sceneDisplay']) assert.match(sceneOutputWGSL(hdr), new RegExp('fn ' + fn + '\\('))
})

test('no look flags left: bloom, grade, dof, smog, clouds are graph settings', () => {
  const src = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')
  assert.doesNotMatch(src('worlds/titan-city.js'), /off\('(bloom|grade|smog|dof)'\)/)
  assert.doesNotMatch(src('engine/gpu-ocean.js'), /clouds=\(0\|off\)/)
  assert.ok(!fs.existsSync(new URL('../src/engine/gpu-night.js', import.meta.url)))
  assert.ok(FINISH_TIERS.quest.ao === 0 && FINISH_TIERS.xr.focus === 0)
})

test('water optics are layer data: dock, river, sea, or auto by place', async () => {
  const { WATERS, waterFor, waterSettings } = await import('../src/engine/looks.js')
  // a dark object fades to 5 % of its contrast at the visibility (sigma = 3 / visibility, mean over the channels)
  for (const [id, w] of Object.entries(WATERS)) {
    const s = waterSettings(id, 'day')
    const mean = s.sigma.reduce((a, b) => a + b, 0) / 3
    assert.ok(Math.abs(Math.exp(-mean * w.visibility) - 0.05) < 0.01, id)
  }
  assert.ok(WATERS.dock.visibility >= 1.5 && WATERS.dock.visibility <= 4, 'a few metres in the dock')
  assert.equal(waterFor({ world: 'moglob', lat: 51.49526, lon: -0.03612 }), 'dock')
  assert.equal(waterFor({ world: 'moglob', lat: 51.5055, lon: -0.0235 }), 'river')
  assert.equal(waterFor({ world: 'whale' }), 'sea')
  assert.ok(waterSettings('dock', 'night').color[1] < 0.1 * waterSettings('dock', 'day').color[1], 'dark at night')
  const g = fromShort('L.water:river~main@person')
  assert.equal(g.nodes[0].water, 'river')
  assert.equal(toShort(g), 'L.water:river~main@person')
  assert.throws(() => fromShort('L.water:lake~main@person'), /Unknown layers setting/)
})
