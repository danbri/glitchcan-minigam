"""Speech of the candidates, only the parts that are measured. Sources: Hugging Face, no login.
  python3 fetch.py hifi | daily | lj | vctk | rlib | librivox <reader,reader,...>       -> W/src/<name>/  (W = /home/user/wt-diff-dl/teacher)
Corpora with single clips: clips <n>.wav at the rate of the corpus and texts.json {n: text}. LibriVox: long.json and <book>-<section>.wav, about 5 minutes from the middle of the two longest books of a reader (one chapter each, from 1 MB into the file); cut.py makes the sentences.
LibriVox files come from twangodev/librivox-mirror (not transcoded); the metadata (sections, 137 MB) must be in W/lv."""
import sys, os, io, re, json, glob, subprocess, collections, numpy as np, soundfile as sf, pyarrow.parquet as pq
from huggingface_hub import HfFileSystem
W = '/home/user/wt-diff-dl/teacher/'; fs = HfFileSystem(token=False); got = [0]
def good(t): n = len(re.findall(r"[A-Za-z']+", t)); return 6 <= n <= 18 and t.strip()[-1:] in '.?!"' and not re.search(r'[0-9\[\]_*]', t)
def rows(path, groups, cols):
    f = pq.ParquetFile(fs.open(path, 'rb', block_size=2 ** 20))
    for g in groups:
        if g < f.num_row_groups: got[0] += f.metadata.row_group(g).total_byte_size / 1e6; yield from f.read_row_group(g, columns=cols).to_pylist()
def save(name, R, n=110):
    """R: [(text, bytes)]; the first n with 6 to 18 words, a whole sentence, 1.2 to 8 s"""
    d = W + 'src/' + name; os.makedirs(d, exist_ok=True); T = {}
    for t, b in R:
        if len(T) >= n: break
        if not good(t): continue
        x, r = sf.read(io.BytesIO(b)); x = x.mean(1) if x.ndim > 1 else x
        if not 1.2 < len(x) / r < 8: continue
        k = 'c%03d' % len(T); sf.write(f'{d}/{k}.wav', x, r, 'PCM_16'); T[k] = t
    json.dump(T, open(d + '/texts.json', 'w')); print(name, len(T), 'clips', r, 'Hz; read so far %.0f MB' % got[0], flush=True)
def hifi():
    P = fs.ls('datasets/MikhailT/hifi-tts/data', detail=False); p = lambda k, i: next(q for q in P if f'train.{k}-000{i:02d}-' in q); b = collections.defaultdict(list)
    for s, k, F in (('6097', 'clean', (1, 5, 9)), ('9017', 'clean', (13, 17, 21)), ('92', 'clean', (28, 33)), ('6670', 'other', (24,)), ('6671', 'other', (32, 34)), ('8051', 'other', (40,)), ('12787', 'other', (16,)), ('11697', 'other', (10,))):
        for i in F: b[s] += [(r['text_no_preprocessing'] or r['text'], r['audio']['bytes']) for r in rows(p(k, i), (7, 19, 30)[:max(1, 4 - len(F))] if len(F) < 3 else (11,), ['speaker', 'text', 'text_no_preprocessing', 'audio']) if r['speaker'] == s]
        rng = np.random.default_rng(0); q = b.pop(s); save('hifi-' + s, [q[j] for j in rng.permutation(len(q))])
def daily():
    b = {0: [], 1: []}
    for i in (0, 4, 8): 
        for r in rows(f'datasets/eustlb/dailytalk/data/train-0000{i}-of-00009.parquet', (5, 15), ['conversation_id', 'turn_id', 'speaker_id', 'text', 'audio']): b[r['speaker_id']].append((r['text'], r['audio']['bytes']))
    for s in b: save(f'daily-{s}', b[s])
def rlib():
    """LibriTTS-R: readers with the most clips in two parts, men and women, to see what the restored files are"""
    b = collections.defaultdict(list); P = fs.ls('datasets/mythicinfinity/libritts_r/data/train.clean.100', detail=False)
    for r in rows(P[3], (2, 3), ['text_original', 'speaker_id', 'audio']): b[r['speaker_id']].append((r['text_original'], r['audio']['bytes']))
    for s in sorted(b, key=lambda s: -len(b[s]))[:3]: save(f'rlib-{s}', b[s])
def lj():
    P = [q for q in fs.ls('datasets/MikhailT/lj-speech/data', detail=False)]; f = pq.ParquetFile(fs.open(P[4], 'rb', block_size=2 ** 20)); R = []
    for x in f.iter_batches(120, columns=['spoken_text', 'audio'], row_groups=[0]):
        R += [(r['spoken_text'], r['audio']['bytes']) for r in x.to_pylist()]
        if sum(good(t) for t, _ in R) >= 90 or len(R) > 700: break
    save('lj', R)
class Tar:
    """members of an uncompressed tar on the hub, header by header"""
    def __init__(s, path): s.f = fs.open(path, 'rb', block_size=2 ** 16, cache_type='readahead')
    def members(s):
        o = 0; long = None
        while True:
            s.f.seek(o); h = s.f.read(512)
            if len(h) < 512 or not h[0]: return
            n = h[:100].split(b'\0')[0].decode(); z = int(h[124:136].split(b'\0')[0].strip() or b'0', 8); t = h[156:157]
            if t in b'xL' and t: long = s.f.read(z)
            else: yield (n, o + 512, z)
            o += 512 + (z + 511) // 512 * 512
def librivox(ids, books=2, size=5_000_000, only=None):
    C = 'book_id section_id section_number title language duration_seconds readers sample_key tar_path archive_file_format source_size'.split(); R = [r for f in sorted(glob.glob(W + 'lv/s0*.parquet')) for r in pq.read_table(f, columns=C).to_pylist() if r['language'] == 'English' and len(r['readers'] or []) == 1 and str(r['readers'][0]['id']) in ids]
    for s in ids:
        q = [r for r in R if str(r['readers'][0]['id']) == s]; h = collections.Counter()
        for r in q: h[r['book_id']] += r['duration_seconds'] or 0
        d = W + 'src/lv-' + s; os.makedirs(d, exist_ok=True); L = json.load(open(d + '/long.json')) if os.path.exists(d + '/long.json') else {}
        for b, _ in ([(only, 0)] if only else h.most_common(books)):
            c = sorted([r for r in q if r['book_id'] == b and (r['duration_seconds'] or 0) > 300] or [r for r in q if r['book_id'] == b], key=lambda r: r['section_number'])
            r = c[len(c) // 2]; key = r['sample_key']; name = f'{b}-{r["section_number"]}'
            if name in L: continue
            for n, o, z in Tar('datasets/twangodev/librivox-mirror/' + r['tar_path']).members():
                if key in n and n.endswith('.mp3'):
                    a = min(1_000_000, z // 4); e = min(z, a + size); m = fs.cat_file('datasets/twangodev/librivox-mirror/' + r['tar_path'], start=o + a, end=o + e); open('/tmp/lv.mp3', 'wb').write(m); got[0] += len(m) / 1e6
                    x, sr = sf.read('/tmp/lv.mp3'); x = x.mean(1) if x.ndim > 1 else x; x = x[sr // 2:]; sf.write(f'{d}/{name}.wav', x, sr, 'PCM_16'); L[name] = dict(book=b, section=r['section_number'], book_hours=round(h[b] / 3600, 1), reader_hours=round(sum(h.values()) / 3600, 1), seconds=round(len(x) / sr), rate=sr, kbit=round(z * 8 / 1000 / max(1, r['duration_seconds'])), tar=r['tar_path'], format=r['archive_file_format']); print(s, name, L[name], 'MB %.0f' % got[0], flush=True); break
        json.dump(L, open(d + '/long.json', 'w'), indent=0)
if __name__ == '__main__':
    k = sys.argv[1]
    if k == 'librivox': librivox(sys.argv[2].split(','), only=sys.argv[3] if len(sys.argv) > 3 else None)
    else: globals()[k]()
