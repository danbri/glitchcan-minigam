"""The end of each sound, from the sound (Praat), for our voices and for recordings.   python3 sound.py <folder of say.mjs> <form,form> <out.json>     -> { form: { id: [up, end] } }, mean of the noises
up: middle pitch of the last 60 ms of voice less the lowest pitch of the last 0.3 s of voice; end: the same less the middle of the sentence. Semitones. The same as in the earlier checks (best-parts-20261231/check/scripts/ask2.py)."""
import glob, json, os, sys, numpy as np
def ends(x, fs, woman):
    import parselmouth
    p = parselmouth.Sound(x.astype(float), fs).to_pitch_ac(time_step=.005, pitch_floor=110 if woman else 60, pitch_ceiling=450 if woman else 300, octave_jump_cost=.6); h = p.selected_array['frequency']; v = 12 * np.log2(h[h > 0] / 100)
    if len(v) < 20: return None
    e = np.median(v[-12:]); return [e - np.median(np.sort(v[-60:])[:6]), e - np.median(v)]
if __name__ == '__main__':
    import soundfile as sf; R = {}
    for n in sys.argv[2].split(','):
        q = {}
        for f in sorted(glob.glob(f'{sys.argv[1]}/{n}/*/*.wav')): r = ends(*sf.read(f), n[0] == 'w'); r and q.setdefault(os.path.basename(f)[:-4], []).append(r)
        R[n] = {i: np.round(np.mean(v, 0), 2).tolist() for i, v in q.items()}
    json.dump(R, open(sys.argv[3], 'w'))
