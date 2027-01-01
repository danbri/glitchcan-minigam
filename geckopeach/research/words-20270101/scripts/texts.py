# Makes the sets of texts A (to choose) and B (to test). Needs: the sentence collector of Common Voice (CC0), Wikinews (CC BY 2.5, izumi-lab/wikinews-en-20230728), LibriTTS texts with aligned sounds (CC BY 4.0).
#   python3 -I texts.py <sentence-collector.txt> <wikinews.parquet> <ids.json> <labels.pkl> <out folder>
import sys, json, random, re, pickle, os
import pyarrow.parquet as pq
cv, wn, ids, labels, out = sys.argv[1:]
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
class Safe(pickle.Unpickler):  # only plain lists and numbers
    def find_class(self, module, name):
        if module.split('.')[0] == 'numpy': return super().find_class(module, name)
        raise ValueError(module + '.' + name)
R = random.Random(20270101)
sets = {'a': {}, 'b': {}}
rest = {}  # all other sentences: to count words and to make the rules
def share(name, items, n):
    R.shuffle(items)
    rest[name] = items[2 * n:2 * n + 60000]
    sets['a'][name], sets['b'][name] = items[:n], items[n:2 * n]
lines = [s.strip() for s in open(cv, encoding='utf8')]
share('cv', sorted({s for s in lines if len(s.split()) > 2 and s.isprintable()}), 1500)
for k in 'ab': sets[k]['talk'] = [s.strip() for s in open(f'{here}/talk-{k}.txt', encoding='utf8') if s.strip()]
news = set()
for text in pq.read_table(wn, columns=['text']).column(0).to_pylist():
    for part in text.split('\n'):
        for s in re.split(r'(?<=[.!?])\s+(?=[A-Z"“])', part.strip()):
            if 6 <= len(s.split()) <= 40 and re.search(r'[.!?]["”]?$', s) and re.match(r'["“A-Z]', s) and len(re.findall(r'[a-z]', s)) > .6 * len(s): news.add(s)
share('news', sorted(news), 600)
L = Safe(open(labels, 'rb')).load()
story = [[r['id'], r['text_normalized']] for f in json.load(open(ids)) for r in f['rows'] if r['id'] in L]
share('story', sorted(story), 600)
for k, d in sets.items():
    d['said'] = {i: [[w for *_, w in L[i][0]], L[i]] and L[i] for i, _ in d['story']}
    json.dump(d, open(f'{out}/{k}.json', 'w'), ensure_ascii=False)
    print(k, {n: (len(v), sum(len((s if isinstance(s, str) else s[1]).split()) for s in v)) for n, v in d.items() if n != 'said'})
json.dump(rest, open(f'{out}/rest.json', 'w'), ensure_ascii=False); print('rest', {n: len(v) for n, v in rest.items()})
