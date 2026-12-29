// Build the independent room with the shared engine and asset resolution.
// Leave the main app, catalogue and existing public folders untouched.
import base from './vite.config.js'
export default {
  ...base,
  build: {
    outDir:'dist/holosuite', copyPublicDir:false,
    rollupOptions:{input:'holosuite.html'},
  },
}
