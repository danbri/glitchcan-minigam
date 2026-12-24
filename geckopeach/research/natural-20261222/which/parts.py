"""Forms of the tool, with the times and the pitch of rms (README.md, section 4, second round), and what the times alone and the pitch alone cost. Eight development sentences.   python3 parts.py <out folder> <form> ...     forms: mix rubber limit times pitch"""
import tool
from amount import *
o = sys.argv[1]
for n in sys.argv[2:]:
    os.makedirs(f'{o}/{n}', exist_ok=True); tool.LIMIT[:] = [.55, 1.8] if n in ('limit', 'mixlimit') else [.4, 2.5]; how = n.replace('limit', '') or 'psola'
    for i in DEV:
        x, S = sound('bdl', i), phones('bdl', i); T, C = other('rms', i); own = curve(x, 16000)
        if n in ('times', 'pitch'):  # the units give the new times of the sounds; a sentence with another pause is left out
            q = make(i, T, C)[1]; how = 'psola'
            if not q: continue
            a, b = [[p[1] for p in v] + [v[-1][2]] for v in (S, q)]; T, C = (q, (np.interp(own[0], a, b), own[1])) if n == 'times' else (S, (np.interp((C[0] - T[0][1]) * (a[-1] - a[0]) / (T[-1][2] - T[0][1]) + a[0], b, a), C[1]))
        z, _, g = change(x, 16000, S, T, C, how); sf.write(f'{o}/{n}/{i}.wav', z, FS, 'FLOAT'); print(i, n, 'stretch %.2f (%.2f to %.2f) pitch %.2f st, median %.1f' % (g['stretch'], *g['most'], g['pitch'], g['median']), flush=True)
