"""Does the measure `ear` like real questions less than real statements? Real speech of LibriTTS: for each speaker short questions and short statements. The sound is written for the score and deleted afterwards.
  python3 realear.py write <corpus.pkl of prep.py is not needed> <folder>  then ear.py --json, then   python3 realear.py read <ear.json> <folder>"""
import sys, io, os, json, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__))
if sys.argv[1] == 'write':
    import pyarrow.parquet as pq, zlib; from huggingface_hub import HfFileSystem
    s = open(H + '/collect.py').read(); import parselmouth; exec(s[s.index('def pitch'):s.index('def level')])
    out = sys.argv[2]; os.makedirs(out, exist_ok=True); fs = HfFileSystem(); I = {}
    for f in sorted(fs.glob('datasets/mythicinfinity/libritts/data/test.clean/*.parquet'))[:3] + sorted(fs.glob('datasets/mythicinfinity/libritts/data/dev.clean/*.parquet')):
        P = pq.ParquetFile(fs.open(f, block_size=2 ** 25)); T = P.read(columns=['text_normalized', 'speaker_id']).to_pylist(); j = 0
        for g in range(P.num_row_groups):
            m = P.metadata.row_group(g).num_rows; Q = T[j:j + m]; j += m
            sh = [i for i, q in enumerate(Q) if 4 <= len(q['text_normalized'].split()) <= 12 and not any(c in q['text_normalized'].rstrip('?.!"\' ') for c in '.?!,;:')]
            yn = set('is are was were do does did have has had can could will would shall should may'.split()); wh = set('who what where when why how which whose'.split()); kind = lambda q: 's' if q['text_normalized'].rstrip('"\' ')[-1] == '.' else {True: 'y'}.get(q['text_normalized'].strip('"\' ').lower().split()[0] in yn, 'w' if q['text_normalized'].strip('"\' ').lower().split()[0] in wh else '') if q['text_normalized'].rstrip('"\' ')[-1] == '?' else ''
            c = [(i, kind(Q[i])) for i in sh]; c = [x for x in c if x[1]]
            sp = {Q[i]['speaker_id'] for i, k in c if k in 'yw'}; n = {}; c = [x for x in c if Q[x[0]]['speaker_id'] in sp]; keep = []
            for i, k in c:
                n[k] = n.get(k, 0) + 1
                if k != 's' or n[k] <= 3: keep.append((i, k))
            if not keep: continue
            A = P.read_row_group(g, columns=['audio']).column(0)
            for i, k in keep:
                x, sr = sf.read(io.BytesIO(A[i]['bytes'].as_py())); y = pitch(x, sr)
                if y is None: continue
                v = y[1][np.isfinite(y[1])]; e = float(np.median(v[-4:]) - np.median(v)); nm = f'{k}{len(I):03d}'; sf.write(f'{out}/{nm}.wav', x, sr); I[nm] = dict(spk=Q[i]['speaker_id'], end=e, dur=len(x) / sr)
        print(f[-30:], len(I), flush=True)
        if sum(k[0] == 'y' for k in I) >= 60: break
    json.dump(I, open(out + '/i.json', 'w'))
else:
    D = {os.path.basename(k)[:-4]: [100 * z for z in v.values()] for k, v in json.load(open(sys.argv[2])).items()}; I = json.load(open(sys.argv[3] + '/i.json')); S = sorted({v['spk'] for v in I.values()}); print('n', len(D), 'speakers', len(S))
    base = {s: np.mean([D[k] for k in D if I[k]['spk'] == s and k[0] == 's'], 0) for s in S if any(I[k]['spk'] == s and k[0] == 's' for k in D)}
    for nm, f in (('statements', lambda k: k[0] == 's'), ('yes/no, end up', lambda k: k[0] == 'y' and I[k]['end'] > 1), ('yes/no, end not up', lambda k: k[0] == 'y' and I[k]['end'] <= 1), ('wh, end up', lambda k: k[0] == 'w' and I[k]['end'] > 1), ('wh, end not up', lambda k: k[0] == 'w' and I[k]['end'] <= 1), ('statements, end up', lambda k: k[0] == 's' and I[k]['end'] > 1)):
        J = [k for k in D if f(k)]; v = np.array([D[k] for k in J]); d = np.array([np.array(D[k]) - base[I[k]['spk']] for k in J if I[k]['spk'] in base])
        if len(J) > 2: print('  %-20s n %3d ear %5.1f  minus the statements of the same speaker (n %d): ' % (nm, len(J), v[:, 0].mean(), len(d)) + ' '.join('%s %+.1f +- %.1f' % (a, m, s) for a, m, s in zip('ear near6 near9 fault7 utmos'.split(), d.mean(0), d.std(0, ddof=1) / len(d) ** .5)))
