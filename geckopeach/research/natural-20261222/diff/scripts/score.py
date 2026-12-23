"""Four recognisers (clean and telephone band) and UTMOS22 on <fitdir>/<cond>/<id>.wav.  python3 score.py <refdir> <fitdir> cond,cond <out.json> [--judges ..] [--augs clean,phone]
Keeps what exists in out.json. Same judges as tools/copysynth-score.py."""
import argparse, json, os, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../..')))
from geckopeach.harness import judges, augment, mos, text
from geckopeach.harness.audio import load16k
a = argparse.ArgumentParser(); a.add_argument('ref'); a.add_argument('fit'); a.add_argument('conds'); a.add_argument('out')
a.add_argument('--judges', default='utmos22,moonshine-base,parakeet-tdt,hubert-large,whisper-small.en'); a.add_argument('--augs', default='clean,phone'); a = a.parse_args()
R = json.load(open(a.ref + '/ref.json')); H = json.load(open(a.out)) if os.path.exists(a.out) else {}
for jn in a.judges.split(','):
    J = None
    for c in a.conds.split(','):
        for aug in (['clean'] if jn == 'utmos22' else a.augs.split(',')):
            for n, r in enumerate(R):
                p = f'{a.ref}/{r["id"]}.wav' if c == 'rec' else f'{a.fit}/{c}/{r["id"]}.wav'
                k = f'{jn}|{aug}|{c}|{r["id"]}'
                if k in H or not os.path.exists(p): continue
                J = J or (mos.get(jn, threads=1) if jn == 'utmos22' else judges.get(jn, threads=1))
                x = load16k(p)
                if jn == 'utmos22': H[k] = float(J.score(x))
                else:
                    h = J.transcribe(augment.apply(aug, x, rng=n)); rw = text.normalise(r['text']); H[k] = dict(hyp=h, e=int(text.edits(rw, text.normalise(h))), n=len(rw))
        json.dump(H, open(a.out, 'w'), indent=0)
    print(jn, 'done', flush=True)
