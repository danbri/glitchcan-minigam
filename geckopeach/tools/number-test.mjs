// Test of src/numbers.js: how numbers in a text are said, by the present voices (g2p.js textToPhrases) and by the network voice (spoken.js).
//   node geckopeach/tools/number-test.mjs [--fuzz n]
// 1. a list of texts with the words that a person says (both ways of reading must give them); 2. texts that must not change; 3. odd and random texts: no error, no digit left, no word without phones.
import { readFileSync } from 'node:fs'
import { loadLexicon, textToPhrases, wordVariants } from '../src/g2p.js'
import { sayNumbers } from '../src/numbers.js'
import { spoken } from '../src/spoken.js'
loadLexicon(readFileSync(new URL('../data/cmudict.txt', import.meta.url), 'utf8'))
const inLex = (w) => wordVariants(w).length > 0
const flat = (p) => p.map((q) => q.words.map((w) => w.text).join(' ') + q.end).join(' ')
const T = {
  years: [
    ['He was born in 1908.', 'He was born in nineteen oh eight.'],
    ['In 1984 it began, and in 2005 it ended.', 'In nineteen eighty four it began, and in two thousand five it ended.'],
    ['The year 2000, then 2010, then 2026.', 'The year two thousand, then twenty ten, then twenty twenty six.'],
    ['It was built in 1900 or 1066.', 'It was built in nineteen hundred or one thousand sixty six.'],
    ['The battle of 1066 was at Hastings.', 'The battle of ten sixty six was at Hastings.'],
    ['Music of the 1990s and the 1900s.', 'Music of the nineteen nineties and the nineteen hundreds.'],
    ["The 1960's, the '80s and the 70s.", 'The nineteen sixties, the eighties and the seventies.'],
    ['The war of 1914-1918, or 1914–18.', 'The war of nineteen fourteen to nineteen eighteen, or nineteen fourteen to eighteen.'],
    ['The mid-1990s were good.', 'The mid nineteen nineties were good.'],
    ['1984 was a good year.', 'nineteen eighty four was a good year.'],
    ['There were 1500 seats and 1850 people.', 'There were one thousand five hundred seats and one thousand eight hundred and fifty people.'],
    ['He walked 1500 metres in 2010.', 'He walked one thousand five hundred metres in twenty ten.'],
    ['The fire (1666) and the plague.', { old: 'The fire sixteen sixty six and the plague.', net: 'The fire, sixteen sixty six, and the plague.' }],
  ],
  ordinals: [
    ['1st 2nd 3rd 4th 5th 6th 7th 8th 9th 10th', 'first second third fourth fifth sixth seventh eighth ninth tenth.'],
    ['11th 12th 13th 14th 15th 16th 17th 18th 19th 20th', 'eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth.'],
    ['21st 22nd 23rd 24th 25th 26th 27th 28th 29th 30th 31st', 'twenty first twenty second twenty third twenty fourth twenty fifth twenty sixth twenty seventh twenty eighth twenty ninth thirtieth thirty first.'],
    ['The 29th of May.', 'The twenty ninth of May.'],
    ['The 100th, the 101st and the 1,000th.', 'The one hundredth, the one hundred and first and the one thousandth.'],
    ['A 19th-century house on the 42ND floor.', 'A nineteenth century house on the forty second floor.'],
    ['The 1st-3rd of June.', 'The first to third of June.'],
  ],
  dates: [
    ['On 3 March 2021 and on June 21st, 1932.', 'On the third of March twenty twenty one and on June twenty first, nineteen thirty two.'],
    ['On July 4, 1776.', 'On July fourth, seventeen seventy six.'],
    ['On Sept. 11 and 5 Jan.', 'On September eleventh and the fifth of January.'],
    ['From June 5-7.', 'From June fifth to seventh.'],
    ['It opens on 2026-12-23.', 'It opens on December twenty third, twenty twenty six.'],
    ['May 5 people come?', 'May five people come?'],
  ],
  decimals: [
    ['Pi is 3.14159.', 'Pi is three point one four one five nine.'],
    ['Only 0.5 or .25 of it.', 'Only zero point five or point two five of it.'],
    ['It grew by 2.5 million.', 'It grew by two point five million.'],
    ['Version 1.2.3 is out.', 'Version one point two point three is out.'],
    ['The end was at 12. Then more.', 'The end was at twelve. Then more.'],
  ],
  thousands: [
    ['1,200 cats and 45,678 dogs.', 'one thousand two hundred cats and forty five thousand six hundred and seventy eight dogs.'],
    ['1,000,000 stars.', 'one million stars.'],
    ['Over 7,900,000,000 people.', 'Over seven billion nine hundred million people.'],
    ['We need 10 000 more.', 'We need ten thousand more.'],
    ['Pages 1, 2, 3 and 14.', 'Pages one, two, three and fourteen.'],
    ['1,234.5 tons', 'one thousand two hundred and thirty four point five tons.'],
  ],
  times: [
    ['At 7:30 we eat.', 'At seven thirty we eat.'],
    ['At 7:05, 12:00 and 18:45.', "At seven oh five, twelve o'clock and eighteen forty five."],
    ["At 7:00 o'clock.", "At seven o'clock."],
    ['We met at 5 p.m. She left at 7:30 am.', 'We met at five P M. She left at seven thirty ay M.'],
    ['Open 9:00-17:30.', "Open nine o'clock to seventeen thirty."],
    ['Open 9am-5pm.', 'Open nine ay M to five P M.'],
    ['It took 1:02:30.', 'It took one oh two and thirty seconds.'],
    ['Mix it 3:1.', 'Mix it three to one.'],
  ],
  money: [
    ['It costs $5.50.', 'It costs five dollars and fifty cents.'],
    ['It costs $1, £1.01 or €20.', 'It costs one dollar, one pound and one penny or twenty euros.'],
    ['It costs $1,250 or $0.99.', 'It costs one thousand two hundred and fifty dollars or ninety nine cents.'],
    ['He has $2.5 million and £3bn.', 'He has two point five million dollars and three billion pounds.'],
    ['Pay $5-10 or $5-$10.', 'Pay five to ten dollars or five dollars to ten dollars.'],
    ['It was 20€ and 50p.', 'It was twenty euros and fifty pence.'],
    ['A $20 bill.', 'A twenty dollar bill.'],
    ['He lost $1908 in 1908.', 'He lost one thousand nine hundred and eight dollars in nineteen oh eight.'],
  ],
  percent: [
    ['50% of it, or 0.5 %.', 'fifty percent of it, or zero point five percent.'],
    ['From 10-20%.', 'From ten to twenty percent.'],
    ['From 5%-10%.', 'From five percent to ten percent.'],
  ],
  ranges: [
    ['Read pages 10-20.', 'Read pages ten to twenty.'],
    ['It takes 2–3 days, or 5 - 6.', 'It takes two to three days, or five to six.'],
    ['Between 100-200 cars.', 'Between one hundred and two hundred cars.'],
    ['The years between 1914-1918.', 'The years between nineteen fourteen and nineteen eighteen.'],
    ['A 5-year-old and 3-1.', 'A five year old and three to one.'],
  ],
  'signs, units, fractions': [
    ['It is -5 °C or −12.', 'It is minus five degrees celsius or minus twelve.'],
    ['2 + 3 = 5 and 9 - 4 = 5.', 'two plus three equals five and nine minus four equals five.'],
    ['I ran 5 km in 30 mins and lifted 80kg.', 'I ran five kilometres in thirty minutes and lifted eighty kilograms.'],
    ['Drive at 30 mph or 1 km.', 'Drive at thirty miles per hour or one kilometre.'],
    ['Use 1/2 or 3/4, or 2 1/2, or 1½.', 'Use one half or three quarters, or two and a half, or one and a half.'],
    ['Open 24/7 since 9/11.', 'Open twenty four seven since nine eleven.'],
    ['Ages 18+ only.', 'Ages eighteen plus only.'],
    ['A 4x4 board.', 'A four by four board.'],
  ],
  codes: [
    ['Call 555-0172 or 020 7946 0958.', 'Call five five five, zero one seven two or zero two zero, seven nine four six, zero nine five eight.'],
    ['Agent 007 took the M25.', 'Agent zero zero seven took the M twenty five.'],
    ['Room A4, No. 5, and #7.', 'Room A four, number five, and number seven.'],
    ['Two B52s and 747s.', 'Two B fifty twos and seven hundred and forty sevens.'],
  ],
  // These were right before and must stay.
  'as before': [
    ['She has 5 cats and 12 dogs.', 'She has five cats and twelve dogs.'],
    ['The zoo has 17 giraffes.', 'The zoo has seventeen giraffes.'],
    ['There are 365 days in a year.', 'There are three hundred and sixty five days in a year.'],
    ['He is 42.', 'He is forty two.'],
    ['Is it 100 or 0?', 'Is it one hundred or zero?'],
    ['Room 214 is free.', 'Room two hundred and fourteen is free.'],
    ['We saw 2000 birds.', 'We saw two thousand birds.'],
  ],
}
let bad = 0, n = 0
const fail = (...a) => { bad++; console.log('FAIL', ...a) }
for (const [k, L] of Object.entries(T)) {
  let ok = 0
  for (const [a, want] of L) {
    const old = flat(textToPhrases(a)), net = flat(textToPhrases(spoken(a, inLex))); n += 2
    if (old !== (want.old || want)) fail(k, JSON.stringify(a), '\n  present voices:', old, '\n  expected      :', want.old || want); else ok++
    if (net !== (want.net || want)) fail(k, JSON.stringify(a), '\n  network voice :', net, '\n  expected      :', want.net || want); else ok++
    for (const p of textToPhrases(a)) for (const w of p.words) if (w.source === 'rules' && w.text.length > 1) fail(k, 'a number word is not in the dictionary:', w.text)
  }
  console.log(k.padEnd(24), ok, 'of', 2 * L.length)
}
// Texts without a digit: nothing changes, character for character.
const H = JSON.parse(readFileSync(new URL('../research/largeset-20261216/sentences.json', import.meta.url))).map((s) => s.text).filter((s) => !/\d/.test(s))
const same = [...H, 'P. M. Jones, Esq. — $ and % and # stay; "No." is no number.', "It's 'fine' - really (yes): a/b, x = y + z, 5".slice(0, -3), '', ' ', '\n\n', 'Σ ½'.slice(0, 1)]
for (const s of same) { n++; if (sayNumbers(s) !== s) fail('changed', JSON.stringify(s)) }
console.log('texts without a digit'.padEnd(24), same.length, 'not changed')
// Odd texts and random texts
const odd = ['constructor', 'the constructor of 5', '12/25/2024', '1,5', '1,2,3', '1,00,000', '1,2345', '3.5.2026', '00:00', '99:99', '7:5', '1:2:3:4', '1..2', '1,.2', '-', '-1-', '--1--', '$', '$.', '$,5', '$.50', '5$', '$$5', '£5.5.5', '%5', '5%%', '#', '#5#', '1e6', '1.5e-3', '10^6', '2nd3rd', '1stst', '0th', '00th', '000', '0.0.0', '1/0', '0/0', '1/2/3/4', '½½', '3½%', '1-2-3-4', '978-3-16-148410-0', '+44 20 7946 0958', '192.168.0.1', '1920x1080', 'H2O', 'x2y3z4', '5\'10"', '1908\'s', '١٢٣', '1٢3', '²³', '1'.repeat(400), '1,234'.repeat(300), '1 '.repeat(800), '1-'.repeat(800), '1.'.repeat(800), '1:'.repeat(800), '1/'.repeat(800), '$1'.repeat(400), '999,999,999,999,999', '9'.repeat(15), '1,000,000,000,000,000,000', '7:30pm-9', '5 p.m', '5 a', '10am', 'May 32', '0 May', '2026-13-45', '1500-1400', '1st-', '-1st', '€', '5 €5', '1 000 000 000', '12 345']
let seed = 7
const rnd = (k) => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648 * k) | 0
const A = ['0', '1', '2', '5', '9', '10', '1908', '2005', '29', '000', '.', ',', ':', '-', '–', '/', '$', '£', '€', '%', '°', '#', '+', '=', 'x', "'", '"', '(', ')', ' ', ' ', ' ', '\n', 'st', 'nd', 'th', 's', 'p', 'pm', 'a.m.', 'k', 'm', 'bn', 'km', 'May', 'the', 'No.', 'in', '½', '−', ' million', 'é', '👋', 'A', 'I']
const F = process.argv.indexOf('--fuzz'), R = Array.from({ length: F > 0 ? +process.argv[F + 1] : 20000 }, () => Array.from({ length: 1 + rnd(12) }, () => A[rnd(A.length)]).join(''))
let slow = 0, long = ''
for (const s of [...odd, ...R]) {
  n++
  try {
    const t0 = performance.now(), a = sayNumbers(s), t = performance.now() - t0
    if (t > slow) (slow = t), (long = s)
    if (/[\d½]/.test(a) || /undefined|NaN/.test(a)) fail('left over', JSON.stringify(s), JSON.stringify(a))
    for (const p of [textToPhrases(s), textToPhrases(spoken(s, inLex))]) for (const q of p) for (const w of q.words) if (!w.phones.length || /undefined|NaN/.test(w.text)) fail('word', JSON.stringify(s), w.text)
    if (/\d/.test(s) && !textToPhrases(s).length) fail('silent', JSON.stringify(s))
  } catch (e) { fail('error', JSON.stringify(s.slice(0, 80)), e.message) }
}
console.log('odd and random texts'.padEnd(24), odd.length + R.length, '; slowest', slow.toFixed(1), 'ms', JSON.stringify(long.slice(0, 30)))
console.log(n, 'checks,', bad, 'failed'); process.exit(bad ? 1 : 0)
