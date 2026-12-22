import { defineConfig } from 'vite'
import { titanPlugin } from './scripts/expedition.mjs'
import { driftSoundPlugin } from './scripts/drift-sound.mjs'

// The study modules import the three.js file of the repository; the app has one three.js, from npm,
// and no version marks (?v=) on imports.
// The dev server may also serve the shared Lucid physics (../lucid/core: soft-model.js, xpbd-gpu.js).
export default defineConfig({ base: './', resolve: { alias: [{ find: /^.*\/trees\/vendor\/three\.module\.min\.js$/, replacement: 'three' }, { find: /^(\.[^?]*\.js)\?v=\d+$/, replacement: '$1' }] }, plugins: [titanPlugin(), driftSoundPlugin()], server: { fs: { allow: ['.', '../lucid/core', '../packages/foafos/src/kept-state.mjs'] } } })
