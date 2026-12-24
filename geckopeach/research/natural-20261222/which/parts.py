"""Which part of a change costs: the times alone, the pitch alone, a smaller limit of the stretch. Eight development sentences, the way of rms.   python3 parts.py <out folder>"""
from amount import *
o = sys.argv[1]
for i in DEV:
    x, S = sound('bdl', i), phones('bdl', i); T, C = other('rms', i); own = curve(x, 16000); L = lambda P: P[-1][2] - P[0][1]
    # the pitch curve of the recording, moved with the units to the times of rms: change() reads the curve on the clock of the goal
    q = make(i, T, C)[1]; to = lambda t: np.interp(t, [p[1] for p in S] + [S[-1][2]], [p[1] for p in q] + [q[-1][2]]) if q else None
    V = {}
    if q: V['times'] = (q, (to(own[0]), own[1]))
    f = lambda t: np.interp(t, [p[1] for p in q] + [q[-1][2]], [p[1] for p in S] + [S[-1][2]]) if q else None
    if q: V['pitch'] = (S, (f((C[0] - T[0][1]) * L(S) / L(T) + S[0][1]), C[1]))
    for n, (T1, C1) in V.items():
        os.makedirs(f'{o}/{n}', exist_ok=True); z, _, g = change(x, 16000, S, T1, C1, 'psola'); sf.write(f'{o}/{n}/{i}.wav', z, FS, 'FLOAT'); print(i, n, 'stretch %.2f pitch %.2f' % (g['stretch'], g['pitch']), flush=True)
