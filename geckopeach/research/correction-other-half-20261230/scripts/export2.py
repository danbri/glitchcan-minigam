"""The network of train2.py for the page.   python3 export2.py <net.pkl> <a .json of make.mjs> <amount> <pulses dB> <noise dB> <name>   ->  geckopeach/data/new-voice-correction-<name>.json and .bin (as export.py of the first correction, with the sharp closing)"""
import json, os, subprocess, sys, tempfile; H = os.path.dirname(os.path.abspath(__file__)); net, names, much, p, n, name = sys.argv[1:]
CORNERS = dict(loud=2, early=.056, sizes=[457.845, 66.224, 42.527, -34.79, 213.682], period=.0088)  # as in new-voice.js; loud: as in training
with tempfile.TemporaryDirectory() as t:
    subprocess.run([sys.executable, H + '/../../learned-correction-20261230/scripts/export.py', net, names, much, t], check=True); J = json.load(open(t + '/new-voice-correction.json')); J['what'] = 'A learned correction of the sound: research/correction-other-half-20261230. Teacher: Kokoro am_michael (Apache-2.0).'; J['pulses'], J['noise'] = (round(float(v) / 8.686, 5) for v in (p, n)); J['sharp'] = CORNERS
    o = f'{H}/../../../data/new-voice-correction-{name}'; json.dump(J, open(o + '.json', 'w'), separators=(',', ':')); open(o + '.bin', 'wb').write(open(t + '/new-voice-correction.bin', 'rb').read())
