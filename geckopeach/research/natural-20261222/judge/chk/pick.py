#!/usr/bin/env python3
"""Fresh files for CHECK.md, by lot, seed 777.   python3 -I pick.py <csv folder>  -> lists/*.json (format of ../lists)"""
import csv, sys, re, json, random, collections, os, statistics as S
H = os.path.dirname(os.path.abspath(__file__)); rnd = random.Random(777); used = {f[0] for y in ('2008', '2012') for f in json.load(open(f'{H}/../lists/{y}.json'))['files']}
sub = r'(?P<s>[A-Z]{1,2})_submission_directory_'
P = {'2012b': (10, sub + r'2012_\w+?_wav_(?P<i>(?:news|booksent)_2012_\d+)\.wav'), '2009ES1': (12, sub + r'english_ES1_E_SMALL\d+_2009_\w+?_wavs_(?P<i>(?:news|conv)_2009_\d+)\.wav'),
     '2010ES1': (12, sub + r'english_ES1_2010_\w+?_wavs_(?P<i>(?:news|novel)_2010_\d+)\.wav'), '2010ES3': (12, sub + r'english_ES3_2010_\w+?_wavs_(?P<i>(?:news|novel)_2010_\d+)\.wav'),
     '2008zh': (10, sub + r'mandarin_2008_\w+?_(?P<i>news_2008_\d+)\.wav'), '2009MH': (10, sub + r'mandarin_MH_2009_\w+?_wavs_(?P<i>news_2009_\d+)\.wav'), '2010MH1': (10, sub + r'mandarin_MH1_2010_\w+?_wavs_(?P<i>news_2010_\d+)\.wav'),
     '2021ss': (10, r'SS1_(?P<s>[A-Z])_submission_directory_MOS_(?:wav_)?(?P<i>MOS_\d+)\.wav'), '2023fs': (10, r'(?P<s>[A-Z]{1,2})_2023-FS1_submission_directory_FS1_MOS_wav_(?P<i>FS1_MOS_\d+)\.wav'),
     '2008arc': (12, sub + r'english_arctic_2008_\w+?_(?P<i>(?:news|novel)_2008_\d+)\.wav')}
os.makedirs(H + '/lists', exist_ok=True); full = {f[2] for f in json.load(open(H + '/../lists/2008.json'))['files']}
for g, (n, p) in P.items():
    R = []; A = collections.defaultdict(list); D = collections.defaultdict(dict)
    for r in csv.DictReader(open(f'{sys.argv[1]}/{g[:4]}.csv')):
        m = re.fullmatch(p, r['filepath_deg'].split('/', 1)[1])
        if m: v = float(r.get('mos') or r.get('score')); A[m['s']].append(v); D[m['i']][m['s']] = [r['filepath_deg'], m['s'], m['i'], v, r['commercial_ok']]
    I = sorted(i for i, d in D.items() if len(d) >= .9 * len(A) - 1 and not any(f[0] in used for f in d.values()))
    if g == '2008arc': I = sorted(i for i in D if i in full)     # the sentences that the first agent scored for the full voices
    I = sorted(rnd.sample(I, min(n, len(I)))); F = [D[i][s] for i in I for s in sorted(D[i])]
    json.dump({'systems': {s: round(S.mean(A[s]), 4) for s in sorted(A)}, 'files': F}, open(f'{H}/lists/{g}.json', 'w'), indent=0); print(g, 'systems', len(A), 'sentences', len(I), 'files', len(F))
