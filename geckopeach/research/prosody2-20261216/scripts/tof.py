# Convert every *.wav in a dir to 16 kHz FLAC (same name, .flac) and delete the WAV (disk: the container filled twice).
#   python3 -I tof.py <dir>
import sys, os, glob
import soundfile as sf
from scipy.signal import resample_poly
from math import gcd
for p in sorted(glob.glob(os.path.join(sys.argv[1], '*.wav'))):
    x, fs = sf.read(p, dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    if fs != 16000:
        g = gcd(16000, fs); x = resample_poly(x, 16000 // g, fs // g)
    sf.write(os.path.splitext(p)[0] + '.flac', x, 16000, subtype='PCM_16')
    os.remove(p)
