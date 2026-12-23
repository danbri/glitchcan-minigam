// Lucid documents whose tree another evaluator draws: the head of Ana (ana/head-doc.js). Such a document has the same text, slots, map and graph as
// every fieldVersion 1 document, but its nodes are fixed and only their numbers change. A dialect is found by the name in doc.meridianWorld.
// spec: { validate(doc) } throws a clear message when the numbers cannot be drawn.
const dialects = new Map()
export const registerDialect = (name, spec) => dialects.set(name, spec)
export const dialectOf = (doc) => dialects.get(doc?.meridianWorld) ?? null
