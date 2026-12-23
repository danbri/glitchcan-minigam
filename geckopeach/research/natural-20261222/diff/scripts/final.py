"""Main table: ear (merged ear*.json), log-mel distance, UTMOS22, word errors.  python3 final.py merge <ear json ...> | table [cond,cond] | pair a b"""
import json, os, sys
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)) + '/../'; rng = np.random.default_rng(0); J = ('moonshine-base', 'parakeet-tdt', 'hubert-large', 'whisper-small.en')
if sys.argv[1] == 'merge':
    o = json.load(open(H + 'ear.json')) if os.path.exists(H + 'ear.json') else {}
    for f in sys.argv[2:]:
        for k, v in json.load(open(f)).items(): p = k.split('/'); o[f'{p[-2]}|{p[-1][:-4]}'] = {a: round(b, 4) for a, b in v.items()}
    json.dump(o, open(H + 'ear.json', 'w'), indent=0); print(len(o)); sys.exit()
E, S, X = json.load(open(H + 'ear.json')), json.load(open(H + 'scores.json')), json.load(open(H + 'dist.json'))['per_sentence']; ms = lambda v: '%.2f +- %.2f' % (np.mean(v), np.std(v, ddof=1) / len(v) ** .5) if len(v) > 1 else '%.2f' % v[0]
ids = lambda c: sorted(k.split('|')[1] for k in E if k.startswith(c + '|'))
if sys.argv[1] == 'pair':
    I = [i for i in ids(sys.argv[2]) if i in ids(sys.argv[3])]; print(sys.argv[2:], len(I), {m: ms([E[f'{sys.argv[2]}|{i}'][m] - E[f'{sys.argv[3]}|{i}'][m] for i in I]) for m in ('ear', 'near6', 'near9', 'fault7', 'utmos')}); sys.exit()
cs = sys.argv[2].split(',') if len(sys.argv) > 2 else sorted({k.split('|')[0] for k in E}, key=lambda c: np.mean([E[f'{c}|{i}']['ear'] for i in ids(c)])); four = {'bdl-a0001', 'bdl-a0003', 'bdl-a0004', 'bdl-a0010'}
print('| condition | n | ear | ear, 4 sentences | near6 | near9 | fault7 | utmos | distance, speech / vowels (dB) | UTMOS22 | word errors (%) |\n' + '|---' * 11 + '|')
for c in cs:
    I = ids(c); q = [i for i in I if i in four]; g = lambda m: ms([E[f'{c}|{i}'][m] for i in I]); d = X.get(c, {}); u = [S[k] for i in I if (k := f'utmos22|clean|{c}|{i}') in S]
    w = [S[k] for i in I for j in J for a in ('clean', 'phone') if (k := f'{j}|{a}|{c}|{i}') in S]
    print(f'| {c} | {len(I)} | {g("ear")} | {np.mean([E[f"{c}|{i}"]["ear"] for i in q]):.2f} | ' + ' | '.join(g(m) for m in ('near6', 'near9', 'fault7', 'utmos')) + ' | ' + (' / '.join('%.2f' % np.mean([d[i][k] for i in I if i in d]) for k in ('raw|all', 'raw|vowel')) if d else '-') + ' | ' + (ms(u) if len(u) == len(I) else '-') + ' | ' + ('%.1f' % (100 * sum(x['e'] for x in w) / sum(x['n'] for x in w)) if len(w) == 8 * len(I) else '-') + ' |')
