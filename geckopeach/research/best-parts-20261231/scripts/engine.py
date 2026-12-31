"""The engine of people-live-17 with the stops of the man and the option `clear`.   python3 engine.py <copy of people-live-17>/engine
clear: a person with `correct` only. true: the number `bright` of the correction (clear-words-20261231). [[Hz, dB], ...]: a fixed colour, straight lines between the points, added to the sizes of the pulses and the noises of every pulse. Why: ../README.md
steady: true: with another pitch the network of the correction hears the pitch of the person. So the voice keeps its level."""
import re, shutil, sys, os
E, H = sys.argv[1], os.path.dirname(os.path.abspath(__file__)); V = '20261231best1'; OLD = '20261231both1'
for f in ('new-voice.js', 'new-voice-core.js', 'geckospeach-core.js'):
    t = open(f'{E}/{f}').read(); assert OLD in t; open(f'{E}/{f}', 'w').write(t.replace(OLD, V))
def edit(f, pairs):
    t = open(f'{E}/{f}').read()
    for a, b in pairs: assert t.count(a) == 1, (f, t.count(a), a); t = t.replace(a, b)
    open(f'{E}/{f}', 'w').write(t)
edit('correction.js', [
    ('  constructor({ names, mean, deviation, layers, much = 1, raise = 0, stretch = 1, pulses = 0, noise = 0, sharp = null }, numbers) {\n    Object.assign(this, { names, mean, deviation, much, raise, sharp })\n',
     '  // bright: dB over 1 kHz, for a person with `clear: true`.\n  constructor({ names, mean, deviation, layers, much = 1, raise = 0, stretch = 1, pulses = 0, noise = 0, sharp = null, bright = 0 }, numbers) {\n    Object.assign(this, { names, mean, deviation, much, raise, sharp, bright })\n'),
    ('  constructor(net) {\n    this.net = net\n', '  // clear: a fixed colour of the person. true: dB over 1 kHz from the file of the correction; or [[Hz, dB], ...], straight lines between them.\n  // dial: the network hears pulses so many times as slow: with the pitch that the user chose, it hears the pitch of the person.\n  constructor(net, clear = null, dial = 1) {\n    this.net = net\n    this.dial = dial\n    this.colour = clear ? colourOf(clear === true ? [[700, 0], [1300, net.bright]] : clear) : null\n'),
    ('      p.tone = Math.log(p.period / 0.009)\n', '      p.seen = p.period * this.dial\n      p.tone = Math.log(p.seen / 0.009)\n'),
    ("this.between(t, 'period')", "this.between(t, 'seen')"),
    ('      out.push(this.numbersOf(this.done, heard[i], heard[i + 1], u - i))\n', '      const y = this.numbersOf(this.done, heard[i], heard[i + 1], u - i)\n      out.push(this.colour ? y.map((v, j) => v + this.colour[j]) : y)\n'),
    ('// For each of n places of a line of numbers: where on', '''// The numbers that a colour adds: ln, for the sizes of the pulse and of the four noises.
function colourOf(points) {
  const dB = (hz) => {
    const k = points.findIndex(([x]) => x > hz)
    if (k <= 0) return (k ? points.at(-1) : points[0])[1]
    const [[a, p], [b, q]] = [points[k - 1], points[k]]
    return p + ((hz - a) / (b - a)) * (q - p)
  }
  const line = (count) => Array.from({ length: count }, (_, j) => dB(bandAt(j, count)) / 8.686)
  const noise = line(NOISE)
  return [...line(BANDS), ...new Array(PHASES).fill(0), ...noise, ...noise, ...noise, ...noise]
}

// For each of n places of a line of numbers: where on''')])
edit('new-voice.js', [
    ('new Corrector(speaker.correctionOf(score.person))', 'new Corrector(speaker.correctionOf(score.person), score.person.clear, score.person.steady ? score.pitch : 1)'),
    ('PEOPLE.woman9light =', '''// The man with sharper pulses and the repairs of the text side: research/best-parts-20261231/README.md
PEOPLE.manstops = { ...PEOPLE.mansharp, stops: 'man' }
PEOPLE.manmelody = { ...PEOPLE.mansharp, melody: 0.5 }
PEOPLE.manboth = { ...PEOPLE.mansharp, stops: 'man', melody: 0.5, steady: true }
PEOPLE.womanclear = { ...PEOPLE.womanboth, steady: true, clear: [[3150, 0], [3600, 2], [4000, 4.5], [4450, 3], [4700, 0]] }
PEOPLE.woman9light =''')])
shutil.copy(H + '/../../../data/new-voice-stops-man.json', E + '/data/new-voice-stops-man.json')
for f in ('new-voice-correction.json', 'new-voice-correction-sharp.json'): shutil.copy(H + '/../../../data/' + f, E + '/data/' + f)
