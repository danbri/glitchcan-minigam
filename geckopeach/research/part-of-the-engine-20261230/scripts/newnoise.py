"""The sounds of ../constants.md again, from the committed files only, with other noises (../check.md, tests A and B).
  python3 newnoise.py <person.pkl> <out folder> <noise,...> <id,...> <arm>=<controls.npz with <arm>/<id>/raw | folder of <id>.npz>=<constants.npz | today> ...    -> <out>/<arm>/<noise>/<id>.wav"""
import sys; P0_, OUT_, NO_, IDS, *W_ = sys.argv[1:]; sys.argv = ['fit2.py', 'none', P0_, '-', '-', IDS]; __file__ = __file__.rsplit('/', 1)[0] + '/fit2.py'
exec(open(__file__).read().split("if __name__ == '__main__'")[0])
for q in W_:
    arm, src, con = q.split('='); K = K0 if con == 'today' else {**K0, **fromfile(con)}
    for i in IDS.split(','):
        if os.path.isdir(src): z = np.load(f'{src}/{i}.npz')
        else:
            z = next((Z for Z in map(np.load, src.split('+')) if f'{arm}/{i}/raw' in Z.files), None); z = {k: z[f'{arm}/{i}/{k}'] for k in ('raw', 'gci', 'first')}
        b, n, NG, keep, d = prepare(i)
        for s in NO_.split(','): os.makedirs(f'{OUT_}/{arm}/{s}', exist_ok=True); y = np.asarray(play(i, z, K, b, n, NG, int(s))); assert np.isfinite(y).all(); sf.write(f'{OUT_}/{arm}/{s}/{i}.wav', np.clip(y[:int(d['dur'] * 16000)], -1, 1), 16000, subtype='FLOAT')
    print(arm, 'ready', flush=True)
