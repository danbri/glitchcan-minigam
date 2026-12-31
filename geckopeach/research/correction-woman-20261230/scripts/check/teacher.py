"""The teacher's own sound for score.py.   python3 teacher.py <folder of inputs.py> <out folder> <noises>"""
import os, pickle, sys, numpy as np, soundfile as sf
for s in sys.argv[3].split(','):
    os.makedirs(f'{sys.argv[2]}/{s}', exist_ok=True)
    for i, d in pickle.load(open(sys.argv[1] + '/person.pkl', 'rb'))['D'].items(): sf.write(f'{sys.argv[2]}/{s}/{i}.wav', np.asarray(d['x'], np.float32), 16000, subtype='FLOAT')
