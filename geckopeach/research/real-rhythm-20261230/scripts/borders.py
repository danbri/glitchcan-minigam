"""Borders of the sounds of one person from a tool that never heard our voice (PocketSphinx, forced to our sounds, a pause is free between words), and laid on a template.
  python3 borders.py <jobs.json [[person, text id, sound file, template folder or null, own times or null]]> <phrases.json of kok.phrases> <out.json>    JOBS = processes
out: { person: { id: { own, ps, lay } } }, each a list of [t0, t1] for each sound, seconds in the file"""
import json, os, sys, numpy as np, librosa; from multiprocessing import Pool
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../real-readers-20261229/scripts/check'); from lay import read, lay, good, quiet, FS
D = None; MAP = dict(AX='AH', DX='T')
BEAMS = [(1e-48, 7e-29), (1e-40, 1e-20), (1e-30, 1e-14), (1e-64, 1e-34), (1e-20, 1e-8)]  # wide beams fail in long sentences, so the default first, then others
def sphinx(x, words):
    for b in BEAMS:
        try: r = once(x, words, b)
        except RuntimeError: r = None
        if r: return r
def once(x, words, beam):
    """x at 48 kHz. Two passes: the words, then the sounds in them. The quiet parts before and after are cut to 0.15 s"""
    global D
    from pocketsphinx import Decoder
    D = dict(d=Decoder(lm=None, loglevel='FATAL', beam=beam[0], wbeam=beam[1], pbeam=beam[0]), n=set())
    q = np.flatnonzero(~quiet(x)); a = max(0, q[0] * 240 - 7200); b = min(len(x), (q[-1] + 1) * 240 + 7200); y = librosa.resample(x[a:b].astype(np.float32), orig_sr=FS, target_sr=16000); y = np.r_[np.random.default_rng(0).normal(0, 1e-4, 800), y, np.zeros(400)]; y = y / np.abs(y).max() * .7 + np.random.default_rng(1).normal(0, 2e-4, len(y)); raw = (y * 32767).astype(np.int16).tobytes(); d = D['d']; N = []
    for w in words:
        s = ' '.join(MAP.get(p, p) for p in w); n = 'zq' + s.replace(' ', '').lower()
        if n not in D['n']: d.add_word(n, s, True); D['n'].add(n)
        N.append(n)
    d.set_align_text(' '.join(N)); d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
    if d.hyp() is None: return None
    d.set_alignment(); d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt(); al = d.get_alignment(); o = []; k = 0
    for w in al:
        if w.name.startswith('<') or w.name.startswith('['): continue
        for p in w: o.append([p.start * .01 + a / FS - .05, (p.start + p.duration) * .01 + a / FS - .05])
    return o if len(o) == sum(map(len, words)) else None
def job(j):
    n, i, f, tmpl, own = j; x, _ = read(f); W = [[p for p, _ in w['phones']] for q in PH[i] for w in q['words']]; r = {}
    if own: r['own'] = [[p['t0'], p['t1']] for p in own]
    try: r['ps'] = None if os.environ.get('SKIP') and set(tmpl or {}) == {'kok'} else sphinx(x, W)
    except Exception as e: print(n, i, repr(e)[:100], flush=True); r['ps'] = None
    for name, (g, late) in (tmpl or {}).items():
        y, _ = read(g + '.wav'); P = [dict(p=q['p'], t0=q['t0'] + late, t1=q['t1'] + late) for q in json.load(open(g + '.json'))]
        try: Q = lay(P, y, x); r[name] = [[q['t0'], q['t1']] for q in Q] if good(Q, x) else None
        except Exception: r[name] = None
    return n, i, {k: v and [[round(a, 4), round(b, 4)] for a, b in v] for k, v in r.items()}
if __name__ == '__main__':
    J = json.load(open(sys.argv[1])); PH = json.load(open(sys.argv[2])); R = {}
    with Pool(int(os.environ.get('JOBS', 2))) as p:
        for n, i, r in p.imap_unordered(job, J, chunksize=8): R.setdefault(n, {})[i] = r
    json.dump(R, open(sys.argv[3], 'w'))
    for m in ('ps', 'ours', 'kok'): print(m, 'missing', sum(m in r and r[m] is None for p in R.values() for r in p.values()), 'of', sum(m in r for p in R.values() for r in p.values()))
