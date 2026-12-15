"""Render the Harvard sentence set (IEEE 1969, lists 1 and 2, 20 sentences) with
Geckopeach (man, woman), eSpeak NG and CHIMERA, as WAVs, for whisper-score.py.
Adds entries {engine, kind: 'sentence', id, text, file} to <dir>/manifest.json
(keeps the word entries tools/intelligibility.mjs wrote; replaces old sentence entries).
Needs: node, espeak-ng; CHIMERA (MIT, github.com/jamesondh/chimera-vocal-synth) is optional.
Usage: python3 -I geckopeach/tools/render-sentences.py <dir> [chimera-binary]
       GECKO_VOICES=man,woman  (default) selects the Geckopeach voices.
Why and how: the geckopeach skill, "Checks"."""
import json, os, subprocess, sys

HARVARD_1 = [
    'The birch canoe slid on the smooth planks.',
    'Glue the sheet to the dark blue background.',
    "It's easy to tell the depth of a well.",
    'These days a chicken leg is a rare dish.',
    'Rice is often served in round bowls.',
    'The juice of lemons makes fine punch.',
    'The box was thrown beside the parked truck.',
    'The hogs were fed chopped corn and garbage.',
    'Four hours of steady work faced us.',
    'Large size in stockings is hard to sell.',
]
HARVARD_2 = [
    'The boy was there when the sun rose.',
    'A rod is used to catch pink salmon.',
    'The source of the huge river is the clear spring.',
    'Kick the ball straight and follow through.',
    'Help the woman get back to her feet.',
    'A pot of tea helps to pass the evening.',
    'Smoky fires lack flame and heat.',
    "The soft cushion broke the man's fall.",
    'The salt breeze came across from the sea.',
    'The girl at the booth sold fifty bonds.',
]
HARVARD = [('h1-%02d' % i, t) for i, t in enumerate(HARVARD_1, 1)] + [('h2-%02d' % i, t) for i, t in enumerate(HARVARD_2, 1)]

def main():
    out = sys.argv[1]
    chimera = sys.argv[2] if len(sys.argv) > 2 else None
    here = os.path.dirname(os.path.abspath(__file__))
    voices = os.environ.get('GECKO_VOICES', 'man,woman').split(',')
    mpath = os.path.join(out, 'manifest.json')
    man = json.load(open(mpath)) if os.path.exists(mpath) else []
    man = [m for m in man if m.get('kind') != 'sentence']
    def add(engine, i, text, f):
        man.append({'engine': engine, 'kind': 'sentence', 'id': i, 'text': text, 'file': f})
    for i, text in HARVARD:
        for v in voices:
            d = os.path.join(out, 'gecko-' + v); os.makedirs(d, exist_ok=True)
            f = os.path.join(d, i + '.wav')
            subprocess.run(['node', os.path.join(here, 'render.mjs'), text, f, v], check=True, capture_output=True)
            add('gecko-' + v, i, text, f)
        d = os.path.join(out, 'espeak'); os.makedirs(d, exist_ok=True)
        f = os.path.join(d, i + '.wav')
        subprocess.run(['espeak-ng', '-v', 'en-us', '-w', f, text], check=True)
        add('espeak', i, text, f)
        if chimera:
            for body in ['male', 'female']:
                d = os.path.join(out, 'chimera-' + body); os.makedirs(d, exist_ok=True)
                stem = os.path.join(d, i)
                subprocess.run([chimera, 'render', 'text', stem, text, body], check=True, capture_output=True)
                add('chimera-' + body, i, text, stem + '.wav')
        print(i, text, flush=True)
    json.dump(man, open(mpath, 'w'), indent=1)

if __name__ == '__main__':
    main()
