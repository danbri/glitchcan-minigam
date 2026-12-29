"""Table of wrong words from the files of tools/whisper-score.py, for the 15 texts of the task and the 40 texts of the words test.
python3 -I words.py <out.json> <judge>=<whisper.json> ..."""
import json, sys, random
out = {}
for a in sys.argv[2:]:
    judge, f = a.split('='); rows = json.load(open(f))['rows']
    for e in dict.fromkeys(r['engine'] for r in rows):
        R = [r for r in rows if r['engine'] == e]
        g = {'15 texts': [r for r in R if r['id'][0] in 'tkp'], '40 texts': [r for r in R if r['id'][0] == 'w'], 'all': R}
        s = {k: [sum(r['edits'] for r in v), sum(r['words'] for r in v)] for k, v in g.items()}
        rnd = random.Random(1); boot = sorted(100 * sum(r['edits'] for r in b) / sum(r['words'] for r in b) for b in ([rnd.choice(R) for _ in R] for _ in range(2000)))
        out.setdefault(judge, {})[e] = {**s, 'percent': round(100 * s['all'][0] / s['all'][1], 1), 'range_95': [round(boot[50], 1), round(boot[1949], 1)], 'clips_with_a_fault': sum(r['edits'] > 0 for r in R), 'heard_wrong': {r['id']: r['hyp'] for r in R if r['edits']}}
        print(judge, e, {k: f'{a}/{b} = {100*a/b:.1f}%' for k, (a, b) in s.items()}, out[judge][e]['range_95'], out[judge][e]['clips_with_a_fault'])
json.dump(out, open(sys.argv[1], 'w'), indent=1, ensure_ascii=False)
