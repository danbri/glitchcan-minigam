// Addresses of the data files of Ana in the app. They are normal files that the browser fetches when the world opens; nothing is put in the bundle.
import { files } from '../../../docs/studies/faces/where.js'
import body from '../../../docs/studies/picture-house/heath-human-F.bin?url&no-inline'
import hand from '../../../docs/studies/hands/hand-F.bin?url&no-inline'
import frames from '../../../docs/studies/hands/hand-frames.json?url&no-inline'
import face from '../../../docs/studies/faces/face.bin?url&no-inline'
import info from '../../../docs/studies/faces/skin.bin?url&no-inline'
import skin from '../../../docs/studies/faces/skin.jpg?url&no-inline'
import lines from '../../../docs/studies/faces/lines.jpg?url&no-inline'
import zones from '../../../docs/studies/faces/zones.jpg?url&no-inline'
import person from '../../../docs/studies/faces/ana.bin?url&no-inline'
import own from '../../../docs/studies/faces/ana-skin.jpg?url&no-inline'
import hair from '../../../docs/studies/faces/ana.hair.bin?url&no-inline'
import danceNet from '../../../docs/studies/dance/dance-policy.bin?url&no-inline'
import binNet from '../../../docs/studies/rummage/people-policy.bin?url&no-inline'
import pickNet from '../../../docs/studies/rummage/orchard-policy.bin?url&no-inline'
import fallNet from '../../../docs/studies/ana-push/fall-policy.bin?url&no-inline'
import bin from '../../../docs/studies/rummage/ana.wasm?url&no-inline'
import dance from '../../../docs/studies/dance/dance.wasm?url&no-inline'
import tune from './tune.wasm?url&no-inline'
import hands from '../../../docs/studies/hands/hands.wasm?url&no-inline'
import push from '../../../docs/studies/ana-push/ana.wasm?url&no-inline'
Object.assign(files, { 'heath-human-F.bin': body, 'hand-F.bin': hand, 'hand-frames.json': frames, 'face.bin': face, 'skin.bin': info, 'skin.jpg': skin, 'lines.jpg': lines, 'zones.jpg': zones, 'ana.bin': person, 'ana-skin.jpg': own, 'ana.hair.bin': hair })
/** The solver of each task. */
export const solvers = { push, dance, hands, bin, pick: bin, tune }
/** The learned network of a task. */
export const networks = { push: fallNet, dance: danceNet, bin: binNet, pick: pickNet }


/** The files of Ana's inside, by name, for example 'ana-head-skin.bin'. A file that is not in public/characters/ is not in the table, and its layers say "no data". */
let found = {}
try { found = import.meta.glob('../../../public/characters/ana-*.bin', { query: '?url&no-inline', import: 'default', eager: true }) } catch { /* Node: no table */ }
export const ANA_FILES = Object.freeze(Object.fromEntries(Object.entries(found).map(([path, url]) => [path.split('/').pop(), url])))
