"""The old distance of drive.py (dB over the floor of the recording with other noise) for steps with the teacher's times.   python3 olddist.py <person.pkl of inputs.py> <ids.json> <name>=<folder> ..."""
import json, os, sys; os.environ.update(JAX_PLATFORMS='cpu', OPENBLAS_NUM_THREADS='1'); H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../text-20261229/scripts']
import pickle, numpy as np; from drive import Judge; import soundfile as sf, librosa
def load(f): x, fs = sf.read(f); return librosa.resample(x, orig_sr=fs, target_sr=16000, res_type='soxr_hq')
D = pickle.load(open(sys.argv[1], 'rb')); D = D.get('D', D); ids = [i for i in json.load(open(sys.argv[2])) if i in D]; J = {i: Judge(D[i]) for i in ids}
for a in sys.argv[3:]:
    n, f = a.split('=', 1); R = np.array([J[i](load(f'{f}/{i}.flac')[176:]) for i in ids]); print(n, len(ids), 'dB %.2f (error %.2f)' % (R[:, 0].mean(), R[:, 0].std() / len(ids) ** .5), 'with the level of the teacher each 20 ms %.2f' % R[:, 1].mean(), flush=True)
