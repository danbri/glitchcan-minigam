"""Does the pattern over the period in errormap.py come from marks that lie late or early? The cells of our sound are read at marks moved by a time.
  python3 shift.py <person.pkl> <render folder> <arm> <ids>"""
import sys; A_ = sys.argv[1:]; sys.argv = ['errormap.py', *A_, '/dev/null']; __file__ = __file__.rsplit('/', 1)[0] + '/errormap.py'
exec(open(__file__).read().split("NOISES = ")[0]); LAGS = np.array([-1.2, -.8, -.4, -.2, 0, .2, .4, .8, 1.2]) / 1e3; Q = {l: 0 for l in LAGS}; n_ = 0
for i in IDS.split(','):
    b, n, NG, keep, d = prepare(i); x = b['x']; q = np.asarray(b['pm']); v = np.asarray(cel(x, b['g'], b['pm']))
    for s in (99, 1, 2, 3):
        y = read(ARMS, s, i, x); n_ += q.sum()
        for l in LAGS: e = np.asarray(cel(y, b['g'] + l, b['pm'])) - v; Q[l] = Q[l] + np.stack([(np.abs(e) * q[None, :, None, None]).sum(1), (e * q[None, :, None, None]).sum(1)])
np.set_printoptions(precision=1, suppress=True, linewidth=200)
for l in LAGS: z = Q[l] / n_; print('marks moved %+.1f ms: mean distance regular %.2f irregular %.2f' % (l * 1e3, z[0, 0].mean(), z[0, 1].mean()), '| signed, regular, 0.07-0.35:', z[1, 0][0] if z.shape[2] == 5 else z[1, 0], '0.35-1:', z[1, 0][1], '4.5-7.5:', z[1, 0][4])
