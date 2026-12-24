"""Man 3 reads the sentence with our times and melody, in the length and the middle pitch of the recording (the way of ../ladder2/step1.py, with the timing file prosody-man3.json).
  python3 ours.py <out folder> <id,id,...>     -> <id>.wav (48 kHz: kind OO; for HO its times and its pitch are used), <id>.json
The new timing file needs the src/ of wip/geckospeach-meaning (3ac08938c), taken out with git archive to W/which/meaning."""
import json, os, subprocess, sys
from people import *
G = W + 'which/meaning/geckopeach/'; out = sys.argv[1]; os.makedirs(out, exist_ok=True)
def say(i, rate, pitch):
    d = f'{out}/one-{i}'; os.makedirs(d, exist_ok=True); json.dump({i: TEXT[i]}, open(d + '/t.json', 'w'))
    subprocess.run(['nice', 'node', H + '/../join/say.mjs', G + 'data/net-man3.bin', d + '/t.json', d, 'voice=man', 'seed=0', f'rate={rate:.4f}', f'pitch={pitch:.4f}', f'src=file://{G}src/', f'pros={G}data/prosody-man3.json'], check=True, capture_output=True)
    x, fs = sf.read(f'{d}/{i}.wav'); return json.load(open(d + '/info.json'))[i], x, fs
for i in sys.argv[2].split(','):
    p0 = phones('bdl', i); L, F = p0[-1][2] - p0[0][1], middle(curve(sound('bdl', i), 16000)); rate, pitch = 1., 1.1
    for k in range(8):
        q, x, fs = say(i, rate, pitch); p = [v for v in q['phones']]; l, f = p[-1][2] - p[0][1], middle(curve(x, fs))
        if abs(l - L) < .002 and abs(f / F - 1) < .005: break
        rate *= l / L; pitch *= F / f
    sf.write(f'{out}/{i}.wav', x, fs, 'FLOAT'); json.dump(dict(rate=round(rate, 4), pitch=round(pitch, 4), median=round(f, 1), recording=round(F, 1), length=round(l, 3), recordingLength=round(L, 3), phones=p), open(f'{out}/{i}.json', 'w')); print(i, k, 'rate %.3f pitch %.3f' % (rate, pitch), 'length %.3f of %.3f s, pitch %.1f of %.1f Hz' % (l, L, f, F), q['unknown'], flush=True)
