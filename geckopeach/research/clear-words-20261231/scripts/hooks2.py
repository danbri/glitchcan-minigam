"""Named corrections (`correct: 'sharp'`, state e866d4ca0 of wip/geckospeach-correction-half) for the page folder of learned-correction-20261230/scripts/page.sh.   python3 hooks2.py <page folder>"""
import shutil, sys, os; D = sys.argv[1] + '/engine/'; G = os.path.dirname(os.path.abspath(__file__)) + '/../../../'
s = open(D + 'new-voice.js').read()
for a, b in [
 ("    return !!this.timerOf(who) && !(who.correct && !this.correction)\n", "    return !!this.timerOf(who) && !(who.correct && !this.correctionOf(who))\n"),
 ("    if (this.timerOf(who) && !(who.correct && !this.correction)) return", "    if (this.timerOf(who) && !(who.correct && !this.correctionOf(who))) return"),
 ("      who.correct && !this.correction && this.lesson('correction', (...files) => this.addCorrection(...files)),\n", "      who.correct && !this.correctionOf(who) && this.lesson(fileOf(who.correct), (json, weights) => this.addCorrection(json, weights, who.correct)),\n"),
 ("  addCorrection(json, weights) {\n    this.correction = new CorrectionNet(JSON.parse(json), new Int8Array(weights))\n  }\n", "  // correct: true or the name of another one.\n  addCorrection(json, weights, name = true) {\n    ;(this.corrections ||= {})[name] = new CorrectionNet(JSON.parse(json), new Int8Array(weights))\n  }\n  correctionOf({ correct }) {\n    return this.corrections?.[correct]\n  }\n"),
 ("new Corrector(speaker.correction)", "new Corrector(speaker.correctionOf(score.person))"),
 ("    const { person } = this.score\n    const own = super.empty(2)\n", "    let { person } = this.score\n    const sharp = person.correct && this.speaker.correctionOf(person).sharp // the closing that belongs to the learned correction\n    if (sharp) person = { ...person, sharp: { ...sharp, period: sharp.period / this.higher } }\n    const own = super.empty(2)\n"),
 ("// Small changes from one pulse to the next", "// The files of a learned correction: new-voice-correction or new-voice-correction-<name>.\nconst fileOf = (correct) => (correct === true ? 'correction' : 'correction-' + correct)\n\n// Small changes from one pulse to the next"),
 ("PEOPLE.mancorrect = { ...PEOPLE.manplain, correct: true }\n", "PEOPLE.mancorrect = { ...PEOPLE.manplain, correct: true }\nPEOPLE.mansharp = { ...PEOPLE.manplain, correct: 'sharp' }\n"),
]: assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
open(D + 'new-voice.js', 'w').write(s)
for e in ('json', 'bin'): shutil.copy(f'{G}data/new-voice-correction-sharp.{e}', D + 'data/')
