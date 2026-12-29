"""Clips of the listening texts, all at Kokoro's times, pitch and pulses, 16 kHz, one loudness (-23 LUFS; at -20 the peak limit made Kokoro up to 2.7 dB quieter than man 3), mp3 mono 96 kbit/s.
  python3 clips.py <listen.pkl of person.py> <out folder> name=<kokoro | man3 | net file:person:sections>[:pic=<pred.pkl> | :pic=true][:rule=<say.pkl>] ...
:rule = pulses, voicing and releases by rule (byrule.py), not from Kokoro's recording. The distance is still that to the recording.
Also writes <out>/numbers.json with level, colour, breath against Kokoro, and wav files (float) into <out>/wav if --wav is given (for the recognisers)."""
import re, subprocess, sys, tempfile
from drive import *
A = [x for x in sys.argv[1:] if not x.startswith('--')]; DD = pickle.load(open(A[0], 'rb'))['D']; out = A[1]; ids = list(DD); J = {i: Judge(DD[i]) if np.abs(DD[i]['x']).max() else (lambda y: [float('nan')] * 3) for i in ids}  # no recording: no distance
pool = ThreadPoolExecutor(4); f = out + '/numbers.json'; O = json.load(open(f)) if os.path.exists(f) else {}; os.makedirs(out + '/wav', exist_ok=True)
def lufs(p): e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]; return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', e)[1])
for s in A[2:]:
    name, w = s.split('=', 1); w, *rule = w.split(':rule='); w, *pic = w.split(':pic='); w = w.split(':'); PR = {i: picture(DD[i], Z) for i in ids} if not pic or pic[0] == 'true' else pickle.load(open(pic[0], 'rb'))
    IN = DD
    if rule: from byrule import byrule; IN = byrule(pickle.load(open(rule[0], 'rb')), DD)
    if w[0] == 'kokoro': Y = {i: DD[i]['x'] for i in ids}
    else: V = Speaker(load(TODAY), VO['mix'], VO['sections'], VO['gmix']) if w[0] == 'man3' else (lambda q: Speaker(q, w[1], int(w[2])))(load(w[0])); Y = dict(zip(ids, pool.map(lambda i: V.say(IN[i], PR[i]), ids)))
    R = {}
    for i in ids:
        y = np.asarray(Y[i], float); assert np.isfinite(y).all(), (name, i); p = f'{out}/wav/{name}-{i}.wav'; n = 800; y = y[:len(DD[i]['x'])]; e = np.sqrt(np.convolve(y ** 2, np.ones(160) / 160, 'same')); on = np.where(e > e.max() * .01)[0]; y = y[max(0, on[0] - n):on[-1] + n].copy(); y[:160] *= np.linspace(0, 1, 160); y[-160:] *= np.linspace(1, 0, 160); y = np.r_[np.zeros(2400), y, np.zeros(2400)]; L.sf.write(p, y, 16000, subtype='FLOAT'); l, pk = lufs(p); g = min(-23 - l, -1 - pk); L.sf.write(p, y * 10 ** (g / 20), 16000, subtype='FLOAT'); os.makedirs(out + '/clips', exist_ok=True); m = f'{out}/clips/{i}-{name}.mp3'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', '-id3v2_version', '0', m], check=True); R[i] = [round(float(v), 3) for v in J[i](np.asarray(Y[i], float))] + [round(l + g, 2)]
    O[name] = dict(mean=table(name, [r[:3] for r in R.values()]), of=s, texts=R); json.dump(O, open(f, 'w'), indent=1)
