// Written text -> the words that a person says: abbreviations, money, times, years, ordinals, decimals, telephone numbers,
// letters, accents, brackets. The front end (g2p.js textToPhrases) reads the result. Only the network voice uses it: the
// other voices keep their text reading. US and UK forms; English only.
//   spoken('Dr. Lee paid $2.50 at 7:05.') -> 'Doctor Lee paid two dollars and fifty cents at seven oh five.'
// Test: node geckopeach/tools/spoken-test.mjs
import { numberWords } from './g2p.js'

const TITLES = { dr: 'Doctor', mr: 'Mister', mrs: 'Missus', ms: 'Miz', prof: 'Professor', sr: 'Senior', jr: 'Junior', st: 'Saint', capt: 'Captain', lt: 'Lieutenant', sgt: 'Sergeant', rev: 'Reverend', gen: 'General', hon: 'Honourable' }
const SHORT = { 'e.g.': 'for example', 'i.e.': 'that is', 'etc.': 'etcetera', 'vs.': 'versus', 'approx.': 'approximately', 'dept.': 'department', 'ave.': 'avenue', 'blvd.': 'boulevard', 'rd.': 'road' }
const MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December'
const MSHORT = { jan: 'January', feb: 'February', mar: 'March', apr: 'April', jun: 'June', jul: 'July', aug: 'August', sept: 'September', sep: 'September', oct: 'October', nov: 'November', dec: 'December' }
const UNIT = { km: 'kilometre', cm: 'centimetre', mm: 'millimetre', m: 'metre', kg: 'kilogram', g: 'gram', mg: 'milligram', ml: 'millilitre', l: 'litre', mph: 'miles per hour', 'km/h': 'kilometres per hour', ft: 'feet', lb: 'pound', lbs: 'pound', oz: 'ounce', hz: 'hertz', khz: 'kilohertz', mb: 'megabyte', gb: 'gigabyte', kb: 'kilobyte', hr: 'hour', hrs: 'hour', min: 'minute', mins: 'minute', sec: 'second', secs: 'second' }
const FIXED = new Set(['mph', 'km/h', 'ft', 'hz', 'khz'])
const MONEY = { $: ['dollar', 'cent'], '£': ['pound', 'penny'], '€': ['euro', 'cent'] }
const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }
// Names of the letters as words of the dictionary ("a" alone would be the article).
const LETTER = { A: 'ay' }

const digits = (s) => [...s].map((d) => numberWords(d)).join(' ')
const big = (s) => numberWords(s.replace(/,/g, ''))
export function ordinal(n) {
  const w = numberWords(String(n)).split(' ')
  const l = w.pop()
  return [...w, ORD[l] || (l.endsWith('y') ? l.slice(0, -1) + 'ieth' : l + 'th')].join(' ')
}
export function yearWords(s) {
  const a = +s.slice(0, 2)
  const b = +s.slice(2)
  if (a === 20 && b < 10) return numberWords(s)
  return numberWords(String(a)) + ' ' + (b === 0 ? 'hundred' : b < 10 ? 'oh ' + numberWords(String(b)) : numberWords(String(b)))
}
const decimal = (s) => {
  const [a, b] = s.split('.')
  return big(a || '0') + (b ? ' point ' + digits(b) : '')
}
const spell = (s) => [...s].map((c) => LETTER[c.toUpperCase()] || c.toUpperCase()).join(' ')

// inLexicon(word): is this word (lower case) in the dictionary? Capital letters that are not a word are said one by one.
export function spoken(text, inLexicon = () => false) {
  let t = ' ' + text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o') + ' '
  t = t.replace(/[‘’`]/g, "'").replace(/[“”«»"]/g, ' ').replace(/…/g, '. ')
  t = t.replace(/\r/g, '').replace(/([^\s.,;:!?])[ \t]*\n[ \t]*\n/g, '$1. ').replace(/\s+/g, ' ')
  t = t.replace(/\s*[()[\]{}]\s*/g, ', ').replace(/\s*[–—]+\s*|\s-+\s/g, (m, i, s) => (/\d\s*$/.test(s.slice(0, i)) && /^\d/.test(s.slice(i + m.length)) ? ' to ' : ', '))
  // Abbreviations with a point: the point is not the end of the sentence.
  for (const [k, v] of Object.entries(SHORT)) t = t.replace(new RegExp('(?<![A-Za-z])' + k.replace(/\./g, '\\.') + '(?=(\\s+[A-Z]|\\s*$)?)', 'gi'), (m, next) => v + (next !== undefined && k === 'etc.' ? '.' : ''))
  t = t.replace(/\b([A-Za-z]+)\.(\s+)(?=[A-Z])/g, (m, a, sp) => (TITLES[a.toLowerCase()] && /^[A-Z]/.test(a) ? TITLES[a.toLowerCase()] + sp : m))
  t = t.replace(/\b(Dr|Mr|Mrs|Ms|Prof)(?=\s+[A-Z])/g, (m) => TITLES[m.toLowerCase()])
  t = t.replace(/([a-z]\s+)St\./g, '$1Street')
  t = t.replace(/\bNo\.\s*(?=\d)/g, 'number ').replace(/#\s*(?=\d)/g, 'number ')
  t = t.replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b\.?(?=\s+\d)/g, (m, a) => MSHORT[a.toLowerCase()])
  t = t.replace(/\b([A-HJ-Z])\.(?=\s+[A-Z](?:\.|[a-z]))/g, (m, a) => LETTER[a] || a) // an initial of a name
  // Times. "7:05 p.m." and "7 pm"; the point of "p.m." ends the sentence only at the end or before a capital letter.
  const HALF = '(?:\\s?([ap])(?:\\.m\\.|m\\b))?'
  const half = (x, m, i, all) => (x ? ` ${x.toLowerCase() === 'a' ? 'ay' : 'P'} M${m.endsWith('.') && /^\s*($|[A-Z])/.test(all.slice(i + m.length)) ? '.' : ''}` : '')
  t = t.replace(new RegExp(`\\b(\\d{1,2}):(\\d\\d)(?::(\\d\\d))?(?!\\d)${HALF}`, 'gi'), (m, h, mi, sec, x, i, all) =>
    numberWords(h) + (mi === '00' ? (x ? '' : sec ? ' hundred' : " o'clock") : ' ' + (+mi < 10 ? 'oh ' + numberWords(mi[1]) : numberWords(mi))) + (sec ? ' and ' + numberWords(sec) + ' seconds' : '') + half(x, m, i, all))
  t = t.replace(new RegExp(`(\\d)${HALF.slice(0, -1)}`, 'gi'), (m, d, x, i, all) => d + half(x, m, i, all))
  // Money
  t = t.replace(/([$£€])\s?(\d+(?:,\d{3})*)(\.\d+)?(\s+(?:thousand|million|billion|trillion))?/g, (m, c, a, b, mult) => {
    const [one, part] = MONEY[c]
    if (mult) return `${decimal(a.replace(/,/g, '') + (b || ''))}${mult} ${one}s`
    const n = +a.replace(/,/g, '')
    const p = b && b.length === 3 ? +b.slice(1) : 0
    if (b && b.length !== 3) return `${decimal(a.replace(/,/g, '') + b)} ${one}s`
    const cents = p ? `${numberWords(String(p))} ${p === 1 ? part : part === 'penny' ? 'pence' : part + 's'}` : ''
    return n || !p ? `${big(a)} ${one}${n === 1 ? '' : 's'}${cents ? ' and ' + cents : ''}` : cents
  })
  t = t.replace(/(\d)\s?%/g, '$1 percent').replace(/(\d)\s?°\s?C\b/g, '$1 degrees celsius').replace(/(\d)\s?°\s?F\b/g, '$1 degrees fahrenheit').replace(/(\d)\s?°/g, '$1 degrees')
  t = t.replace(/\s&\s/g, ' and ').replace(/&/g, ' and ').replace(/\s\+\s|(\d)\+(?=\d)/g, '$1 plus ').replace(/\s=\s/g, ' equals ').replace(/(\S)@(\S)/g, '$1 at $2')
  // Telephone numbers: groups of digits with a zero in front or with hyphens, or more than 6 digits.
  t = t.replace(/(?<![\d.,])\+?\d+(?:[ -]\d+)+(?![\d,]|\.\d)/g, (m) => (/(^|[ -])0\d/.test(m) || /\d{3}-\d{3,4}/.test(m) ? m.split(/[ -]/).map((g) => digits(g.replace('+', ''))).join(', ') : m))
  t = t.replace(/(\d)-(?=\d)/g, '$1 to ')
  t = t.replace(/(?<![\d.,])0\d+(?!\d|[.,]\d)/g, digits)
  // Dates and ordinals
  t = t.replace(/\b(\d+)(st|nd|rd|th)\b/gi, (m, n) => ordinal(n))
  t = t.replace(new RegExp(`\\b(${MONTH})\\s+(\\d{1,2})(?![\\d:.]\\d|\\d|\\s+(?:people|[a-z]+s)\\b)`, 'g'), (m, a, d) => (+d >= 1 && +d <= 31 ? `${a} ${ordinal(d)}` : m))
  t = t.replace(new RegExp(`\\b(\\d{1,2})\\s+(${MONTH})\\b`, 'g'), (m, d, a) => (+d >= 1 && +d <= 31 ? `the ${ordinal(d)} of ${a}` : m)).replace(/\bthe the\b/g, 'the')
  t = t.replace(/(?<![\d.,])(1[1-9]\d\d|20\d\d)s\b/g, (m, y) => yearWords(y).replace(/y$/, 'ies').replace(/(hundred|ten)$/, '$1s'))
  t = t.replace(/(?<![\d.,])(1[1-9]\d\d|20\d\d)(?!\d|[.,]\d|\s?(?:percent|degrees|metres|miles|people|dollars|pounds|euros))/g, yearWords)
  // Units, decimals, other numbers
  t = t.replace(/(\d+(?:,\d{3})*(?:\.\d+)?)\s?(km\/h|km|cm|mm|kg|mg|ml|mph|ft|lbs?|oz|khz|hz|mb|gb|kb|hrs?|mins?|secs?|m|g|l)\b(?!')/gi, (m, n, u) => { const w = UNIT[u.toLowerCase()]; return /^[A-Z]$/.test(u) ? m : `${n} ${w}${FIXED.has(u.toLowerCase()) || n === '1' ? '' : 's'}` })
  t = t.replace(/\d+(?:,\d{3})*\.\d+(?:\.\d+)*/g, (m) => (m.split('.').length > 2 ? m.split('.').map(big).join(' point ') : decimal(m.replace(/,/g, ''))))
  t = t.replace(/\d{1,3}(?:,\d{3})+/g, (m) => big(m))
  t = t.replace(/\d+/g, (d) => (d.length > 9 ? digits(d) : numberWords(d)))
  // Letters: U.S., BBC
  t = t.replace(/\b(?:[A-Za-z]\.){2,}(?=(\s+[A-Z]|\s*$)?)/g, (m, end) => spell(m.replace(/\./g, '')) + (end !== undefined && !/^\s+[A-Z]/.test(end) ? '.' : ''))
  t = t.replace(/\b[A-Z]{2,5}\b/g, (m) => (inLexicon(m.toLowerCase()) && !SPELLED.has(m) ? m : spell(m)))
  return t.replace(/\s+([.,;:!?])/g, '$1').replace(/([,;:])(?:\s*,)+/g, '$1').replace(/,(\s*[.!?])/g, '$1').replace(/^[\s,]+/, '').replace(/\s+/g, ' ').trim()
}
// Capitals that are said as letters although the dictionary has a word of the same letters.
const SPELLED = new Set(['US', 'UK', 'EU', 'TV', 'PC', 'ID', 'AI', 'GP', 'MP'])
