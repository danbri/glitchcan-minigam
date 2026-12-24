"""How far is a switch from the voice of today, for an ear at a phone loudspeaker? Mean distance in dB of 40 mel bands, 400 Hz to 8 kHz, over the vowels and consonants
that speak, at the same place of the same phone (info.json).   python3 far.py <today> <other> [...]      Row `noise`: today with other random noise is the zero of this measure (give a folder with seed=... only if its times agree)."""
import json, sys
import numpy as np, soundfile as sf
def mel(fs, n=1024, m=40, lo=400, hi=8000):
    M = lambda f: 2595 * np.log10(1 + f / 700); e = 700 * (10 ** (np.linspace(M(lo), M(hi), m + 2) / 2595) - 1); f = np.fft.rfftfreq(n, 1 / fs); return np.array([np.clip(np.minimum((f - e[i]) / (e[i + 1] - e[i]), (e[i + 2] - f) / (e[i + 2] - e[i + 1])), 0, None) for i in range(m)])
def frames(d, k, I):
    x, fs = sf.read(f'{d}/{k}.wav'); x = np.pad(x, 1024); F = mel(fs); w = np.hanning(1024); o = []
    for _, a, b in I[k]['phones']:
        for u in (.2, .35, .5, .65, .8): i = int((a + u * (b - a)) * fs) + 512; o.append(10 * np.log10(F @ np.abs(np.fft.rfft(w * x[i:i + 1024])) ** 2 + 1e-7))
    return np.array(o)
D = sys.argv[1:]; J = [json.load(open(d + '/info.json')) for d in D]; R = [np.concatenate([frames(d, k, I) for k in I]) for d, I in zip(D, J)]
for d, r in zip(D, R):
    q = r - R[0]; lev = q.mean(1, keepdims=True); print(f'{d.rstrip("/").split("/")[-1]:14s} all {np.sqrt((q ** 2).mean(1)).mean():.1f} dB; level only {np.abs(lev - lev.mean()).mean():.1f}; colour only {np.sqrt(((q - lev) ** 2).mean(1)).mean():.1f}')
