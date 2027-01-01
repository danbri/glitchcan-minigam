# The network of lts-fit.py as one small file: a line of text with the answers, 4-byte numbers (scales, offsets), 1-byte weights.   python3 -I lts-pack.py <in.npz> <out.bin>
import sys, pickle, json
import numpy as np
d = np.load(sys.argv[1]); W = [d[f'arr_{i}'] for i in range(4)]; answers = pickle.load(open(sys.argv[1] + '.answers', 'rb'))
def small(w, axis): s = np.abs(w).max(axis, keepdims=True) / 127 + 1e-12; return s.ravel().astype('<f4'), np.round(w / s).astype('i1')
s0, q0 = small(W[0], 0); s2, q2 = small(W[2], 1)  # one scale for each hidden number
head = json.dumps(dict(size=W[0].shape[1], answers=[' '.join(a) for a in answers]), separators=(',', ':')) + ' '
head += ' ' * (-(len(head) + 1) % 4) + '\n'
b = head.encode() + np.concatenate([s0, W[1].astype('<f4'), s2, W[3].astype('<f4')]).astype('<f4').tobytes() + q0.tobytes() + q2.tobytes()
open(sys.argv[2], 'wb').write(b); print(len(b), 'bytes')
