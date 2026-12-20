// CHROMIUM=/usr/bin/chromium node scripts/entry-film.mjs [--proof]
import { readFileSync } from 'node:fs'
import { drawEntry } from '../docs/studies/05-figures/entry-draw.js'
import { plateFilm } from './plate-film.mjs'

const { clips } = JSON.parse(readFileSync(new URL('../docs/people-body/entry.json',import.meta.url)))
// One 1.2 second crossing at quarter speed, with a 1.2 second hold on
// the entry correction, the later foot travel or the later peak force.
const schedule = []
for (const [i,clip] of clips.entries()) {
  const n = clip.appear.length-1
  const at = clip.appear.findIndex(f=>f.f===4*clip.hz+({99:65,166:38}[clip.seed]??0))
  if (at < 0) throw Error('Missing crossing frame')
  const hold = Math.round(144*at/n)
  for(let j=0;j<180;j++){
    const f = j<hold ? Math.round(n*j/144) : j<hold+36 ? at : Math.round(n*(j-36)/144)
    schedule.push([i,f,i%2===0])
  }
}
await plateFilm({name:'entry',draw:drawEntry,clips,schedule,width:1440,height:1080,
  proofs:[0,24,72,204,316,442,478,563,629,719],poster:204})
