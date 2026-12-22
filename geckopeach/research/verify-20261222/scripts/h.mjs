// node h.mjs <gp dir> <oldplans 0|1>
import { createHash } from 'node:crypto'; import { readFileSync } from 'node:fs'
const [d,o]=process.argv.slice(2); const {renderText,renderSong,TEST_SONG}=await import(d+'/tools/render.mjs'); const {VOICES}=await import(d+'/src/voices.js')
if(o==='1'){const p=JSON.parse(readFileSync('/home/user/glitchcan-minigam/geckopeach/research/release3-20261221/specs/plan-master.json'));VOICES.man=structuredClone(VOICES.mold);for(const v in p)VOICES[v].plan=p[v]}
const T=['The quick brown fox jumps over the lazy dog, then he hides fifty big cats.','She sells sea shells. Judge the young thing!','Many men ran in an onion moon, oil and rhythm.']
for(const v of ['man','woman','boy','girl'])for(const b of ['tube','formant','hybrid']){const h=createHash('md5');for(const t of T){const a=renderText(t,v,48000,{backend:b}).audio;h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))}if(b==='tube'){const a=renderSong(TEST_SONG,v).audio;h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))}console.log(v,b,h.digest('hex'))}
