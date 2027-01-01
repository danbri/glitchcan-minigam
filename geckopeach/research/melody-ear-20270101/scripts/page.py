"""The blind page.   python3 page.py <out of say.mjs> <texts.json> <page folder> <woman's ids> <man's ids>
-> index.html, clips/q<1-6>-<a|b|c>.mp3, key.json (the page does not name it). The lot decides the order of the sentences and which of the six orders of T, M, R each one gets; an order that is there already in key.json stays.
Clips: 48 kHz, mono, 128 kbit/s, the same loudness (LUFS) for all, the same length in a question."""
import html, itertools, json, os, re, secrets, subprocess, sys, numpy as np, soundfile as sf
d, texts, out, *six = sys.argv[1:]; T = json.load(open(texts)); H = os.path.dirname(os.path.abspath(__file__)); K = out + '/key.json'; os.makedirs(out + '/clips', exist_ok=True); lot = secrets.SystemRandom(); tmp = d + '/tmp.wav'
want = {(p, i) for p, ids in zip(('woman', 'man'), six) for i in ids.split(',')}; J = json.load(open(K)) if os.path.exists(K) else None
if not J or {(q['person'], q['sentence']) for q in J['questions']} != want:
    Q = [[w for w in want if w[0] == p] for p in ('woman', 'man')]; [lot.shuffle(q) for q in Q]; Q = [Q[k % 2][k // 2] for k in range(6)]; O = [''.join(v) for v in itertools.permutations('TMR')]; lot.shuffle(O)
    J = dict(about='Forms: T = today, from the text; M = today\'s times, melody from the mean of the readers; R = melody and rhythm from the mean of the readers. ../../research/melody-ear-20270101/README.md', questions=[dict(question=k + 1, person=p, sentence=i, text=T[i], **dict(zip('ABC', o))) for k, ((p, i), o) in enumerate(zip(Q, O))]); json.dump(J, open(K, 'w'), indent=1)
lufs = lambda f: float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
S = {}
for q in J['questions']:
    X = {k: sf.read(f"{d}/{q['person'][0]}{q[k]}48/5/{q['sentence']}.wav")[0] for k in 'ABC'}; E = {}
    for k, x in X.items(): e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')); v = np.flatnonzero(e > 10 ** (-50 / 20)); E[k] = (v[0], v[-1])
    a = min(v[0] for v in E.values()); b = max(v[1] for v in E.values())
    for k, x in X.items(): y = np.r_[x, np.zeros(max(0, b + 1 - len(x)))][max(0, a - 1200):b + 2400]; r = np.minimum(1, np.arange(1, len(y) + 1) / 480); S[q['question'], k] = np.r_[np.zeros(7200), y * r * r[::-1], np.zeros(9600)]
G = {}
for k, x in S.items(): sf.write(tmp, x, 48000, subtype='FLOAT'); G[k] = lufs(tmp)
level = min(-18., min(G[k] - 20 * np.log10(np.abs(x).max()) for k, x in S.items()) - 1.5) # the highest sample stays 1.5 dB under full
for (n, k), x in S.items(): sf.write(tmp, x * 10 ** ((level - G[n, k]) / 20), 48000, subtype='FLOAT'); f = f'{out}/clips/q{n}-{k.lower()}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-ac', '1', '-b:a', '128k', f], check=True)
os.remove(tmp); L = [round(lufs(f'{out}/clips/q{n}-{k.lower()}.mp3'), 1) for n, k in S]; B = [os.path.getsize(f'{out}/clips/q{n}-{k.lower()}.mp3') for n, k in S]; print('loudness asked %.1f LUFS, in the clips %.1f to %.1f; %d kB in all; sizes in a question' % (level, min(L), max(L), sum(B) // 1024), [B[k:k + 3] for k in range(0, 18, 3)])
def question(q):
    n, t = q['question'], html.escape(q['text'])
    return f'''<section aria-labelledby="h{n}">
<h2 id="h{n}">Question {n} of 6</h2>
<p class="text">{t}</p>
<div class="three">''' + ''.join(f'<button type="button" class="play" aria-pressed="false" data-clip="clips/q{n}-{k.lower()}.mp3" aria-label="Play clip {k} of question {n}"><span aria-hidden="true" class="sign"></span>{k}</button>' for k in 'ABC') + f'''</div>
<p class="fault" role="alert"></p>
<fieldset><legend>Which one is least like a machine?</legend>
<div class="answers">''' + ''.join(f'<label><input type="radio" name="q{n}" value="{v}"><span>{w}</span></label>' for v, w in (('A', 'A'), ('B', 'B'), ('C', 'C'), ('-', 'No difference'))) + '</div></fieldset>\n</section>'
open(out + '/index.html', 'w').write(open(H + '/page.html').read().replace('<!-- questions -->', '\n'.join(map(question, J['questions']))))
