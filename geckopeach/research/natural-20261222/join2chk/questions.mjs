// Pitch at the end of questions as the page says them (seed 0), no sound.   node questions.mjs <geckopeach dir> ...
// Counts: rise = the last 60 ms of voice are over 2 semitones above the lowest point of the last 0.6 s and above the median of the text (as ends.py)
import { readFileSync } from 'node:fs'
const YN = 'Is it cold outside?|Do you like the new car?|Have you seen my glasses?|Can I borrow your pen?|Will they be here soon?|Did she call you back?|Are the shops open on Monday?|Was the film any good?|Could you turn the light off?|Is there any sugar left?|Do we need more paper?|Has the letter arrived?|Are you feeling better today?|Would your brother like some soup?|Did the plumber fix the sink?|Is that your bicycle?|Can we leave a little earlier?|Do you know the way home?|Were you at work yesterday?|Should I wear a coat?|Have we met before?|Is the water warm enough?|Does this bus go to the station?|Will it take very long?|Are those flowers for me?|Did you sleep well?|Can everybody see the screen?|Is your mother at home?|Do they sell stamps here?|May I sit down?'.split('|')
const WH = 'What is your name?|Where do you live?|Who left the door open?|When does the shop close?|Why are you laughing?|How much is this hat?|Which road should we take?|What did you have for lunch?|Where is the nearest bank?|How old is the bridge?|Who wants another biscuit?|When will you be back?|Why did they sell the house?|What colour is the carpet?|How do you spell that word?'.split('|')
const ST = YN.map((t, i) => ['It is cold outside.', 'We like the new car.', 'She has found her glasses.', 'You can borrow my pen.', 'They will be here soon.', 'He called me back.', 'The shops are open on Monday.', 'The film was very good.', 'I turned the light off.', 'There is no sugar left.'][i]).filter(Boolean)
const VC = new Set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW M N NG L R W Y V DH Z ZH B D G JH DX'.split(' ')), med = (a) => { const b = [...a].sort((x, y) => x - y); return (b[(b.length - 1) >> 1] + b[b.length >> 1]) / 2 }
for (const R of process.argv.slice(2)) {
  const I = (f) => import(`${R}/src/${f}`), rd = (f) => readFileSync(`${R}/data/${f}`, 'utf8'), { loadLexicon, textToPhrases, wordVariants } = await I('g2p.js'), { spoken } = await I('spoken.js'), { VOICES, vowelsFor } = await I('voices.js'), { Prosody } = await I('prosody.js'), { timedSentences } = await I('net-timing.js')
  loadLexicon(rd('cmudict.txt')); const V = VOICES.man, T = vowelsFor(JSON.parse(rd('vowels.json')), V), P = new Prosody(JSON.parse(rd('prosody-man.json')))
  for (const [n, L] of Object.entries({ 'yes/no': YN, 'wh': WH, 'statement': ST })) for (const seeds of [[0], [0, 1, 2, 3, 4, 5, 6, 7]]) {
    let up = 0, all = 0; const no = []
    for (const t of L) for (const seed of seeds) {
      const s = timedSentences(P, textToPhrases(spoken(t, (w) => wordVariants(w).length > 0)), V, T, { seed }), q = []
      for (let i = 1; i < s.gci.length; i++) { const c = (s.gci[i] + s.gci[i - 1]) / 2, p = s.segments.find((p) => c >= p.t0 && c < p.t1); if (p && VC.has(p.p)) q.push([c, -12 * Math.log2(s.gci[i] - s.gci[i - 1])]) }
      const m = q.map(([c], i) => [c, med(q.slice(Math.max(0, i - 2), i + 3).map((z) => z[1]))]), z = m[m.length - 1][0], e = med(m.filter((x) => x[0] > z - 0.06).map((x) => x[1])), r = e - Math.min(...m.filter((x) => x[0] > z - 0.6).map((x) => x[1])) > 2 && e > med(m.map((x) => x[1])); all++; up += r; if (seeds.length === 1 && r !== (n === 'yes/no')) no.push(t)
    }
    console.log(R.split('/').slice(-2)[0], n, 'seeds', seeds.length, 'rise', up, 'of', all, no.length ? '| other end: ' + no.join(' ') : '')
  }
}
