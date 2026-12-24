"""One small file for the inside values of Kokoro for up to 1000 texts: steps of each symbol (whole, 25 ms), pitch (0.1 semitone over 40 Hz, 0 = no voice; 12.5 ms), energy (0.1 ln), and the texts. No sound. About 290 bytes for a text."""
import json, lzma, numpy as np
two = lambda v: (np.diff(v, prepend=0).astype(np.int32) & 65535).astype('<u2').view(np.uint8).reshape(-1, 2).T.tobytes()  # differences, low bytes first
def save(f, voice, rows):
    """rows: [(id, text, d, f0, n)]"""
    D = [np.asarray(r[2], np.uint8) for r in rows]; F = np.concatenate([r[3] for r in rows]).astype(float); N = np.concatenate([r[4] for r in rows]).astype(float); F = np.where(F > 40.2, np.round(120 * np.log2(np.maximum(F, 40) / 40)), 0).astype(np.int32); N = np.round(N.clip(-300, 300) * 10).astype(np.int32)
    h = json.dumps(dict(form=1, voice=voice, id=[r[0] for r in rows], text=[r[1] for r in rows], d=[len(d) for d in D], f=[len(r[3]) for r in rows])).encode(); open(f, 'wb').write(lzma.compress(len(h).to_bytes(4, 'little') + h + b''.join(d.tobytes() for d in D) + two(F) + two(N), preset=9 | lzma.PRESET_EXTREME))
def load(f):
    b = lzma.decompress(open(f, 'rb').read()); n = int.from_bytes(b[:4], 'little'); h = json.loads(b[4:4 + n]); a = 4 + n; nd, nf = sum(h['d']), sum(h['f']); D = np.frombuffer(b, np.uint8, nd, a); a += nd
    def one(a): v = np.frombuffer(b, np.uint8, 2 * nf, a).reshape(2, -1); return ((np.cumsum(v[0].astype(np.int64) + 256 * v[1].astype(np.int64)) + 32768) % 65536 - 32768)
    F = one(a); N = one(a + 2 * nf); F = np.where(F > 0, 40 * 2 ** (F / 120), 0.); N = N / 10; i, j = np.cumsum([0] + h['d']), np.cumsum([0] + h['f']); return h, [(h['id'][k], h['text'][k], D[i[k]:i[k + 1]].astype(int), F[j[k]:j[k + 1]], N[j[k]:j[k + 1]]) for k in range(len(h['id']))]
