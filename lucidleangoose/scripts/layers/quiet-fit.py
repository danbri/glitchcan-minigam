"""Table of the quiet shape of the tissue from the poses of quiet-sample.mjs: python3 scripts/layers/quiet-fit.py <folder> [out.bin]
The shift of each skin node (in the frame of its main bone) is a sum over the joints near it of smooth functions of the turn of that joint. A fifth of the poses is kept out of the fit and gives the error.
Record: docs/people-body/body-sdf.md, "The quiet shape"."""
import json, sys, numpy as np
D = sys.argv[1]; I = json.load(open(D + '/info.json')); P, N, J = I['poses'], I['nodes'], I['joints']
T = np.fromfile(D + '/turns.f32', 'f4').reshape(P, J, 3).astype(float); X = np.fromfile(D + '/shift.f32', 'f4').reshape(P, N, 3).astype(float); R = np.fromfile(D + '/rest.f32', 'f4').reshape(N, 3)
# joints in the order of tissue-pose.js, places at rest, how far along the body each one acts (m)
AT = np.array([[-.01, 1.03, 0], [-.009, 1.379, .184], [-.009, 1.379, -.184], [-.021, 1.1, .225], [-.021, 1.1, -.225], [0, .962, .0935], [0, .962, -.0935], [-.0055, .509, .086], [-.0055, .509, -.086], [0, .082, .077], [0, .082, -.077]]); REACH = np.array([.40, .34, .34, .22, .22, .36, .36, .26, .26, .16, .16])
near = np.linalg.norm(R[:, None] - AT, axis=2) < REACH
tests = len(I['tests']); hold = np.arange(P) % 5 == 0; hold[:tests] = True; fit = ~hold
rng = np.random.default_rng(1)
def features(j, C):
    t = T[:, j]; out = [t, t[:, [0, 0, 0, 1, 1, 2]] * t[:, [0, 1, 2, 1, 2, 2]]]; r0 = np.exp(-((C) ** 2).sum(1) / (2 * .55 ** 2)); out.append(np.exp(-((t[:, None] - C) ** 2).sum(2) / (2 * .55 ** 2)) - r0); return np.concatenate(out, 1) # zero at rest
best = None
for count in (0, 8, 16, 28):
    F = []
    for j in range(J):
        moved = np.flatnonzero(fit & (np.linalg.norm(T[:, j], axis=1) > .1)); C = np.zeros((0, 3))
        if count: # centres far from each other
            pick = [moved[0]]; d = np.full(len(moved), 9.)
            for _ in range(count - 1): d = np.minimum(d, np.linalg.norm(T[moved, j] - T[pick[-1], j], axis=1)); pick.append(moved[d.argmax()])
            C = T[pick, j]
        F.append((C, features(j, C)))
    for ridge in (.03, .3, 3.):
        Y = np.zeros_like(X); W = {}
        for key in {tuple(k) for k in near}:
            js = np.flatnonzero(key); n = np.flatnonzero((near == key).all(1))
            if not len(js): continue
            A = np.concatenate([F[j][1] for j in js], 1); G = A[fit].T @ A[fit] + ridge * np.eye(A.shape[1]); w = np.linalg.solve(G, A[fit].T @ X[fit][:, n].reshape(fit.sum(), -1)); Y[:, n] = (A @ w).reshape(P, len(n), 3); W[key] = (js, n, w)
        e = np.linalg.norm(X - Y, axis=2); h = e[hold]; s = np.linalg.norm(X, axis=2)[hold]; r = (np.sqrt((h ** 2).mean()), count, ridge)
        print('centres %2d ridge %.2f | kept-out poses, mm: rms %.2f (without a table %.2f), 95 %% %.1f (%.1f), 99.9 %% %.1f (%.1f)' % (count, ridge, 1e3 * r[0], 1e3 * np.sqrt((s ** 2).mean()), 1e3 * np.quantile(h, .95), 1e3 * np.quantile(s, .95), 1e3 * np.quantile(h, .999), 1e3 * np.quantile(s, .999)))
        if best is None or r[0] < best[0][0]: best = (r, e, W, F)
r, e, W, F = best; print('best', r[1:], 'numbers in the table', sum(w.size for *_, w in W.values()))
for k, n in enumerate(I['tests']): i = e[k].argmax(); print('%-22s rms %.1f mm, most %.1f mm at %s; without a table %.1f, %.1f' % (n, 1e3 * np.sqrt((e[k] ** 2).mean()), 1e3 * e[k].max(), (1000 * R[i]).round().astype(int).tolist(), 1e3 * np.sqrt((X[k] ** 2).sum(1).mean()), 1e3 * np.linalg.norm(X[k], axis=1).max()))
if len(sys.argv) > 2: # the small form (no centres) for the app, fitted on all poses: 27 numbers for each node and near joint
    import gzip, struct
    F = [features(j, np.zeros((0, 3)))[:, :9] for j in range(J)]; first = [0]; joint = []; w = []
    for i in range(N):
        js = np.flatnonzero(near[i]); joint += js.tolist(); first.append(len(joint))
        if len(js): A = np.concatenate([F[j] for j in js], 1); w.append(np.linalg.solve(A.T @ A + .3 * np.eye(A.shape[1]), A.T @ X[:, i]).reshape(len(js), 27))
    w = np.concatenate(w); scale = float(np.abs(w).max() / 32767); arrays, blob = {}, b''
    for k, a, t in (('first', np.array(first, '<u4'), 'Uint32Array'), ('w', np.round(w / scale).astype('<i2').ravel(), 'Int16Array'), ('node', np.array(I['on'], '<u2'), 'Uint16Array'), ('main', np.array(I['main'], 'u1'), 'Uint8Array'), ('joint', np.array(joint, 'u1'), 'Uint8Array')): blob += b'\0' * (-len(blob) % 8); arrays[k] = [len(blob), int(a.size), t]; blob += a.tobytes()
    head = json.dumps(dict(bodies=[], quiet=dict(scale=scale, poses=int(P), kept_out_rms_mm=3.8), arrays=arrays)).encode(); head += b' ' * (-len(head) % 8); open(sys.argv[2], 'wb').write(gzip.compress(b'LGS1' + struct.pack('<I', len(head)) + head + blob, 9)); print('file', sys.argv[2], len(joint), 'pairs')
