"""Teacher's speech + our sound of make.mjs -> small files for train.py.   python3 pack.py <folder of inputs.py + stops.py> <folder of make.mjs>   -> <make>/teacher/<id>.bin (int16, x 8192, with the sign of ours), voiced marks <id>.vo.npy"""
import os, pickle, sys, numpy as np
D = pickle.load(open(sys.argv[1] + '/person.pkl', 'rb'))['D']; o = sys.argv[2] + '/teacher'; os.makedirs(o, exist_ok=True)
for i, d in D.items(): np.clip(np.round(-8192 * d['x']), -32767, 32767).astype(np.int16).tofile(f'{o}/{i}.bin'); np.save(f'{o}/{i}.vo.npy', np.stack([d['gci'], d['vo']]).astype(np.float32))
print(len(D), 'teachers')
