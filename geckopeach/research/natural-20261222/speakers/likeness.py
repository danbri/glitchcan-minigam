"""Speaker recognisers (sherpa-onnx models of three families, trained on VoxCeleb and others): how near is a voice to a speaker?   python3 likeness.py <out.json> <name>=<folder> ...
One vector for each clip (level equal, 70 to 7200 Hz as in ../ear/scripts/norm.py), the mean of the unit vectors = the speaker; likeness = cosine of two means. Real speakers: r3spk/real/<speaker>. Prints for each voice its likeness to each real speaker."""
import sys, os, glob, json, zlib, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../ear/scripts'); from norm import norm
import sherpa_onnx
W = '/home/user/wt-diff-dl/r3spk/'; MOD = dict(resnet='wespeaker_en_voxceleb_resnet34_LM', titanet='nemo_en_titanet_small', eres2net='3dspeaker_speech_eres2net_sv_en_voxceleb_16k')
X = {k: sherpa_onnx.SpeakerEmbeddingExtractor(sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=W + f'spkrec/{m}.onnx', num_threads=1)) for k, m in MOD.items()}
def vec(p):
    x, fs = sf.read(p); x = norm(x, fs, 1).astype(np.float32); o = {}
    for k, e in X.items(): s = e.create_stream(); s.accept_waveform(16000, x); s.input_finished(); v = np.array(e.compute(s)); o[k] = v / np.linalg.norm(v)
    return o
def voice(d):
    """{recogniser: unit vectors of the clips}; kept in d/vec.npz"""
    F = sorted(glob.glob(d + '/*.wav')); c = d + '/vec.npz'; h = str([(os.path.basename(f), zlib.crc32(open(f, 'rb').read())) for f in F])
    if os.path.exists(c): z = np.load(c); 
    if os.path.exists(c) and str(z['h']) == h: return {k: z[k] for k in X}
    V = [vec(f) for f in F]; o = {k: np.array([v[k] for v in V]) for k in X}; np.savez(c, h=h, **o); return o
unit = lambda v: v / np.linalg.norm(v); cen = lambda V: unit(V.mean(0)); like = lambda A, B, k: float(cen(A[k]) @ cen(B[k]))
if __name__ == '__main__':
    R = {os.path.basename(d): voice(d) for d in sorted(glob.glob(W + 'real/*'))}; N = {a.split('=')[0]: voice(a.split('=')[1]) for a in sys.argv[2:]}; J = {}
    for k in X:
        print(k); print('%-14s' % '', ' '.join('%5s' % s for s in [*R, *N]))
        for n, v in {**R, **N}.items(): r = [like(v, w, k) for w in [*R.values(), *N.values()]]; J.setdefault(k, {})[n] = dict(zip([*R, *N], r)); print('%-14s' % n, ' '.join('%5.2f' % q for q in r))
    json.dump(J, open(sys.argv[1], 'w'))
