"""Tables of the training on GitHub: gain against the homepage, change from leg to leg, when an arm became flat.
  python3 table.py <checkout of ml/geckospeach-results> <out.json>
Flat = the first leg after which less than 5 % of the whole gain of the arm came. For the sound the loss at step 0 is that of the homepage (mean of the ten persons, log of leg 1 = V0).
A leg whose held-out loss misses a person (not finite) is not used for the loss: result.mjs counted that person as 0."""
import glob, json, sys
R, out = sys.argv[1:]; O = {}
V0 = dict(ten=4.2487, four=4.24525, hub=0.74703)  # step 0, mean over persons, from the log of run "control-0, leg 1"
W = json.load(open(R + '/sound/weigh-0/leg-1/result.json'))['measures']; KS = [p + k for p in ('bdl_', 'man3_') for k in ('level_dB', 'beat', 'border_level_dB', 'border_beat')]
num = lambda f: int(f.split('leg-')[1].split('/')[0])
def legs(a): return [json.load(open(f)) for f in sorted(glob.glob(f'{R}/{a}/leg-*/result.json'), key=num)]
sd = lambda v: (sum((x - sum(v) / len(v)) ** 2 for x in v) / max(1, len(v) - 1)) ** .5
def flat(v, start):  # v: values per leg, lower = better
    total = start - v[-1]
    for i, x in enumerate(v):
        if abs(x - v[-1]) <= .05 * abs(total) and all(abs(y - v[-1]) <= .05 * abs(total) for y in v[i:]): return i
print('SOUND: last leg against the homepage'); print('| arm-seed | step | hours | loss 10 persons (%) | HuBERT loss (%) |', ' | '.join(KS), '| wrong words, mean and sd of the legs | flat: loss | flat: step |')
for a in ('control-0', 'control-1', 'band-0', 'period-0', 'period-1', 'disc-0', 'disc-1'):
    L = legs('sound/' + a); m = L[-1]['measures']; ok = [x for x in L if x['measures']['heldout_spectral'] > 3.9 and x['measures']['heldout_spectral_ten'] > 3.9]; s = [x['measures']['heldout_spectral_ten'] for x in ok]; w = [x['measures']['words_wrong_percent'] for x in L if x['measures'].get('words_wrong_percent') is not None]
    f = flat(s, V0['ten']); g = {k: 100 * (m[k] / W[k] - 1) for k in KS}
    O[a] = dict(step=L[-1]['step'], loss_ten=s[-1], loss_ten_pct=round(100 * (s[-1] / V0['ten'] - 1), 2), hubert=ok[-1]['measures']['heldout_hubert'], damage_pct={k: round(v, 1) for k, v in g.items()}, se_pct={k: round(100 * W[k + '_se'] / W[k], 1) for k in KS}, words_mean=round(sum(w) / len(w), 2), words_sd=round(sd(w), 2), words_legs=len(w), flat_leg=ok[f]['leg'], flat_step=ok[f]['step'], flat_hours=round(ok[f]['hours'], 1), loss_by_leg=[[x['step'], x['measures']['heldout_spectral_ten']] for x in ok], bad=int(L[-1]['notes'].split(' steps')[0].split('; ')[-1]))
    o = O[a]; print(f"| {a} | {o['step']:,} | {L[-1]['hours']:.0f} | {o['loss_ten']:.3f} ({o['loss_ten_pct']:+.1f}) | {o['hubert']:.4f} ({100*(o['hubert']/V0['hub']-1):+.1f}) |", ' | '.join(f'{g[k]:+.1f}' for k in KS), f"| {o['words_mean']} +- {o['words_sd']} ({len(w)}) | leg {o['flat_leg']} | {o['flat_step']:,} | bad {o['bad']}")
print('standard error of one measure, % of its value:', {k: round(100 * W[k + '_se'] / W[k], 1) for k in KS})
print('\nRHYTHM: last leg'); K = ['length_vs_today_pct', 'pitch_vs_today_pct', 'guard_bdl_length_pct', 'guard_bdl_pitch_pct', 'guard_rms_length_pct', 'guard_rms_pitch_pct', 'movement_length', 'movement_pitch', 'pauses_right', 'bytes']
print('| arm-seed | legs | hours | length error | pitch error |', ' | '.join(K), '| words | flat |')
for p in sorted(glob.glob(R + '/rhythm/[gh]*')):
    a = p.split('/')[-1]; L = legs('rhythm/' + a); m = L[-1]['measures']; v = [x['measures']['length_error'] / m['length_error'] + x['measures']['pitch_error'] / m['pitch_error'] for x in L]; w = [x['measures']['words_wrong_percent'] for x in L]
    s0 = 1 / (1 + m['length_vs_today_pct'] / 100) + 1 / (1 + m['pitch_vs_today_pct'] / 100); f = next(i for i in range(len(v)) if all(abs(y - v[-1]) <= .02 * (s0 - v[-1]) for y in v[i:]))
    O['rhythm/' + a] = dict(legs=len(L), hours=L[-1]['hours'], **{k: m[k] for k in ['length_error', 'pitch_error'] + K}, words_mean=round(sum(w) / len(w), 2), words_sd=round(sd(w), 2), flat_leg=f + 1, flat_hours=L[f]['hours'])
    print(f"| {a} | {len(L)} | {L[-1]['hours']} | {m['length_error']} | {m['pitch_error']} |", ' | '.join(str(m[k]) for k in K), f"| {sum(w)/len(w):.2f} +- {sd(w):.2f} | leg {f+1}, {L[f]['hours']} h")
json.dump(O, open(out, 'w'), indent=1)
