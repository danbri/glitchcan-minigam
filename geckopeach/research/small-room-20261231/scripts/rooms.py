"""Puts the rooms behind sounds of say.mjs.   python3 rooms.py <responses of response.mjs> <folder of say.mjs> <out> <form,form> <a15,a11,...>
In: <form>48/<noise>/<id>.wav. Out: <out>/<form>-dry and <form>-<room>/<noise>/<id>.wav, 16 kHz, one ear (left), all by the same way. STEREO=1: 48 kHz, two ears, as the page plays it."""
import glob, os, sys, numpy as np, soundfile as sf; from scipy.signal import fftconvolve, resample_poly
R, d, out, forms, rooms = sys.argv[1:]; STEREO = os.environ.get('STEREO'); H = {k: np.fromfile(f'{R}/{k}.f32', np.float32).reshape(2, -1).astype(float) for k in 'ab'}
def ears(x, room): # x and the room behind it, 48 kHz, two ears, with the tail
    if room == 'dry': return np.stack([np.r_[x, np.zeros(H['a'].shape[1] - 1)]] * 2)
    h = H[room[0]] * 10 ** (-float(room[1:]) / 20); y = np.stack([fftconvolve(x, c) for c in h]); y[:, :len(x)] += x; return y
if __name__ == '__main__':
    for form in forms.split(','):
        for f in sorted(glob.glob(f'{d}/{form}48/*/*.wav')):
            x = sf.read(f)[0]; tail = f.split('/')[-2:]
            for room in ['dry', *rooms.split(',')]:
                o = f'{out}/{form}-{room}/{tail[0]}'; os.makedirs(o, exist_ok=True); y = ears(x, room)
                if STEREO: sf.write(f'{o}/{tail[1]}', y.T, 48000, subtype='FLOAT')
                else: sf.write(f'{o}/{tail[1]}', resample_poly(y[0], 1, 3), 16000, subtype='FLOAT')
