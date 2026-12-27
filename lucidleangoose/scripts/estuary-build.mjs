// A self-contained snapshot, separate from the stable app. Run in lucidleangoose.
import { mkdir,copyFile,readFile,writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { surface } from '../src/engine/characters/resident-cast.js'
import { wildlife } from './estuary-wildlife.mjs'
const out='snapshots/estuary-hall-4b/'
await mkdir(out,{recursive:true})
const files=['docs/studies/hands/hand-frames.json','public/characters/ana-clothes-mesh.bin','src/estuary/index.html',...['face.bin','ana.bin','ana.hair.bin','skin.jpg','ICT-FaceKit-LICENSE.txt'].map(s=>'docs/studies/faces/'+s)]
for(const path of files)await copyFile(path,out+path.split('/').at(-1))
// The shared hand fitter uses the tree vendor build on unbundled pages.
// Here resolve both imports to the same Three instance.
const three={name:'one-three',setup(b){
  b.onResolve({filter:/trees\/vendor\/three\.module\.min\.js$/},()=>b.resolve('three',{resolveDir:process.cwd(),kind:'import-statement'}))
}}
await build({plugins:[three],entryPoints:['src/estuary/main.js'],bundle:true,minify:true,target:'es2022',format:'esm',outfile:out+'scene.js'})
await writeFile(out+"scene.js",(await readFile(out+"scene.js","utf8")).replace(/[ \t]+$/gm,""))
if(!process.argv.includes('--code')){
  const chunks=wildlife().flatMap(mesh=>{
    const {vertices,indices}=surface(mesh)
    return [Buffer.from(new Uint32Array([vertices.byteLength,indices.length]).buffer),vertices,Buffer.from(indices.buffer)]
  })
  await writeFile(out+'wildlife.bin',gzipSync(Buffer.concat(chunks),{level:9}))
}
