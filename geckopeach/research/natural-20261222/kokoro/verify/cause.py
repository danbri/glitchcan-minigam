"""V1 of RULES.txt: do the three inside values make the sound? One vowel longer, higher or louder; the change is measured in the sound.   python3 cause.py <texts.json>"""
import json, os, sys; os.environ.setdefault('OMP_NUM_THREADS', '1'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
import numpy as np, parselmouth, librosa
from kok import Kokoro
from labels import label, places, HALF
T = json.load(open(sys.argv[1])); I = [i for i in T if i[0] == 'h' and 5 <= len(T[i]['text'].split()) <= 12][:30]; K = Kokoro(threads=2); VOW = set('AA AE AO AW AY EH ER EY IH IY OW OY UW'.split()); rng = np.random.default_rng(7); R = []
def f0(y): p = parselmouth.Sound(np.asarray(y, float), 24000).to_pitch_ac(time_step=.005, pitch_floor=55, pitch_ceiling=350); return p.xs(), p.selected_array['frequency']
def seg(t, f, a, b): q = f[(t > a + .25 * (b - a)) & (t < b - .25 * (b - a))]; q = q[q > 0]; return 12 * np.log2(np.median(q)) if len(q) > 1 else np.nan
def mel(y): return librosa.feature.melspectrogram(y=np.asarray(y, np.float32), sr=24000, n_fft=600, hop_length=120, n_mels=40)
for i in I:
    p = T[i]['phrases']; u = K.units(p); d, f, n = K.front(u); l = label(u, p, d, f, n); t0, t1 = np.array(l['t0']), np.array(l['t1']); V = [k for k in range(2, len(t0) - 2) if l['p'][k] in VOW and t1[k] - t0[k] > .07 and min(q for q in f[int(t0[k] / HALF) + 2:int(t1[k] / HALF) - 1]) > 60]
    if not V: continue
    k = int(rng.choice(V)); y = K.sound(u, d, f, n); a, b = places(u); tf = (np.arange(len(f)) + .5) * HALF
    # length: the sound of phone k runs with the symbol before it and its own (labels.py); the pitch and energy come again from the model
    d2 = d.copy(); j = b[k - 1] + 1 if False else a[k]; d2[b[k - 1]] += 3; d2[j] += 3; f2, n2 = K.melody(u, d2); y2 = K.sound(u, d2, f2, n2); A, B = np.log(mel(y) + 1e-5), np.log(mel(y2) + 1e-5); D, wp = librosa.sequence.dtw(A, B, metric='euclidean'); wp = wp[::-1]; lag = (wp[:, 1] - wp[:, 0]) * .005; at = np.interp(.075, np.maximum.accumulate(lag), wp[:, 0] * .005); far = at < t0[k] - .08 or at > t1[k] + .08; inside = 0 if not far else min(abs(at - t0[k]), abs(at - t1[k]))
    # pitch and energy
    w = np.interp(tf, [t0[k] - .025, t0[k], t1[k], t1[k] + .025], [0, 1, 1, 0], 0, 0); y3 = K.sound(u, d, f * 2 ** (3 * w / 12), n); q1, q3 = f0(y), f0(y3); dp = seg(*q3, t0[k], t1[k]) - seg(*q1, t0[k], t1[k]); oth = np.nanmedian([abs(seg(*q3, t0[z], t1[z]) - seg(*q1, t0[z], t1[z])) for z in range(len(t0)) if l['p'][z] in VOW and abs(z - k) > 2] or [np.nan])
    y4 = K.sound(u, d, f, n + 1.3816 * w); lev = lambda y, z: 10 * np.log10(np.mean(y[int((t0[z] * .8 + t1[z] * .2) * 24000):int((t0[z] * .2 + t1[z] * .8) * 24000)] ** 2)); de = lev(y4, k) - lev(y, k); oe = np.median([abs(lev(y4, z) - lev(y, z)) for z in range(len(t0)) if l['p'][z] in VOW and abs(z - k) > 2] or [np.nan])
    lab = np.median([12 * np.log2(np.median(f[int(t0[z] / HALF) + 1:int(t1[z] / HALF)])) - seg(*q1, t0[z], t1[z]) for z in V]); R.append([1e3 * (len(y2) - len(y)) / 24000, 1e3 * inside, dp, oth, de, oe, lab]); print(i, l['p'][k], '%.2f-%.2f' % (t0[k], t1[k]), 'longer %.0f ms, %.0f ms outside the vowel; pitch %+.2f (others %.2f); level %+.1f dB (others %.2f); Praat against inside pitch %+.2f' % (*R[-1][:6], -lab), flush=True)
R = np.array(R); n = len(R); print(n, 'sentences. longer by 150 ms:', int((np.abs(R[:, 0] - 150) < 1).sum()), ', at the vowel (80 ms):', int((R[:, 1] <= 0).sum()), '; pitch +3 +- 0.5:', int((np.abs(R[:, 2] - 3) < .5).sum()), ', others under 0.3:', int((R[:, 3] < .3).sum()), '; level +3 or more:', int((R[:, 4] >= 3).sum()), 'median %+.1f' % np.median(R[:, 4]), '; Praat minus inside pitch, median of |.|: %.2f semitones' % np.nanmedian(np.abs(R[:, 6])))
