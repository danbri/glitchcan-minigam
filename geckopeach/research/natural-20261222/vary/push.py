"""Part B2: what the effort does in the engine. Recorded times and pitch, 60 training sentences, each vowel gets a random effort (ln, SD 0.4) with a given relation to the raw Rd.
  python3 push.py make <scratch> ; (play.mjs for each) ; python3 push.py read <scratch>"""
import sys, json, pickle, numpy as np
S = sys.argv[2].rstrip('/'); RD = (0., -1.); VOW = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()
if sys.argv[1] == 'make':
    J = json.load(open(S + '/rec-in.json')); I = [i for i in J if i.startswith('bdl-a')][::8][:60]
    for r in RD:
        g = np.random.default_rng(5); o = {}
        for i in I:
            q = json.loads(json.dumps(J[i])); T = []; v = []
            for p in q['one']['phones']:
                if p['p'] in VOW: e = float(.4 * g.normal()); T += [p['t0'], p['t1']]; v += [e, e]
            q['one']['level'] = dict(t=T, v=v, rd=r, noise=0.); o[i] = q
        json.dump(o, open(f'{S}/push{abs(r):.0f}.json', 'w'))
else:
    import link as L
    V0 = L.of(S + '/rec0'); J = json.load(open(S + '/push0.json')); I = list(J)
    for r in RD:
        V = L.of(f'{S}/push{abs(r):.0f}'); X = []; Y = []
        for i in I:
            k = [j for j, p in enumerate(J[i]['one']['phones']) if p['p'] in VOW]; v = np.array(J[i]['one']['level']['v'][::2]); l = V[i]['lev'][k] - V0[i]['lev'][k]; c = V[i]['col'][k] - V0[i]['col'][k]; ok = np.isfinite(l) & (np.diff(M := np.array([[p['t0'], p['t1']] for p in J[i]['one']['phones']]))[k, 0] > .04); X.append(v[ok] - v[ok].mean()); z = np.c_[l, c][ok]; Y.append(z - z.mean(0))
        X, Y = np.concatenate(X), np.concatenate(Y); b = X @ Y / (X @ X); print('raw Rd %+.1f for each unit of ln strength: dB for each unit: level %.2f, bands %s; bands for each dB of level %s' % (r, b[0], b[1:].round(2), (b[1:] / b[0]).round(2)))
