"""Changes the copy of a page folder so that the program can give the times of all sounds to the melody of a voice.   python3 given.py <page folder>/engine/new-voice.js
timer.given = { phones: [{ t0, t1 }], pauses: [0 or 1 for each word] }: then the melody and the levels are those for these times. Only for the tests of this record; the page never has it."""
import sys; f = sys.argv[1]; s = open(f).read()
def swap(a, b):
    global s; assert s.count(a) == 1, a; s = s.replace(a, b)
swap("    const pauses = this.pausesOf(words)\n    const s = new Sentence(words, pauses)\n    const style", "    const pauses = this.given?.pauses ?? this.pausesOf(words)\n    const s = new Sentence(words, pauses)\n    const style")
swap("    // Pitch: four values for each syllable, in units of three semitones.\n", "    if (this.given) phones.forEach((o, i) => Object.assign(o, { t0: this.given.phones[i].t0 / this.slower, t1: this.given.phones[i].t1 / this.slower }))\n    // Pitch: four values for each syllable, in units of three semitones.\n")
open(f, 'w').write(s)
