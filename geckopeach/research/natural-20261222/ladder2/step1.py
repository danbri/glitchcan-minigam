"""Step 1: man 3 from text, with the length and the middle pitch of the recording.   python3 step1.py <ladder|fit> <out dir>
Runs ../join/say.mjs (the page's code, seed 0, voice "man" of data/net-man3.bin = the homepage) some times: rate until the speech is as long as in the recording (2 ms), pitch until the median pitch of the sound (Praat) is that of the recording.
Writes <id>.wav (48 kHz) and step1.json {id: rate, pitch, medians, lengths, start and end of the speech}."""
import json, os, pickle, subprocess, sys
import numpy as np, parselmouth, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); W = '/home/user/wt-diff-dl/'; which, out = sys.argv[1:3]; P = json.load(open(H + '/pick.json'))[which]; D = pickle.load(open(W + 'signal/data-rel2.pkl', 'rb')); os.makedirs(out, exist_ok=True); R = {}
def f0(x, fs): f = parselmouth.Sound(x.astype(float), fs).to_pitch_ac(.005, 60, pitch_ceiling=300).selected_array['frequency']; return float(np.median(f[f > 0]))
def say(i, rate, pitch):
    json.dump({i: P[i]['text']}, open(out + '/t.json', 'w')); subprocess.run(['node', H + '/../join/say.mjs', H + '/../../../data/net-man3.bin', out + '/t.json', out + '/one', 'voice=man', 'seed=0', f'rate={rate:.4f}', f'pitch={pitch:.4f}'], check=True, capture_output=True)
    q = json.load(open(out + '/one/info.json'))[i]; x, fs = sf.read(f'{out}/one/{i}.wav'); return q, x, fs
for i in P:
    d = D[i]; a = [v[1] for v in d['al'] if v[2] >= 0]; L, F = a[-1][3] - a[0][0], f0(d['x'], 16000); rate, pitch = 1., 1.1
    for k in range(6):
        q, x, fs = say(i, rate, pitch); p = q['phones']; l, f = p[-1][2] - p[0][1], f0(x, fs); print(i, k, 'rate %.3f pitch %.3f' % (rate, pitch), 'length %.3f of %.3f s, pitch %.1f of %.1f Hz' % (l, L, f, F), flush=True)
        if abs(l - L) < .002 and abs(f / F - 1) < .005: break
        rate *= l / L; pitch *= F / f
    R[i] = dict(rate=round(rate, 4), pitch=round(pitch, 4), median=round(f, 1), recording=round(F, 1), length=round(l, 3), recordingLength=round(L, 3), t0=p[0][1], t1=p[-1][2], phones=p); sf.write(f'{out}/{i}.wav', x, fs, 'FLOAT')
json.dump(R, open(out + '/step1.json', 'w'), indent=0)
