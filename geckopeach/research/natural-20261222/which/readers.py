"""Sentences of the readers 6097 and 9017 (Hi-Fi TTS, CC BY 4.0) that fit by form, in the random order of README.md, section 3; and the two taken ones as W/which/src/P1.wav, P2.wav.   python3 readers.py [row of P1] [row of P2]"""
import glob, io, json, random, re, sys
import numpy as np
import pyarrow.parquet as pq, soundfile as sf
W = '/home/user/wt-diff-dl/'; F = sorted(glob.glob('/root/.cache/huggingface/hub/datasets--MikhailT--hifi-tts/snapshots/*/data/*.parquet')); L = []
used = ' '.join(v['text'] for v in json.load(open('../real/pick.json')).values())
for f in F:
    t = pq.read_table(f, columns=[c for c in pq.read_schema(f).names if c != 'audio']).to_pylist()
    for k, r in enumerate(t):
        s = str(r.get('speaker', r.get('reader_id', ''))); x = r.get('text_normalized') or r.get('text_no_preprocessing') or r.get('text'); n = len(x.split())
        if s in ('6097', '9017') and 5 <= n <= 15 and x[-1] in '.?!' and not re.search(r'[0-9"“”\[\]:;(]', x) and not re.search(r'[A-Z]', re.sub(r"\bI\b", '', x[1:])) and x[0].isupper() and 1.8 <= float(r['duration']) <= 4.4 and x not in used: L.append((s, round(float(r['duration']), 2), x, f, k, r.get('file') or r.get('audio_filepath') or r.get('path')))
random.Random(20261224).shuffle(L)
if len(sys.argv) < 3: print(len(L), pq.read_schema(F[0]).names); [print(i, *x[:3], x[5]) for i, x in enumerate(L)]
else:
    P = json.load(open('pick.json'))
    for n, i in (('P1', int(sys.argv[1])), ('P2', int(sys.argv[2]))): s, d, t, f, k, name = L[i]; b = pq.read_table(f, columns=['audio']).slice(k, 1).to_pylist()[0]['audio']['bytes']; x, fs = sf.read(io.BytesIO(b)); sf.write(f'{W}which/src/{n}.wav', x, fs, 'FLOAT'); P[n] = dict(text=t, source=f'Hi-Fi TTS, reader {s}, ' + '/'.join(str(name).split('/')[-2:]).replace('.flac', '')); print(n, P[n], fs, len(x) / fs)
    json.dump(P, open('pick.json', 'w'), indent=1)
