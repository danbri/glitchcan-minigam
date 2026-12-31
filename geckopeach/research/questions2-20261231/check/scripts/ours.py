"""C of ../../check.md: loudness and ends of our sounds.   python3 ours.py <folder of say.mjs> <texts.json> <out.json>     -> { person: { id: { loud, up, end, pup, pend, over, low, plow, ptop, hash } } }, mean of the noises
loud: K-weighting (ITU-R BS.1770), dB, frames of 0.1 s within 20 dB of the loudest. up, end: WORLD Harvest (pitch.py); pup, pend: Praat, as the author. over, low: last and lowest place over the usual pitch of the person (WORLD; usual = middle of all frames of all statements). plow, ptop: lowest and last point of the engine over her usual pitch (points of s.shift are not known here: less the middle of the points of the statements)"""
import glob, json, sys, numpy as np, soundfile as sf; from scipy.signal import lfilter, resample_poly; from pitch import ends, track; import sound
def K(x, fs): # BS.1770 at 48 kHz
    x = resample_poly(x, 48000 // fs, 1) if fs != 48000 else x
    x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x); return lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], x)
def loud(x, fs): y = K(x, fs); n = 4800; e = np.array([np.mean(y[i:i + n] ** 2) for i in range(0, max(1, len(y) - n), n // 4)]) + 1e-12; d = 10 * np.log10(e); return -.691 + 10 * np.log10(np.mean(e[d > d.max() - 20]))
if __name__ == '__main__':
    d, T, out = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]; R = {}
    for j in sorted(glob.glob(d + '/*.json')):
        p = j.split('/')[-1][:-5]; J = json.load(open(j)); W = p[0] == 'w'; Y = {i: [track(*sf.read(f), W)[1] for f in sorted(glob.glob(f'{d}/{p}/*/{i}.wav'))] for i in T}; usual = np.nanmedian(np.concatenate([v for i in T if i[0] == 's' for v in Y[i]])); pt = np.median([v for i in T if i[0] == 's' for s in J[i]['sentences'] for _, v in s['points']]); R[p] = {}
        for i in T:
            q = J[i]; F = [sf.read(f) for f in sorted(glob.glob(f'{d}/{p}/*/{i}.wav'))]; e = [v for v in (ends(*x, W) for x in F) if v]; a = [v for v in (sound.ends(*x, W) for x in F) if v]; v = [y[np.isfinite(y)] - usual for y in Y[i]]; y = [z for _, z in q['sentences'][-1]['points']]
            R[p][i] = dict(loud=float(np.mean([loud(*x) for x in F])), up=float(np.mean([z['up'] for z in e])) if e else None, end=float(np.mean([z['end'] for z in e])) if e else None, pup=float(np.mean([z[0] for z in a])) if a else None, pend=float(np.mean([z[1] for z in a])) if a else None, over=float(np.mean([np.median(z[-12:]) for z in v])), low=float(np.mean([np.convolve(z, np.ones(6) / 6, 'valid').min() for z in v])), plow=min(y) - float(pt), ptop=y[-1] - float(pt), hash=q['hash'][0], n=len(F))
        print(p, 'usual %.0f Hz' % (100 * 2 ** (usual / 12)), 'points %.1f' % pt, flush=True)
    json.dump(R, open(out, 'w'))
