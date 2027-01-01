// Build the independent room with the shared engine and asset resolution.
// Leave the main app, catalogue and existing public folders untouched.
import base from './vite.config.js'
import { writeFileSync, cpSync } from 'node:fs'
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
const viewerWeights={
  name:'holosuite-weights',
  writeBundle(){cpSync('../ana-preview/holosuite/weights','dist/holosuite/weights',{recursive:true})},
  configureServer(server){
    server.middlewares.use('/weights',(req,res,next)=>{
      if(!/^\/(?:index\.json|[a-z0-9-]+\.bin)$/.test(req.url))return next()
      import('node:fs').then(({readFile})=>readFile('../ana-preview/holosuite/weights'+req.url,(err,data)=>{
        if(err)return next()
        res.end(data)
      }))
    })
  },
}
export default {
  ...base,
  plugins:[...base.plugins,viewerWeights,...(inputs?[recordInputs]:[])],
  build: {
    outDir:'dist/holosuite', copyPublicDir:false,
    rollupOptions:{input:'holosuite.html'},
  },
}
