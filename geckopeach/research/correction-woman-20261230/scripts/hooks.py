"""More than one learned correction: `correct: true` of a person = that of the man (data/new-voice-correction.*), `correct: 'woman'` = data/new-voice-correction-woman.*. Each file is loaded only for a person who needs it.
  python3 hooks.py <folder of an engine that has the correction of the man>     (used for this engine and, by page.sh, for the copy of people-live-13)"""
import sys; f = sys.argv[1] + '/new-voice.js'; s = open(f).read(); assert 'corrections' not in s, 'it is there'
for a, b in [
 ("    return !!this.timerOf(who) && !(who.correct && !this.correction)\n", "    return !!this.timerOf(who) && !(who.correct && !this.corrections[correctionOf(who)])\n"),
 ("    if (this.timerOf(who) && !(who.correct && !this.correction)) return Promise.resolve()\n", "    if (this.knows(who)) return Promise.resolve()\n    const correction = who.correct && correctionOf(who)\n"),
 ("      who.correct && !this.correction && this.lesson('correction', (...files) => this.addCorrection(...files)),\n", "      correction && !this.corrections[correction] && this.lesson(correction, (...files) => this.addCorrection(...files, who.correct)),\n"),
 ("  // The learned correction of the sound (correction.js).\n  addCorrection(json, weights) {\n    this.correction = new CorrectionNet(JSON.parse(json), new Int8Array(weights))\n", "  // The learned correction of the sound (correction.js). correct: as in the data of a person.\n  addCorrection(json, weights, correct = true) {\n    this.corrections[correctionOf({ correct })] = new CorrectionNet(JSON.parse(json), new Int8Array(weights))\n"),
 ("new Corrector(speaker.correction)", "new Corrector(speaker.corrections[correctionOf(score.person)])"),
 ("    this.others = {} // speakers with own networks for the picture and the mouth\n", "    this.others = {} // speakers with own networks for the picture and the mouth\n    this.corrections = {}\n"),
 ("const personOf = (person) => {\n", "// correct: true = the correction that the man learned, 'woman' = that of the woman. The name of its file.\nconst correctionOf = ({ correct }) => (correct === true ? 'correction' : 'correction-' + correct)\nconst personOf = (person) => {\n"),
]: assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
open(f, 'w').write(s)
