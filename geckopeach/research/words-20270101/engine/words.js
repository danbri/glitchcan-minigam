// More words said right: for the persons with `words: 2`. It stands before and after readText() of geckospeach.js:
//   1. Text      short forms, capitals, links and signs become words
//   2. Words     a small list of exceptions, then words.txt, then known words with new endings, beginnings or parts,
//                then a small network that reads the letters
//   3. Context   words with two pronunciations: "I read", "he read"
// Why, and the measures: research/words-20270101/README.md. Sources of words-more.txt: CMUdict, misaki (Apache-2.0), own entries.
import { Dictionary, VOWELS, addEnding, readText } from './geckospeach.js?v=20261231ask2'

const setOf = (text) => new Set(text.split(' '))
const isVowel = (s) => VOWELS.has(s.replace(/\d/, ''))
const together = (a, b) => a + ' ' + (a.split(' ').pop() === b.split(' ')[0] ? b.split(' ').slice(1).join(' ') : b) // one S in "disservice"
const weaker = (sounds) => sounds.replace(/1/g, '2')

// ==== 1. Text ====

const SHORT = Object.entries({
  'Inc.': 'incorporated', 'Ltd.': 'limited', 'Ltd': 'limited', 'Corp.': 'corporation', 'Bros.': 'brothers', 'Mt.': 'Mount', 'Ft.': 'Fort',
  'Gov.': 'Governor', 'Sen.': 'Senator', 'Col.': 'Colonel', 'Cpl.': 'Corporal', 'Maj.': 'Major', 'Sgt': 'Sergeant', 'Supt.': 'Superintendent',
  'Messrs.': 'messers', 'Messrs': 'messers', 'Mme.': 'Madame', 'Mme': 'Madame', 'Mlle.': 'Mademoiselle', 'govt.': 'government', 'govt': 'government',
  'Jr': 'Junior', 'Sr': 'Senior', 'vs': 'versus', 'etc': 'etcetera', 'approx': 'approximately',
  'dept': 'department', 'w/o': 'without', 'w/': 'with ', 'a.k.a.': 'also known as', 'AKA': 'also known as',
  'Mon.': 'Monday', 'Tues.': 'Tuesday', 'Thurs.': 'Thursday', 'ca.': 'around', 'mins': 'minutes', 'secs': 'seconds',
  'km': 'kilometres', 'cm': 'centimetres', 'kg': 'kilograms', 'mph': 'miles per hour', 'WWI': 'World War One', 'WWII': 'World War Two',
}).map(([a, b]) => [new RegExp(`(?<![\\w.])${a.replace(/[./]/g, '\\$&')}(?![\\w])`, 'g'), b])
const NEEDS_NAME = /^(Col|Gov|Sen|Maj|Mt|Ft)/ // only before a name
const spell = (caps) => [...caps].map((c) => (c === 'A' ? 'ay' : c)).join(' ')
// Capitals that are letters although a small word has the same letters, and capitals that are also a word.
const SPELLED = setOf('UN US UK EU TV PC ID AI GP MP IT OS ER IQ PR HR CD DJ IRA LA DC BA MA PA EA MS AC VAT RAF SAT GED ETA AFC')
const SAID = setOf('NASA NATO UNESCO UNICEF OPEC AIDS LASER RAM PIN SIM ROM COVID BREXIT FIFA UEFA OSHA FEMA ASAP SWAT LEGO IKEA OK NASDAQ FARC DEFRA ' +
  'GIF JPEG SARS PETA NAFTA ASEAN MENSA WIMAX LINUX UNIX ZIP CAPTCHA NORAD RADA OFSTED OFCOM ACAS COBRA CERN BAFTA SCUBA RADAR YOLO')
const KINGS = setOf('henry elizabeth george edward charles james william richard louis benedict pius philip felipe mary napoleon catherine alexander ' +
  'nicholas peter ivan frederick paul john robert francis leo clement gregory innocent urban mehmed murad ramesses ptolemy gustav christian carl karl')
const ROMAN = { II: 2, III: 3, IV: 4, VI: 6, VII: 7, VIII: 8, IX: 9, XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16, XVII: 17, XVIII: 18, XIX: 19, XX: 20, XXI: 21 }
const PARTS = 'part|chapter|phase|act|volume|book|type|class|level|mark|section|stage|title|season|episode|grade|group|division'
const UNIT = /^(MB|GB|KB|TB|KM|CM|MM|KG|HZ|KHZ|MHZ|AM|PM|BN|TN)$/
const nth = (n) => n + (['th', 'st', 'nd', 'rd'][/1.$/.test(n) ? 0 : n % 10] || 'th')
const AFTER_NUMBER = /(\d[ \u00a0-]?|[$£€])$/
const ENDS_OF_NAMES = 'com|org|net|edu|gov|uk|co|io|info|tv|de|fr|eu|au|ca|us|app|dev|ai|html?|php|pdf|txt|js|jpe?g|png|mp[34]|csv|docx?|xlsx?|zip|py|css|json|md|exe'

const ROMAN_AFTER = new RegExp(`\\b([A-Z][a-z]+|${PARTS}) ([IVX]{2,5})\\b(?!')`, 'g')
const IS_PART = new RegExp(`^(${PARTS}|bowl|century|war)$`, 'i')
const LINK = new RegExp(`(?<![\\w@])(?:[\\w-]{2,}\\.)+(?:${ENDS_OF_NAMES})(?:/[\\w\\-./%]*)?(?:\\?\\S*)?(?!\\w)`, 'g')

// Links, signs, short forms and capitals as words that a person says.
export function prepared(text, words) {
  let t = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’`]/g, "'")
  t = t.replace(/\br[eé]sum[eé]\b/gi, (m, i) => (/[^\x00-\x7f]/.test(text.slice(Math.max(0, i - 9), i + 12)) ? "r'esume" : m))
  for (const [from, to] of ['łl', 'ŁL', 'đd', 'ĐD', 'ıi', 'ðd', 'œe']) t = t.replaceAll(from, to)
  t = t.replace(/\[(\w+)\](?=[a-z'])/gi, '$1') // "[i]t's"
  t = t.replace(/þ/g, 'th').replace(/Þ/g, 'Th')
  // www.example.org/news -> example dot org slash news; #TravelTips -> hashtag Travel Tips
  t = t.replace(/\bhttps?:\/\/|\bwww\.(?=\w)/gi, '')
  t = t.replace(LINK, (m) => m.replace(/\?.*$/, '').replace(/[/.]+$/, '').replace(/\./g, ' dot ').replace(/\//g, ' slash ').replace(/[-_]/g, ' '))
  t = t.replace(/@(?=[\w.-]*\.[a-z]{2,4}\b)/g, ' at ').replace(/(?<= at [\w-]+)\.(?=[a-z]{2,4}\b)/g, ' dot ')
  t = t.replace(/(^|\s)@(?=\w)/g, '$1at ').replace(/(^|\s)@(?=\s)/g, '$1at')
  t = t.replace(/\b([CF])#/g, '$1 sharp').replace(/#(?=[A-Za-z])/g, ' hashtag ')
  t = t.replace(/(?<!\d\s?)%/g, ' percent ')
  t = t.replace(/(?<![\d.:,])(\d\d)(?=\s?[ap](\.m\.|m\b))/gi, '$1:00') // "10 p.m.": ten, not one zero
  // rock 'n' roll; re-enter: one word
  t = t.replace(/(\w) '?n' (?=\w)/gi, '$1 an ').replace(/\bre-(?=[a-z]{3})/gi, (m) => m.slice(0, 2) + "'")
  for (const [form, long] of SHORT) {
    t = t.replace(form, (m, i, all) => {
      const rest = all.slice(i + m.length)
      if (AFTER_NUMBER.test(all.slice(0, i)) || (NEEDS_NAME.test(m) && !/^\s*[A-Z\d]/.test(rest))) return m
      return long + (/^(Inc|Ltd|Corp|Bros|Mon|Tues|Thurs)\.$/.test(m) && /^["')]*(\s*$|\s+["'(]*[A-Z])/.test(rest) && !/^\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.test(rest) ? '.' : '') // the end of a sentence
    })
  }
  t = t.replace(/\b([Ff]ig|[Vv]ol|[Nn]o|pp)\.\s?(?=\d)/g, (m, a) => ({ fig: 'figure ', vol: 'volume ', no: 'number ', pp: 'pages ' })[a.toLowerCase()]) // not "the answer is no."
  t = t.replace(/([A-Z][a-z]+\s)(Dr|St)\b(?!\.?\s[A-Z])\.?/g, (m, name, x) => name + (x === 'Dr' ? 'Drive' : 'Street')).replace(/\bSt(?=\s[A-Z])/g, 'Saint')
  t = t.replace(/\b([A-Z][a-z]+ )(Rd|Ave|Blvd)\b\.?/g, (m, a, b) => a + { Rd: 'Road', Ave: 'Avenue', Blvd: 'Boulevard' }[b])
  // Henry VIII, World War II, part IV
  t = t.replace(ROMAN_AFTER, (m, name, n) => (!ROMAN[n] || /^(The|An?|His|Her|Your|On)$/.test(name) || n === 'XX' && !KINGS.has(name.toLowerCase()) && !IS_PART.test(name) ? m : `${name} ${KINGS.has(name.toLowerCase()) ? 'the ' + nth(ROMAN[n]) : ROMAN[n]}`))
  t = t.replace(/\b(Henry|Charles|George|Edward|Louis|Philip|James) V\b/g, '$1 the 5th')
  // YouTube, SpaceX: two words, if the whole is not known
  t = t.replace(/\b[A-Za-z]*[a-z][A-Z][A-Za-z]*\b/g, (m) => (words.known(m.toLowerCase()) || /^(Ma?c|O|De|Le|La|Di|Du|Van|Fitz)[A-Z][a-z]+$/.test(m) ? m : m.replace(/([a-z])(?=[A-Z])/g, '$1 ')))
  t = t.replace(/(^|[.!?] +)IT(?= (was|is|may|will|would|has|can|could|all)\b)|\bIT(?='S\b)/g, '$1It') // "IT was nice", not "IT" the trade
  // Capitals. In a line of capitals ("DO NOT TOUCH") all are words.
  const capitals = t.match(/\b[A-Z]{2,}\b/g) || []
  const loud = capitals.filter((c) => c.length > 3 && !SAID.has(c) && words.listed(c.toLowerCase())).length > 1
  return t.replace(/\b([A-Z]{2,})('?s)?\b(?![a-z])/g, (m, c, s = '', i, all) => {
    if (UNIT.test(c) && AFTER_NUMBER.test(all.slice(0, i))) return m
    const low = c.toLowerCase()
    // "JUST DO IT": a small word between other words in capitals
    const beside = SPELLED.has(c) && words.listed(low) && [/\b([A-Z']{2,})\s$/.exec(all.slice(Math.max(0, i - 20), i)), /^\s([A-Z']{2,})\b/.exec(all.slice(i + m.length, i + 40))].some((x) => x && !SPELLED.has(x[1]) && words.listed(x[1].toLowerCase()))
    const word = SAID.has(c) || (words.listed(low) && !(SPELLED.has(c) && !loud && !beside)) || (c.length > 5 && /[AEIOUY]/.test(c))
    if (word) return c === 'US' ? 'us' : m // readText() spells US
    return spell(c) + (s ? "'z" : '')
  })
}

// ==== 2. Words ====

// Endings that any known word can take. [ending, other ends of the known word: "-" = the word without the ending]
const MORE_ENDINGS = [["'s"], ["s'"], ['ies', 'y'], ['ied', 'y'], ['iest', 'y'], ['ier', 'y'], ['ily', 'y'], ['iness', 'y'], ['es', '', 'e'], ['s', ''], ['ed', '', 'e'],
  ['ing', '', 'e'], ['in', 'ing'], ['er', '', 'e'], ['ers', '', 'e'], ['est', '', 'e'], ['ly', '', 'le'], ['ness', ''], ['less', ''], ['ful', ''], ['fully', ''], ['ish', '', 'e'],
  ['eth', '', 'e'], ['able', '', 'e'], ['ably', '', 'e'], ['like', ''], ['shire', ''], ['ship', ''], ['hood', ''], ['ward', ''], ['wards', ''], ['some', ''], ['ism', ''], ['ist', ''], ['y', '', 'e'],
  ["'ll", ''], ["'d", ''], ["'ve", ''], ["'re", ''], ["n't", ''], ['man', ''], ['men', '']]
const ADDED = {
  iest: ' AH S T', est: ' AH S T', ier: ' ER', ily: ' AH L IY', iness: ' N AH S', less: ' L AH S', ful: ' F AH L', fully: ' F AH L IY', ish: ' IH SH', eth: ' IH TH',
  able: ' AH B AH L', ably: ' AH B L IY', like: ' L AY2 K', shire: ' SH ER', ship: ' SH IH2 P', hood: ' HH UH2 D', ward: ' W ER D', wards: ' W ER D Z', some: ' S AH M', ism: ' IH2 Z AH M',
  ist: ' IH S T', y: ' IY', men: ' M IH N', "n't": ' AH N T', in: '',
}
function withEnding(sounds, ending, base = '') {
  const last = sounds.split(' ').pop()
  if (ending === 'in') return sounds.replace(/NG$/, 'N')
  if (ending === 'ily') return sounds.replace(/ IY\d$/, '') + ADDED.ily
  if (ending === 'iest' || ending === 'ier' || ending === 'iness') return sounds + ADDED[ending]
  if (ending === 'ies') ending = 's'
  if (ending === 'ied') ending = 'ed'
  if (ending === 'ly' && /L$/.test(sounds)) return (base.endsWith('le') ? sounds.replace(/ AH\d? L$/, ' L') : sounds) + ' IY' // gently, fully
  if (ending === 'ly' && base.endsWith('ate')) return sounds.replace(/EY\d T$/, 'AH T') + ' L IY' // desperately
  if (ending === 'ly' && /[^i]ed$/.test(base)) return sounds.replace(/(?<! [IA]H\d?) D$/, ' IH D') + ' L IY' // supposedly
  if (ending === "'ll") return sounds + (isVowel(last) ? ' L' : ' AH0 L')
  if (ending === "'d") return sounds + (isVowel(last) ? ' D' : ' AH0 D')
  if (ending === "'ve") return sounds + (isVowel(last) ? ' V' : ' AH0 V')
  if (ending === "'re") return sounds + (isVowel(last) ? ' R' : ' ER0')
  return sounds + (ADDED[ending] ?? addEnding(sounds, ending).slice(sounds.length))
}
// British spelling -> the one of words.txt: organised, favourite, centre, travelled, paediatric
const BRITISH = [[/is(?=(e|ed|es|er|ers|ing|ation|ations|able)$)/, 'iz'], [/ys(?=(e|ed|es|ing)$)/, 'yz'], [/our/, 'or'], [/([bt])re(?=(s|d)?$)/, '$1er'], [/ll(?=(ed|ing|er|ers)$)/, 'l'],
  [/ogue(?=s?$)/, 'og'], [/ence(?=s?$)/, 'ense'], [/ae|oe/, 'e'], [/ph/, 'f'], [/mme(?=s?$)/, 'm'], [/grey/, 'gray'], [/ck/, 'k']]
const BEGINNINGS = Object.entries({
  counter: 'K AW2 N T ER0', inter: 'IH2 N T ER0', under: 'AH2 N D ER0', super: 'S UW2 P ER0', hyper: 'HH AY2 P ER0', ultra: 'AH2 L T R AH0', micro: 'M AY2 K R OW0',
  multi: 'M AH2 L T IY0', cyber: 'S AY2 B ER0', electro: 'IH0 L EH2 K T R OW0', over: 'OW2 V ER0', anti: 'AE2 N T IY0', semi: 'S EH2 M IY0', photo: 'F OW2 T OW0', fore: 'F AO2 R',
  non: 'N AA2 N', mis: 'M IH2 S', dis: 'D IH2 S', out: 'AW2 T', sub: 'S AH2 B', pre: 'P R IY2', pro: 'P R OW2', un: 'AH2 N', re: 'R IY2', de: 'D IY2', co: 'K OW2', bio: 'B AY2 OW0', eco: 'IY2 K OW0',
})

const ONE_WORD = /(ally|ily|ical|ics?|ions?|ity|ians?|ants?|ents?|ances?|ences?|age|ates?|ator|ory|ous|ose|dom|ies|ive|ism|als?|ar|um|us|ia|ana|nes|led|ken|ore|ted)$/
const SHORT_SECOND = setOf('man men way ways day days box car cup hat bag bar boy bed end eye guy hub job key kit lot map mix net off out own pad pay pen pet pie pin pit pop pot put rod run set sun top tip toy tub up')

export class Words {
  constructor(text, more, network) {
    if (!more.startsWith('sometimes ')) throw new Error('words-more.txt is not the word list')
    this.list = typeof text === 'string' ? new Dictionary(text) : text
    this.more = new Map(more.trim().split('\n').map((line) => [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1)]))
    this.letters = network && new Letters(network)
    this.found = new Map()
  }
  listed(word) {
    return this.more.get(word) || this.list.sounds(word)
  }
  sounds(word) {
    return this.known(word) || this.read(word)
  }
  // '' = not in the lists, also not with a new ending or as two known parts
  known(word) {
    if (!this.found.has(word)) this.found.set(word, this.look(word))
    return this.found.get(word)
  }
  look(word) {
    const again = /^re'(.{3,})$/.exec(word) // "re-enter"
    if (again) return this.sounds(again[1]).split(' / ').map((form) => 'R IY2 ' + form).join(' / ')
    const old = this.list.sounds(word)
    const repaired = this.more.get(word) || this.repaired(word)
    if (repaired && old && plain(repaired) === plain(old)) return old // only another weak vowel
    const short = this.listed(word.replace(/(nt|[vr]e)$/, (m) => (m === 'nt' ? "n't" : "'" + m))) // havent, wouldve
    return repaired || old || short || this.ended(word) || this.british(word) || this.begun(word) || this.joined(word)
  }
  // "updates", if "update" is in the small list; "records": both forms of "record"
  repaired(word) {
    if (this.list.sounds(word) && !/(s|'|ed|ing|ly|ness)$/.test(word)) return '' // not unit + y, undertake + r
    return this.ended(word, (base) => (this.list.line(base) && this.more.get(base)) || (word === base + 's' && this.list.line(base).includes(' / ') && this.list.line(base).split(' +')[0]))
  }
  ended(word, known = (base) => this.more.get(base) || this.list.sounds(base)) {
    for (const [ending, ...ends] of MORE_ENDINGS) {
      if (!word.endsWith(ending) || word.length < ending.length + 2) continue
      const stem = word.slice(0, -ending.length)
      const bases = (ends.length ? ends : ['']).map((e) => stem + e)
      if (/^(ed|ing|er|ers|est|y|ish)$/.test(ending) && /([b-df-hj-np-tvz])\1$/.test(stem)) bases.unshift(stem.slice(0, -1)) // stopped
      if (ends.length > 1 && ends[1] === 'e' && /(^|[^aeiou])[aeiouy][b-df-hj-np-tvz]$|[vcu]$|[rnl]s$/.test(stem)) bases.reverse() // gaped: gape, not gap
      if (ending === 'es' && !/(s|x|z|ch|sh|o)$/.test(stem)) bases.shift()
      for (const base of bases) {
        if (base.length < (/^'/.test(ending) ? 1 : 3)) continue
        const sounds = known(base)
        if (!sounds) continue
        const [noun, verb] = sounds.split(' / ')
        const add = (form) => withEnding(form, ending, base)
        if (!verb) return add(noun)
        if (/^(ed|ied|ing|in|er|ers|able|eth)$/.test(ending)) return add(verb)
        return /^(e?s|ies)$/.test(ending) ? add(noun) + ' / ' + add(verb) : add(noun)
      }
    }
    return ''
  }
  british(word) {
    for (const [from, to] of BRITISH) {
      const other = from.test(word) && word.replace(from, to)
      const sounds = other && (this.more.get(other) || this.list.sounds(other) || this.ended(other))
      if (sounds) return sounds
    }
    return ''
  }
  begun(word) {
    for (const [start, sounds] of BEGINNINGS) {
      const rest = word.slice(start.length)
      if (!word.startsWith(start) || rest.length < (/^(re|de|co|dis|mis|pre|pro)$/.test(start) ? 5 : 4)) continue
      const known = this.more.get(rest) || this.list.sounds(rest) || this.ended(rest)
      if (!known) continue
      const short = /^(super|micro|cyber|photo|fore|out|sub)$/.test(start) && known.match(/\d/g)?.length === 1 // "superfood": the first part is strong
      return short ? together(sounds.replace('2', '1'), weaker(known)) : together(sounds, known.split(' / ').pop())
    }
    return ''
  }
  // Two known words in one: "postcode", not "pessimistic-ally". The first has the stress.
  joined(word) {
    if (/'/.test(word) || word.length < 7 || ONE_WORD.test(word)) return ''
    const middle = word.length / 2
    const places = Array.from({ length: word.length - 5 }, (_, i) => i + 3).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))
    for (const k of places) {
      const [a, b] = [word.slice(0, k), word.slice(k)]
      if (b.length < 4 && !SHORT_SECOND.has(b)) continue
      const first = this.list.line(a).split(' +')[0].split(' / ')[0]
      const second = first && this.list.sounds(b)
      if (second) return together(first, weaker(second.split(' / ')[0]))
    }
    return ''
  }
  // A word that is in no list: by its letters.
  read(word) {
    if (word.endsWith("'z")) return this.sounds(word.slice(0, -2)) + ' Z'
    const ending = ["'s", "'ll", "'d", "'ve"].find((e) => word.endsWith(e) && word.length > e.length)
    if (ending) return withEnding(this.sounds(word.slice(0, -ending.length)), ending)
    const o = /^(o|d|l)'(.{2,})$/.exec(word)
    if (o) return { o: 'OW0 ', d: 'D ', l: 'L ' }[o[1]] + this.sounds(o[2])
    const w = word.replace(/[^a-z]/g, '')
    if (!w) return ''
    if (!/[aeiouy]/.test(w)) return [...w].map((c) => this.list.sounds(c)).join(' ').replace(/1(?=.*1)/g, '2') // "html"
    return this.letters ? this.letters.say(w) : ''
  }
}

const plain = (sounds) => sounds.replace(/[02]/g, '').replace(/\bIH\b/g, 'AH')

// A small network: from the last letter to the first, each letter gives 0 to 3 sounds. It sees 5 letters on each side, its last
// three answers and if the word already has its stress. tools: research/words-20270101/scripts/lts-*.py
const SIDE = 5
class Letters {
  constructor(buffer) {
    const bytes = new Uint8Array(buffer)
    const start = bytes.indexOf(10) + 1
    const { size, answers } = JSON.parse(new TextDecoder().decode(bytes.subarray(0, start)))
    const numbers = new Float32Array(buffer.slice(start, start + 4 * (3 * size + answers.length)))
    let at = 0
    const take = (n) => numbers.subarray(at, (at += n))
    ;[this.scale, this.offset, this.scale2, this.offset2] = [take(size), take(size), take(size), take(answers.length)]
    const weights = new Int8Array(buffer, start + 4 * at)
    this.size = size
    this.second = weights.length - size * answers.length
    this.weights = weights
    this.answers = answers
  }
  say(word) {
    const { size, answers, weights, second } = this
    const n = answers.length
    const code = (i) => (i < 0 || i >= word.length ? 26 : word.charCodeAt(i) - 97)
    const LETTERS_IN = (2 * SIDE + 1) * 27
    let last = [n, n, n]
    let stressed = 0
    let vowels = 0
    const out = []
    for (let i = word.length - 1; i >= 0; i--) {
      const rows = last.map((a, k) => LETTERS_IN + k * (n + 1) + a)
      for (let k = 0; k <= 2 * SIDE; k++) rows.push(27 * k + code(i + k - SIDE))
      const after = LETTERS_IN + 3 * (n + 1)
      rows.push(after + stressed, after + 2 + Math.min(5, (word.slice(0, i).match(/[aeiouy]+/g) || []).length), after + 8 + Math.min(3, vowels))
      const hidden = Array.from({ length: size }, (_, h) => {
        const x = rows.reduce((sum, r) => sum + weights[r * size + h], 0) * this.scale[h] + this.offset[h]
        return x > 0 ? x * this.scale2[h] : 0
      })
      let best = 0
      let most = -Infinity
      for (let a = 0; a < n; a++) {
        let x = this.offset2[a]
        for (let h = 0; h < size; h++) if (hidden[h]) x += hidden[h] * weights[second + h * n + a]
        if (x > most) [most, best] = [x, a]
      }
      out.unshift(answers[best])
      last = [best, last[0], last[1]]
      if (answers[best].includes('1')) stressed = 1
      if (/\d/.test(answers[best])) vowels++
    }
    const sounds = out.filter((s) => s).join(' ')
    return /1/.test(sounds) ? sounds : sounds.replace(/[02]/, '1')
  }
}

// ==== 3. Context ====
// Words with two pronunciations, from the words beside them. Each test answers only if it sees a sign. Without a sign: the form that
// counts show to be the more usual one. Not always right: research/words-20270101/README.md, "Second round".

const OBJECT = setOf('the a an it them him her me us this that these those my your his our their its all')
const A = setOf('a an the this these those my your his her its our their some any no every each another whose what such')
const HELP = setOf("will would can could shall should may might must do does did don't doesn't didn't won't can't cannot couldn't wouldn't shouldn't")
const BEFORE_VERB = setOf("i we you they please let's helped helping i'll we'll you'll they'll he'll she'll it'll that'll who'll i'd we'd you'd they'd he'd she'd let help helps")
const PLACE = setOf('of in on at by for with from into about without under over after before between during through against like than as per via')
const BE = setOf("is are was were be been being am i'm you're we're they're he's she's it's that's there's isn't aren't wasn't weren't")
const HAVE = setOf("have has had having i've we've you've they've haven't hasn't hadn't")
const SKIPPED = setOf('not never always also often just only even still then ever usually sometimes soon both half now already instead later rather')
const QUESTION = setOf('what where when why how which who and but so or')
const ENDS = setOf('is was are were has have had will would can could may might should must do does did and or but that which who than if when because while until so')
const NUMBER = /^(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[a-z]+teen|(twen|thir|for|fif|six|seven|eigh|nine)ty|hundred|thousand|million|billion|about|around)$/
const MAKE = setOf('let make makes made help helps helped see saw watch watched hear heard have had')
const NO_ADVERB = /^(family|italy|july|supply|reply|ally|assembly|rally|emily|kelly|sally|molly|billy|lily|holly|polly|bully|belly|jelly|daily)$/
const isMany = (w) => /[^su']s$/.test(w) && !BE.has(w) && !/^(this|his|has|does|as|perhaps|always|besides|sometimes|towards|let's)$/.test(w) || /^(people|men|women|children|police|many|few|others|most|all)$/.test(w)
const isOwner = (w) => /('s|s')$/.test(w) && !BE.has(w) && !/^(let's|what's|who's|where's|here's|how's)$/.test(w)
// Endings and words of adjectives: after them comes a noun.
const ADJECTIVE = /...(al|ive|ous|ic|ful|ary|able|ible|less|ish|ical)$|^(good|great|better|best|new|old|own|big|huge|large|small|little|long|short|high|low|full|first|second|third|last|next|other|same|many|more|most|much|less|few|several|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|million|hundreds|thousands|young|human|private|public|daily|happy|whole|entire|different|recent|current|modern|early|late|strong|weak|hard|free|fair|heavy|moderate|regular|frequent|constant|widespread|common|proper|improper|increased|suggested|excellent|extensive|live|secret|dual|single|joint|mixed|green|red|black|white|open|clear|simple|normal|busy|quiet|rich|poor|bad|worse|worst|real|true|sudden|sharp|steep|slight|rapid|further|similar|popular|particular|certain|special|separate|percent|billion|dollar|past|present|gay|shared|[a-z]+iest|[a-z]{3,}est)$/

function placeOf(words, i) {
  const at = (j) => words[j]?.lower || ''
  let k = i - 1
  while (k >= 0 && (SKIPPED.has(at(k)) || /..ly$/.test(at(k)) && !NO_ADVERB.test(at(k)))) k--
  if (at(k) === 'longer' && at(k - 1) === 'no') k -= 2 // "no longer lives"
  const word = at(i)
  const after = at(i + 1)
  const before = at(k)
  // "Does he live", "What did the old band use": a question before its verb
  const asks = (list) => {
    if (/^(i|you|he|she|it|we|they)$/.test(before)) return list.has(at(k - 1))
    if (PLACE.has(before)) return false
    for (let j = k - 1; j >= Math.max(0, k - 5); j--) {
      if (list.has(at(j))) return (j === 0 || QUESTION.has(at(j - 1)) || /^(what|where|when|why|how|which)$/.test(at(0)) && j < 5 && !/^(i|you|he|she|it|we|they|there)$/.test(at(j - 1))) && !/^(i|you|he|she|it|we|they)$/.test(at(j + 1))
      if (PLACE.has(at(j)) || BE.has(at(j)) || HAVE.has(at(j)) || at(j) === 'to') return false
    }
    return false
  }
  const time = /^(this|that|last|next|every|each)$/.test(after) && /^(morning|afternoon|evening|week|month|season|year|time|day|spring|summer|autumn|fall|winter)$/.test(at(i + 2))
  return {
    words, i, k, at, word, before, after, asks, many: /[^s]s$/.test(word), first: k < 0,
    closed: !after || time || PLACE.has(after) || ENDS.has(after), // nothing for a verb to act on
    near: (list, n = 4) => words.slice(Math.max(0, i - n), i).some((w) => list.test(w.lower)),
    around: (list) => words.slice(Math.max(0, i - 20), i + 20).some((w) => w !== words[i] && list.test(w.lower)),
    later: (list, n = 4) => words.slice(i + 1, i + 1 + n).some((w) => list.test(w.lower)),
  }
}

const MODAL = setOf("to will would can could shall should may might must do does did don't doesn't didn't won't can't cannot couldn't wouldn't shouldn't please let's let i'll we'll you'll they'll he'll she'll")
const TO_NOUN = /^(due|exposed|subjected|addicted|allergic|opposed|according|related|relates?|refers?|similar|next|close|contrary|thanks|respect|response|reply|prior|access|attributed|introduced|promoted|contributes?|contributed|resistant|equivalent|returned|changed|attention|led|leads|put|turn|turned|turning|contributions?|donations?|reaction|damage|opposition)$/
const VERB_FIRST = setOf('use uses refuse refuses excuse produce convert combine')
const MANY_VERB = setOf('uses presents proceeds conducts refuses recalls increases converts permits produces excuses')
const VERB_MOSTLY = setOf('use uses refuse refuses produce reject permit exploit convert coordinate construct increase increases decrease decreases suspect attribute combine combines compress converse isolate discard invert transform')

// "verb" or "noun". many: a form with -s ("records"). Measured on sentences with labels of people: scripts/gold.py.
function kindOf(s) {
  const { words, i, k, at, word, before, after, many, closed } = s
  const before2 = at(k - 1)
  const ate = /ate$/.test(word) // also an adjective: "a moderate wind"
  const one = before && !isMany(before) && !/^(and|or|then|but)$/.test(before) // one thing before it: "the price", "Japan"
  // 1. Single words
  if (/^(house|mouth)$/.test(word) && (closed || !(MODAL.has(before) || /^(i|we|you|they|and|or)$/.test(before)) || !(OBJECT.has(after) || isMany(after) || NUMBER.test(after)))) return 'noun'
  if (word === 'graduate' && /^(school|student|program|degree)s?$/.test(after)) return 'noun'
  if (word === 'refuse' && after === 'to') return 'verb'
  if (/^permits?$/.test(word) && /^(time|weather|space|law)$/.test(before)) return 'verb'
  if (/^(in|de)creases$/.test(word) && (/^(these|those|many)$/.test(before2) || /^(price|tax|pay|wage|salary|rent|fare|rate)$/.test(before) && !s.near(/^(as|when|if|while|until)$/))) return 'noun'
  // 2. "from house to house", "due to abuse"; "to use"
  if (before === 'to') return many || before2 === word || at(k - 2) === 'from' || TO_NOUN.test(before2) || word === 'moderate' && (!closed && !OBJECT.has(after) || /^(low|light|mild|weak|minor|small|limited)$/.test(before2)) ? 'noun' : 'verb'
  if (!many && (/^(him|me|us|them|it|you|everyone)$/.test(before) || before === 'her' && OBJECT.has(after)) && word !== 'perfect' && MAKE.has(before2)) return 'verb' // "let him use"
  if (before === 'better' && /^(had|you'd|i'd|we'd|they'd|he'd|she'd)$/.test(before2)) return 'verb'
  // 3. "the people who use", "the tools that use", "that use"
  if (before === 'who') return 'verb'
  if (before === 'which' && many) return HELP.has(after) || BE.has(after) || HAVE.has(after) ? 'noun' : 'verb'
  if (before === 'that' && many && (OBJECT.has(after) || MANY_VERB.has(word))) return 'verb'
  if (/^(which|that)$/.test(before) && !many) return !closed && isMany(before2) || OBJECT.has(after) && k > 0 ? 'verb' : 'noun'
  // 4. The word before it
  if (ADJECTIVE.test(before) || ate && /^(so|very|too|how|quite|as)$/.test(before) || many && /^(all|both)$/.test(before) || before === 'one' && NUMBER.test(before2)) return 'noun'
  if (HELP.has(before)) return many ? 'noun' : 'verb'
  if (many && /^(this|each|another|one|everyone|everything|nobody|someone)$/.test(before)) return 'verb'
  if (before !== 'that' && A.has(before) || isOwner(before)) return 'noun'
  if (BEFORE_VERB.has(before)) return many ? 'noun' : 'verb'
  if (/^(he|she|it)$/.test(before)) return many || OBJECT.has(after) ? 'verb' : 'noun'
  if (!many && !ate && s.asks(HELP)) return 'verb'
  if (/^(as|than)$/.test(before) && OBJECT.has(after) && after !== 'that') return 'verb' // "as well as increase them"
  if (PLACE.has(before) || BE.has(before) || HAVE.has(before)) return 'noun'
  // 5. The word after it
  if (OBJECT.has(after) && !closed && before !== 'of' && !(many && after === 'that')) return 'verb'
  if (many && one) {
    if (!closed && (k === 0 && !/(ese|sh|[^p]ian|ican|erman)$/.test(before) || A.has(before2))) return 'verb' // "Copper conducts electricity"
    if (/^(every|each)$/.test(before2) || k === 1 && A.has(at(0)) && /^(from|with|to|towards|easily|that|when|if|as)$/.test(after)) return 'verb'
  }
  // "to write and record songs"
  if (/^(and|or|then)$/.test(before) && !ate && !many && !closed && words.slice(Math.max(0, i - 9), i - 1).some((w) => /^(to|will|would|can|could|should|must|may|might|let's|please)$/.test(w.lower))) return 'verb'
  if (isMany(before) && !many && (after === 'that' || NUMBER.test(after) || word === 'use' && !closed)) return 'verb' // "experts estimate that"
  if (one && !many && /^[a-z]+$/.test(before) && !s.near(/^and$/)) return 'noun' // "the drug use"
  if (!before && closed) return 'noun'
  if (!before && VERB_FIRST.has(word)) return 'verb'
  return VERB_MOSTLY.has(word) ? 'verb' : 'noun' // no sign: the more usual one
}

const PAST = /^(was|were|had|did|said|ago|yesterday|once|thought|knew|saw|found|told|went|came|got|took|gave|felt|made|sat|youth|childhood|[a-z]{2,}[^aeiou]ed)$/
const OFTEN = /^(every|each|when|whenever|while|often|always|usually|sometimes|never|rarely|seldom|more|if|before|until|as|daily|regularly|mostly|normally|week|month|now|hope)$/
const ALIVE = setOf('music show shows broadcast broadcasts wire wires coverage stream streams streaming audience bait ammunition performance performances album albums recording recordings ' +
  'band event events footage webcast webcasts demonstration demonstrations link report reports tv television action animals animal birds fish chat updates update concert concerts video feed rounds round stock version versions oak oaks entertainment studio')
const LEAD_THING = setOf('pipe pipes paint pencil pencils pellet pellets poisoning weight weights shot acid mine mines mining ore sheet roof coffin bullet bullets glass')
const TORN = /^(sleeve|shirt|trousers|jeans|dress|coat|jacket|fabric|cloth|curtains?|paper|page|muscle|ligament|tendon|cartilage|meniscus|acl|knee|tissue|skin|sail|tent|net|bag)$/
const ARROW = /^(arrows?|violin|violinist|cello|fiddle|archer|archers|archery|ribbon|ribbons|hair|strings?|tied?|tying|shoots?|shot|shooting)$/

// The same letters, two words: the place -> sounds
const TWO = {
  read(s) {
    const { before, k, at, after, words, first, i } = s
    const [now, past] = ['R IY1 D', 'R EH1 D']
    if (MODAL.has(before)) return now // "I have to read"
    if (after === 'by' || before === 'sooner' || HAVE.has(before) || BE.has(before) || s.asks(HAVE)) return past // "Have you ever read"
    if (s.asks(HELP) || /^(him|her|me|us|them|you|everyone|students|children)$/.test(before) && MAKE.has(at(k - 1))) return now
    if (first && at(i - 1) !== 'never' || /^(a|an)$/.test(before) || ADJECTIVE.test(before) && A.has(at(k - 1)) || /^(memory|mode|access|file|files)$/.test(at(i + 2))) return now // "a good read"
    if (/^(just|also|never|recently|finally|already)$/.test(at(i - 1))) return past // "I just read that"
    if (/^(people|children|students|kids)$/.test(before) && !s.around(PAST)) return now
    if (/^(i|we|you|they)$/.test(before)) {
      // "I read it yesterday", "I read a book": once. "I read books", "I read it every day": often
      if (s.around(PAST)) return past
      return before !== 'you' && /^(the|an?|your|his|her|this|that|it|about|through|one|some|many|my|somewhere|all)$|^[a-z]+(teen|[xvgnr]ty|fifty|eighty)$/.test(after) && at(i + 2) !== 'lot' && !s.around(OFTEN) && at(k - 1) !== 'that' ? past : now
    }
    // "You can buy and read", "Sit down and read", not "He went to bed and read"
    if (/^(and|or|nor|neither|then|but|about)$/.test(before) && (words.slice(Math.max(0, k - 20), k).some((w, j, part) => MODAL.has(w.lower) && (w.lower !== 'to' || !/^(bed|school|work|church|town|him|her|me|us|them|you|it|the|my|his|a|and|or)$/.test(part[j + 1]?.lower || ''))) || /^(sit|stand|take|come|go|open|get|stop|buy|turn|lie)$/.test(at(0)))) return now
    return past
  },
  live(s) {
    const { before, after, k, at, words, i } = s
    const [now, verb] = ['L AY1 V', 'L IH1 V']
    if (MODAL.has(before) || /^(who|that|we|you|they|i)$/.test(before) || s.asks(HELP)) return verb
    if (A.has(before) || BE.has(before) || isOwner(before) || /^(very|broadcast|perform|performs|performed|performing|play|plays|played|playing|sing|sang|singing|stream|streamed|recorded|record|watch|watched|watching|heard|seen|shown|show|appear|appeared|going|go|goes|went|with|of|or|by|for|on)$/.test(before) && !/^(in|with|there|here)$/.test(after)) return now
    if (s.closed && !/^(in|with|there|here|on)$/.test(after) && s.near(/^(broadcast|watch|watched|perform|performed|play|played|sing|sang|seen|saw|see|heard|stream|streamed|record|recorded)$/, 6)) return now // "I watched the concert live"
    if ((NUMBER.test(before) || /^(of|for|with|by|from|new|ever|first|only|several|some|more)$/.test(before)) && !s.closed && !/^(life|long|free|well|up|down|out|here|there|alone|together|near|next|longer)$/.test(after)) return now
    if (k < 2 && /^[A-Z][^']*$/.test(words[k]?.text) && !isMany(before) && !/(sh|ch|ese)$|^(there|here|these|those|who|i|you|we|they|both|some|and)$/.test(before) && /^(at|in|on|from)$/.test(after) && (k < 1 || /^[A-Z]/.test(words[0].text) && !A.has(at(0)))) return now // "Adele live at Wembley"
    if (s.later(/^(television|tv|air|stage|radio|camera)$/, 3) && /^(on|from)$/.test(after)) return now
    if (words[i].text[0] === 'L' && i > 0) return now
    return ALIVE.has(after) ? now : verb
  },
  lives(s) {
    const { before, after } = s
    if (!/^(nearby|alone|together)$/.test(after) && (A.has(before) && !/^(this|each|another)$/.test(before) || PLACE.has(before) || isOwner(before) || ADJECTIVE.test(before) || NUMBER.test(before) && before !== 'one' ||
      /^(save|saves|saved|saving|lose|lost|losing|claim|claimed|live|lived|lead|led|risk|risked|risking|change|changed|changing|ruin|ruined|spend|spent|take|took|taken|taking|cost|costs|sex|love|longer|richer|everyday|individualized)$/.test(before))) return 'L AY1 V Z'
    return 'L IH1 V Z'
  },
  use(s) {
    const { before, after, closed } = s
    if (after === 'of' || s.near(/^of$/, 3) && ADJECTIVE.test(before)) return 'Y UW1 S'
    if (/^(what|where|when|how|why)$/.test(s.at(0)) && !after && !A.has(before) || before === 'whom' || s.first || /^[A-Z]{2,}$/.test(s.words[s.i - 1]?.text)) return 'Y UW1 Z' // "the chips the NFL use"
    return /^(drug|drugs|police|military|land|term|water|energy|tobacco|alcohol|marijuana|home|internet|phone|force|no|in)$/.test(before) || kindOf(s) === 'noun' ? 'Y UW1 S' : 'Y UW1 Z'
  },
  lead: ({ before, after }) => (/^(of|red|white|molten|contains?|containing)$/.test(before) || LEAD_THING.has(after) ? 'L EH1 D' : 'L IY1 D'),
  // "the clocks wind up", not "where does wind come from"
  wind: ({ before, after, asks, closed, first }) => ((MODAL.has(before) && !/^(do|does|did)$/.test(before) || /^(i|we|you|they)$/.test(before) || first) && (before !== 'to' || !closed || /^(up|down)$/.test(after)) && (OBJECT.has(after) || /^(up|down|through|around|back)$/.test(after)) ? 'W AY1 N D' : 'W IH1 N D'),
  winds: ({ before, after }) => (/^(he|she|it|which|that|road|path|river|stream|trail|and)$/.test(before) && /^(its|up|down|through|around|along|round|the)$/.test(after) ? 'W AY1 N D Z' : 'W IH1 N D Z'),
  proceeds: ({ before, after }) => (A.has(before) || PLACE.has(before) || /^(from|of)$/.test(after) ? 'P R OW1 S IY2 D Z' : 'P R AH0 S IY1 D Z'),
  // "She wound my leg with a bandage": with a person before it, "wound" is the past of "wind"
  wound: ({ before, after, later }) => (!A.has(before) && !ADJECTIVE.test(before) && !MODAL.has(before) && (/^(up|upward|upwards|down|round|around|through|tightly|along|back|onto|on)$/.test(after) ||
    OBJECT.has(after) && (/^(he|she|it|they|and)$/.test(before) || later(/^(round|around|with|up|about|into|through)$/, 6))) ? 'W AW1 N D' : 'W UW1 N D'),
  // "a tear in her eye"; "a tear in his sleeve", "tear it up"
  tear: (s) => (s.near(TORN, 6) || s.later(TORN, 6) || s.at(s.k - 1) === 'wear' || s.after === 'in' && A.has(s.at(s.i + 2)) && !s.later(/^(eyes?|sight)$/, 7) || /^(up|down|apart|off|open|into|out|through|it|them|at|easily)$/.test(s.after) && !A.has(s.before) || !/^(gas|drop|drops|duct|ducts)$/.test(s.after) && kindOf(s) === 'verb' ? 'T EH1 R' : 'T IH1 R'),
  tears: ({ before, after, later }) => (/^(he|she|it|that|which|who)$/.test(before) || /^(up|apart|off|it|them|through|easily)$/.test(after) || later(/^apart$/) ? 'T EH1 R Z' : 'T IH1 R Z'),
  close(s) {
    const { before, after, first, closed } = s
    const [shut, near] = ['K L OW1 Z', 'K L OW1 S']
    if (/^(to|by|behind|enough|together|friends?|up)$/.test(after) && !/^(i|we|they|will|would|must)$/.test(before)) return near
    if (/^(stay|stays|stayed|get|gets|getting|got|come|came|comes|coming|keep|keeps|kept|hold|held|stand|stood|sit|sat|very|so|too|quite|how|as)$/.test(before) || BE.has(before) || BE.has(s.at(0)) && closed) return near
    if (MODAL.has(before) || /^(i|we|you|they)$/.test(before) || s.asks(HELP)) return shut
    if (after === 'of' || OBJECT.has(after) || /^(down|out)$/.test(after)) return shut
    if (A.has(before) || ADJECTIVE.test(before)) return !after || ENDS.has(after) ? shut : near // "came to a close", "a close look"
    if (isMany(before)) return closed || /^(early|late|soon|today|tomorrow|tonight|down|their|its)$/.test(after) ? shut : near // "The shops close early"
    return near
  },
  used(s) {
    const { words, i, before, after, at } = s
    if (after !== 'to') return 'Y UW1 Z D'
    const next = at(i + 2)
    const thing = OBJECT.has(next) || /ing$|^(hard|rural|cold|hot|spicy|life|work|people|noise|heat|pain|such)$/.test(next) || !next
    const main = words.slice(0, i + 20).findIndex((w, j) => j > i + 2 && /^(is|are|was|were|has)$/.test(w.lower))
    if (main > 0 && next !== 'be' && before !== '' && !BEFORE_VERB.has(before) && !words.slice(i + 2, main).some((w) => QUESTION.has(w.lower) || /^(that|when|where|because|if|how|say|think|he|she|it|they)$/.test(w.lower))) return 'Y UW1 Z D' // "The knife used to cut the bread is here"
    if (/^(not|so|quite|getting|got|get|grown|growing|become|became|am|i'm|we're|you're|they're|he's|she's|it's)$/.test(at(i - 1))) return 'Y UW1 S T'
    if (/^(methods?|tools?|words?|money|instruments?|systems?|techniques?|equipment|materials?|process|laws?|data|software|vehicles?|language|devices?|electricity|energy|terms?|code|images?|drugs?|weapons?|machines?|chemicals?|kni(fe|ves)|needles?|bricks?|stones?|ropes?|keys?|water|wood|oil|paint)$/.test(at(i - 1))) return 'Y UW1 Z D'
    if (/^(often|commonly|widely|mainly|mostly|frequently|generally|being|been|also)$/.test(at(i - 1)) && !/^(i|you|he|she|we|they)$/.test(before)) return 'Y UW1 Z D'
    return !thing && /^(is|are|was|were|be|been|being)$/.test(before) ? 'Y UW1 Z D' : 'Y UW1 S T'
  },
  minute: ({ before, after }) => (!/^(last|every|per|next|first|final|this|one)$/.test(before) && !NUMBER.test(before) && /^(detail|details|particle|particles|amount|amounts|quantity|quantities|trace|traces|difference|differences|examination|description|fraction|fragments|changes|attention|care|sea|species|teeth)$/.test(after) ? 'M AY0 N UW1 T' : 'M IH1 N AH0 T'),
  // the bow of a violin, an archer, a ribbon or Bow in London; else a person who bows, or a ship
  bow: (s) => (s.near(ARROW, 6) || s.later(ARROW, 6) || /^(tie|ties|window|windows|street|church|hunting|maker|road|bells|river|bridge|saw|saws)$/.test(s.after) || s.before === 'cross' ||
    s.after === 'and' && !/^(stern|scrape|kiss|say|smile|curtsey|leave)$/.test(s.at(s.i + 2)) && A.has(s.before) || !s.first && /^B[a-z]/.test(s.words[s.i].text) && s.after !== 'wow' ? 'B OW1' : 'B AW1'),
  row: ({ before, after }) => (/^(a|the|this|big|blazing|furious|diplomatic|bitter|huge|political|public|terrible|another|family|such)$/.test(before) && /^(with|over|about|between|broke|erupted|started|blew|because)$/.test(after) ||
    /^(blazing|furious|diplomatic|political|terrible|dreadful)$/.test(before) ? 'R AW1' : 'R OW1'),
  dove: ({ before, after }) => (/^(he|she|they|i|we|it|and)$/.test(before) && /^(in|into|under|for|down|off|through|right|straight|headfirst)$/.test(after) ? 'D OW1 V' : 'D AH1 V'),
  bass: ({ before, after }) => (/^(sea|largemouth|striped|smallmouth|fishing|caught)$/.test(before) || /^(fishing|fish)$/.test(after) ? 'B AE1 S' : 'B EY1 S'),
  resume: ({ before }) => (A.has(before) || isOwner(before) || ADJECTIVE.test(before) ? 'R EH1 Z AH0 M EY2' : 'R IH0 Z UW1 M'),
  polish: ({ words, i, first }) => (words[i].text[0] === 'P' && !(first && OBJECT.has(words[1]?.lower)) ? 'P OW1 L IH0 SH' : 'P AA1 L IH0 SH'),
  bologna: ({ words, i }) => (words[i].text[0] === 'B' ? 'B AH0 L OW1 N Y AH0' : 'B AH0 L OW1 N IY0'), // the city, the sausage
  nice: ({ words, i, before }) => (words[i].text[0] === 'N' && /^(in|of|to|from|near)$/.test(before) ? 'N IY1 S' : 'N AY1 S'),
  reading: ({ words, i, before, after }) => (words[i].text[0] === 'R' && (/^(in|to|from|near|at)$/.test(before) || /^(railroad|railway|festival|borough|station|fc)$/.test(after)) ? 'R EH1 D IH0 NG' : 'R IY1 D IH0 NG'),
  // "a big upset in the cup", not "an upset stomach"
  upset: ({ before, after, closed, k, at }) => ((A.has(before) || isOwner(before) || ADJECTIVE.test(before) && A.has(at(k - 1))) && (closed || /^(in|of|over|when|that|for|against|win)$/.test(after)) ? 'AH1 P S EH2 T' : 'AH0 P S EH1 T'),
  content: ({ before, after }) => (!A.has(before) && (BE.has(before) || /^(feel|felt|feels|seemed|seem|seems|quite|perfectly|stay|remain|not|well|heart's)$/.test(before) || /^with$|sel(f|ves)$/.test(after)) ? 'K AH0 N T EH1 N T' : 'K AA1 N T EH0 N T'),
  // "a learned man", "every blessed day"
  learned: ({ before, closed }) => (A.has(before) && !closed ? 'L ER1 N IH0 D' : 'L ER1 N D'),
  blessed: ({ before, closed }) => (A.has(before) && !closed ? 'B L EH1 S IH0 D' : 'B L EH1 S T'),
  // "an invalid" is a person; "an invalid ticket", "is invalid" is not
  invalid: ({ before, closed, after }) => (/^(a|an|the|his|her|my|old|poor)$/.test(before) && closed ? 'IH1 N V AH0 L IH0 D' : 'IH0 N V AE1 L IH0 D'),
}
const phonesOf = (sounds) => sounds.split(' ').map((s) => {
  const p = s.replace(/\d/, '')
  return { p, stress: VOWELS.has(p) ? +s.slice(p.length) : null }
})
export function readWords(text, words) {
  const phrases = readText(prepared(text, words), words)
  for (const { words: all } of phrases) {
    for (const w of all) w.lower = w.text.toLowerCase()
    all.forEach((w, i) => {
      const own = Object.hasOwn(TWO, w.lower) && TWO[w.lower](placeOf(all, i))
      const [noun, verb] = own ? [] : words.known(w.lower).split(' / ')
      if (own) w.phones = phonesOf(own)
      else if (verb) w.phones = phonesOf(kindOf(placeOf(all, i)) === 'verb' ? verb : noun)
    })
    for (const w of all) delete w.lower
  }
  return phrases
}
