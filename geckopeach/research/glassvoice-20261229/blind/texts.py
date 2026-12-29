"""Sentences of Hi-Fi TTS (CC BY 4.0) that fit by form, in the random order of README.md, section 3.   python3 texts.py          prints the list
python3 texts.py <row of H1> <row of H2> <folder>   writes the two recordings as <folder>/H1.wav and H2.wav, and their names"""
import glob, io, json, os, random, re, sys
import pyarrow.parquet as pq, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); L = []
F = sorted(glob.glob('/root/.cache/huggingface/hub/datasets--MikhailT--hifi-tts/snapshots/*/data/*.parquet'))
used = {v['text'] for t in ('real', 'which') for v in json.load(open(f'{HERE}/../../natural-20261222/{t}/pick.json')).values()}
for f in F:
    t = pq.read_table(f, columns=[c for c in pq.read_schema(f).names if c != 'audio']).to_pylist()
    for k, r in enumerate(t):
        s = str(r.get('speaker', r.get('reader_id', ''))); x = r.get('text_normalized') or r.get('text_no_preprocessing') or r.get('text'); n = len(x.split())
        if 7 <= n <= 12 and x[-1] in '.?!' and not re.search(r'[0-9"“”\[\]:;(]', x) and not re.search(r'[A-Z]', re.sub(r"\bI\b", '', x[1:])) and x[0].isupper() and x not in used:
            L.append((s, round(float(r['duration']), 2), x, f, k, r.get('file') or r.get('audio_filepath') or r.get('path')))
random.Random(20261229).shuffle(L)
if len(sys.argv) < 4: [print(i, *x[:3]) for i, x in enumerate(L)]
else:
    for n, i in (('H1', int(sys.argv[1])), ('H2', int(sys.argv[2]))):
        s, d, t, f, k, name = L[i]; b = pq.read_table(f, columns=['audio']).slice(k, 1).to_pylist()[0]['audio']['bytes']; x, fs = sf.read(io.BytesIO(b)); sf.write(f'{sys.argv[3]}/{n}.wav', x, fs, 'FLOAT'); print(n, s, d, t, '/'.join(str(name).split('/')[-2:]), fs)
