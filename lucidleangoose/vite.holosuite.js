// Build the independent room with the shared engine and asset resolution.
// Leave the main app, catalogue and existing public folders untouched.
import base from './vite.config.js'
import { writeFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'

// Only a weight promotion needs a record of the files this bundle consumed.
const inputs=process.env.ANA_BUILD_INPUTS
let configFiles
const recordInputs={
  name:'ana-publication-inputs',
  configResolved(config){configFiles=config.configFileDependencies},
  writeBundle(){
    const paths=new Set()
    for(const file of [...this.getWatchFiles(),...configFiles,'package.json','package-lock.json']){
      if(file.includes('\0'))continue
      const path=relative(resolve('..'),file.split('?')[0])
      if(path && !path.startsWith('../') && !path.includes('/node_modules/'))paths.add(path)
    }
    writeFileSync(inputs,[...paths].sort().join('\0')+'\0')
  },
}
export default {
  ...base,
  plugins:inputs?[...base.plugins,recordInputs]:base.plugins,
  build: {
    outDir:'dist/holosuite', copyPublicDir:false,
    rollupOptions:{input:'holosuite.html'},
  },
}
