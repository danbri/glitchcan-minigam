// Written text -> the words that a person says: abbreviations, letters, accents, brackets, signs; numbers by numbers.js.
// The front end (g2p.js textToPhrases) reads the result. Only the network voice uses it: the other voices keep their text
// reading, but their numbers go through numbers.js too. US and UK forms; English only.
//   spoken('Dr. Lee paid $2.50 at 7:05.') -> 'Doctor Lee paid two dollars and fifty cents at seven oh five.'
// Test: node geckopeach/tools/spoken-test.mjs
import { sayNumbers } from './numbers.js'

const TITLES = { dr: 'Doctor', mr: 'Mister', mrs: 'Missus', ms: 'Miz', prof: 'Professor', sr: 'Senior', jr: 'Junior', st: 'Saint', capt: 'Captain', lt: 'Lieutenant', sgt: 'Sergeant', rev: 'Reverend', gen: 'General', hon: 'Honourable' }
const SHORT = { 'e.g.': 'for example', 'i.e.': 'that is', 'etc.': 'etcetera', 'vs.': 'versus', 'approx.': 'approximately', 'dept.': 'department', 'ave.': 'avenue', 'blvd.': 'boulevard', 'rd.': 'road' }
// Names of the letters as words of the dictionary ("a" alone would be the article).
const LETTER = { A: 'ay' }

const spell = (s) => [...s].map((c) => LETTER[c.toUpperCase()] || c.toUpperCase()).join(' ')

// inLexicon(word): is this word (lower case) in the dictionary? Capital letters that are not a word are said one by one.
export function spoken(text, inLexicon = () => false) {
  let t = ' ' + text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o') + ' '
  t = sayNumbers(t.replace(/[‘’`]/g, "'")).replace(/[“”«»"]/g, ' ').replace(/…/g, '. ')
  t = t.replace(/\r/g, '').replace(/([^\s.,;:!?])[ \t]*\n[ \t]*\n/g, '$1. ').replace(/\s+/g, ' ')
  t = t.replace(/\s*[()[\]{}]\s*/g, ', ').replace(/\s*[–—]+\s*|\s-+\s/g, ', ')
  // Abbreviations with a point: the point is not the end of the sentence.
  for (const [k, v] of Object.entries(SHORT)) t = t.replace(new RegExp('(?<![A-Za-z])' + k.replace(/\./g, '\\.') + '(?=(\\s+[A-Z]|\\s*$)?)', 'gi'), (m, next) => v + (next !== undefined && k === 'etc.' ? '.' : ''))
  t = t.replace(/\b([A-Za-z]+)\.(\s+)(?=[A-Z])/g, (m, a, sp) => (TITLES[a.toLowerCase()] && /^[A-Z]/.test(a) ? TITLES[a.toLowerCase()] + sp : m))
  t = t.replace(/\b(Dr|Mr|Mrs|Ms|Prof)(?=\s+[A-Z])/g, (m) => TITLES[m.toLowerCase()])
  t = t.replace(/([a-z]\s+)St\./g, '$1Street')
  // An initial of a name; not the M of "P M." that numbers.js made.
  t = t.replace(/\b([A-HJ-Z])\.(?=\s+[A-Z](?:\.|[a-z]))/g, (m, a, i, s) => (/\d/.test(text) && /\b(P|ay) $/.test(s.slice(0, i)) ? m : LETTER[a] || a))
  // Signs
  t = t.replace(/\s&\s/g, ' and ').replace(/&/g, ' and ').replace(/\s\+\s/g, ' plus ').replace(/\s=\s/g, ' equals ').replace(/(\S)@(\S)/g, '$1 at $2')
  // Letters: U.S., BBC
  t = t.replace(/\b(?:[A-Za-z]\.){2,}(?=(\s+[A-Z]|\s*$)?)/g, (m, end) => spell(m.replace(/\./g, '')) + (end !== undefined && !/^\s+[A-Z]/.test(end) ? '.' : ''))
  t = t.replace(/\b[A-Z]{2,5}\b/g, (m) => (inLexicon(m.toLowerCase()) && !SPELLED.has(m) ? m : spell(m)))
  return t.replace(/\s+([.,;:!?])/g, '$1').replace(/([,;:])(?:\s*,)+/g, '$1').replace(/,(\s*[.!?])/g, '$1').replace(/^[\s,]+/, '').replace(/\s+/g, ' ').trim()
}
// Capitals that are said as letters although the dictionary has a word of the same letters.
const SPELLED = new Set(['US', 'UK', 'EU', 'TV', 'PC', 'ID', 'AI', 'GP', 'MP'])
