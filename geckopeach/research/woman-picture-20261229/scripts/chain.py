"""What does each step from her own sound to text to speech cost? The engine of the page says the texts at the times, the melody and the vowel levels of af_heart's own sentence (at-her-times.mjs), so the sound can be compared with hers (Judge of ../../text-20261229/scripts/drive.py; dB, 0 = her recording with other noise).
  python3 chain.py <say.pkl> <person.pkl> <pred.pkl of T> <forms.json> <folder of make.py> <work folder> <out.json> <form[:pulses|:heard|:text] ...>
  :pulses  picture of her own sound, pulses of the recording;  :heard  the same, pulses by rule;  :text  picture from text, pulses by rule"""
import os, sys; HERE = H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../text-20261229/scripts'); A = sys.argv[1:]; os.environ['JAX_PLATFORMS'] = 'cpu'
from drive import *
import subprocess
from scipy.signal import resample_poly
RAW, REC, PR = pickle.load(open(A[0], 'rb')), pickle.load(open(A[1], 'rb'))['D'], pickle.load(open(A[2], 'rb')); forms, data, w, out = A[3:7]; os.makedirs(w, exist_ok=True); O = json.load(open(out)) if os.path.exists(out) else {}
I = {i: dict(text=d['text'], p=d['p'], t0=d['t0'], t1=d['t1'], hz=np.asarray(d['hz'], float).tolist(), en=np.asarray(d['en'], float).tolist(), dur=REC[i]['dur'], gci=np.asarray(REC[i]['gci'], float).tolist(), voiced=(np.asarray(REC[i]['vo']) > 0).astype(int).tolist(), heard=picture(REC[i], Z).astype(float).round(3).tolist(), text_picture=np.asarray(PR[i], float).round(3).tolist()) for i, d in RAW.items() if i in REC}
json.dump(I, open(w + '/in.json', 'w')); J = {i: Judge(REC[i]) for i in I}; pool = ThreadPoolExecutor(4)
for s in A[7:]:
    n, how = s.split(':'); subprocess.run(['nice', 'node', HERE + '/at-her-times.mjs', forms, data, n, how, w + '/in.json', f'{w}/{n}-{how}'], check=True)
    def one(i): y, fs = L.sf.read(f'{w}/{n}-{how}/{i}.wav'); y = resample_poly(y, 1, 3); return J[i](y)
    O[s] = table(s, list(pool.map(one, I))); json.dump(O, open(out, 'w'), indent=1)
