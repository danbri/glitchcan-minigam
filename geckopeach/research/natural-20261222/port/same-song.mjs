// Is the song of every present voice the same bytes as in another checkout?  node same-song.mjs <other geckopeach dir>   (speech: ../tract/same.mjs)
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
const here = new URL('../../..', import.meta.url).pathname.replace(/\/$/, ''), [A, B] = await Promise.all([process.argv[2], here].map((d) => import(pathToFileURL(d + '/tools/render.mjs')))), { VOICES } = await import(pathToFileURL(here + '/src/voices.js')); let bad = 0
for (const v of Object.keys(VOICES)) { const [a, b] = [A, B].map((M) => createHash('sha256').update(Buffer.from(M.renderSong(M.TEST_SONG, v).audio.buffer)).digest('hex').slice(0, 16)); if (a !== b) bad++; console.log('song', v, a === b ? 'same' : 'DIFFERENT', a, b) }
process.exit(bad ? 1 : 0)
