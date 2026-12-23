// Test of src/spoken.js (written text -> spoken words).   node geckopeach/tools/spoken-test.mjs
import { readFileSync } from 'node:fs'
import { loadLexicon, lexiconSize, wordVariants } from '../src/g2p.js'
import { spoken } from '../src/spoken.js'
loadLexicon(readFileSync(new URL('../data/cmudict.txt', import.meta.url), 'utf8'))
const T = [
  ['Dr. Lee paid $2.50 at 7:05. Mr. Smith left.', 'Doctor Lee paid two dollars and fifty cents at seven oh five. Mister Smith left.'],
  ['It costs $25, or 30% less.', 'It costs twenty five dollars, or thirty percent less.'],
  ['Call 555 0172 or 555-0172.', 'Call five five five, zero one seven two or five five five, zero one seven two.'],
  ['In 1984, 27 of them; the 1990s, 2005, 2026.', 'In nineteen eighty four, twenty seven of them; the nineteen nineties, two thousand five, twenty twenty six.'],
  ['We met at 5 p.m. She left at 7:00 am and I am here. It was 6 p.m. or so', 'We met at five P M. She left at seven ay M and I am here. It was six P M or so'],
  ['Lunch is at 1:00.', "Lunch is at one o'clock."],
  ['I walked 5 km in 30 mins, 1,500 m of it uphill.', 'I walked five kilometres in thirty minutes, one thousand five hundred metres of it uphill.'],
  ['J. R. R. Tolkien had a café.', 'J R R Tolkien had a cafe.'],
  ['On 3 March 2021 it rained; on June 21st, 1932 it did not.', 'On the third of March twenty twenty one it rained; on June twenty first, nineteen thirty two it did not.'],
  ['It was 3.14 (about) — nice!', 'It was three point one four, about, nice!'],
  ['The U.S. and the BBC like OK Go, NATO and the NHS.', 'The U S and the BBC like OK Go, NATO and the N H S.'],
  ['Cats, dogs, etc. Then more, e.g. mice.', 'Cats, dogs, etcetera. Then more, for example mice.'],
  ['Main St. is long. St. Paul is old. No. I will not.', 'Main Street is long. Saint Paul is old. No. I will not.'],
  ['One line\n\nAnother line', 'One line. Another line'],
  ['May 5 people come?', 'May five people come?'],
  ['A plain sentence, with a comma; and "quotes".', 'A plain sentence, with a comma; and quotes .'.replace(' .', '.')],
]
let bad = 0
for (const [a, b] of T) { const c = spoken(a, (w) => wordVariants(w).length > 0); if (c !== b) { bad++; console.log('FAIL', JSON.stringify(a), '\n  is   ', c, '\n  want ', b) } }
console.log(lexiconSize(), 'words;', T.length - bad, 'of', T.length, 'ok'); process.exit(bad ? 1 : 0)
