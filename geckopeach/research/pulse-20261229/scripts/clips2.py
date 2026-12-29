"""The 15 listening texts before and after the repair: the same cut, the same times, one loudness (-23 LUFS), 16 kHz.   python3 clips2.py <out folder> [seed]
own2 / own3 / own3breath (only the breath and the corner) / own3pulse (only the changes from pulse to pulse) / own3soft (as own3, but weak = 20, not 13: smaller changes in the middle loudness, section 10): text to speech, no Kokoro in the path; chain2 / chain3: Kokoro's times and pitch, pulses by rule (chain without the slow change of the period: the pitch of Kokoro has its own). kokoro: the teacher.
Writes <out>/clips/<text>-<name>.mp3, <out>/wav/<name>-<text>.wav (for words.py and regular.py), numbers.json"""
import json, re, subprocess
from say import *
H3 = os.path.dirname(os.path.abspath(__file__)); RULE = json.load(open(H3 + '/../data/rule.json'))
def lufs(p): e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]; return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', e)[1])
def put(out, name, Y, cut):
    os.makedirs(out + '/wav', exist_ok=True); os.makedirs(out + '/clips', exist_ok=True); L_ = {}
    for i, y in Y.items():
        a, b = cut[i]; y = np.asarray(y, float)[a:b].copy(); assert np.isfinite(y).all(); y[:160] *= np.linspace(0, 1, 160); y[-160:] *= np.linspace(1, 0, 160); y = np.r_[np.zeros(2400), y, np.zeros(2400)]; p = f'{out}/wav/{name}-{i}.wav'; sf.write(p, y, 16000, subtype='FLOAT'); l, pk = lufs(p); g = min(-23 - l, -1 - pk); sf.write(p, y * 10 ** (g / 20), 16000, subtype='FLOAT'); L_[i] = round(l + g, 2)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', '-id3v2_version', '0', f'{out}/clips/{i}-{name}.mp3'], check=True)
    return L_
def cuts(Y):
    o = {}
    for i, y in Y.items(): y = np.asarray(y, float); e = np.sqrt(np.convolve(y ** 2, np.ones(160) / 160, 'same')); on = np.where(e > e.max() * .01)[0]; o[i] = (max(0, on[0] - 800), min(len(y), on[-1] + 800))
    return o
if __name__ == '__main__':
    out = sys.argv[1]; seed = int(sys.argv[2]) if len(sys.argv) > 2 else 1; V = Voice(); O = {}
    for s, a, b, r in (('own', 'own2', 'own3', RULE), ('listen', 'chain2', 'chain3', {k: v for k, v in RULE.items() if k != 'wan'})):
        Y0 = voice(V, s, 'rule'); c = cuts(Y0); Y1 = voice(V, s, 'rule', r, seed=seed); O[a], O[b] = dict(loudness=put(out, a, Y0, c)), dict(loudness=put(out, b, Y1, c))
        if s == 'own':
            P_ = ('per', 'amp', 'weak', 'most', 'wan')
            for n, q in (('own3breath', {k: v for k, v in r.items() if k not in P_}), ('own3pulse', {k: v for k, v in r.items() if k in P_ + ('loud',)}), ('own3soft', dict(r, weak=20))): O[n] = dict(loudness=put(out, n, voice(V, s, 'rule', q, seed=seed), c))
        if s == 'listen': O['kokoro'] = dict(loudness=put(out, 'kokoro', {i: d['x'] for i, d in data(s, 'rec')[0].items()}, c)); [O[n].update(table(n, judge(s, Y))) for n, Y in ((a, Y0), (b, Y1))]
    json.dump(O, open(out + '/numbers.json', 'w'), indent=1)
