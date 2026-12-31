// Is each text new? Looks for it, without capitals and marks, as a whole string in all text files of geckopeach/ in the given git versions.   node new.mjs <texts.json> <version> ...
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
const [file, ...versions] = process.argv.slice(2), T = JSON.parse(readFileSync(file)), plain = (s) => s.toLowerCase().replace(/[^a-z0-9' ]/g, '').trim()
let old = 0
for (const v of versions) {
  const r = spawnSync('git', ['grep', '-hIoiE', `["'\`>|](${Object.values(T).map((t) => t.replace(/[\\"]/g, '').replace(/[.?*+^$()|[\]{}]/g, '\\$&')).join('|')})`, v, '--', 'geckopeach/', ':!*/words.txt'], { encoding: 'utf8', maxBuffer: 1e9, }); if (r.status > 1) throw new Error(r.stderr) // 1 = nothing found
  const all = r.stdout.split('\n')
  const seen = new Set(all.map(plain))
  for (const [id, t] of Object.entries(T)) if (seen.has(plain(t))) { old++; console.log('OLD', v, id, t) }
}
console.log(Object.keys(T).length, 'texts,', old, 'found')
