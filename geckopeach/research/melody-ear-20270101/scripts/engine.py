"""A test copy of the live engine that can take the times, the pauses and the melody of a sentence from outside. Nothing of this goes to a live page.
  python3 engine.py <folder of people-live-23> <empty folder>
timer.given = { phones: [{ t0, t1 }], pauses: [0 or 1 for each word], pitch: [four values for each syllable, units of 3 semitones round the middle of the person] }; each part may be missing."""
import os, shutil, sys
src, out = sys.argv[1:]; assert not os.path.exists(out) or not os.listdir(out); shutil.copytree(src, out, dirs_exist_ok=True); f = out + '/engine/new-voice.js'; s = open(f).read(); open(out + '/package.json', 'w').write('{"type":"module"}')
def swap(a, b):
    global s; assert s.count(a) == 1, a; s = s.replace(a, b)
swap("    const pauses = this.pausesOf(words)\n    const s = new Sentence(words, pauses)\n    const style", "    const given = this.given\n    const pauses = given?.pauses ?? this.pausesOf(words)\n    const s = new Sentence(words, pauses)\n    const style")
swap("    // Pitch: four values for each syllable, in units of three semitones.\n", "    if (given?.phones) phones.forEach((o, i) => Object.assign(o, { t0: given.phones[i].t0 / this.slower, t1: given.phones[i].t1 / this.slower }))\n    // Pitch: four values for each syllable, in units of three semitones.\n")
swap("    const points = s.syllables.flatMap((y, k) => {\n", "    if (given?.pitch) pitch = given.pitch\n    const points = s.syllables.flatMap((y, k) => {\n")
swap("    return { phones, duration, levels,", "    return { given: { pitch: pitch.map((y) => Array.from(y)), middle: this.reading.middle, of: s.phones.map((q) => q.word), syllables: s.syllables.map((y) => ({ vowel: y.vowel, phones: y.phones, accent: y.accent, word: y.word })), words: words.map((w) => w.text) }, phones, duration, levels,")
open(f, 'w').write(s)
