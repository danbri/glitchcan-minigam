// Compact form of the dictionary. First line: the phones, in the order of their characters in ABC. Then one line for each
// word: letters that are the same as in the word before (base 36), the other letters, a space, the same for the phones.
// '=' starts one more pronunciation of the word before.
const ABC = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).filter((c) => !'"\'\\`$'.includes(c))
const MAX = 35

export function packWords(text) {
  const lines = text.split('\n').filter((l) => l.indexOf(' ') > 0).map((l) => {
    const i = l.indexOf(' ')
    return [l.slice(0, i), l.slice(i + 1).replace(/#.*/, '').trim().split(/\s+/)] // the comments are not phones
  })
  const n = {}
  for (const [, p] of lines) for (const x of p) n[x] = (n[x] || 0) + 1
  const phones = Object.keys(n).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1))
  if (phones.length > ABC.length) throw new Error('too many phones: ' + phones.length)
  const code = Object.fromEntries(phones.map((p, i) => [p, ABC[i]]))
  const same = (a, b) => {
    let k = 0
    while (k < a.length && k < MAX && a[k] === b[k]) k++
    return k.toString(36) + a.slice(k)
  }
  let out = phones.join(' ') + '\n'
  let w0 = ''
  let p0 = ''
  let count = 1
  for (const [w, p] of lines) {
    const q = p.map((x) => code[x]).join('')
    if (w === `${w0}(${count + 1})`) {
      out += '=' + q + '\n'
      count++
      continue
    }
    if (w.includes('(')) throw new Error('order of the dictionary: ' + w)
    out += same(w, w0) + ' ' + same(q, p0) + '\n'
    w0 = w
    p0 = q
    count = 1
  }
  return out
}

// -> the text form that loadLexicon() of g2p.js reads.
export function unpackWords(s) {
  const lines = s.split('\n')
  const phones = lines[0].split(' ')
  const name = {}
  phones.forEach((p, i) => (name[ABC[i]] = p))
  const say = (q) => {
    let t = ''
    for (let i = 0; i < q.length; i++) t += ' ' + name[q[i]]
    return t
  }
  const out = []
  let w = ''
  let p = ''
  let count = 1
  for (let i = 1; i < lines.length; i++) {
    const l = lines[i]
    if (!l) continue
    if (l[0] === '=') {
      out.push(`${w}(${++count})${say(l.slice(1))}`)
      continue
    }
    const k = l.indexOf(' ')
    w = w.slice(0, parseInt(l[0], 36)) + l.slice(1, k)
    p = p.slice(0, parseInt(l[k + 1], 36)) + l.slice(k + 2)
    count = 1
    out.push(w + say(p))
  }
  return out.join('\n')
}
