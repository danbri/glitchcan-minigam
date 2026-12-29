"""Labels of Kokoro, no sound, on all cores.   python3 label.py <texts.jsonl> <voice> <name of the part> <out folder> <folder with the labels so far> <minutes> <work folder>
Writes <out>/<name>-<n>.xz (pack.py), 1000 texts each. A file that is there already is not made again. The last line of the output is a JSON object for result.json."""
import json, os, sys, time, multiprocessing as mp
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../research/natural-20261222/kokoro']
import kok, pack
A = sys.argv[1:]; VOICE, NAME, OUT, OLD, LIM, WORK = A[1], A[2], A[3], A[4], float(A[5]) * 60, A[6]; B = 1000; T0 = time.time(); K = None
def one(a):
    global K
    j, L = a
    if time.time() - T0 > LIM: return None
    if K is None: kok.W = WORK + '/'; K = kok.Kokoro(VOICE, 1)
    o = []; bad = 0
    for q in map(json.loads, L):
        u = K.units(q['phrases'])
        if len(u) > 505: bad += 1; continue
        d, f, n = K.front(u)
        if d.max() > 255 or not (f > 40).any(): bad += 1; continue
        o.append((q['id'], q['text'], d, f, n))
    p = f'{OUT}/{NAME}-{j:04d}.xz'; pack.save(p + '.part', VOICE, o); os.replace(p + '.part', p); return len(o), bad, os.path.getsize(p), sum(int(r[2].sum()) for r in o) * kok.STEP
if __name__ == '__main__':
    kok.W = WORK + '/'; os.makedirs(WORK, exist_ok=True); os.makedirs(OUT, exist_ok=True); L = open(A[0]).read().splitlines(); J = [(j, L[a:a + B]) for j, a in enumerate(range(0, len(L), B))]; todo = [x for x in J if not os.path.exists(f'{OLD}/{NAME}-{x[0]:04d}.xz')]
    if todo: kok.Kokoro(VOICE, 1).run('front', **kok.Kokoro(VOICE, 1).base([(0, 'pad', -1), (43, 'phone', 0), (4, 'mark', 0), (0, 'pad', -1)]), speed=__import__('numpy').array([1.], 'float32'))  # the downloads and the cut, one time
    n = bad = size = 0; sec = 0.; t = time.time(); files = 0
    with mp.get_context('spawn').Pool(int(os.environ.get('CORES', os.cpu_count())), ) as P:
        for r in P.imap_unordered(one, todo):
            if r is None: continue
            files += 1; n += r[0]; bad += r[1]; size += r[2]; sec += r[3]; print(f'{n} texts, {time.time() - t:.0f} s, {size / 1e6:.2f} MB', flush=True)
    left = len(todo) - files; print(json.dumps(dict(labels_made=n, left_out=bad, files=files, files_left=left, hours_of_speech=round(sec / 3600, 2), labels_per_hour=round(n / max(1e-9, time.time() - t) * 3600), megabytes=round(size / 1e6, 2), minutes=round((time.time() - t) / 60, 1))))
