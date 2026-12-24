"""The same sentences and files as own3.py, but the pitch of the PLAN: does the sound do what the plan says?   python3 plan3.py [all]"""
import sys; A = sys.argv[1:]; sys.argv = ['own3.py', 'none']
exec(open(__file__.replace('plan3', 'own3')).read().split("{'files': files")[0]); from measure import *
PICK = sorted(ALL4) if 'all' in A else PICK; R = {}; G = H + '/../../g4women/gen4.mjs'
for k in ('bdl', 'rms'):
    for i in PICK: M, F = Q[k].M[f'{k}-{i}'], Q[k].F[f'{k}-{i}']; R[k, i] = look(F['syl'], F['ph'], M['t'], np.where(M['ok'] > .5, M['y'], np.nan))
for c, n in (('k', 'today'), ('n', 'new')):
    for k in range(5):
        json.dump(['bdl-' + i for i in PICK if FO[i] == k], open(D3 + '/ids.json', 'w')); subprocess.run(['node', G, f'{D3}/{c}{k}.json', four.S + '/bdl/front.json', D3 + '/ids.json', D3 + '/plan.json', '{}', '{"dips": 0, "seed": 0}'], check=True)
        for i, r in json.load(open(D3 + '/plan.json')).items(): F = s.F[i]; y = np.array(r['y'])[:, 1].reshape(-1, 4); R[n, i[4:]] = look(F['syl'], F['ph'], r['t'], y); R[n + ' (ok)', i[4:]] = look(F['syl'], F['ph'], r['t'], np.where(Q['bdl'].M[i]['ok'] > .5, y, np.nan))
for a in ('', ' (ok)'):
    I = [i for i in PICK if all(R.get((k, i)) for k in ('bdl', 'rms', 'today' + a, 'new' + a)) and len({len(R[k, i]['line']) for k in ('bdl', 'rms', 'today' + a)}) == 1 and len(R['bdl', i]['line']) >= 4]; hit = lambda n: np.array([np.mean([top(R[n + a, i], 'line', R['bdl', i]['con']) == top(R[k, i], 'line', R['bdl', i]['con']) for k in ('bdl', 'rms')]) for i in I]); x, y = hit('today'), hit('new'); print('plan%s: %d sentences, main word today %.1f new %.1f (%+.1f +- %.1f); end today %.2f new %.2f' % (a or ' (all places)', len(I), 100 * x.mean(), 100 * y.mean(), 100 * (y - x).mean(), 100 * (y - x).std() / len(I) ** .5, *[np.nanmean([R[n + a, i]['end'] for i in I]) for n in ('today', 'new')]))
