"""All numbers of the four speakers -> results.json (repository) and a Markdown table.  python3 table.py"""
import json, os, pickle
S = '/home/user/wt-diff-dl/r3spk/'; H = os.path.dirname(os.path.abspath(__file__)); SP = json.load(open(S + 'split.json')); O = {}
for s in ('bdl', 'rms', 'slt', 'clb'):
    p = json.load(open(S + s + '/wav/prep.json')); m = json.load(open(S + s + '/make.json')); D = pickle.load(open(S + f'data/{s}.pkl', 'rb')); mi = lambda w: round(sum(d['dur'] for d in D.values() if d['split'] == w) / 60, 1); n = lambda w: sum(d['split'] == w for d in D.values()); np_ = [i for i, w in m['problems'].items() if w.startswith('no ')]; o = [i for i in D if D[i]['split'].startswith('out')]
    drop = {k: v[0] for k, v in p['dropped'].items()}; drop['planner has other phones'] = len(np_); drop['numeral or wrong alignment'] = len(o); lost = sum(drop.values()); f = {}
    for q in ('fit', 'fit-lo', 'fit-hi'):
        if os.path.exists(S + s + f'/{q}.pkl'): z = pickle.load(open(S + s + f'/{q}.pkl', 'rb')); f[q] = dict(start=z['args']['l0'], length=round(z['length'], 4), cm=round(z['length'] * 43 * 35000 / 96000, 2), length46=round(z['length'] * 43 / 46, 4), rp=z['hist'][-1]['rp'], V_start=z['hist'][0]['V'], V=z['hist'][-1]['V'], steps=z['hist'][-1]['step'])
    O[s] = dict(sentences_in_range=p['sentences'], minutes_in_range=p['minutes'], train=n('train'), train_min=mi('train'), V_min=mi('V'), T20_min=mi('T20'), thrown=drop, thrown_pct=round(100 * lost / p['sentences'], 1), f0_median=m['f0_median'], f0_p5_p95=m['f0_p5_p95'], polarity=m.get('polarity', 1), steps10=[m['steps_over_10pct_before'], m['after']], step_median=[m['median_step_before'], m['median_step_after']], repair_refused=[i for i, w in m['problems'].items() if w.startswith('repair')], fit=f)
json.dump(O, open(H + '/results.json', 'w'), indent=1)
for s, o in O.items(): print(json.dumps({s: o}))
