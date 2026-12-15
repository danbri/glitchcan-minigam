"""Build the listening bench (geckopeach/bench/): the same words and sentences
from Geckopeach, eSpeak NG and CHIMERA, as small MP3 files, plus bench.json.
Needs: node, espeak-ng, ffmpeg, a built CHIMERA CLI (MIT, github.com/jamesondh/chimera-vocal-synth).
Usage: python3 -I geckopeach/tools/bench-build.py <intel-dir> <chimera-binary> [asr-score.txt]
<intel-dir> is the output of tools/intelligibility.mjs with the CHIMERA words added
(see the geckopeach skill, "Checks")."""
import json, os, subprocess, sys, tempfile

intel, chimera = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
out = os.path.join(root, 'bench', 'audio')
SENTENCES = [
    ('hello', 'Hello, how are you today?'),
    ('birch', 'The birch canoe slid on the smooth planks.'),
    ('glue', 'Glue the sheet to the dark blue background.'),
    ('well', "It's easy to tell the depth of a well."),
    ('gnats', 'Seven quick gnats sat on a sunny hat.'),
]
ENGINES = ['gecko-man', 'gecko-woman', 'espeak', 'chimera-male', 'chimera-female']

def mp3(src, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-ar', '24000',
                    '-af', 'loudnorm=I=-20:TP=-2', '-b:a', '48k', dst], check=True)

items = []
man = json.load(open(os.path.join(intel, 'manifest.json')))
for m in man:
    if m['engine'] not in ENGINES: continue
    rel = '%s/%s-%s.mp3' % (m['engine'], m['list'], m['word'].replace("'", ''))
    mp3(m['file'], os.path.join(out, rel))
    items.append({'kind': 'word', 'list': m['list'], 'text': m['word'], 'engine': m['engine'], 'src': 'audio/' + rel})

tmp = tempfile.mkdtemp()
for sid, text in SENTENCES:
    for v in ['man', 'woman']:
        w = os.path.join(tmp, 'g-%s-%s.wav' % (v, sid))
        subprocess.run(['node', os.path.join(here, 'render.mjs'), text, w, v], check=True, capture_output=True)
        rel = 'gecko-%s/s-%s.mp3' % (v, sid); mp3(w, os.path.join(out, rel))
        items.append({'kind': 'sentence', 'id': sid, 'text': text, 'engine': 'gecko-' + v, 'src': 'audio/' + rel})
    w = os.path.join(tmp, 'e-%s.wav' % sid)
    subprocess.run(['espeak-ng', '-v', 'en-us', '-w', w, text], check=True)
    rel = 'espeak/s-%s.mp3' % sid; mp3(w, os.path.join(out, rel))
    items.append({'kind': 'sentence', 'id': sid, 'text': text, 'engine': 'espeak', 'src': 'audio/' + rel})
    for body in ['male', 'female']:
        stem = os.path.join(tmp, 'c-%s-%s' % (body, sid))
        subprocess.run([chimera, 'render', 'text', stem, text, body], check=True, capture_output=True)
        rel = 'chimera-%s/s-%s.mp3' % (body, sid); mp3(stem + '.wav', os.path.join(out, rel))
        items.append({'kind': 'sentence', 'id': sid, 'text': text, 'engine': 'chimera-' + body, 'src': 'audio/' + rel})

asr = open(sys.argv[3]).read() if len(sys.argv) > 3 else ''
json.dump({'engines': ENGINES, 'items': items, 'asr': asr}, open(os.path.join(root, 'bench', 'bench.json'), 'w'), indent=1)
print(len(items), 'clips')
