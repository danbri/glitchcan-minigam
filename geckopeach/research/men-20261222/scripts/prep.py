"""Speech for the reference table: pick the sentences, write 16 kHz WAV and align phones with PocketSphinx.
  python3 -I prep.py arctic <out> <n> code=<parquet> ...        # the same first n usable sentences for all codes
  python3 -I prep.py vctk   <out> <n> code ...                  # reads the row groups from the Hub; mic2 -> <code>, mic1 -> <code>m1
  python3 -I prep.py engine <out dir> <items.json>              # after engine.mjs render: 48 kHz -> 16 kHz in place
  python3 -I prep.py align  <dir> ...                           # <dir>/items.json + WAVs -> <dir>/ref.json
Usable: 6 or more words, all in the engine's lexicon. Alignment: the method of tools/ceiling-ref.py (the engine's own pronunciations; a pause
is found first with a grammar), the same for recordings and renders. No recording goes into the repository."""
import io, json, os, subprocess, sys
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
HERE = os.path.dirname(os.path.abspath(__file__))


def phones(texts, tmp):
    json.dump(texts, open(tmp, 'w'))
    return json.loads(subprocess.run(['node', HERE + '/engine.mjs', 'phones', tmp], capture_output=True, text=True, check=True).stdout)


def usable(ph):
    w = [w for p in ph for w in p['words']]
    return len(w) >= 6 and all(x['source'] == 'lexicon' for x in w)


def write(d, i, x, fs):
    if fs != 16000:
        assert fs == 48000
        x = resample_poly(x, 1, 3)
    x = x - np.mean(x)
    sf.write(f'{d}/{i}.wav', np.clip(x / max(np.abs(x).max(), 1e-9) * .7, -1, 1), 16000, subtype='PCM_16')


def arctic(out, n, specs):
    import pyarrow.parquet as pq
    R = {}
    for s in specs:
        c, f = s.split('=')
        R[c] = {r['file'].replace('.wav', '').split('-')[-1]: r for r in pq.read_table(f).slice(0, 260).to_pylist()}
    ids = [i for i in sorted(next(iter(R.values()))) if all(i in r and r[i]['text'] == next(iter(R.values()))[i]['text'] for r in R.values())]
    T = [next(iter(R.values()))[i]['text'] for i in ids]
    keep = [i for i, p in zip(ids, phones(T, out + '/t.json')) if usable(p)][:n]
    print(len(keep), keep[0], keep[-1])
    for c, r in R.items():
        os.makedirs(f'{out}/{c}', exist_ok=True)
        for i in keep:
            x, fs = sf.read(io.BytesIO(r[i]['audio']['bytes']), dtype='float64'); write(f'{out}/{c}', i, x, fs)
        json.dump([{'id': i, 'text': r[i]['text']} for i in keep], open(f'{out}/{c}/items.json', 'w'))


def vctk(out, n, codes):
    import pyarrow.parquet as pq
    from huggingface_hub import HfFileSystem
    fs_ = HfFileSystem(); rg = json.load(open(out + '/vctk_rg.json'))
    for c in codes:
        M = {'mic1': {}, 'mic2': {}}
        for (f, g), v in rg:
            a, b = v[0]['speaker_id']
            if not a <= c <= b or len(M['mic1']) >= 2.2 * n and len(M['mic2']) >= 2.2 * n: continue
            with fs_.open('datasets/sanchit-gandhi/vctk/data/' + f, block_size=1 << 22) as h:
                t = pq.ParquetFile(h).read_row_group(g).to_pylist()
            for r in t:
                if r['speaker_id'] != c: continue
                nm = r['audio']['path'] or r['file']; m = 'mic1' if 'mic1' in nm else 'mic2' if 'mic2' in nm else None
                if m: M[m][r['text_id']] = (r['text'], r['audio']['bytes'], r['accent'], r['gender'])
        ids = sorted(set(M['mic1']) & set(M['mic2']))
        ph = phones([M['mic2'][i][0].strip().strip('"') for i in ids], out + '/t.json')
        keep = [i for i, p in zip(ids, ph) if usable(p)][:n]
        print(c, M['mic2'][ids[0]][2:], len(ids), len(keep), flush=True)
        for m, d in (('mic2', c), ('mic1', c + 'm1')):
            os.makedirs(f'{out}/{d}', exist_ok=True)
            for i in keep:
                x, fs = sf.read(io.BytesIO(M[m][i][1]), dtype='float64'); write(f'{out}/{d}', i, x, fs)
            json.dump([{'id': i, 'text': M[m][i][0].strip().strip('"')} for i in keep], open(f'{out}/{d}/items.json', 'w'))


def engine(d, items):
    it = json.load(open(items))
    for r in it:
        x, fs = sf.read(f"{d}/{r['id']}.wav", dtype='float64')
        if fs != 16000: write(d, r['id'], x, fs)
    json.dump(it, open(d + '/items.json', 'w'))


def align(d):
    from pocketsphinx import Decoder
    items = json.load(open(d + '/items.json')); P = phones([r['text'] for r in items], d + '/t.json')
    pl = json.load(open(d + '/planned.json')) if os.path.exists(d + '/planned.json') else None
    out = []
    def fresh(**k):
        dec = Decoder(samprate=16000, lm=None, logfn='/dev/null', **k); dec.add_word('pz', 'SIL', True); return dec
    dec = fresh(); nt = [0, 0, 0]
    def one(dec, q, words, raw, pauses):
        toks = []
        for k, w in enumerate(words):
            t = f'w{q}n{k}x'; dec.add_word(t, ' '.join('AH' if p == 'AX' else p for p in w['phones']), True); toks.append(t)
        g = f'g{q}'
        def go():
            dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt()
        dec.add_jsgf_string(g, f'#JSGF V1.0; grammar {g}; public <s> = [pz] ' + ' [pz] '.join(toks) + ' [pz];'); dec.activate_search(g); go()
        seq = [s.word for s in (dec.seg() or []) if s.word == 'pz' or s.word in toks]
        if not pauses or [w for w in seq if w != 'pz'] != toks: seq = toks
        dec.set_align_text(' '.join(seq)); go(); dec.set_alignment(); go(); A = dec.get_alignment(); al = []
        for w in A:
            if w.name in toks: al.append((w.name, [(s.start, s.duration) for s in w]))
        assert [w[0] for w in al] == toks and all(len(a[1]) == len(w['phones']) for a, w in zip(al, words)); return al
    for q, (r, phr) in enumerate(zip(items, P)):
        words = [w for p in phr for w in p['words']]; x, fs = sf.read(f"{d}/{r['id']}.wav", dtype='float64'); raw = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes(); al = None
        for t in range(3):  # second try: a new decoder; third: no pause tokens
            try:
                al = one(dec, q, words, raw, t < 2); break
            except Exception as e:
                dec = fresh()
        if al is None: print(d, r['id'], 'align failed'); dec = fresh(); continue
        if t: nt[t] += 1
        ph, k = [], 0; flat = [s for s in (pl or {}).get(r['id'], []) if s['p'] not in ('sil', 'SIL', '_')]
        for _, segs in al:
            w = words[k]
            for j, (p, st, s) in enumerate(zip(w['phones'], w['stress'], segs)):
                ph.append({'p': p, 's': st, 'f': w['func'], 'j': j, 'nj': len(segs), 'wi': k, 'word': w['text'], 't0': round(s[0] * .01, 3), 't1': round((s[0] + s[1]) * .01, 3)})
            k += 1
        assert k == len(words)
        if pl:
            ok = [a['p'] for a in flat] == [b['p'] for b in ph]
            for a, b in zip(flat, ph) if ok else []: b['pt0'], b['pt1'] = a['t0'], a['t1']
            if not ok: print(r['id'], 'planner phones differ', len(flat), len(ph))
        out.append({'id': r['id'], 'wav': r['id'] + '.wav', 'phones': ph})
    json.dump(out, open(d + '/ref.json', 'w')); print(d, len(out), 'second and third tries', nt[1:], flush=True)


if __name__ == '__main__':
    c, *a = sys.argv[1:]
    if c == 'arctic': arctic(a[0], int(a[1]), a[2:])
    elif c == 'vctk': vctk(a[0], int(a[1]), a[2:])
    elif c == 'engine': engine(*a)
    else: [align(d) for d in a]
