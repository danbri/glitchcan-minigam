"""Runs a program of the man's correction with the woman's numbers.   python3 hers.py <train.py | apply.py | equal.py | pack.py> <its arguments>
Her delay is 86 samples (man 82); up to 320 pulses in a piece of 1 s (man 200); the level of her pulses goes 4 up (ln), because the inputs "voice" and "level" are made for the level of the man; the sign of af_heart is that of our sound (pack.py turns that of am_michael)."""
import os, runpy, sys; L = os.path.dirname(os.path.abspath(__file__)) + '/../../learned-correction-20261230/scripts'; sys.path.insert(0, L); what = sys.argv[1]; sys.argv = sys.argv[1:]
if what == 'pack.py':
    import pickle, numpy as np; D = pickle.load(open(sys.argv[1] + '/person.pkl', 'rb'))['D']; o = sys.argv[2] + '/teacher'; os.makedirs(o, exist_ok=True)
    for i, d in D.items(): np.clip(np.round(8192 * np.asarray(d['x'], np.float32)), -32767, 32767).astype(np.int16).tofile(f'{o}/{i}.bin'); np.save(f'{o}/{i}.vo.npy', np.stack([d['gci'], d['vo']]).astype(np.float32))
    print(len(D), 'teachers')
else:
    import model; model.LATE, model.NP = 86, 320; RAISE = float(os.environ.get('RAISE', 4)); old = model.features; model.features = lambda P, K, names, g, slack, level: old(P, K, names, g, slack, level + RAISE); runpy.run_path(f'{L}/{what}', run_name='__main__')
