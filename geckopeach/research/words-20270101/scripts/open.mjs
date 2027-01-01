// The engine of a page folder in Node, also with the better words.   import { load, third, wav } from './open.mjs'
import { existsSync, readFileSync as read } from 'node:fs'
import { load as open, third, wav } from '../../reader-melody-20261231/scripts/open.mjs'
export { third, wav }
export async function load(page, fs = 48000) {
  const e = await open(page, fs)
  const file = (name) => page + '/engine/data/' + name
  if (e.speaker.addWords && existsSync(file('words-more.txt'))) e.speaker.addWords(read(file('words-more.txt'), 'utf8'), read(file('words-letters.bin')).slice().buffer)
  return e
}
