# Print each judge's transcript of the Harvard sentences that hold a /w/, for render.py dirs.
#   python3 -I wwords.py <voice> <judge> <dir> [<dir>...]
import sys, os, json
v, j, dirs = sys.argv[1], sys.argv[2], sys.argv[3:]
M = json.load(open(os.path.join(dirs[0], 'manifest.json')))
W = [2, 6, 8, 10, 23, 25, 31, 32, 33, 35, 36, 39, 43, 45]
for i in W:
    print(f'{i:2d} {M["sentences"][i]}')
    for d in dirs:
        p = os.path.join(d, f'hyp-{j}.json')
        if not os.path.exists(p): continue
        H = json.load(open(p))
        if v in H: print(f'   {os.path.basename(d):6s} ' + ' | '.join(H[v][c][i] for c in H[v]))
