"""clips.py <work dir>: one MP3 for each of two sentences, six versions, 0.7 s of silence between, all with one level, band and noise floor. Order: README, "Listen"."""
import os, subprocess, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import faults as F
from norm import norm
W, H = sys.argv[1], os.path.dirname(os.path.abspath(__file__)) + '/../clips'; os.makedirs(H, exist_ok=True)
ids = sorted(f[:-4] for f in os.listdir(W + '/norm/swap-bdl-us-u-voiced'))
for n, i in enumerate((ids[3], ids[7])):
    L = lambda s: sf.read(f'{W}/norm/{s}/{i}.wav')[0]; r = L('real-bdl')
    X = [L('man-now'), L('swap-bdl-us-u-voiced'), L('swap-bdl-us-d-voiced'), norm(F.lfsrc(r, np.random.default_rng(1)), 16000, 1), norm(F.f0flat(r, None), 16000, 1), r]
    sf.write(W + '/c.wav', np.concatenate([np.r_[x, np.zeros(11200)] for x in X]) * 2, 16000); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', W + '/c.wav', '-b:a', '64k', f'{H}/ear-{n + 1}.mp3'], check=True); print(i, sum(map(len, X)) / 16000)
