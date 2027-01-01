"""Words with two sounds, against people: the Wikipedia Homograph Data (Google, Apache-2.0; 162 words, about 100 sentences each, labels by people).
  python3 -I gold.py <its data folder> <train|eval> <work folder> <engine folder of the old voice> <engine folder> [more engine folders] [-v word,word]
Old = the front end without words.js. Gives the share that is right for each word, and writes <work folder>/gold-<set>.json."""
import csv, glob, json, os, re, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]; show = set(args[args.index('-v') + 1].split(',')) if '-v' in args else set()
if show: args = args[:args.index('-v')]
data, part, work, *engines = args
IPA = [('ˈɛɹ', 'EH1 R'), ('ʤ', 'JH'), ('ʧ', 'CH'), ('ː', ''), ('ɝ', 'ER'), ('ɚ', 'ER'), ('ɜɹ', 'ER'), ('əɹ', 'ER'), ('ɑ', 'AA'), ('ɔɪ', 'OY'), ('ɔ', 'AO'), ('eɪ', 'EY'), ('aɪ', 'AY'), ('oʊ', 'OW'), ('əʊ', 'OW'), ('aʊ', 'AW'), ('i', 'IY'), ('u', 'UW'),
       ('æ', 'AE'), ('ð', 'DH'), ('ŋ', 'NG'), ('ə', 'AH'), ('ɐ', 'AH'), ('ʌ', 'AH'), ('ɛ', 'EH'), ('ɪ', 'IH'), ('ʊ', 'UH'), ('ʃ', 'SH'), ('ʒ', 'ZH'), ('θ', 'TH'), ('ɹ', 'R'), ('j', 'Y'), ('h', 'HH'), ('ɡ', 'G'), ('e', 'EY'), ('o', 'OW'), ('a', 'AA')]
def arpa(s):
    out, stress, i = [], '', 0
    while i < len(s):
        if s[i] in "'ˈˌ": stress = '1' if s[i] != 'ˌ' else '2'; i += 1; continue
        for k, v in IPA:
            if s.startswith(k, i): i += len(k); break
        else: v = s[i].upper() if s[i].isalpha() else ''; i += 1
        if v: vowel = v[0] in 'AEIOU'; out.append(v + (stress if vowel else '')); stress = '' if vowel else stress
    return out
def far(a, b):  # how many sounds differ; a wrong main stress counts 1
    a, b = [[re.sub('[02]', '', p) for p in x] for x in (a, b)]
    row = list(range(len(b) + 1))
    for i, x in enumerate(a):
        new = [i + 1]
        for j, y in enumerate(b):
            same = 0 if x == y else .7 if x.strip('1') == y.strip('1') else 1
            new.append(min(row[j] + same, row[j + 1] + 1, new[j] + 1))
        row = new
    return row[-1]
names = {(r['homograph'], r['wordid']): arpa(r['pronunciation']) for r in csv.DictReader(open(data + '/wordids.tsv', encoding='utf8'), delimiter='\t')}
items = []
for f in sorted(glob.glob(f'{data}/{part}/*.tsv')):
    for r in csv.DictReader(open(f, encoding='utf8'), delimiter='\t'):
        b = r['sentence'].encode(); items.append([r['homograph'], r['wordid'], r['sentence'], len(re.findall(r'\b' + re.escape(r['homograph']) + r'\b', b[:int(r['start'])].decode('utf8', 'ignore'), re.I))])
json.dump([x[2] for x in items], open(work + '/_g.json', 'w'))
runs = []
for k, e in enumerate(engines):
    subprocess.run(['node', here + '/front.mjs', os.path.abspath(e), work + '/_g.json', work + f'/_g{k}.json'] + (['old'] if k == 0 else []), check=True, stderr=subprocess.DEVNULL); runs.append(json.load(open(work + f'/_g{k}.json')))
table, detail = {}, []
for i, (word, form, text, n) in enumerate(items):
    forms = {w: s for (h, w), s in names.items() if h == word}; row = []
    for run in runs:
        said = [w[1].split() for p in run[i] for w in p['words'] if w[0].lower() == word.lower()]
        row.append(min(forms, key=lambda w: far(said[n], forms[w])) == form if n < len(said) else None)
    if None in row or len(forms) < 2: continue
    t = table.setdefault(word, [0] + [0] * len(runs)); t[0] += 1
    for k, x in enumerate(row): t[k + 1] += x
    detail.append([word, form, text, n, row])
    if word in show and not row[-1]: print(f"{word} {form.split('_')[-1]:8} {row} {text[:230]}")
json.dump(detail, open(f'{work}/gold-{part}.json', 'w'))
if not show:
    for w, (n, *r) in sorted(table.items(), key=lambda x: x[1][-1] / x[1][0]): print(w, n, *['%.2f' % (x / n) for x in r], sep=' ', end=' | ')
    print()
m = len(table); print(m, 'words,', sum(t[0] for t in table.values()), 'places; mean of the words:', *['%.3f' % (sum(t[k + 1] / t[0] for t in table.values()) / m) for k in range(len(runs))])
