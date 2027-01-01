import { readFileSync } from 'node:fs'
const F = process.argv[2] + '/engine'
const { Dictionary, readText } = await import(F + '/geckospeach.js')
const { Words, readWords } = await import(F + '/words.js')
const list = readFileSync(F + '/data/words.txt').toString(), net = readFileSync(F + '/data/words-letters.bin')
const d = new Dictionary(list), w = new Words(list, readFileSync(F + '/data/words-more.txt').toString(), net.buffer.slice(net.byteOffset, net.byteOffset + net.length))
const R = (s, n) => s.repeat(n)
const tests = { empty: '', spaces: '   \n\n', emoji: '😀❤️👍🏽', punct: '...!!!???---', proto: 'constructor __proto__ toString hasOwnProperty valueOf', apos: "' '' ''' 's 'd n't 're", nul: 'a\u0000b', rtl: 'مرحبا بالعالم שלום', chinese: '你好世界 hello', greek: 'Ωμέγα alpha', cyr: 'Привет мир', dashes: R('-', 20000), long: R('a', 3000), longcons: R('b', 3000), longx: R('re', 2000), caps: R('ABCDEF ', 3000), dots: R('a.', 10000), url: 'http://' + R('abc.', 3000) + 'com/' + R('x/', 3000), urlend: R('ab.', 8000) + '!', at: R('a.b@', 5000), hash: R('#AbCd', 5000), spacesn: 'x' + R(' ', 30000) + 'y', digits: R('1234567890', 500), nums: R('12 pm ', 3000), unders: R('ab_', 8000), roman: R('Part IV ', 3000), camel: R('aB', 10000), quotes: R("'", 20000), slash: R('w/', 9000), article: R('The King lives where Tom lives and he read the book of Siobhan in Loughborough. ', 400), newword: Array.from({ length: 3000 }, (_, i) => 'zor' + [...String(i)].map((c) => 'aeiourtlns'[c]).join('') + 'bly').join(' '), nbsp: 'a\u00a0b\u00a0c', zero: 'zero\u200bwidth\u200bspace', math: '2+2=4, x²+y²=z², 5×3, 10÷2, ≤ ≥ ≠ ∞', ipa: 'ˈlʌfbrə' }
for (const [k, t] of Object.entries(tests)) {
  const r = []
  for (const f of [() => readText(t, d), () => readWords(t, w)]) { const t0 = performance.now(); let n; try { n = f().reduce((a, p) => a + p.words.length, 0); const bad = f().flatMap((p) => p.words).filter((x) => !x.phones.length || x.phones.some((q) => !/^[A-Z]+$/.test(q.p))); if (bad.length) n += ' BAD ' + JSON.stringify(bad[0]).slice(0, 150) } catch (e) { n = 'ERROR ' + e.message } r.push(`${n} words ${((performance.now() - t0) / 2).toFixed(0)} ms`) }
  console.log(k.padEnd(9), String(t.length).padStart(6), 'old', r[0], '| new', r[1])
}
