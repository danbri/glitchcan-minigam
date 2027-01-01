// Does the voice say the two-sound words of new150.txt right?   node new150.mjs <page folder> [old]
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const F = resolve(process.argv[2]) + '/engine', old = process.argv[3] === 'old'
const { Dictionary, readText } = await import(F + '/geckospeach.js')
const { Words, readWords } = await import(F + '/words.js')
const file = (n) => readFileSync(F + '/data/' + n), net = file('words-letters.bin'), list = file('words.txt').toString()
const words = old ? new Dictionary(list) : new Words(list, file('words-more.txt').toString(), net.buffer.slice(net.byteOffset, net.byteOffset + net.length))
// form -> test on the sounds (stress marks kept)
const FORMS = { reed: /IY/, red: /EH/, liv: /^L IH/, lyve: /^L AY/, livz: /^L IH/, lyvz: /^L AY/, yoos: /S$/, yooz: /Z$/, yoost: /S T$/, yoozd: /Z D$/,
  cloze: /Z$/, closs: /S$/, hous: /S$/, houz: /Z$/, mouth: /TH$/, teerz: /^T I/, tare: /^T E/, tarez: /^T E/, wind: /^W IH/, windz: /^W IH/, wynd: /^W AY/, wownd: /^W AW/, woond: /^W UW/,
  minit: /^M IH1/, boh: /OW/, bau: /AW/, excuss: /S$/, excuze: /Z$/, leed: /IY/, led: /EH/, rau: /AW/, roh: /OW/, bayss: /EY/, duz: /^D AH/,
  sepret: /[AI]H0? ?T$/, sepaRATE: /EY2? T$/, estimit: /[AI]H0? ?T$/, estiMATE: /EY2? T$/, graduATE: /EY2? T$/, graduit: /[AI]H0? ?T$/, delibret: /[AI]H0? ?T$/, appropriit: /[AI]H0? ?T$/, any: /./ }
const SECOND = new Set('preZENT reKORD obJECT susPECT reFUZE inCREASE inCREASEz upSET conTENT proDUCE deZERT inVALid'.split(' '))
let right = 0, all = 0
for (const line of readFileSync(new URL('new150.txt', import.meta.url), 'utf8').split('\n')) {
  if (!line || line[0] === '#') continue
  const [text, notes] = line.split('|'), said = (old ? readText : readWords)(text, words).flatMap((p) => p.words), used = {}
  for (const n of notes.trim().split(' ')) {
    const [w, form] = n.split('='); if (form === 'none') continue
    const at = (used[w] = (used[w] ?? 0) + 1), hit = said.filter((x) => x.text.toLowerCase() === w)[at - 1]
    const s = hit ? hit.phones.map((q) => q.p + (q.stress || '')).join(' ') : '(other words)'
    const v = (s.match(/[A-Z]+[012]?/g) ?? []).filter((q) => /^[AEIOU]/.test(q)), first = v[0]?.endsWith('1')
    const ok = FORMS[form] ? FORMS[form].test(s) : SECOND.has(form) ? !first && v[1]?.endsWith('1') : first
    all++; if (ok) right++; else console.log('WRONG', text, '|', w, s, '| right:', form)
  }
}
console.log(right, 'of', all, 'right')
