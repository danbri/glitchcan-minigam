"""After ../../learned-correction-20261230/scripts/hooks.py: a person can name its correction (`correct: 'sharp'`), and the sharp closing of that correction reaches the audio thread.   python3 hooks2.py <folder of the engine>    Each place must be there."""
import sys; D = sys.argv[1]; f = D + '/new-voice.js'; s = open(f).read(); assert 'correctionOf' not in s, 'it is there already'
for a, b, n in [
 ("!(who.correct && !this.correction)", "!(who.correct && !this.correctionOf(who))", 2),
 ("who.correct && !this.correction && this.lesson('correction', (...files) => this.addCorrection(...files)),", "who.correct && !this.correctionOf(who) && this.lesson(fileOf(who.correct), (json, weights) => this.addCorrection(json, weights, who.correct)),", 1),
 ("  addCorrection(json, weights) {\n    this.correction = new CorrectionNet(JSON.parse(json), new Int8Array(weights))\n  }\n", "  // correct: true or the name of another one.\n  addCorrection(json, weights, name = true) {\n    this.corrections[name] = new CorrectionNet(JSON.parse(json), new Int8Array(weights))\n  }\n  correctionOf({ correct }) {\n    return this.corrections[correct]\n  }\n", 1),
 ("    this.lessons = {}\n  }\n", "    this.lessons = {}\n    this.corrections = {}\n  }\n", 1),
 ("new Corrector(speaker.correction)", "new Corrector(speaker.correctionOf(score.person))", 1),
 ("    const { person } = this.score\n    const own = super.empty(2)\n", "    let { person } = this.score\n    const sharp = person.correct && this.speaker.correctionOf(person).sharp // the closing that belongs to the learned correction\n    if (sharp) person = { ...person, sharp: { ...sharp, period: sharp.period / this.higher } }\n    const own = super.empty(2)\n", 1),
 ("// Small changes from one pulse to the next", "// The files of a learned correction: new-voice-correction or new-voice-correction-<name>.\nconst fileOf = (correct) => (correct === true ? 'correction' : 'correction-' + correct)\n\n// Small changes from one pulse to the next", 1),
]: assert s.count(a) == n, (s.count(a), a); s = s.replace(a, b)
open(f, 'w').write(s)
