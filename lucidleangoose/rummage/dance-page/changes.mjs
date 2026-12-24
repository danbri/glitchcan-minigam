// What she does when the music stops, changes its tempo in the middle, or starts after silence. Page program without a browser, true tempo from the band.
//   [EAR=<file of the learned ears>] node changes.mjs <wasm> <policy> [dances, 20]. The band of the page (families 0 to 12), a random style for each dance.
// "found": the tempo that she feels is within 4 % of the true one (or of its half or double) and the beat within 0.12 of a beat for a full second; the time is that of the start of this second.
// Second measure, always beside the first: the same, but the true tempo is the mean of 2 s and the limit is 6 % (the band moves its tempo up to 9 % inside a bar).
import { readFileSync } from 'node:fs'
const [, , wasm, pol, n = 20] = process.argv, w = (await WebAssembly.instantiate(readFileSync(wasm), {})).instance.exports, p = readFileSync(pol)
{ const at = w.d_room(p.length); new Uint8Array(w.memory.buffer).set(p, at) } if (!w.d_learned()) throw 'network refused'; if (process.env.EAR) { const e = readFileSync(process.env.EAR), at = w.d_room(e.length); new Uint8Array(w.memory.buffer).set(e, at); if (!w.d_ear()) throw 'ears refused' } w.d_who(0)
const FAM = [0, 6, 3, 1, 4, 7, 2, 5, 9, 10, 8, 11, 12], mid = (v) => { v = [...v].sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : NaN }, top = (v) => (v.length ? Math.max(...v) : NaN)
const wrap = (x) => x - Math.round(x)
for (const [name, plan] of [
  ['music stops after 25 s for 10 s, then plays 15 s more', [['play', 25], ['silent', 10], ['play', 15]]],
  ['20 % faster after 25 s', [['play', 25], ['faster', 20]]],
  ['20 % slower after 25 s', [['play', 25], ['slower', 20]]],
  ['silence for 10 s at the start', [['silent', 10], ['play', 20]]],
]) {
  const falls = [], found = [], never = [], found2 = [], never2 = []; let wrong = 0, beside = 0; let still = [0, 0], quiet = []
  for (let c = 0; c < +n; c++) {
    w.d_new(c + 1); w.d_ears(48000); w.d_style(c + 50); w.b_new(48000, FAM[c % 13], 900 + c); let t = 0, down = false, old = null
    for (const [k, [what, secs]] of plan.entries()) {
      if (what === 'faster' || what === 'slower') w.b_set(0, w.b_truth(1) * (what === 'faster' ? 1.2 : 1 / 1.2))
      let run = 0, at = null, calm = null, end = ''; const log = []
      for (let i = 0; i < 30 * secs && !down; i++, t += 1 / 30) {
        const s = what === 'silent' ? new Float32Array(1600) : new Float32Array(w.memory.buffer, w.b_play(1600), 1600).slice(), q = w.d_in(1600); new Float32Array(w.memory.buffer, q, 1600).set(s); w.d_hear(1600); w.d_step(0)
        const o = new Float32Array(w.memory.buffer, w.d_state(), 460), links = Array.from(o.slice(24, 228)); let v = 0; if (old) { for (let b = 0; b < 17; b++) v += (Math.hypot(links[12 * b] - old[12 * b], links[12 * b + 1] - old[12 * b + 1], links[12 * b + 2] - old[12 * b + 2]) * 30) / 17 } old = links
        if (o[1]) { down = true; falls.push(`dance ${c}, ${t.toFixed(1)} s, ${(i / 30).toFixed(1)} s after the start of "${what}"`) }
        if (what === 'silent') { if (i > 90) { still[0] += v; still[1]++ } if (v < 0.03) calm ??= i / 30; else calm = null; continue }
        log.push([w.b_truth(0), o[4], o[5], o[6]]); const beat = w.b_truth(0), bps = w.b_truth(1) / 60, m = [1, 2, 0.5].find((m) => Math.abs(o[5] / (bps * m) - 1) < 0.04), off = m && (m < 1 ? wrap(beat - o[4] / m) : wrap(m * beat - o[4]))
        end = `feels ${(60 * o[5]).toFixed(0)} for ${(60 * bps).toFixed(0)} beats a minute${m ? `, ${off.toFixed(2)} of a beat off` : ''}, sure ${o[6].toFixed(2)}`
        if (o[6] > 0.35 && m && Math.abs(off) < 0.15) { if (++run >= 30 && at === null) at = (i - 29) / 30 } else run = 0
      }
      if (down) break
      if (what === 'silent' && calm !== null) quiet.push(calm)
      if (k === plan.length - 1) { let r2 = 0, at2 = null, bad = 0, off2 = 0, mb = 0, mo = 0; for (let i = 0; i < log.length; i++) { const a = Math.max(0, i - 30), z = Math.min(log.length - 1, i + 30), mean = (log[z][0] - log[a][0]) / ((z - a) / 30), [b, pb, sp, sure] = log[i], m = [1, 2, 0.5].find((m) => Math.abs(sp / (mean * m) - 1) < 0.06), d = m ? Math.abs(m < 1 ? wrap(b - pb / m) : wrap(m * b - pb)) : 1, yes = sure > 0.35; if (yes && d < 0.15) { if (++r2 >= 30 && at2 === null) at2 = (i - 29) / 30 } else r2 = 0; if (i > 120) { bad = yes && !m ? bad + 1 : 0; off2 = yes && m && d >= 0.15 ? off2 + 1 : 0; mb = Math.max(mb, bad); mo = Math.max(mo, off2) } } if (at2 === null) never2.push(c); else found2.push(at2); wrong += mb > 120; beside += mo > 120; if (at === null) never.push(`dance ${c}, at the end: ${end}`); else found.push(at) }
    }
  }
  console.log(`${name}: ${n} dances, falls ${falls.length} | beat found again: middle ${mid(found).toFixed(1)} s, longest ${top(found).toFixed(1)} s, not in the time ${never.length}` + (still[1] ? ` | silence: still after ${mid(quiet).toFixed(1)} s (middle), ${top(quiet).toFixed(1)} s (longest), speed after 3 s ${(100 * still[0] / still[1]).toFixed(2)} cm/s` : ''))
  console.log(`  second measure: within 8 s ${found2.filter((x) => x <= 8).length} (first measure ${found.filter((x) => x <= 8).length}), never ${never2.length} (${never2.join(' ')}); over 4 s without a break: wrong tempo ${wrong}, beside the beat ${beside}`)
  for (const f of falls) console.log('  fall: ' + f); for (const f of never) console.log('  not found: ' + f)
}
