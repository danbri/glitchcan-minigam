import { defineConfig } from 'vite'
import { titanPlugin } from './scripts/expedition.mjs'

// The dev server may also serve the shared Lucid physics (../lucid/core: soft-model.js, xpbd-gpu.js).
export default defineConfig({ base: './', plugins: [titanPlugin()], server: { fs: { allow: ['.', '../lucid/core'] } } })
