"""Makes data/new-voice.bin and data/new-voice.json (new-voice.js reads them) from the networks of research/text-20261229 and the rhythm network g144,
and data/new-voice-woman.bin and .json: only the times and the melody of a woman (g96heart).
  python3 geckopeach/tools/make-new-voice-data.py [--float file.f32]
The form is that of man3.json: a matrix is { from, rows, cols, scale }, its values are signed bytes in the .bin file; a row makes one output.
--float: also the same values without rounding (float32, value k belongs to byte k), for tools/new-voice-check.mjs.
Order of work: tools/make-compact-data.mjs first (the vowels of the plan come from man3.json). Reasons: skill geckopeach, "The new voice live"."""
import base64, json, os, pickle, subprocess, sys, tempfile
import numpy as np
G = os.path.dirname(os.path.abspath(__file__)) + '/../'; T = G + 'research/text-20261229/'; R = G + 'research/natural-20261222/'
sys.path[:0] = [R + 'ctrl', R + 'diff/scripts']
from cdata import FV, PHONES
HEAR, PIC, RHYTHM = T + 'nets/hear2-48min.pkl', T + 'nets/tmove-14h.npz', G + 'research/training-20261228/net/rhythm-g144-1-leg6.json'
# Of scripts/own.py: his median pitch (the zero of the pitch input), and how g144 was moved to man 3; moved back here.
MID, LENGTH, HIGHER = -.8096590042114258, .957, 1.16
blob, floats = [], []; at = 0
num = lambda v: [float('%.7g' % x) for x in np.asarray(v, float).ravel()]
def put(whole, scale, real):
    """whole: (rows, cols) signed bytes"""
    global at; r, c = whole.shape; o = dict(**{'from': at}, rows=r, cols=c, scale=num(scale)); blob.append(whole.astype(np.int8).tobytes()); floats.append(np.asarray(real, np.float32).tobytes()); at += r * c; return o
def matrix(m, bias=None):
    """m: (inputs, outputs) as in the training"""
    m = np.asarray(m, float).T; s = np.maximum(np.abs(m).max(1), 1e-9) / 127; o = put(np.round(m / s[:, None]), s, m); return o if bias is None else dict(o, bias=num(bias))
def sound(hear, picture, mix=(1.,), sections=None, real=None, about=None):
    """The mouth and the picture of a person. hear: the network that hears the picture (.pkl or .npz); mix: how much of each speaker that it knows, sum 1; sections: length of the tube, 48 = 17.5 cm;
    real: where the filters over 7 kHz come from (a mix again; needed if `mix` has recordings that were played slower or faster)."""
    q = pickle.load(open(hear, 'rb')) if hear.endswith('.pkl') else unpacked(hear)
    n = {k: np.asarray(v, float) for k, v in q['SH']['net'].items()}; s = q['SH']['s']; mix = np.asarray(mix, float)
    # export-net.py gives the constants and the first five layers (its own rounding is the same)
    with tempfile.TemporaryDirectory() as t:
        pickle.dump(dict(q, args=dict(sm='7,3'), val=None), open(t + '/n.pkl', 'wb')); json.dump(dict(mic=dict(mix=list(mix), sections=sections or q['sections'], pitch=125.3, **(dict(gmix=list(real)) if real else {}))), open(t + '/v.json', 'w'))
        subprocess.run([sys.executable, G + 'tools/export-net.py', t + '/n.pkl', t + '/n.bin', '--voices', t + '/v.json'], check=True, stdout=subprocess.DEVNULL); b = open(t + '/n.bin', 'rb').read(); h = json.loads(b[4:4 + int.from_bytes(b[:4], 'little')])
    v = h['voices']['mic']; vo = v['voice']; emb = FV @ n['f'] + n['e']
    bias = {k: n[b_] + mix @ np.asarray(s[k], float) for k, b_ in dict(a='ab', c='cb', b='bb', o='ob', g='gain').items()}
    last = matrix(n['o'] * 3, bias['o'])
    mouth = dict(phones={p: num(e) for p, e in zip(PHONES, emb)}, outputs=[dict(name=k, range=h['range'].get(k)) for k in h['outputs']], first=matrix(n['a'], bias['a']), around=matrix(n['c'], bias['c']), second=matrix(n['b'], bias['b']), last=last, planGain=num(bias['g']), pitch=1, mid=MID, ear=matrix(n['ha'], n['hab']), heard=matrix(n['ho'], np.zeros(n['ho'].shape[1])))
    for o in mouth['outputs']:
        if o['range'] is None: del o['range']
    voice = dict(slices=vo['sections'] * vo['length'], places=vo['sections'], returnPhase=vo['returnPhase'], humLevel=vo['bar'], roomLevel=vo['floor'], burst=vo['burst'], pulse=vo['pulse'], colours=dict(microphone=vo['eq'], breath=vo['breath'], hiss=vo['hiss'], room=vo['floorShape']))
    # The network that makes the picture
    z = np.load(picture); pic = dict(phones={p: num(e) for p, e in zip(PHONES, FV)}, first=matrix(z['a'], z['ab']), layers=[dict(reach=d, taps=matrix(z[f'{i}/k'], None), gate=matrix(z[f'{i}/g'], z[f'{i}/gb']), out=matrix(z[f'{i}/o'], z[f'{i}/ob'])) for i, d in enumerate((1, 2, 4, 8, 1, 2, 4, 8))], last=matrix(z['o'], z['ob']))
    return voice, mouth, pic, v['release']
def folds(voice, hz, loud):
    """The numbers of the closing (CORNERS in new-voice.js) that belong to one voice, by the rule of research/pulse-20261229 (rule.json: corner 1.3, place 1.12 x 0.05, full 10 dB): how sharp the corner of each stored curve is.
    hz: the middle pitch that this voice learned; loud: ln of the size of its loud pulses"""
    k = np.arange(12, 25); e = 2 * np.pi * k * .056; c = np.array([voice['pulse']['base'], *voice['pulse']['shapes']]); return dict(sizes=num(1.3 * -2 * np.pi ** 2 / 13 * ((c[:, 11:24] * np.cos(e) - c[:, 35:48] * np.sin(e)) @ k ** 1.5)), period=round(1 / hz, 5), full=round(float(np.exp(-loud) * 10 ** .5), 2), loud=loud)
def unpacked(f):
    """hear.npz of ci/sound: names like net/a, s/a, g/eq"""
    z = np.load(f); o = {}; [o.setdefault(k.split('/')[0], {}).__setitem__(k.split('/')[1], z[k]) for k in z.files if '/' in k]; return dict(SH=o, step=json.loads(str(z['about']))['step'])
# Of a woman: the register of the file (its own mean pitch and length were moved to those of the man of the page), then her middle pitch, 10.00 semitones over am_michael's
# (research/woman-20261229/data/ranges.json), taken away: so the networks see her melody at the pitch that they know, and `pitch` of the person raises the folds.
WOMAN = G + 'research/training-20261228/net/rhythm-g96heart-1-leg3.json'; WLENGTH, WHIGHER = 1.0793, 8.99 - 10.
# Rhythm: stored by inputs in the old file, by outputs here. A GRU layer uses its second matrix two times: rows 0 to 2 d for the gates, the rest for the new state.
def old(m, a=0, e=None): w = np.frombuffer(base64.b64decode(m['d']), np.int8).reshape(m['n'], m['m']).T[a:e]; c = np.array(m['s'])[a:e]; return put(w, c, w * c[:, None])
def net(w):
    w, = w
    if 'W0' not in w: return [dict(first=dict(old(w['a']), bias=w['ab']), second=dict(old(w['b']), bias=w['bb']), last=dict(old(w['o']), bias=w['ob']), direct=dict(old(w['l']), bias=[0] * len(w['ob'])))]
    side = lambda j: (lambda d: dict(input=dict(old(w[f'W{j}']), bias=w[f'b{j}']), gates=dict(old(w[f'U{j}'], 0, 2 * d), bias=[0] * 2 * d), state=dict(old(w[f'U{j}'], 2 * d), bias=[0] * d)))(w[f'U{j}']['n'])
    return dict(first=dict(old(w['a']), bias=w['ab']), layers=[[side(0), side(1)], [side(2), side(3)]], last=dict(old(w['o']), bias=w['ob']), direct=dict(old(w['l']), bias=[0] * len(w['ob'])))
def rhythm(file, length, higher, kinds=T + 'data/kinds.json'):
    r = json.load(open(file)); assert not r['melody']['kinds'] and r['choice']['spread'] == [0, 0, 0] and r['choice']['gain'] == 1 and r['plenSd'] == 0, 'new-voice.js has no code for this'
    return dict(pauseLimit=r['choice']['pause'], length=net(r['dur']), pitch=net(r['f0']), pause=net(r['pause']), pauseLength=net(r['plen']), level=net(r['level']), vowelLevel=json.load(open(kinds)), slower=1 / length, higher=higher, examples=dict(sentences=[], pitch=dict(values=[]), signature=dict(values=[])))
def lines(o, deep): return json.dumps(o, separators=(',', ':')) if not deep or not isinstance(o, dict) else '{\n' + ',\n'.join(json.dumps(k) + ': ' + lines(x, deep - 1) for k, x in o.items()) + '\n}'
def save(name, parts, folder=G + 'data/'):
    """writes the two files and starts the next pair"""
    global at; open(f'{folder}{name}.json', 'w').write(lines(parts, 2) + '\n'); open(f'{folder}{name}.bin', 'wb').write(b''.join(blob)); all_ = b''.join(floats); blob.clear(); floats.clear(); at = 0; return all_
if __name__ == '__main__':
    voice, mouth, picture, releases = sound(HEAR, PIC); man = json.load(open(G + 'data/man3.json'))
    all_ = save('new-voice', dict(about='Made by geckopeach/tools/make-new-voice-data.py. A part with "from" is a matrix: its values are in new-voice.bin. Rhythm and sound were learned from Kokoro-82M (Apache-2.0), voice am_michael; no part of Kokoro is here.', voice=voice, mouth=mouth, picture=picture, vowels=man['vowels'], timing=rhythm(RHYTHM, LENGTH, -HIGHER), releases=releases))
    if '--float' in sys.argv: open(sys.argv[sys.argv.index('--float') + 1], 'wb').write(all_)
    save('new-voice-woman', dict(about='Made by geckopeach/tools/make-new-voice-data.py, form as new-voice.json. Times, pauses and melody, learned from Kokoro-82M (Apache-2.0), voice af_heart, a synthetic woman; no part of Kokoro is here.', timing=rhythm(WOMAN, WLENGTH, WHIGHER)))
    for f in ('new-voice.json', 'new-voice.bin', 'new-voice-woman.json', 'new-voice-woman.bin'): import gzip; b = open(G + 'data/' + f, 'rb').read(); print(f, len(b), 'bytes, gzip', len(gzip.compress(b, 9)))
