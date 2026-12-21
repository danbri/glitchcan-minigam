# firstword.py <base run> <run> <voice> <idx,...>: first word of each listed sentence right or not, per judge x condition
import sys, json, os
sys.path.insert(0, '/home/user/wt-dh/geckopeach'); from harness.text import normalise
B, D, v, ids = sys.argv[1], sys.argv[2], sys.argv[3], [int(x) for x in sys.argv[4].split(',')]
S = json.load(open(os.path.join(D, 'manifest.json')))['sentences']
J = ['parakeet-tdt', 'whisper-small', 'moonshine-base', 'hubert-large']
for run in (B, D):
    miss = 0; n = 0; heard = []
    for j in J:
        h = json.load(open(os.path.join(run, f'hyp-{j}.json')))[v]
        for c in ('clean', 'tel'):
            for i in ids:
                ref = normalise(S[i])[0]; hy = normalise(h[c][i]) if isinstance(h[c], list) else normalise(h[c][str(i)])
                n += 1
                if not hy or hy[0] != ref: miss += 1; heard.append(f'{ref}>{hy[0] if hy else "-"}')
    print(os.path.basename(run), f'first word missed {miss}/{n}', ' '.join(sorted(set(heard))))
