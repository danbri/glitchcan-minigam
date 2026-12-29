import { readFile } from 'node:fs/promises'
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
// On the site the voice of the task Speak is beside this folder (src/engine/ana/speak.js). The dev server gives those files as they are: the audio thread and the page load them.
const voicePlugin = () => ({
  name: 'geckopeach',
  configureServer(server) {
    server.middlewares.use('/geckopeach', async (req, res, next) => {
      const path = new URL(req.url, 'http://x').pathname, type = { js: 'text/javascript', json: 'application/json', txt: 'text/plain', bin: 'application/octet-stream' }[path.split('.').pop()]
      if (!/^\/(geckospeach(-core)?\.js|data\/[\w-]+\.(json|bin|txt))$/.test(path)) return next()
      try { const file = await readFile(new URL('../geckopeach' + path, import.meta.url)); res.setHeader('Content-Type', type); res.end(file) } catch { next() }
    })
  },
})
// The dev server may also serve the shared Lucid physics (../lucid/core: soft-model.js, xpbd-gpu.js).
export default defineConfig({ base: './', define: { __SHIPPED__: JSON.stringify(process.env.SHIPPED ?? '') }, experimental, resolve: { alias: [{ find: /^.*\/trees\/vendor\/three\.module\.min\.js$/, replacement: 'three' }, { find: /^(\.[^?]*\.js)\?v=\d+$/, replacement: '$1' }] }, plugins: [titanPlugin(), driftSoundPlugin(), voicePlugin()], server: { fs: { allow: ['.', '../lucid/core', '../packages/foafos/src/kept-state.mjs'] } } })
