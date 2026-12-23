// T1, song: node samesong.mjs <other geckopeach dir> <this geckopeach dir>    Also a positive control: the hiss switch on must change the bytes.
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
const h = (y) => createHash('sha256').update(Buffer.from(y.buffer)).digest('hex').slice(0, 12), [a, b] = await Promise.all(process.argv.slice(2, 4).map((d) => import(pathToFileURL(d + '/tools/render.mjs')))), T = await import(pathToFileURL(process.argv[3] + '/src/tract-core.js'))
const N = [{ lyric: 'see', midi: 55, beats: 1 }, { lyric: 'shells', midi: 59, beats: 2 }, { lyric: 'shine', midi: 62, beats: 1 }, { lyric: 'now', midi: 50, beats: 2 }]
for (const v of ['man', 'woman']) console.log('song', v, h(a.renderSong(N, v).audio) === h(b.renderSong(N, v).audio) ? 'same' : 'DIFFERENT')
const x = h(b.renderText('She sells sea shells.', 'man').audio); T.TRACT_KNOBS.noiseExact = 1; console.log('switch on changes the bytes:', x !== h(b.renderText('She sells sea shells.', 'man').audio))
