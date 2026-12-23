"""One listening file: python3 -I listen.py <dir> <sentence id> <out.mp3>. Six steps in a mixed order, equal loudness (EBU R128 integrated), 1 s of silence between them."""
import json, os, re, subprocess, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cross import *
ORDER = ['eng', 'src', 'live', 'rec', 'env', 'pros']
d, i, out = sys.argv[1:4]; r = [x for x in json.load(open(d + '/lref.json')) if x['id'] == i][0]; sg = json.load(open(d + '/segs.json'))[i]
o = steps(d, r, sg, json.load(open(d + '/T-f0.json'))[i]); parts, t = [], 0
for k, n in enumerate(ORDER):
    x = o[n]
    if n == 'live': x = x[int(max(0, sg[0]['t0'] - .05) * FS):int((sg[-1]['t1'] + .12) * FS)]
    q = np.minimum(1, np.minimum(np.arange(len(x)), np.arange(len(x))[::-1]) / 160); x = x * q
    sf.write(d + '/_l.wav', x / np.abs(x).max() * .5, FS, subtype='FLOAT')
    s = subprocess.run(['ffmpeg', '-nostats', '-i', d + '/_l.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    L = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', s)[-1]); y = x / np.abs(x).max() * .5 * 10 ** ((-20 - L) / 20)
    print(k + 1, n, 'start %.2f s, length %.2f s, peak %.2f' % (t, len(y) / FS, np.abs(y).max())); parts += [y, np.zeros(FS)]; t += len(y) / FS + 1
y = np.concatenate(parts[:-1]); print('total %.2f s, peak %.2f' % (len(y) / FS, np.abs(y).max())); assert np.abs(y).max() < .98
sf.write(d + '/_l.wav', y, FS, subtype='PCM_24')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', d + '/_l.wav', '-ar', '44100', '-ac', '1', '-b:a', '128k', out], check=True)
