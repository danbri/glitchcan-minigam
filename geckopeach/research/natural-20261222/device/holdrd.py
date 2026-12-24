"""A test of the cause: the same network, but its Rd (output 20) is made smooth over 200 ms or constant (median of the voiced steps of the sentence).  python3 holdrd.py <net.pkl> <out folder> <smooth|const>     V at recorded times"""
import sys, os; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H_ + '/../r3net', H_ + '/../ctrl']
import render3 as R, pickle, json, soundfile as sf; from net3 import *; from ctrl import split
mode = sys.argv[3]; q = pickle.load(open(sys.argv[1], 'rb')); D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb')); U = json.load(open(W + 'ctrl/usable.json')); _, va, te = split(D, U, 1); old = R.netz; k = jnp.asarray(np.hanning(23)[1:-1] / np.hanning(23).sum(), jnp.float32)
def new(*a): r = old(*a); u = r[0, :, 20]; u = jnp.convolve(jnp.pad(u, 10, 'edge'), k, 'valid') if mode == 'smooth' else jnp.median(u) * jnp.ones_like(u); return r.at[0, :, 20].set(u)
R.netz = new; go = R.renderer(q); os.makedirs(sys.argv[2], exist_ok=True)
for i in va: sf.write(f'{sys.argv[2]}/{i}.wav', np.clip(go(D[i])[0], -1, 1), 16000)
