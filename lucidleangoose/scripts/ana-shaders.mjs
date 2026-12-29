// All shader texts of Ana that can be built without a GPU, by name: for check-ana-wgsl.mjs (it compiles them), shader-cost.mjs and tests/ana-shader-text.test.js.
import { readFileSync } from 'node:fs'
import { LEVELS, LEVELS_LAYERED, STRANDS, UNFILM, composeCode, layered } from '../src/engine/ana/look.js'
import { HAIR_WGSL } from '../docs/studies/faces/hair-gpu.js'
import { layerWGSL } from '../src/engine/characters/layer-gpu.js'
import { DYE } from '../docs/studies/faces/skin.js'
import { encodeWGSL, lightWGSL, shadowWGSL } from '../src/engine/ana/light.js'
import { KINDS, cornersWGSL, fatNetWGSL, fatWGSL, findWGSL, fitWGSL, netWGSL, onceWGSL, skinFinish, suitShadowWGSL, suitWGSL } from '../src/engine/ana/suit-body.js'
import { feetWGSL } from '../src/engine/ana/feet.js'
import { joinWGSL } from '../src/engine/characters/skin-join.js'
import { pack } from '../src/engine/ana/analytic-head-data.js'
import { headWGSL, sortWGSL } from '../src/engine/ana/analytic-head-wgsl.js'
import { thingsShadowWGSL, thingsWGSL } from '../src/engine/ana/things.js'
import { faceMuscleShadowWGSL, faceMuscleWGSL } from '../src/engine/ana/face-muscles.js'
import { voiceShadowWGSL, voiceWGSL } from '../src/engine/ana/voice-muscles.js'
import { floorCode } from '../src/worlds/place-studio.js'
import { ringWGSL } from '../src/engine/ana/ring.js'
import { bodyWGSL, castLayersWGSL, castWGSL, faceWGSL } from '../src/engine/ana/skin.js'
import { weaveWGSL } from '../src/engine/ana/outfit-wgsl.js'
import { copyWGSL, pictureWGSL } from '../src/engine/ana/outfit-picture.js'
import { shellWGSL } from '../src/engine/characters/skin-shell.js'
import { mendWGSL } from '../src/engine/characters/cell-mend.js'
export const codes = { light: lightWGSL, ring: ringWGSL(lightWGSL), cast: castWGSL(shadowWGSL), body: bodyWGSL(lightWGSL, DYE.Ana, [0.5, 0.3, 0.2]), face: faceWGSL(lightWGSL, { tone: [0.5, 0.3, 0.2], lash: [0, 0, 0, 1], brow: 0.8, eyes: [0, 0, 0, 0], own: [0.1, 0.1, 0.1], part: [-0.04384, 0.02, 0.01] }), 'body, living skin': bodyWGSL(lightWGSL, DYE.Ana, [0.5, 0.3, 0.2], undefined, true), things: thingsWGSL(lightWGSL), thingsShadow: thingsShadowWGSL(shadowWGSL) }
const shape = { tone: [0.5, 0.3, 0.2], lash: [0, 0, 0, 1], brow: 0.8, eyes: [0, 0, 0, 0], own: [0.1, 0.1, 0.1], part: [-0.04384, 0.02, 0.01] }, head = pack(JSON.parse(readFileSync(new URL('../public/characters/ana-head.json', import.meta.url))))
Object.assign(codes, { 'hair of Ana': HAIR_WGSL(0, '', '', 'thin'), 'hair of Ana, tone': HAIR_WGSL(0, '', STRANDS, 'thin'), 'hair of Ana, layers': HAIR_WGSL(0, layered(1) + UNFILM, '', 'thin') })
Object.assign(codes, { compose: composeCode(encodeWGSL), 'stored forms, corners': cornersWGSL, 'analytic head': headWGSL(faceWGSL(lightWGSL, shape), [0, 0, 0], head), 'analytic head, cells': sortWGSL(head), 'analytic head, layers': headWGSL(faceWGSL(lightWGSL, shape, layered(3)), [0, 0, 0], head, true), 'cast, layers': castLayersWGSL(shadowWGSL), 'face, layers': faceWGSL(lightWGSL, shape, layered(2)), 'body, layers': bodyWGSL(lightWGSL, DYE.Ana, [0.5, 0.3, 0.2], layered(2)), 'inside, layers': lightWGSL + layered(2) + layerWGSL, hair: HAIR_WGSL(), 'hair, tone': HAIR_WGSL(0, '', STRANDS), 'hair, layers': HAIR_WGSL(0, layered(1) + UNFILM), 'things, layers': thingsWGSL(lightWGSL, layered(2)), 'ring, layers': ringWGSL(lightWGSL, LEVELS_LAYERED) })
Object.assign(codes, { 'skin of the feet': feetWGSL(lightWGSL, 2, 'skin', skinFinish(shape.tone)), 'skin of the live feet': feetWGSL(lightWGSL, 2, 'skin', skinFinish(shape.tone), true), 'fat of the feet': feetWGSL(lightWGSL, 2, 'fat'), fat: fatWGSL(lightWGSL), 'join of muscles and skin': joinWGSL(100, 100), ...Object.fromEntries(KINDS.flatMap((k) => [[k, suitWGSL(lightWGSL, 2, k, shape.tone)], [k + ', shadow', suitShadowWGSL(shadowWGSL, k)]])) })
Object.assign(codes, { 'skin of the body, find': findWGSL(lightWGSL, 2, 'skin', shape.tone), 'skin of the body, once': onceWGSL(lightWGSL, 2, 'skin', shape.tone) })
Object.assign(codes, { 'muscles of the face': faceMuscleWGSL(lightWGSL, layered(2)), 'muscles of the face, shadow': faceMuscleShadowWGSL(shadowWGSL) })
Object.assign(codes, { 'muscles of the voice': voiceWGSL(lightWGSL, layered(2)), 'muscles of the voice, shadow': voiceShadowWGSL(shadowWGSL) })
Object.assign(codes, { 'cells that turn over': mendWGSL(100, 100) })
Object.assign(codes, { 'other clothes': codes['body, living skin'] + weaveWGSL, 'other clothes, layers': codes['body, layers'] + weaveWGSL })
Object.assign(codes, { 'pattern pieces': pictureWGSL(0.9), 'pattern pieces, smaller': copyWGSL })
Object.assign(codes, { studio: floorCode(lightWGSL, LEVELS), 'studio, layers': floorCode(lightWGSL, LEVELS_LAYERED) })
Object.assign(codes, { 'fat, from far': fatNetWGSL(lightWGSL), 'underwear, find': findWGSL(lightWGSL, 2, 'underwear'), 'underwear, once': onceWGSL(lightWGSL, 2, 'underwear'), 'underwear, fit': fitWGSL(null, 'underwear'), 'underwear, find from far': netWGSL(lightWGSL, 2, 'underwear') })
Object.assign(codes, { 'skin of the body, fit': fitWGSL(shape.tone), 'skin of the body, find from far': netWGSL(lightWGSL, 2, 'skin', shape.tone) })
for (const f of ['smoothFragment', 'faceFragment']) Object.assign(codes, { ['stored head, ' + f]: shellWGSL(faceWGSL(lightWGSL, shape), f, false), ['stored head, layers, ' + f]: shellWGSL(faceWGSL(lightWGSL, shape, layered(3)), f, true) })
