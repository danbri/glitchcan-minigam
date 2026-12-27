// The body of Ana when the address asks for no other one: a design of the panel (body-design.js) with its solved numbers. scripts/start-body.mjs writes the file.
import { readDesign } from '../characters/body-design.js'
import { skinShapes } from '../characters/skin-shapes.js'
import start from './start-body.json' with { type: 'json' }

export const START = Object.freeze(readDesign(start.design))
let made = null
export const startShapes = () => (made ??= skinShapes(structuredClone(start.numbers)))
