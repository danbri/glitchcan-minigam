// Are the live voices the same bytes as in another checkout, with every switch off?  node same.mjs <other geckopeach dir>  ; also the CPU cost of both
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const T = ['She had your dark suit in greasy wash water all year.', 'The judge measured five thick clothes, then nothing.']
const go = async (d) => { const m = (f) => import(pathToFileURL(`${d}/${f}`)); const [g, p, e, v] = await Promise.all(['src/g2p.js', 'src/planner.js', 'src/engine.js', 'src/voices.js'].map(m)); g.loadLexicon(readFileSync(d + '/data/cmudict.txt', 'utf8')); const J = JSON.parse(readFileSync(d + '/data/vowels.json', 'utf8')); return { g, p, e, v, J } }
const here = new URL('../../..', import.meta.url).pathname.replace(/\/$/, ''), A = await go(process.argv[2]), B = await go(here); let bad = 0
const one = (M, name, t) => { const V = M.v.VOICES[name], s = M.p.plan(M.g.textToPhrases(t), V, M.v.vowelsFor(M.J, V)), c = process.cpuUsage(), y = M.e.renderScore(s, V), u = process.cpuUsage(c); return { h: createHash('sha256').update(Buffer.from(y.buffer)).digest('hex').slice(0, 16), x: y.length / 48 / ((u.user + u.system) / 1000) } }
for (const name of Object.keys(A.v.VOICES)) for (const t of T) { const a = one(A, name, t), b = one(B, name, t); if (a.h !== b.h) bad++; console.log(name, a.h === b.h ? 'same' : 'DIFFERENT', a.h, b.h) }
const s = [[], []]; for (let r = 0; r < 12; r++) { s[0].push(one(A, 'man', T[0]).x); s[1].push(one(B, 'man', T[0]).x) }
const md = (q) => q.sort((a, b) => a - b)[6]; console.log('x real time, man, median of 12: other', md(s[0]).toFixed(1), 'here', md(s[1]).toFixed(1)); process.exit(bad ? 1 : 0)
