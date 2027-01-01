# The small list of the page: own-words.txt, and words of misaki (Apache-2.0) that the rules and the small network say wrong, the most used first.
#   python make-words.py <engine folder> <misaki folder> <freq.json> <out: words-more.txt> <most bytes of words from misaki>
import sys, json, re, subprocess, os, tempfile
engine, mis, freq, out, most = sys.argv[1:]; here = os.path.dirname(os.path.abspath(__file__))
src = open(here + '/compare.py').read().split('texts, ours = json.load')[0]; sys.argv = ['x', mis, here + '/../data/none', '', '', '']
if not os.path.exists(sys.argv[2]): open(sys.argv[2], 'w').close()
exec(src)
own = [l.strip() for l in open(here + '/../data/own-words.txt') if l.strip() and l[0] != '#']; have = {l.split(' ')[0] for l in own}
# a form that the list of the page has with only another weak vowel stays as it is in the list
words, res = tempfile.mktemp(), tempfile.mktemp(); json.dump([l.split(' ')[0] for l in own], open(words, 'w'))
subprocess.run(['node', here + '/front.mjs', engine, words, res, 'old'], check=True)
plain2 = lambda s: re.sub(r'\bIH\b', 'AH', re.sub('[02]', '', s))
for i, (l, o) in enumerate(zip(own, json.load(open(res)))):
    w, forms = l.split(' ', 1); o = [x for p in o for x in p['words']]
    if len(o) == 1: own[i] = w + ' ' + ' / '.join(o[0][1] if plain2(f) == plain2(o[0][1]) else f for f in forms.split(' / '))
def write(more): open(out, 'w').write('\n'.join(own + more) + '\n')
write([]); subprocess.run(['cp', out, engine + '/data/words-more.txt'], check=True)
class Ctx: future_vowel = None; future_to = False
def get(g, w, cap):
    for x in ([w.capitalize(), w] if cap > .6 else [w, w.capitalize()]):
        for tag in (['NNP'] if x[0].isupper() else ['VBD', 'NN'] if x.endswith('ed') else ['NNS', 'VBZ'] if x.endswith('s') else ['NN']):
            try: p, r = g.lexicon.get_word(x, tag, None, Ctx)
            except Exception: p = None
            if p and not x.isupper() and '?' not in p: return arpa(p)
F = [x for x in json.load(open(freq)) if x[0] not in have and not any(x[0].endswith(e) and x[0][:-len(e)] in have for e in ("'s", 's', 'd'))]
words = tempfile.mktemp(); res = tempfile.mktemp(); json.dump([x[0] for x in F], open(words, 'w'))
subprocess.run(['node', here + '/routes.mjs', engine, words, res], check=True); more = []; size = 0
fix = lambda s: [p + '0' if p in ('IH', 'AH', 'ER', 'IY') else p for p in s.split(' / ')[0].split()]
rough = lambda ph: re.sub(r'[A-Z]+[02]', '@', ' '.join(ph))  # only the weak vowels are not compared
for (w, k, cap), (_, route, now, _, _) in zip(F, json.load(open(res))):
    if route in ('list', 'repaired', 'more') or not re.fullmatch(r"[a-z]{3,}", w) or w == 'usd': continue
    us, gb = get(US, w, cap), get(GB, w, cap)
    if not us or same(fix(now), us) or gb and same(fix(now), gb, True) or re.search(r'R R|R L|DD|([A-Z]+) \1( |$)', ' '.join(us)): continue
    if rough(fix(now)) == rough(us): continue
    line = w + ' ' + ' '.join(us).replace('0', '')
    if size + len(line) + 1 > int(most): break
    size += len(line) + 1; more.append(line)
write(more); subprocess.run(['cp', out, engine + '/data/words-more.txt'], check=True); os.remove(words); os.remove(res); os.path.getsize(here + '/../data/none') or os.remove(here + '/../data/none')
print(len(own), 'own,', len(more), 'from misaki,', os.path.getsize(out), 'bytes; the last:', more[-1])
