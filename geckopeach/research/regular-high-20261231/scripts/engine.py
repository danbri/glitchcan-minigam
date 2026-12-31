"""Puts the two options of this record into an engine folder of people-live-19: `drift` and `calm` of a person, and the persons that use them.   python3 engine.py <engine folder> [--persons <json: { name: [old name, { more }] }>]
drift: numbers for class Uneven: small slow changes of the period, also with even folds. calm: the breath in weak voice (README, section 7)."""
import json, re, sys
d = sys.argv[1]; P = json.loads(sys.argv[3]) if '--persons' in sys.argv else {}
def sub(f, *pairs):
    t = open(f'{d}/{f}').read()
    for a, b in pairs: assert t.count(a) == 1, (f, t.count(a), a); t = t.replace(a, b)
    open(f'{d}/{f}', 'w').write(t)
sub('new-voice.js',
 ("//   colour: [Hz, dB] of peaks and dips that stay the same in all sounds.\n", """//   colour: [Hz, dB] of peaks and dips that stay the same in all sounds.
//   drift: numbers for class Uneven: each period is a little longer or shorter than the melody says, in slow waves, as in real readers.
//   calm: 0 to 1: with a learned correction, less breath and more pulse over 1 kHz also in the weak voice of vowels, L, R, W, Y, M, N, NG.
//   Why these two, and the numbers of 69 real readers: research/regular-high-20261231/README.md
"""),
 ("    if (!(pulses ? more : uneven) && !louder) return\n", "    const { drift } = score.person\n    if (!(pulses ? more : uneven) && !louder && !drift) return\n"),
 ("    const numbers = !(pulses ? more : uneven) ? EVEN :", "    const numbers = !(pulses ? more : uneven) ? drift ?? EVEN :"),
 ("    slack.forEach((v, k) => corrector.addPulse(closings[firstPulse + k], v, level[k]))\n", "    const { calm } = this.score.person\n    slack.forEach((v, k) => corrector.addPulse(closings[firstPulse + k], v, level[k], calm ? calm * this.openAt(closings[firstPulse + k]) : 0))\n"),
 ("strength = 0.1, most = 6, edge = 0 }, random) {", "strength = 0.1, most = 6, edge = 0, keep = 0.8 }, random) {"),
 ("    Object.assign(this, { weaker, loud, period, wander: slow, grows, strength, most, edge })\n", "    Object.assign(this, { weaker, loud, period, wander: slow, grows, strength, most, edge, keep, fresh: keep === 0.8 ? 0.6 : Math.sqrt(1 - keep * keep) })\n"),
 ("    this.slow = 0.8 * this.slow + 0.6 * b\n", "    this.slow = this.keep * this.slow + this.fresh * b\n"),
 ("  // edge: the voice beside a sound without voice changes", "  // keep: how much of the slow change the next pulse keeps.\n  // edge: the voice beside a sound without voice changes"),
 ("const NOSE = new Set(['M', 'N', 'NG'])\n", "const NOSE = new Set(['M', 'N', 'NG'])\nconst WITH_VOICE = new Set([...OPEN, 'B', 'D', 'G', 'V', 'DH', 'Z', 'ZH', 'JH'])\n"),
 ("  // What another person changes in the tracks. S and SH:", """  // 1 in a vowel, L, R, W, Y, M, N or NG, 0 in all other sounds; 20 ms between them. After a sound without voice it starts 30 ms later: there the breath belongs to the sound before.
  openAt(t) {
    const { segments } = this.score
    let size = 0
    for (const [k, { p, t0, t1 }] of segments.entries()) {
      if (!OPEN.has(p) || t < t0 - 0.02 || t > t1 + 0.02) continue
      const [before, after] = [segments[k - 1], segments[k + 1]]
      const joined = (s, gap) => s && Math.abs(gap) < 0.005 && OPEN.has(s.p)
      const start = joined(before, before?.t1 - t0) ? 1 : (t - t0 - (before && !WITH_VOICE.has(before.p) ? 0.03 : 0)) / 0.02
      const end = joined(after, after?.t0 - t1) ? 1 : (t1 - t) / 0.02
      if (t >= t0 && t <= t1) size = Math.max(size, clip(Math.min(start, end), 0, 1))
    }
    return size
  }
  // What another person changes in the tracks. S and SH:"""),
)
if P:
    t = open(f'{d}/new-voice.js').read(); a = 'PEOPLE.woman9light = '; assert t.count(a) == 1
    t = t.replace(a, ''.join(f"PEOPLE.{n} = {{ ...PEOPLE.{old}, {', '.join(f'{k}: {json.dumps(v)}' for k, v in more.items())} }}\n" for n, (old, more) in P.items()) + a); open(f'{d}/new-voice.js', 'w').write(t)
sub('correction.js',
 ("  addPulse(time, slack, level) {\n    this.pulses.push({ time, slack, level: level + this.net.raise })\n", "  // calm: 0 to 1: how much of the balance of loud pulses (more pulse, less noise over 1 kHz) this pulse gets too, if it is weak.\n  addPulse(time, slack, level, calm = 0) {\n    this.pulses.push({ time, slack, level: level + this.net.raise, calm })\n"),
 ("    const voiced = clip(2 * p.voiced - 0.5, 0, 1)\n", "    const voiced = clip(2 * p.voiced - 0.5, 0, 1)\n    const quiet = p.calm ? Math.max(voiced, p.calm * clip(5 * p.voiced - 0.25, 0, 1)) : voiced\n"),
 ("(net.much * v + voiced * net.more[j]) / 3)", "(net.much * v + quiet * net.more[j]) / 3)"),
)
