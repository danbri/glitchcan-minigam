// More words said right: for the persons with `words: 2`. It stands before and after readText() of geckospeach.js:
//   1. Text      short forms, capitals, links and signs become words
//   2. Words     a small list of exceptions, then words.txt, then known words with new endings, beginnings or parts,
//                then a small network that reads the letters
//   3. Context   words with two pronunciations: "I read", "he read"
// Why, and the measures: research/words-20270101/README.md. Sources of words-more.txt: CMUdict, misaki (Apache-2.0), own entries.
import { Dictionary, VOWELS, addEnding, readText } from './geckospeach.js?v=20270101words'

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
  'dept': 'department', 'w/o': 'without', 'w/': 'with ', 'a.k.a.': 'also known as', 'AKA': 'also known as', 'vol.': 'volume', 'Vol.': 'Volume',
  'fig.': 'figure', 'Fig.': 'Figure', 'Mon.': 'Monday', 'Tues.': 'Tuesday', 'Thurs.': 'Thursday', 'ca.': 'around', 'mins': 'minutes', 'secs': 'seconds',
  'pp.': 'pages', 'km': 'kilometres', 'cm': 'centimetres', 'kg': 'kilograms', 'mph': 'miles per hour',
}).map(([a, b]) => [new RegExp(`(?<![\\w.])${a.replace(/[./]/g, '\\$&')}(?![\\w])`, 'g'), b])
const NEEDS_NAME = /^(Col|Gov|Sen|Maj|Mt|Ft)/ // only before a name
const spell = (caps) => [...caps].map((c) => (c === 'A' ? 'ay' : c)).join(' ')
// Capitals that are letters although a small word has the same letters, and capitals that are also a word.
const SPELLED = setOf('UN US UK EU TV PC ID AI GP MP IT OS ER IQ PR HR CD DJ IRA LA DC BA MA PA EA MS AC')
const SAID = setOf('NASA NATO UNESCO UNICEF OPEC AIDS LASER RAM PIN SIM ROM COVID BREXIT FIFA UEFA OSHA FEMA ASAP SWAT LEGO IKEA OK NASDAQ FARC DEFRA ' +
  'VAT GIF JPEG SARS PETA NAFTA ASEAN MENSA WIMAX LINUX UNIX ZIP CAPTCHA NORAD RADA OFSTED OFCOM ACAS COBRA CERN BAFTA SCUBA RADAR YOLO')
const KINGS = setOf('henry elizabeth george edward charles james william richard louis benedict pius philip felipe mary napoleon catherine alexander ' +
  'nicholas peter ivan frederick paul john robert francis leo clement gregory innocent urban mehmed murad ramesses ptolemy gustav christian carl karl')
const ROMAN = { II: 2, III: 3, IV: 4, VI: 6, VII: 7, VIII: 8, IX: 9, XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16, XVII: 17, XVIII: 18, XIX: 19, XX: 20, XXI: 21 }
const PARTS = 'part|chapter|phase|act|volume|book|type|class|level|mark|section|stage|title|season|episode|grade|group|division'
const UNIT = /^(MB|GB|KB|TB|KM|CM|MM|KG|HZ|KHZ|MHZ|AM|PM|BN|TN)$/
const nth = (n) => n + (['th', 'st', 'nd', 'rd'][/1.$/.test(n) ? 0 : n % 10] || 'th')
const AFTER_NUMBER = /(\d[ \u00a0-]?|[$£€])$/
const ENDS_OF_NAMES = 'com|org|net|edu|gov|uk|co|io|info|tv|de|fr|eu|au|ca|us|app|dev|ai|html?|php|pdf|txt|js|jpe?g|png|mp[34]|csv|docx?|xlsx?|zip|py|css|json|md|exe'

const ROMAN_AFTER = new RegExp(`\\b([A-Z][a-z]+|${PARTS}) ([IVX]{2,5})\\b(?!')`, 'g')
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
  for (const [form, long] of SHORT) t = t.replace(form, (m, i, all) => (AFTER_NUMBER.test(all.slice(0, i)) || (NEEDS_NAME.test(m) && !/^\s*[A-Z\d]/.test(all.slice(i + m.length))) ? m : long))
  t = t.replace(/([A-Z][a-z]+\s)(Dr|St)\b\.?(?!\s[A-Z])/g, (m, name, x) => name + (x === 'Dr' ? 'Drive' : 'Street')).replace(/\bSt(?=\s[A-Z])/g, 'Saint')
  t = t.replace(/\b([A-Z][a-z]+ )(Rd|Ave|Blvd)\b\.?/g, (m, a, b) => a + { Rd: 'Road', Ave: 'Avenue', Blvd: 'Boulevard' }[b])
  // Henry VIII, World War II, part IV
  t = t.replace(ROMAN_AFTER, (m, name, n) => (!ROMAN[n] || /^(The|An?|His|Her|Your|On)$/.test(name) ? m : `${name} ${KINGS.has(name.toLowerCase()) ? 'the ' + nth(ROMAN[n]) : ROMAN[n]}`))
  t = t.replace(/\b(Henry|Charles|George|Edward|Louis|Philip|James) V\b/g, '$1 the 5th')
  // YouTube, SpaceX: two words, if the whole is not known
  t = t.replace(/\b[A-Za-z]*[a-z][A-Z][A-Za-z]*\b/g, (m) => (words.known(m.toLowerCase()) || /^(Ma?c|O|De|Le|La|Di|Du|Van|Fitz)[A-Z][a-z]+$/.test(m) ? m : m.replace(/([a-z])(?=[A-Z])/g, '$1 ')))
  // Capitals. In a line of capitals ("DO NOT TOUCH") all are words.
  const capitals = t.match(/\b[A-Z]{2,}\b/g) || []
  const loud = capitals.filter((c) => c.length > 3 && !SAID.has(c) && words.listed(c.toLowerCase())).length > 1
  return t.replace(/\b([A-Z]{2,})('?s)?\b(?![a-z])/g, (m, c, s = '', i, all) => {
    if (UNIT.test(c) && AFTER_NUMBER.test(all.slice(0, i))) return m
    const low = c.toLowerCase()
    const word = SAID.has(c) || (words.listed(low) && !(SPELLED.has(c) && !loud)) || (c.length > 5 && /[AEIOUY]/.test(c))
    if (word) return m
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
    return repaired || old || this.ended(word) || this.british(word) || this.begun(word) || this.joined(word)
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

const OBJECT = setOf('the a an it them him her me us this that these those my your his our their its myself himself herself yourself themselves itself all')
const A = setOf('a an the this these those my your his her its our their some any no every each another which whose what such')
const BEFORE_VERB = setOf("to will would can could shall should may might must do does did don't doesn't didn't won't can't cannot couldn't wouldn't shouldn't i we you they " +
  "please let's i'll we'll you'll they'll he'll she'll it'll that'll i'd we'd you'd they'd he'd she'd let help who'll")
const PLACE = setOf('of in on at by for with from into about without under over after before between during through against like than as per via')
const BE = setOf("is are was were be been being am i'm you're we're they're he's she's it's that's isn't aren't wasn't weren't")
const HAVE = setOf("have has had having i've we've you've they've haven't hasn't hadn't")
const SKIPPED = setOf('not never always also often just only even still then ever usually sometimes soon both half')
const ONE_PERSON = setOf('he she it who which that')
const nameOf = (w) => /'s$/.test(w)

const ENDS = setOf('is was are were has have had will would can could may might should must do does did and or but that which who than if when because while until')
const isMany = (w) => /[^su']s$/.test(w) && !BE.has(w) && !/^(this|his|has|does|as|perhaps|always|besides|sometimes)$/.test(w) || /^(people|men|women|children|police|many|few|others|most|all)$/.test(w)

// "verb" or "noun": from the words beside it. Not always right.
function kindOf(words, i) {
  const word = words[i].lower
  let k = i - 1
  while (k >= 0 && (SKIPPED.has(words[k].lower) || /..ly$/.test(words[k].lower))) k--
  const before = words[k]?.lower || ''
  const after = words[i + 1]?.lower || ''
  const many = /[^s]s$/.test(word) // "presents"
  const closed = !after || /^(this|that|last|next)$/.test(after) && /^(morning|afternoon|evening|week|month|season|year|time)$/.test(words[i + 2]?.lower) || PLACE.has(after) || ENDS.has(after) // nothing for a verb to act on
  if (before === 'which' && k === 0 && many) return 'noun' // "Which subjects did you do?"
  if (/^(who|which)$/.test(before)) return 'verb'
  if (before === 'that') return (many ? MANY_VERB.has(word) || OBJECT.has(after) : !closed) ? 'verb' : 'noun'
  if (/ate$/.test(word) && /^(most|very|more|less|so|too|quite|all|two|three|four)$/.test(before)) return 'noun'
  if (/^(this|each|another|a|an|every|one)$/.test(before) && many && !closed) return /^(this|each|another|one)$/.test(before) ? 'verb' : 'noun'
  if (A.has(before) || (nameOf(before) && !BE.has(before))) return 'noun'
  if (BEFORE_VERB.has(before)) return many && before !== 'i' ? 'noun' : 'verb'
  if (ONE_PERSON.has(before)) return many ? 'verb' : 'noun'
  if (PLACE.has(before) || BE.has(before) || HAVE.has(before)) return 'noun'
  if (OBJECT.has(after) && !closed) return 'verb'
  // "to write and record songs"
  if (/^(and|or|then)$/.test(before) && !many && !closed && words.slice(Math.max(0, i - 9), i - 1).some((w) => /^(to|will|would|can|could|should|must|may|might|let's|please)$/.test(w.lower))) return 'verb'
  if (/^(people|men|women|children|many|few|others|most|all|users)$/.test(before) && !many && !closed && word !== 'present') return 'verb'
  if (MANY_VERB.has(word) && before && !isMany(before) && !/^(and|or|of)$/.test(before) && (!closed || word === 'uses')) return 'verb'
  return VERB_FIRST.has(word) && !(closed && before) && !(i === 0 && after === 'of') ? 'verb' : 'noun'
}
const MANY_VERB = setOf('uses presents proceeds conducts refuses recalls increases converts permits produces excuses')
const VERB_FIRST = setOf('use refuse excuse produce import convert')
const isOf = (list) => (w) => list.has(w)
const LIVE_THING = isOf(setOf('music show shows broadcast broadcasts wire wires coverage stream streams streaming audience bait ammunition performance performances album recording recordings ' +
  'band event events footage webcast webcasts demonstration demonstrations link report reports tv television action animals animal birds chat updates concert concerts video feed rounds round stock'))
const LEAD_THING = isOf(setOf('pipe pipes paint pencil pencils poisoning weight weights shot acid mine mines ore sheet roof coffin bullet bullets'))

const USE_NOUN = /^(drug|drugs|police|military|land|fair|first|term|water|energy|tobacco|alcohol|marijuana|moderate|clear|current|increased|dual|single|home|public|private|personal|heavy|regular|daily|internet|social|computer|phone|force|in|no|little|more|much|good|better|best|full|frequent|constant|widespread|common|commercial|suggested|proper|improper|medical|everyday)$/

const PAST = /^(was|were|had|did|said|ago|yesterday|last|once|thought|knew|saw|found|told|went|came|got|[a-z]{2,}[^aeiou]ed)$/

// The same letters, two words: (words, place) -> sounds
const TWO = {
  read(words, i) {
    const before = back(words, i)
    if (i === 0 && (words[0].text[0] === 'r' || words[1]?.lower === 'by') || /^(have|has|had|haven't|hasn't|hadn't)$/.test(words[i - 2]?.lower)) return 'R EH1 D'
    if (/^(to|will|would|can|could|shall|should|may|might|must|do|does|did|don't|doesn't|didn't|won't|can't|cannot|couldn't|wouldn't|shouldn't|please|let's|let|i'll|we'll|you'll|they'll|he'll|she'll|you|they|we|i)$/.test(before) || i === 0) return /^(i|we|they)$/.test(before) && words.some((w) => PAST.test(w.lower)) ? 'R EH1 D' : 'R IY1 D'
    return 'R EH1 D'
  },
  live(words, i) {
    const [before, after] = [back(words, i), words[i + 1]?.lower || '']
    if (/^(a|an|the|this|is|was|be|very|go|goes|went|going|broadcast|performed|played|streamed|recorded|watch|our|their|with|on|first|of|or|by)$/.test(before) && !/^(in|with|there|here|and|by|on|at)$/.test(after)) return 'L AY1 V'
    if (!after && /^(concert|it|band|match|game|play|plays|performed|perform)$/.test(before)) return 'L AY1 V'
    if (words[i].text[0] === 'L' && i > 0 || /^(heard|seen|shown|show|game|usually|read|cameras?)$/.test(before)) return 'L AY1 V'
    return LIVE_THING(after) && !BEFORE_VERB.has(before) ? 'L AY1 V' : 'L IH1 V'
  },
  lives(words, i) {
    const [before, after] = [back(words, i), words[i + 1]?.lower || '']
    if (/^(he|she|it|who|that|which|nobody|everyone|everybody|someone|one|now|still|family|mother|father|mum|mom|dad|sister|brother|son|daughter|wife|husband|aunt|uncle|friend|grandmother|grandfather|population|man|woman)$/.test(before)) return 'L IH1 V Z'
    if (/^(this|each|another)$/.test(before) && /^(in|here|there|alone|next|with|near)$/.test(after)) return 'L IH1 V Z'
    if (A.has(before) || PLACE.has(before) || nameOf(before)) return 'L AY1 V Z'
    return /^(in|with|near|here|there|alone|somewhere|abroad|together|on|at|next|under|nearby|by|up|down|only|happily)$/.test(after) ? 'L IH1 V Z' : 'L AY1 V Z'
  },
  use(words, i) {
    const [before, after] = [words[i - 1]?.lower || '', words[i + 1]?.lower || '']
    if (/^(what|where|when|how|why)$/.test(words[0]?.lower) && !after && !A.has(before)) return 'Y UW1 Z'
    return !before && after !== 'of' || !USE_NOUN.test(before) && (kindOf(words, i) === 'verb' && !(after === 'of')) ? 'Y UW1 Z' : 'Y UW1 S'
  },
  lead: (words, i) => (/^(of)$/.test(back(words, i)) || LEAD_THING(words[i + 1]?.lower) ? 'L EH1 D' : 'L IY1 D'),
  wind: (words, i) => (kindOf(words, i) === 'verb' && (i === 0 || BEFORE_VERB.has(back(words, i))) ? 'W AY1 N D' : 'W IH1 N D'),
  winds: (words, i) => (/^(he|she|it|which|that|road|path|river|stream|trail|and)$/.test(back(words, i)) && /^(its|up|down|through|around|along|round|the)$/.test(words[i + 1]?.lower) ? 'W AY1 N D Z' : 'W IH1 N D Z'),
  proceeds: (words, i) => (A.has(back(words, i)) || PLACE.has(back(words, i)) || /^(from|of)$/.test(words[i + 1]?.lower) ? 'P R OW1 S IY2 D Z' : 'P R AH0 S IY1 D Z'),
  wound: (words, i) => (/^(many|upward|upwards|up|down|round|around|through|its|his|her|their|the|tightly|along|back)$/.test(words[i + 1]?.lower) && !A.has(back(words, i)) ? 'W AW1 N D' : 'W UW1 N D'),
  tear: (words, i) => (kindOf(words, i) === 'verb' || i === 0 && OBJECT.has(words[1]?.lower) || /^(up|down|apart|off|open|into|out|through|it|them|in)$/.test(words[i + 1]?.lower) ? 'T EH1 R' : 'T IH1 R'),
  tears: (words, i) => (/^(he|she|it|that|which|who)$/.test(back(words, i)) || /^(up|apart|off|it|them|through)$/.test(words[i + 1]?.lower) ? 'T EH1 R Z' : 'T IH1 R Z'),
  close(words, i) {
    const [before, after] = [back(words, i), words[i + 1]?.lower || '']
    if (/^(to|will|would|can|could|shall|should|may|might|must|did|do|don't|didn't|won't|can't|please|i'll|we'll|they'll)$/.test(before)) return 'K L OW1 Z'
    if (/^(to|by|behind|enough|together|friend|friends|up|at)$/.test(after) || BE.has(before)) return 'K L OW1 S'
    if (/^(a|an|unexpected|abrupt|sudden|early|quick)$/.test(before) && words.slice(Math.max(0, i - 5), i).some((w) => w.lower === 'to')) return 'K L OW1 Z' // came to a close
    if (kindOf(words, i) === 'verb') return 'K L OW1 Z'
    if (/^(the|a|this|day's|year's)$/.test(before)) return /^(of|)$/.test(after) ? 'K L OW1 Z' : 'K L OW1 S'
    if (/^(i|we|you|they)$/.test(before) || OBJECT.has(after) || after === 'down') return 'K L OW1 Z'
    return 'K L OW1 S'
  },
  used(words, i) {
    if (words[i + 1]?.lower !== 'to') return 'Y UW1 Z D'
    const next = words[i + 2]?.lower || ''
    const thing = OBJECT.has(next) || /ing$/.test(next) || !next
    if (/^(not|so|quite|getting|got|get|grown|growing|become|became|am|i'm|we're|you're|they're|he's|she's|it's)$/.test(words[i - 1]?.lower)) return 'Y UW1 S T'
    if (/^(methods?|tools?|words?|money|instruments?|systems?|techniques?|equipment|materials?|process|laws?|data|software|vehicles?|language|devices?|electricity|energy|terms?|code|images?|drugs?|weapons?|machines?|chemicals?)$/.test(words[i - 1]?.lower)) return 'Y UW1 Z D'
    if (/^(often|commonly|widely|mainly|mostly|frequently|generally|being|been|also)$/.test(words[i - 1]?.lower) && !/^(i|you|he|she|we|they)$/.test(back(words, i))) return 'Y UW1 Z D'
    return !thing && /^(is|are|was|were|be|been|being)$/.test(back(words, i)) ? 'Y UW1 Z D' : 'Y UW1 S T'
  },
  minute: (words, i) => (/^(detail|details|particle|particles|amount|amounts|quantity|quantities|trace|traces|difference|differences|examination|description|fraction|fragments|changes|attention|care)$/.test(words[i + 1]?.lower) ? 'M AY0 N UW1 T' : 'M IH1 N AH0 T'),
  bow(words, i) {
    const after = words[i + 1]?.lower || ''
    return BEFORE_VERB.has(back(words, i)) || /^(down|before|out|to|low)$/.test(after) || /^(take|took|deep|low|slight|polite|stiff|little|ship's|port|starboard|the)$/.test(back(words, i)) && !/^(and|tie|window|string)$/.test(after) ? 'B AW1' : 'B OW1'
  },
  row: (words, i) => (/^(a|the|this|big|blazing|furious|diplomatic|bitter|huge|political|public|terrible|another|family|such)$/.test(back(words, i)) && /^(with|over|about|between|broke|erupted|started|blew|because)$/.test(words[i + 1]?.lower) ||
    /^(blazing|furious|diplomatic|political|terrible|dreadful)$/.test(back(words, i)) ? 'R AW1' : 'R OW1'),
  dove: (words, i) => (/^(he|she|they|i|we|it|and)$/.test(back(words, i)) && /^(in|into|under|for|down|off|through|right|straight|headfirst)$/.test(words[i + 1]?.lower) ? 'D OW1 V' : 'D AH1 V'),
  bass: (words, i) => (/^(sea|largemouth|striped|smallmouth|fishing|caught)$/.test(back(words, i)) || /^(fishing|fish)$/.test(words[i + 1]?.lower) ? 'B AE1 S' : 'B EY1 S'),
  resume: (words, i) => (kindOf(words, i) === 'noun' && !BE.has(back(words, i)) && !PLACE.has(back(words, i)) ? 'R EH1 Z AH0 M EY2' : 'R IH0 Z UW1 M'),
  polish: (words, i) => (words[i].text[0] === 'P' && !(i === 0 && OBJECT.has(words[1]?.lower)) ? 'P OW1 L IH0 SH' : 'P AA1 L IH0 SH'),
  nice: (words, i) => (words[i].text[0] === 'N' && /^(in|of|to|from|near)$/.test(back(words, i)) ? 'N IY1 S' : 'N AY1 S'),
  reading: (words, i) => (words[i].text[0] === 'R' && /^(in|to|from|near|at)$/.test(back(words, i)) ? 'R EH1 D IH0 NG' : 'R IY1 D IH0 NG'),
  content(words, i) {
    const [before, after] = [back(words, i), words[i + 1]?.lower || '']
    return !A.has(before) && (BE.has(before) || /^(feel|felt|seemed|seem|quite|perfectly|more|stay|remain|not|perfectly|well|heart's)$/.test(before) || /^(with)$/.test(after)) ? 'K AH0 N T EH1 N T' : 'K AA1 N T EH0 N T'
  },
}
function back(words, i) { // the word before, without "always", "slowly"
  let k = i - 1
  while (k > 0 && (SKIPPED.has(words[k].lower) || /..ly$/.test(words[k].lower))) k--
  return words[k]?.lower || ''
}
const phonesOf = (sounds) => sounds.split(' ').map((s) => {
  const p = s.replace(/\d/, '')
  return { p, stress: VOWELS.has(p) ? +s.slice(p.length) : null }
})

// The same answer as readText(), with better words.
export function readWords(text, words) {
  const phrases = readText(prepared(text, words), words)
  for (const { words: all } of phrases) {
    for (const w of all) w.lower = w.text.toLowerCase()
    all.forEach((w, i) => {
      const own = Object.hasOwn(TWO, w.lower) && TWO[w.lower](all, i)
      const [noun, verb] = own ? [] : words.known(w.lower).split(' / ')
      if (own) w.phones = phonesOf(own)
      else if (verb) {
        w.phones = phonesOf(kindOf(all, i) === 'verb' ? verb : noun)
      }
    })
    for (const w of all) delete w.lower
  }
  return phrases
}
