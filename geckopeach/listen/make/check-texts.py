"""Are the texts new? Compares texts.json with every text file of geckopeach/ and docs/geckopeach* on the given branches.
  python3 check-texts.py [git ref ...]     Prints the longest run of equal words of each text with any other place, and where."""
import json, os, re, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); W = lambda s: re.findall(r"[a-z']+", s.lower()); T = json.load(open(H + '/texts.json')); A = {x for t in T.values() for x in W(t)}
root = subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], cwd=H, text=True).strip(); F = {}
for r in sys.argv[1:] or ['HEAD']:
    for l in subprocess.check_output(['git', 'ls-tree', '-r', r, 'geckopeach', 'docs'], cwd=root, text=True).splitlines():
        a, f = l.split('\t'); sha = a.split()[2]
        if not f.startswith('geckopeach/listen/') and re.search(r'geckopeach.*\.(json|txt|md|mjs|js|py|html|csv|tsv|sh)$', f) and 'cmudict' not in f: F.setdefault(sha, f)
best = {i: (0, '', '') for i in T}; g = subprocess.Popen(['git', 'cat-file', '--batch'], cwd=root, stdin=subprocess.PIPE, stdout=subprocess.PIPE)
for sha, f in F.items():
    g.stdin.write(sha.encode() + b'\n'); g.stdin.flush(); n = int(g.stdout.readline().split()[2]); s = g.stdout.read(n + 1)
    runs = {r for r in re.sub(r"[^ ]+", lambda m: m[0] if m[0] in A else '|', ' '.join(W(s.decode('utf8', 'ignore')))).split('|') if r.count(' ') > 2}
    for i, t in T.items():
        t = W(t)
        for k in range(max(2, best[i][0] + 1), len(t) + 1):
            h = next((x for x in (' ' + ' '.join(t[a:a + k]) + ' ' for a in range(len(t) - k + 1)) if any(x in ' ' + r + ' ' for r in runs)), None)
            if not h: break
            best[i] = (k, h.strip(), f)
print(len(F), 'files')
for i in T: print(i, len(W(T[i])), 'words; longest equal run', best[i][0], '"%s"' % best[i][1], best[i][2])
