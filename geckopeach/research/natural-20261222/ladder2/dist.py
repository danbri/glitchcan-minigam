"""Distance of sounds to the recording: mean absolute difference of the log spectrum (80 mel bands, 16 kHz, 25 ms, equal loudness), in dB, at the best delay of -5 to 10 ms (the code of the page is 5 ms later than the training copy).   python3 dist.py <folder> ..."""
import glob, os, pickle, sys
import numpy as np, soundfile as sf, librosa
D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb'))
def m(x): x = x / np.sqrt(np.mean(x ** 2)); return 10 * np.log10(librosa.feature.melspectrogram(y=x.astype(np.float32), sr=16000, n_fft=512, win_length=400, hop_length=160, n_mels=80, fmin=60, fmax=7300) + 1e-3)
for d in sys.argv[1:]:
    r = []
    for p in sorted(glob.glob(d + '/*.wav')):
        x, fs = sf.read(p); x = librosa.resample(x.astype(float), orig_sr=fs, target_sr=16000) if fs != 16000 else x; y = D[os.path.basename(p)[:-4]]['x']; n = min(len(x), len(y)); r.append(min(np.abs(m(np.roll(x[:n], -k)) - m(y[:n])).mean() for k in range(-80, 161, 16)))
    print(d.split('/ladder2/')[-1], 'n', len(r), 'mean %.2f dB' % np.mean(r), np.round(r, 2))
