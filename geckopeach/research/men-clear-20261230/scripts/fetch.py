"""Real readers for the comparison: fetches only the parts of the files that hold them.   python3 fetch.py <vctk index> <libritts index> <plan.json { reader: { rows: [[file, group, row, text id]] } }> <folder>
Index: [[file, group, row, { speaker_id, text, file or id }]] (index.py of this folder made them)."""
import json, os, sys, time, collections, requests, pyarrow.parquet as pq, concurrent.futures as cf
from huggingface_hub import hf_hub_url
class Web:
    """A file on the web, in pieces. The address is asked one time, so there are few requests to the hub."""
    def __init__(s, url):
        s.at = 0; s.closed = False
        for k in range(12): # the hub refuses many requests from one address: wait
            r = requests.head(url, allow_redirects=False, timeout=60); u = r.headers.get('location')
            if r.status_code < 400 and u:
                s.url = u if u.startswith('http') else 'https://huggingface.co' + u; r = requests.get(s.url, headers={'Range': 'bytes=0-0'}, timeout=60)
                if 'content-range' in r.headers: s.size = int(r.headers['content-range'].split('/')[1]); return
            time.sleep(20)
        raise IOError(url)
    def seek(s, n, w=0): s.at = n + (0, s.at, s.size)[w]; return s.at
    def tell(s): return s.at
    def read(s, n=-1):
        n = s.size - s.at if n < 0 else n
        if not n: return b''
        for k in range(5):
            try: r = requests.get(s.url, headers={'Range': f'bytes={s.at}-{s.at + n - 1}'}, timeout=120); r.raise_for_status(); break
            except Exception:
                if k == 4: raise
        s.at += len(r.content); return r.content
    def readable(s): return True
    def seekable(s): return True
    def writable(s): return False
    def close(s): s.closed = True
    def flush(s): pass
def job(a):
    f, L, out = a; _, u, n, p = f.split('/', 3); h = pq.ParquetFile(Web(hf_hub_url(f'{u}/{n}', p, repo_type='dataset'))); by = collections.defaultdict(list)
    for g, r, who, name in L: by[g].append((r, who, name))
    for g, q in by.items():
        t = h.read_row_group(g, columns=['audio']).column('audio')
        for r, who, name in q:
            b = t[r].as_py()['bytes']; os.makedirs(f'{out}/{who}', exist_ok=True); open(f'{out}/{who}/{name}.' + ('flac' if b[:4] == b'fLaC' else 'wav'), 'wb').write(b)
    return f, len(L)
if __name__ == '__main__':
    plan, out = sys.argv[1:]; P = json.load(open(plan)); F = collections.defaultdict(list)
    for who, v in P.items():
        for f, g, r, name in v['rows']: F[f].append((g, r, who, name))
    with cf.ThreadPoolExecutor(3) as p:
        for x in p.map(job, [(f, L, out) for f, L in F.items()]): print(*x, flush=True)
