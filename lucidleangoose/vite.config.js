import { defineConfig } from 'vite'
import { titanPlugin } from './scripts/expedition.mjs'
import { driftSoundPlugin } from './scripts/drift-sound.mjs'

// The dev server may also serve the shared Lucid physics (../lucid/core: soft-model.js, xpbd-gpu.js).
export default defineConfig({ base: './', plugins: [titanPlugin(), driftSoundPlugin()], server: { fs: { allow: ['.', '../lucid/core', '../packages/foafos/src/kept-state.mjs'] } } })
