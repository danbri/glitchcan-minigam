// Written numbers -> the words that a person says: years, ordinals, decimals, thousands, times, money, per cent, ranges,
// fractions, dates, telephone numbers, units. All voices use it (g2p.js textToPhrases; spoken.js for the network voice).
//   sayNumbers('On the 29th of May 1908 it cost $5.50.') -> 'On the twenty ninth of May nineteen oh eight it cost five dollars and fifty cents.'
// A text without a digit comes back unchanged. The result has no digit; an unknown form is read as plain numbers.
// Test: node geckopeach/tools/number-test.mjs

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

// A whole number of at most 9 digits; a longer one digit by digit.
export function numberWords(s) {
  let n = parseInt(s, 10)
  if (!Number.isFinite(n) || s.length > 9) return s.split('').map((d) => ONES[+d] || '').join(' ')
  if (n < 20) return ONES[n]
  const parts = []
  const say = (x) => {
    const w = []
    if (x >= 100) {
      w.push(ONES[Math.floor(x / 100)], 'hundred')
      x %= 100
      if (x) w.push('and')
    }
    if (x >= 20) {
      w.push(TENS[Math.floor(x / 10)])
      x %= 10
      if (x) w.push(ONES[x])
    } else if (x || !w.length) w.push(ONES[x])
    return w.join(' ')
  }
  for (const [v, name] of [[1e6, 'million'], [1e3, 'thousand']]) {
    if (n >= v) {
      parts.push(say(Math.floor(n / v)), name)
      n %= v
    }
  }
  if (n) parts.push(say(n))
  return parts.join(' ')
}

const MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December'
const MONTHS = MONTH.split('|')
const MSHORT = { jan: 'January', feb: 'February', mar: 'March', apr: 'April', jun: 'June', jul: 'July', aug: 'August', sept: 'September', sep: 'September', oct: 'October', nov: 'November', dec: 'December' }
const UNIT = { 'km/h': 'kilometres per hour', 'm/s': 'metres per second', km: 'kilometre', cm: 'centimetre', mm: 'millimetre', m: 'metre', kg: 'kilogram', g: 'gram', mg: 'milligram', ml: 'millilitre', l: 'litre', mph: 'miles per hour', ft: 'feet', lb: 'pound', lbs: 'pound', oz: 'ounce', khz: 'kilohertz', hz: 'hertz', mb: 'megabyte', gb: 'gigabyte', kb: 'kilobyte', hr: 'hour', hrs: 'hour', min: 'minute', mins: 'minute', sec: 'second', secs: 'second' }
const FIXED = new Set(['mph', 'km/h', 'm/s', 'ft', 'hz', 'khz'])
const MONEY = { $: ['dollar', 'dollars', 'cent', 'cents'], '£': ['pound', 'pounds', 'penny', 'pence'], '€': ['euro', 'euros', 'cent', 'cents'], '¥': ['yen', 'yen', 'sen', 'sen'] }
const MULT = { k: 'thousand', m: 'million', bn: 'billion', b: 'billion', tn: 'trillion' }
const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }
const FRACTION = { '½': [1, 2], '¼': [1, 4], '¾': [3, 4], '⅓': [1, 3], '⅔': [2, 3] }
const NUM = '\\d+(?:,\\d{3})*(?!\\d)'
// Words that count: a number of four digits before them is not a year.
const COUNTED = /^\s?(?:percent|degrees|(?:kilo|centi|milli)?(?:metres?|grams?|litres?|hertz)|(?:mega|giga|kilo)bytes?|miles|feet|pounds?|ounces?|hours?|minutes?|seconds?|people|men|women|children|dollars?|euros?|yen|times|hundred|thousand|million|billion)\b/
const YEAR_BEFORE = /\b(?:in|since|by|until|till|from|before|after|around|circa|of|during|year|years|early|late|spring|summer|autumn|fall|winter|between|January|February|March|April|May|June|July|August|September|October|November|December)[\s,(]*$/i
// Words with -s at the end that are not things to count ("1984 was ...").
const NOT_PLURAL = new Set('was has his this its does goes says yes always perhaps sometimes besides across towards afterwards marks sees looks seems makes begins comes remains'.split(' '))

const digits = (s) => [...s].map((d) => ONES[+d]).join(' ')
// A whole number, with or without commas, also over 9 digits when it has commas.
function whole(s) {
  const n = s.replace(/,/g, '')
  if (n === s || n.length < 10 || n.length > 15) return numberWords(n)
  const o = []
  for (const [k, name] of [[12, 'trillion'], [9, 'billion']]) {
    const v = +n.slice(0, -k).slice(-3)
    if (v) o.push(numberWords(String(v)), name)
  }
  const rest = String(+n.slice(-9))
  return [...o, ...(rest === '0' && o.length ? [] : [numberWords(rest)])].join(' ')
}
const decimal = (s) => {
  const [a, b] = s.split('.')
  return (a ? whole(a) : 'zero') + (b ? ' point ' + digits(b) : '')
}
const lastWord = (s, f) => s.replace(/[a-z]+$/, f)
const plural = (s) => lastWord(s, (l) => (l.endsWith('y') ? l.slice(0, -1) + 'ies' : l.endsWith('x') ? l + 'es' : l + 's'))
export const ordinal = (n) => lastWord(whole(String(n)), (l) => ORD[l] || (l.endsWith('y') ? l.slice(0, -1) + 'ieth' : l.endsWith('t') ? l + 'h' : l + 'th'))
export function yearWords(s) {
  const a = +s.slice(0, 2)
  const b = +s.slice(2)
  if ((a === 20 || a === 10) && b < 10) return numberWords(s)
  return numberWords(String(a)) + ' ' + (b === 0 ? 'hundred' : b < 10 ? 'oh ' + ONES[b] : numberWords(String(b)))
}
function money(c, a, b, mult, one) {
  const [unit, units, part, parts] = MONEY[c]
  a = a || '0'
  if (mult) return `${decimal(a + (b || ''))} ${MULT[mult.toLowerCase()] || mult.toLowerCase()} ${one ? unit : units}`
  const n = +a.replace(/,/g, '')
  if (b && b.length !== 3) return `${decimal(a + b)} ${units}`
  const p = b ? +b.slice(1) : 0
  const cents = p ? `${numberWords(String(p))} ${p === 1 ? part : parts}` : ''
  return n || !p ? `${whole(a)} ${n === 1 || one ? unit : units}${cents ? ' and ' + cents : ''}` : cents
}
const day = (d) => +d >= 1 && +d <= 31

export function sayNumbers(text) {
  if (!/[\d½¼¾⅓⅔]/.test(text)) return text
  let t = text
  // f(match, groups ..., offset, whole text) -> words, or undefined = no change. Words never touch a letter or a digit.
  const sub = (re, f) => {
    t = t.replace(re, (...m) => {
      const w = f(...m)
      if (w === undefined) return m[0]
      const s = m[m.length - 1], i = m[m.length - 2]
      return (/[A-Za-z\d]/.test(s[i - 1] || '') && /^[A-Za-z\d]/.test(w) ? ' ' : '') + w + (/[A-Za-z\d]$/.test(w) && /[A-Za-z\d]/.test(s[i + m[0].length] || '') ? ' ' : '')
    })
  }
  t = t.replace(/(\d)[\u00a0\u2009\u202f](?=\d{3}(?!\d))/g, '$1,').replace(/−/g, '-')
  t = t.replace(/(?<![\d.,-])([1-9]\d{0,2})((?: \d{3})* 000)(?![\d,-]|[.]\d| \d)/g, (m, a, b) => a + b.replace(/ /g, ',')) // 10 000
  t = t.replace(/\bNo\.\s*(?=\d)/g, 'number ').replace(/#\s*(?=\d)/g, 'number ')
  t = t.replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b\.?(?=\s+\d)/g, (m, a) => MSHORT[a.toLowerCase()])
  t = t.replace(/(\d)\s+(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b(?:\.(?=\s+[a-z\d]))?/g, (m, d, a) => `${d} ${MSHORT[a.toLowerCase()]}`)
  sub(/(\d)\s?([½¼¾⅓⅔])|([½¼¾⅓⅔])/g, (m, d, a, b) => { const [n, q] = FRACTION[a || b]; return d ? `${d} ${n}/${q}` : `${n}/${q}` })
  sub(/(?<![\d'])(\d)'\s?(\d{1,2})(?:"|''|”)/g, (m, a, b) => `${ONES[+a]} foot ${numberWords(b)}`) // 5'10"
  t = t.replace(/\b(between\s+[$£€]?\d[\d,.]*%?)\s?[-–—]\s?(?=[$£€]?\d[\d,.]*(?![\d-]))/gi, '$1 and ')
  // Dates in figures: 2026-12-23. (12/25/2024 has no sure order: its numbers are read as they stand.)
  sub(/(?<![\d-])(1\d{3}|20\d\d)-(\d\d)-(\d\d)(?![\d-])/g, (m, y, a, d) => (+a >= 1 && +a <= 12 && day(d) ? `${MONTHS[a - 1]} ${ordinal(+d)}, ${yearWords(y)}` : undefined))
  // Times. "7:05 p.m." and "7 pm"; the point of "p.m." ends the sentence only at the end or before a capital letter.
  t = t.replace(/(?<![\d.,:])(\d{1,2})\.([0-5]\d)(?=\s?[ap](?:\.m\.|m\b))/gi, '$1:$2')
  t = t.replace(/(\d\s?[ap](?:\.m\.|m\b)|:\d\d)\s?[-–—]\s?(?=\d)/gi, '$1 to ').replace(/(\d)\s?[-–—]\s?(?=\d{1,2}:\d\d)/g, '$1 to ')
  const HALF = '(?:\\s?([ap])(?:\\.m\\.|m\\b))'
  const half = (x, m, i, all) => (x ? ` ${x.toLowerCase() === 'a' ? 'ay' : 'P'} M${m.endsWith('.') && /^\s*($|[A-Z])/.test(all.slice(i + m.length)) ? '.' : ''}` : '')
  sub(new RegExp(`(?<![\\d:.,])(\\d{1,2}):(\\d\\d)(?::(\\d\\d))?(?![\\d:])(?:${HALF}|\\s?o'clock\\b)?`, 'gi'), (m, h, mi, sec, x, i, all) =>
    numberWords(h) + (mi === '00' ? (x ? '' : sec || +h > 12 || +h === 0 ? ' hundred' : " o'clock") : ' ' + (+mi < 10 ? 'oh ' + ONES[+mi] : numberWords(mi))) + (sec ? ' and ' + numberWords(sec) + ' seconds' : '') + half(x, m, i, all))
  sub(new RegExp(`(\\d)${HALF}`, 'gi'), (m, d, x, i, all) => d + half(x, m, i, all))
  t = t.replace(/(?<![\d:.,])(\d+):(?=\d+(?:,\d{3})*(?![\d:]))/g, '$1 to ') // a ratio, 3:1
  // Money
  t = t.replace(/(?<![\d.])\b(?:US|A|C|NZ)(?=\$\s?\d)/g, '').replace(new RegExp(`(?<![$£€¥\\d.,])(${NUM}(?:\\.\\d+)?)\\s?([$£€¥])(?!\\s?\\d)`, 'g'), '$2$1')
  t = t.replace(/(\d(?:k|m|bn|b|tn)?)\s?[-–—]\s?(?=[$£€¥]\s?\.?\d)/gi, '$1 to ')
  t = t.replace(/(^|[\s(])[-–]\s?(?=[$£€¥]\s?\.?\d)/g, '$1minus ')
  sub(new RegExp(`([$£€¥])\\s?(${NUM}(?:\\.\\d+)?)\\s?[-–—]\\s?(${NUM}(?:\\.\\d+)?)(?:(k|m|bn|b|tn)(?![a-z])|\\s+(thousand|million|billion|trillion)\\b)?`, 'gi'), (m, c, a, b, k, w) => `${decimal(a)} to ${money(c, ...b.split(/(?=\.)/).concat(undefined).slice(0, 2), k || w)}`)
  sub(new RegExp(`([$£€¥])\\s?(${NUM})?(\\.\\d+)?(?:(k|m|bn|b|tn)(?![a-z])|\\s+(thousand|million|billion|trillion)\\b)?(?=([\\s-](?:bills?|notes?|coins?|tickets?|a)\\b)?)`, 'gi'), (m, c, a, b, k, w, one) => (a || b ? money(c, a, b, k || w, one && !/^\sa/.test(one)) : undefined))
  sub(/(?<![\d.,])(\d{1,2})p(?![a-z\d])/g, (m, a) => `${numberWords(a)} ${+a === 1 ? 'penny' : 'pence'}`)
  t = t.replace(/(\d)\s?%/g, '$1 percent').replace(/\bpercent(?=[A-Za-z\d])/g, 'percent ').replace(/(\d)\s?°\s?C\b/g, '$1 degrees celsius').replace(/(\d)\s?°\s?F\b/g, '$1 degrees fahrenheit').replace(/(\d)\s?°/g, '$1 degrees')
  // Telephone numbers and other codes: a group with a zero in front, a plus sign in front, 555-1234, or two hyphens and more.
  sub(/(?<![\d.,])\+?\d+(?:[ -]\d+)+(?![\d,]|\.\d)/g, (m) => (/(^|[ -])0\d/.test(m) || /^\+\d+[ -]/.test(m) || /\d-\d+-\d/.test(m) || /^\d{3}-\d{4}$/.test(m) && !/00$/.test(m) ? m.split(/[ -]/).map((g) => digits(g.replace('+', ''))).join(', ') : undefined))
  // Sums, ranges, signs
  t = t.replace(/(\d)\s?[-–]\s?(?=\d+(?:\.\d+)?\s?=)/g, '$1 minus ')
  sub(new RegExp(`\\b(${MONTH})\\s+(\\d{1,2})\\s?[-–—]\\s?(\\d{1,2})(?![\\d:.]\\d|\\d)`, 'g'), (m, a, d, e) => (day(d) && day(e) ? `${a} ${ordinal(+d)} to ${ordinal(+e)}` : undefined))
  sub(new RegExp(`(?<![\\d.,:])(\\d{1,2})\\s?[-–—]\\s?(\\d{1,2})\\s+(${MONTH})\\b`, 'g'), (m, d, e, a) => (day(d) && day(e) ? `the ${ordinal(+d)} to ${ordinal(+e)} of ${a}` : undefined))
  sub(/(?<![\d.,])(1\d{3}|20\d\d)\s?[-–—]\s?(\d{4}|\d\d)(?![\d,]|\.\d|s\b)/g, (m, a, b) => (b.length === 2 ? +b > +a.slice(2) : +b > +a && +b < 2100) ? `${yearWords(a)} to ${b.length === 2 ? numberWords(b) : yearWords(b)}` : undefined)
  t = t.replace(/(\d(?:st|nd|rd|th|s| percent)?)\s?[-–—]\s?(?=[\d.])/gi, '$1 to ')
  t = t.replace(/(^|[\s(=])-(?=\.?\d)/g, '$1minus ').replace(/(^|[\s(])\+(?=\.?\d)/g, '$1plus ').replace(/[~≈]\s?(?=\d)/g, 'about ').replace(/±\s?(?=\d)/g, ' plus or minus ')
  t = t.replace(/(\d)\+(?![\d+])/g, '$1 plus').replace(/\bplus(?=[A-Za-z])/g, 'plus ').replace(/(\d)\s?&\s?(?=\d)/g, '$1 and ').replace(/(\d)\s?\+\s?(?=\d)/g, '$1 plus ').replace(/(\d)\s?=\s?(?=\d|minus)/g, '$1 equals ').replace(/(\d)\s?×\s?(?=\d)/g, '$1 times ').replace(/(\d)\s?÷\s?(?=\d)/g, '$1 divided by ').replace(/(\d)\s?x\s?(?=\d)/g, '$1 by ')
  // Fractions. 9/11 and 24/7 are no fractions: their numbers are read.
  sub(/(?<![\d/.,])(?:(\d+)\s+)?(\d{1,2})\/(\d{1,2})(?![\d/]|[.,]\d)/g, (m, w, a, b) => {
    if (+a < 1 || +a >= +b || +b > 10) return undefined
    const q = +b === 2 ? 'half' : +b === 4 ? 'quarter' : ordinal(+b)
    return (w ? w + ' and ' : '') + (+a === 1 ? (w ? 'a ' : 'one ') + q : `${ONES[+a]} ${plural(q)}`)
  })
  t = t.replace(/(\d)\/(?=\d)/g, '$1 ')
  sub(/(?<![\d.,])0\d+(?!\d|[.,]\d)/g, (m) => digits(m))
  // Ordinals and dates
  sub(new RegExp(`(${NUM})(st|nd|rd|th)(?![A-Za-z])`, 'gi'), (m, n) => ordinal(n))
  sub(new RegExp(`\\b(${MONTH})\\s+(\\d{1,2})(?![\\d:.,]\\d|\\d|\\s+(?:people|to|percent|degrees|[a-z]+s)\\b)`, 'g'), (m, a, d) => (day(d) ? `${a} ${ordinal(+d)}` : undefined))
  sub(new RegExp(`(\\bthe\\s+)?(?<![\\d:.,])(\\d{1,2})\\s+(${MONTH})\\b`, 'gi'), (m, the, d, a) => (day(d) && /^[A-Z]/.test(a) ? `${the || 'the '}${ordinal(+d)} of ${a}` : undefined))
  // Units: before the years, so 1500 m is no year
  t = t.replace(/(\d)\s?(km|cm|mm|m|ft)(?:²|\^2)/g, (m, d, u) => `${d} square ${u === 'ft' ? 'feet' : UNIT[u] + 's'}`)
  sub(new RegExp(`(${NUM}(?:\\.\\d+)?)\\s?(km\\/h|m\\/s|km|cm|mm|kg|mg|ml|mph|ft|lbs?|oz|khz|hz|mb|gb|kb|hrs?|mins?|secs?|m|g|l)(?![A-Za-z\\d'])`, 'gi'), (m, n, u) => { const w = UNIT[u.toLowerCase()]; return /^[A-Z]$/.test(u) ? undefined : `${n} ${w === 'feet' && n === '1' ? 'foot' : w}${FIXED.has(u.toLowerCase()) || n === '1' ? '' : 's'}` })
  // Years
  sub(/(?<![\d.,])(1\d{3}|20\d\d)'?s(?![A-Za-z])/g, (m, y) => plural(yearWords(y)))
  sub(/(?<![\d.,])(1\d{3}|20\d\d)(?!\d|[.,]\d)/g, (m, y, i, s) => {
    const after = s.slice(i + 4), before = s.slice(Math.max(0, i - 24), i), known = YEAR_BEFORE.test(before)
    if (COUNTED.test(after) || (y < 1100 && !known)) return undefined
    const w = /^\s([a-z]{3,}s)\b/.exec(after)
    return !known && w && !NOT_PLURAL.has(w[1]) ? undefined : yearWords(y)
  })
  // The other numbers
  t = t.replace(/(^|[^\d.,])\.(?=\d)/g, '$1 point ').replace(/\bpoint (\d+)/g, (m, d) => 'point ' + digits(d))
  sub(new RegExp(`${NUM}\\.\\d+(?:\\.\\d+)*`, 'g'), (m) => (m.split('.').length > 2 ? m.split('.').map(whole).join(' point ') : decimal(m)))
  sub(/(?<!\d)(\d{1,3}(?:,\d{3})+|\d+)'?s(?![A-Za-z])/g, (m, n) => plural(whole(n)))
  sub(/\d{1,3}(?:,\d{3})+(?!\d)/g, (m) => whole(m))
  sub(/\d+/g, (d) => numberWords(d))
  return t
}
