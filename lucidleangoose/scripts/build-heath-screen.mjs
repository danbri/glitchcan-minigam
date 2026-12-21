// Build the channel tables from the live crowd field, without putting
// its CPU pose planner or Three.js in the WebGPU demo.
import {build} from 'esbuild'
import {fieldKinds,packField} from '../src/engine/characters/heath-field.js'
import {heathOutfit} from '../src/engine/characters/heath-outfits.js'
const tables={}
for(const kind of fieldKinds)for(const form of ['F','M']){
  tables[kind+form]=packField(heathOutfit(kind,form),form)
}
await build({entryPoints:['scripts/heath-screen.mjs'],bundle:true,format:'esm',minify:true,
  define:{__HEATH_OUTFITS__:JSON.stringify(tables)},outfile:'docs/studies/picture-house/reflex.js'})
await build({entryPoints:['scripts/heath-streets.mjs'],bundle:true,format:'esm',minify:true,outfile:'docs/studies/picture-house/streets.js'})
await build({entryPoints:['scripts/heath-vbd.mjs'],bundle:true,format:'esm',minify:true,outfile:'docs/studies/picture-house/vbd.js'})
await build({entryPoints:['scripts/heath-lever.mjs'],bundle:true,format:'esm',minify:true,outfile:'docs/studies/picture-house/lever.js'})
await build({entryPoints:['scripts/heath-elbow.mjs'],bundle:true,format:'esm',minify:true,outfile:'docs/studies/picture-house/elbow.js'})
await build({entryPoints:['scripts/heath-wind.mjs'],bundle:true,format:'esm',minify:true,outfile:'docs/studies/picture-house/wind.js'})
await build({entryPoints:['scripts/heath-run.mjs'],bundle:true,format:'esm',minify:true,outfile:'docs/studies/picture-house/run.js'})
