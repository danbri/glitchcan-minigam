"""The chain (pictures -> hear2 -> engine) with changes of the pulses and the breath.
  from say import *;  Y = voice('dev', 'rule', rule)      sets: dev (20 sentences, choice), listen (15 texts), own (15 texts, no Kokoro), devown (the 20 sentences, no Kokoro). instants: rec (from Kokoro's recording) | rule (from the pitch only)
  python3 say.py <set> <instants> <net or true picture: T | true> <name> [key=value ...]     -> $PULSE/wav/<set>/<name>-<text>.wav, level against Kokoro"""
import os, sys, time
WORK = os.environ.get('PULSE', '/tmp/claude-0/s/771556418488/scratchpad/pulse') + '/'; os.environ.setdefault('TRACT_SO', WORK + 'tract.so'); os.environ.setdefault('TF_CPP_MIN_LOG_LEVEL', '2'); H2 = os.path.dirname(os.path.abspath(__file__)); TX = H2 + '/../../text-20261229'; sys.path[:0] = [H2, TX + '/scripts']
from drive import *
import soundfile as sf
from rule import changes
LOAD = lambda p: pickle.load(open(WORK + p, 'rb')); _d = {}
def data(s, inst):
    """fields for the engine, pictures of T"""
    if (s, inst) not in _d:
        D = LOAD({'dev': 'dev-mic.pkl', 'listen': 'listen-mic.pkl', 'own': 'listen-own.pkl', 'devown': 'dev-own.pkl'}[s])['D']; f = WORK + f'byrule-{s}.pkl'
        if inst == 'rule' and 'own' not in s:
            if not os.path.exists(f): from byrule import byrule; pickle.dump(byrule(LOAD(s + '.pkl'), D), open(f, 'wb'), protocol=4)
            D = pickle.load(open(f, 'rb'))
        _d[s, inst] = D, LOAD({'dev': 'pred-dev.pkl', 'listen': 'pred-listen.pkl', 'own': 'pred-listen-own.pkl', 'devown': 'pred-dev-own.pkl'}[s])
    return _d[s, inst]
class Voice:
    def __init__(s, net_=TX + '/nets/hear2-48min.pkl', person='mic', sections=48, corner=False):
        q = load(net_); s.S = fold(q['SH'], [float(p == person) for p in q['spk']]); s.c = tube(sections); s.fs = {}
        if corner: s.S = dict(s.S, g=jax.tree.map(lambda v: v[0], withcorner(jax.tree.map(lambda v: v[None], s.S['g']), [corner])))
        s.f = jax.jit(lambda i, l, p, m, g, rel, px: engine3(s.c, net(hearing(s.S['net'], m), i, l, p)[0], s.S['g'], g, [jax.random.PRNGKey(99)], False, rel, px)[0][0]); s.raw = jax.jit(lambda i, l, p, m: net(hearing(s.S['net'], m), i, l, p)[0])
    def say(s, d, pic, rule=None, seed=1):
        n = len(d['idx']); T = next(t for t in (300, 480, 800, 1600, 3000) if t >= n); j = np.minimum(np.arange(T), n - 1); g = np.asarray(d['gci'], float); k0 = g > .001; vo = np.asarray(d['vo'])[k0]; g = g[k0]; la = np.interp(g * 100, np.arange(n), np.asarray(s.raw(d['idx'][j][None], d['flt'][j][None], d['pr'][j][None], jnp.asarray(np.asarray(pic, np.float32)[j][None])))[:n, 21]) if rule else None; g, px = changes(g, vo, rule, la, seed); N = int(T * 2.8); m = len(g); g = np.append(g, g[-1] + .008 * np.arange(1, max(1, N - m + 1)))[:N].astype(np.float32)
        if px is not None: px = {k: jnp.asarray(np.r_[v, np.zeros(max(0, N - m))][:N] if k in ('dA', 'dR') else v, jnp.float32) for k, v in px.items()}
        r = [[a_, r_, 1e3, v, h, stopof(d, a_)] for a_, r_, v, h in d['rel']]; r = np.asarray(relpad(r[:NR]) if len(r) <= NR else np.asarray(r, np.float32)); return np.asarray(s.f(d['idx'][j][None], d['flt'][j][None], d['pr'][j][None], jnp.asarray(np.asarray(pic, np.float32)[j][None]), g, r, px))[:int(d['dur'] * 16000)]
pool = ThreadPoolExecutor(3)
def voice(V, s, inst, rule=None, pic='T', seed=1): D, P = data(s, inst); ids = list(D); R = data(s, 'rec')[0]; return dict(zip(ids, pool.map(lambda i: V.say(D[i], picture(R[i], Z) if pic == 'true' else P[i], rule, seed), ids)))
_j = {}
def judge(s, Y): J = _j.setdefault(s, {}) or _j[s].update({i: Judge(d) for i, d in data(s, 'rec')[0].items()}) or _j[s]; return np.array(list(pool.map(lambda i: J[i](np.asarray(Y[i], float)), Y)))
def write(s, name, Y): p = WORK + f'wav/{s}/'; os.makedirs(p, exist_ok=True); [sf.write(f'{p}{name}-{i}.wav', np.asarray(y, float), 16000, subtype='FLOAT') for i, y in Y.items()]
if __name__ == '__main__':
    s, inst, pic, name = sys.argv[1:5]; kw = {k: float(v) for k, v in (x.split('=') for x in sys.argv[5:])}; V = Voice(corner=kw.pop('corner', False)); t = time.time(); Y = voice(V, s, inst, kw or None, pic); write(s, name, Y); print('%.0f s' % (time.time() - t)); 'own' in s or table(name, judge(s, Y))
