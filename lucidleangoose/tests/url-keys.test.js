// Every URL key the app reads is in src/engine/url-keys.js and in the table of docs/controls-20261215.md section 6,
// and no removed key (one-off look flag or legacy switch, docs/convergence-plan-20261214.md section 3c) is read again.
// The scan finds reads of URLSearchParams objects (q.get('x'), new URLSearchParams(s).has('x')), of helpers over
// them (get('x'), off('x'), num('x')) and of the regular-expression flags in main.js ((debug|fps), dev).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { REMOVED_KEYS, URL_KEYS, keyFor, urlKey } from '../src/engine/url-keys.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
function files(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const f = path.join(dir, name)
    if (statSync(f).isDirectory()) {
      // Drift City in its own renderer (#expedition) reads Drift's own keys (Titan agent; docs/controls section 6)
      if (name !== 'expedition') out.push(...files(f))
    } else if (name.endsWith('.js')) out.push(f)
  }
  return out
}

/** Keys read in one source text: [{ key, line }]. */
export function keysRead(text) {
  const found = []
  const add = (key, index) => found.push({ key, line: text.slice(0, index).split('\n').length })
  // names bound to URL parameters, and helpers over them
  const vars = new Set()
  for (const m of text.matchAll(/\b(?:const|let|var)\s+(\w+)\s*=\s*(?:new URLSearchParams\b|[\w.?]*\bsearchParams\b)/g)) vars.add(m[1])
  const helpers = new Set()
  for (const m of text.matchAll(/\b(?:const|let)\s+(\w+)\s*=\s*\((\w+)\)\s*=>[^\n]*\b(\w+)\.get\(\2\)/g)) if (vars.has(m[3])) helpers.add(m[1])
  for (const m of text.matchAll(/\b(?:const|let)\s+(\w+)\s*=\s*\((?:search|s)\)\s*=>\s*new URLSearchParams/g)) helpers.add(m[1] + '()')
  for (const v of vars) for (const m of text.matchAll(new RegExp('(?<![.\\w])' + v + "\\.(?:get|has)\\('([\\w-]+)'\\)", 'g'))) add(m[1], m.index)
  for (const h of helpers) {
    const re = h.endsWith('()') ? new RegExp('(?<![.\\w])' + h.slice(0, -2) + "\\([^()]*\\)\\.(?:get|has)\\('([\\w-]+)'\\)", 'g') : new RegExp('(?<![.\\w])' + h + "\\('([\\w-]+)'\\)", 'g')
    for (const m of text.matchAll(re)) add(m[1], m.index)
  }
  for (const m of text.matchAll(/new URLSearchParams\((?:[^()]|\([^()]*\))*\)\.(?:get|has)\('([\w-]+)'\)/g)) add(m[1], m.index)
  // regular-expression flags over location.search: /(^|[?&])(debug|fps)(=|&|$)/
  for (const m of text.matchAll(/\(\^\|\[\?&\]\)\(?([\w|]+)\)?\(=\|&\|\$\)/g)) for (const k of m[1].split('|')) add(k, m.index)
  return found
}

test('URL keys: every key read in src/ is listed, with a kind, and none of the removed keys is read', () => {
  const kinds = new Set(['link', 'parameter', 'device', 'bench'])
  for (const k of URL_KEYS) {
    assert.ok(kinds.has(k.kind), k.key + ': kind ' + k.kind)
    assert.ok(['hash', 'search', 'both'].includes(k.in), k.key)
    assert.ok(k.worlds === '*' || (Array.isArray(k.worlds) && k.worlds.length), k.key)
    assert.ok(!(k.key in REMOVED_KEYS), k.key + ' is listed and removed')
  }
  assert.equal(new Set(URL_KEYS.map((k) => k.key)).size, URL_KEYS.length, 'one entry a key')
  const seen = new Map()
  for (const f of files(path.join(ROOT, 'src'))) {
    const rel = path.relative(ROOT, f)
    for (const { key, line } of keysRead(readFileSync(f, 'utf8'))) {
      assert.ok(!(key in REMOVED_KEYS), rel + ':' + line + ' reads the removed key ' + key + ' (' + REMOVED_KEYS[key] + ')')
      assert.ok(urlKey(key), rel + ':' + line + ' reads ?' + key + ', which src/engine/url-keys.js does not list')
      seen.set(key, rel)
    }
  }
  // the list is not stale: every listed key is read somewhere (Drift City's graphics in src/expedition.js too)
  for (const k of URL_KEYS) assert.ok(seen.has(k.key), k.key + ' is listed but no reader was found')
})

test('URL keys: the scanner finds the forms used in src/', () => {
  const src = `
    const q = new URLSearchParams(hash.split('?')[1] ?? '')
    const get = (k) => h.get(k) ?? q.get(k)
    const off = (k) => q.get(k) === '0'
    const params = (search) => new URLSearchParams(search ?? '')
    q.get('alpha'); q.has('beta'); get('gamma'); off('delta'); params(location.search).get('eps')
    new URLSearchParams(location.search).get('zeta')
    const options = location.searchParams; options.get('eta')
    const debugView = /(^|[?&])(theta|iota)(=|&|$)/.test(location.search.slice(1))
    edits.get('not-a-key')`
  assert.deepEqual(keysRead(src).map((k) => k.key).sort(), ['alpha', 'beta', 'delta', 'eps', 'eta', 'gamma', 'iota', 'theta', 'zeta'])
})

test('URL keys: the doc table lists every key, and the removed ones', () => {
  const doc = readFileSync(path.join(ROOT, 'docs/controls-20261215.md'), 'utf8')
  const section = doc.slice(doc.indexOf('## 6.'))
  assert.ok(section.length > 100, 'docs/controls-20261215.md has section 6')
  for (const k of URL_KEYS) assert.match(section, new RegExp('\\| `' + k.key + '`'), k.key)
  for (const k of Object.keys(REMOVED_KEYS)) assert.match(section, new RegExp('`' + k + '[=`]'), 'removed ' + k)
  assert.equal(keyFor('moglob', 'sexpr'), true)
  assert.equal(keyFor('moglob', 'chars'), false)
})
