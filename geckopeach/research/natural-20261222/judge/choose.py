#!/usr/bin/env python3
"""Choose systems and files from the public MOS tables, before any score. Seed 20261224.   python3 -I choose.py <folder with 2008.csv ... 2023.csv, tt.csv> <out folder>
One JSON for each group: {"systems": {system: mean MOS over ALL its rated files of the group}, "files": [[path in the archive, system, sentence, MOS of the file, permission]]}."""
import csv, sys, re, json, random, collections, statistics as S
src, out = sys.argv[1:3]; rnd = random.Random(20261224)
N = {'2008': 12, '2009': 12, '2010': 12, '2011': 12, '2012': 16, '2013': 12, '2016': 12, '2019': 12, '2020m': 12, '2020s': 12, '2021': 16, '2023': 12}
# group -> pattern of the file name; (?P<s>) = system, (?P<g>) = genre, (?P<i>) = sentence
P = {'2008': r'(?P<s>[A-Z])_submission_directory_english_full_2008_\w+?_(?P<i>(?P<g>news|novel)_2008_\d+)\.wav',
     '2009': r'(?P<s>[A-Z])_submission_directory_english_EH1_2009_\w+?_wavs_(?P<i>(?P<g>news|conv)_2009_\d+)\.wav',
     '2010': r'(?P<s>[A-Z])_submission_directory_english_EH1_2010_\w+?_wavs_(?P<i>(?P<g>news|novel)_2010_\d+)\.wav',
     '2011': r'(?P<s>[A-Z])_submission_directory_2011_\w+?_wav_(?P<i>(?P<g>news|novel|reportorial)_2011_\d+)\.wav',
     '2012': r'(?P<s>[A-Z])_submission_directory_2012_\w+?_wav_(?P<i>(?P<g>news|booksent)_2012_\d+)\.wav',
     '2013': r'(?P<s>[A-Z])_submission_directory_2013_EH2-English_\w+?_wav_(?P<i>(?P<g>news|booksent)_2013_\d+)\.wav',
     '2016': r'(?P<s>[A-Z])_submission_directory_2016_audiobook_wav_(?P<i>(?P<g>[A-Za-z0-9]+)_\d+_\d+_\d+)\.wav',
     '2019': r'(?P<s>[A-Z])_submission_directory_2019_celebrity_wav_(?P<i>(?P<g>celebrity)_2019_\d+)\.wav',
     '2020m': r'MH1_(?P<s>[A-Z])_submission_directory_\w+?_wav_(?P<i>(?P<g>news|psc)_\d+_\d+)\.wav',
     '2020s': r'SS1_(?P<s>[A-Z])_submission_directory_\w+?_wav_(?P<i>(?P<g>news|chat)_\d+)\.wav',
     '2021': r'SH1_(?P<s>[A-Z])_submission_directory_MOS_(?:wav_)?(?P<i>(?P<g>MOS)_\d+)\.wav',
     '2023': r'(?P<s>[A-Z]{1,2})_2023-FH1_submission_directory_FH1_MOS_wav_(?P<i>FH1_(?P<g>MOS)_\d+)\.wav'}
for k, p in P.items():
    R = []
    for r in csv.DictReader(open(f'{src}/{k[:4]}.csv')):
        m = re.fullmatch(p, r['filepath_deg'].split('/', 1)[1])
        if m: R.append((r['filepath_deg'], m['s'], m['i'], m['g'], float(r.get('mos') or r.get('score')), r['commercial_ok']))
    D = collections.defaultdict(dict); A = collections.defaultdict(list)
    for r in R: D[r[2]][r[1]] = r; A[r[1]].append(r[4])
    want = [s for s in sorted(A)]; full = sorted(i for i, d in D.items() if len(d) >= .9 * len(want) - (k == '2012')); G = collections.defaultdict(list)
    for i in full: G[next(iter(D[i].values()))[3]].append(i)
    for g in sorted(G): rnd.shuffle(G[g])
    pick = []
    while len(pick) < min(N[k], len(full)):
        for g in sorted(G):
            if G[g] and len(pick) < N[k]: pick.append(G[g].pop())
    F = [[r[0], r[1], r[2], r[4], r[5]] for i in sorted(pick) for s, r in sorted(D[i].items())]; c = collections.Counter(f[1] for f in F)
    json.dump({'systems': {s: round(S.mean(A[s]), 4) for s in want}, 'files': F}, open(f'{out}/{k}.json', 'w'), indent=0)
    print(k, 'systems', len(want), 'sentences', len(full), '->', len(pick), 'files', len(F), 'files for a system', min(c.values()), max(c.values()), 'permission', dict(collections.Counter(f[4] for f in F)))
M = [r for r in csv.DictReader(open(f'{src}/tt.csv')) if r['rating_type'] == 'mos']; sy = sorted({r['system'] for r in M}); sh = sy[:]; rnd.shuffle(sh)
for k, half in (('ttsdsA', sorted(sh[:10])), ('ttsdsB', sorted(sh[10:]))):
    f = collections.defaultdict(list); d = collections.defaultdict(lambda: collections.defaultdict(list))
    for r in M:
        if r['system'] in half: f[r['audio'], r['system'], r['dataset']].append(float(r['value'])); d[r['system']][r['dataset']].append(float(r['value']))
    json.dump({'systems': {s: round(S.mean(S.mean(v) for v in d[s].values()), 4) for s in half}, 'files': [[a, s, g, round(S.mean(v), 4), 'MIT'] for (a, s, g), v in sorted(f.items())]}, open(f'{out}/{k}.json', 'w'), indent=0)
    print(k, half, len(f))
