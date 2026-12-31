// The engine of a page folder in Node (../../text-side-20261231/scripts/lib.mjs), also with the melody of one reading.
import { existsSync, readFileSync as read } from 'node:fs'
import { load as open, third, wav } from '../../text-side-20261231/scripts/lib.mjs'
export { third, wav }
export async function load(page, fs = 48000) {
  const e = await open(page, fs)
  const file = page + '/engine/data/new-voice-tune.'
  if (e.speaker.addTune && existsSync(file + 'bin')) e.speaker.addTune(read(file + 'json', 'utf8'), read(file + 'bin').slice().buffer)
  return e
}
