import { defineConfig } from 'vite'
import { titanPlugin } from './scripts/expedition.mjs'
import { driftSoundPlugin } from './scripts/drift-sound.mjs'

// The study modules import the three.js file of the repository; the app has one three.js, from npm,
// and no version marks (?v=) on imports.
// Data files that a module fetches: the address starts at the page, not at the module, because in the single file
// (scripts/offline.mjs) the module is a Blob and has no folder. Beside the app the single file finds them too.
const experimental = {
  renderBuiltUrl: (file, { hostType }) =>
    hostType === 'js' && /\.(bin|wasm|jpg|json)$/.test(file) ? { runtime: 'new URL(' + JSON.stringify(file) + ',document.baseURI).href' } : undefined,
}
// The dev server may also serve the shared Lucid physics (../lucid/core: soft-model.js, xpbd-gpu.js).
export default defineConfig({ base: './', define: { __SHIPPED__: JSON.stringify(process.env.SHIPPED ?? '') }, experimental, resolve: { alias: [{ find: /^.*\/trees\/vendor\/three\.module\.min\.js$/, replacement: 'three' }, { find: /^(\.[^?]*\.js)\?v=\d+$/, replacement: '$1' }] }, plugins: [titanPlugin(), driftSoundPlugin()], server: { fs: { allow: ['.', '../lucid/core', '../packages/foafos/src/kept-state.mjs'] } } })
