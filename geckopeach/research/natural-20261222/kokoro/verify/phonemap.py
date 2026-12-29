"""V2 of RULES.txt: the start times of labels.py against two methods that do not use the aligner of truth.py.   python3 phonemap.py <texts.json> [n]"""
import json, os, sys; os.environ.setdefault('OMP_NUM_THREADS', '1'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
import numpy as np, onnxruntime as ort
from scipy.signal import butter, sosfiltfilt, resample_poly
from huggingface_hub import hf_hub_download as get
from kok import Kokoro
from labels import label, places, STEP
T = json.load(open(sys.argv[1])); n = int(sys.argv[2]) if len(sys.argv) > 2 else 30; H = [i for i in T if i[0] == 'h' and 6 <= len(T[i]['text'].split()) <= 14]; I = H[60:60 + n]; K = Kokoro(threads=2)
W2 = ort.InferenceSession(get('Xenova/wav2vec2-base-960h', 'onnx/model.onnx'), providers=['CPUExecutionProvider']); C = json.load(open(get('Xenova/wav2vec2-base-960h', 'vocab.json'))); VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); A = []; B = []
def words(y, text):
    """start of the first letter of each word by CTC (20 ms), Viterbi"""
    x = resample_poly(y, 2, 3); x = (x - x.mean()) / x.std(); L = W2.run(None, {W2.get_inputs()[0].name: x[None].astype(np.float32)})[0][0]; L = L - np.logaddexp.reduce(L, 1, keepdims=True); s = '|'.join(''.join(c for c in w.upper() if c in C and c != '|') for w in text.replace('-', ' ').split()); q = [0]
    for c in s: q += [C[c], 0]
    m = len(q); D = np.full(m, -1e9); D[0] = L[0, 0]; D[1] = L[0, q[1]]; bp = np.zeros((len(L), m), int)
    for t in range(1, len(L)):
        c = np.stack([D, np.r_[-1e9, D[:-1]], np.where([z >= 2 and q[z] != 0 and q[z] != q[z - 2] for z in range(m)], np.r_[-1e9, -1e9, D[:-2]], -1e9)]); b = c.argmax(0); bp[t] = b; D = c[b, np.arange(m)] + L[t, q]
    z = m - 1 if D[-1] > D[-2] else m - 2; P = []
    for t in range(len(L) - 1, -1, -1): P.append(z); z -= bp[t][z]
    P = np.array(P[::-1]); at = {}
    for t, z in enumerate(P):
        if q[z]: at.setdefault((z - 1) // 2, t * .02 + .0125)
    o = []; k = 0
    for w in s.split('|'): o.append(at.get(k)); k += len(w) + 1
    return o
if __name__ == '__main__':
    for i in I:
        p = T[i]['phrases']; u = K.units(p); d, f, e = K.front(u); y = K.sound(u, d, f, e); l = label(u, p, d, f, e); t0 = np.array(l['t0']); a, b = places(u); edge = np.r_[0, np.cumsum(d)] * STEP; raw = np.array([edge[a[k]] for k in range(len(t0))]); h = sosfiltfilt(butter(4, 4000, 'highpass', fs=24000, output='sos'), y) ** 2; win = np.ones(120) / 120; h = 10 * np.log10(np.convolve(h, win, 'same') + 1e-9)
        for k in range(1, len(t0)):
            if l['p'][k] in ('S', 'SH', 'Z') and l['p'][k - 1] in VOW and l['pause'][l['w'][k - 1]] == 0:
                s, z = int(t0[k] * 24000), int(l['t1'][k] * 24000); lo = np.median(h[max(0, int((t0[k - 1] + l['t1'][k - 1]) / 2 * 24000) - 240):int((t0[k - 1] + l['t1'][k - 1]) / 2 * 24000) + 240]); mid = (s + z) // 2; hi = h[s:z].max(); r = np.arange(int((t0[k - 1] + l['t1'][k - 1]) / 2 * 24000), s + int(np.argmax(h[s:z])) + 1); q = r[h[r] > (lo + hi) / 2]
                if len(q) and hi - lo > 12: A.append((q[0] / 24000 - t0[k], q[0] / 24000 - raw[k], l['p'][k]))
        ws = words(y, T[i]['text']); wi = np.array(l['w']); g = [t0[wi == j][0] for j in range(wi[-1] + 1)]; gr = [raw[wi == j][0] for j in range(wi[-1] + 1)]
        if len(ws) != len(g): print(i, 'other number of words', len(ws), len(g)); continue
        B += [(c - x, c - r) for c, x, r in zip(ws, g, gr) if c is not None]
    def say(name, X, c): v = 1e3 * np.array([x[c] for x in X]); s = np.median(v); r = np.abs(v - s); print(f'{name}: {len(v)} starts, shift {s:+.0f} ms, then median {np.median(r):.1f}, 90 % {np.percentile(r, 90):.0f}, over 40 ms {100 * (r > 40).mean():.0f} %')
    print(len(I), 'sentences', I[0], I[-1]); say('hiss after a vowel, labels.py  ', A, 0); say('hiss after a vowel, edges only  ', A, 1); say('words by wav2vec2, labels.py    ', B, 0); say('words by wav2vec2, edges only   ', B, 1)
