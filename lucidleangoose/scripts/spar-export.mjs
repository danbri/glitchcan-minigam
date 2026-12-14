import { writeFileSync } from 'node:fs'
import { sparDocument } from '../src/worlds/spar-body.js'
import { sceneToSexpr } from '../src/engine/lucid-sexpr.js'

for (const i of [0, 1]) {
  const doc = sparDocument(i)
  writeFileSync(
    new URL('../public/wildlife/' + doc.sparringActor + '-fox.sexpr', import.meta.url),
    sceneToSexpr(doc),
  )
}
