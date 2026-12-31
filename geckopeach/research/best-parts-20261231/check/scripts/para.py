"""Paragraphs.   python3 para.py cut <folder lg> <folder of the windows>       windows of 8 s at the same places in each form, for the judges
python3 para.py look <folder lg> <texts-long.json> <forms>     length, level (dB) and middle pitch (semitones over 100 Hz) of each quarter, highest sample, clicks over 7 kHz each second (48 kHz), wrong words of Whisper small.en for the whole clear paragraph"""
import glob, json, os, sys, numpy as np, soundfile as sf; H = os.path.dirname(os.path.abspath(__file__)) + '/../../../'
if sys.argv[1] == 'cut':
    d, out = sys.argv[2:]
    for f in glob.glob(d + '/*/*/*.wav'):
        n, s, i = f.split('/')[-3:]
        if n.endswith('48'): continue
        x = sf.read(f)[0]; os.makedirs(f'{out}/{n}/{s}', exist_ok=True)
        for k in range(len(x) // 128000): sf.write(f'{out}/{n}/{s}/{i[:-4]}-{k}.wav', x[k * 128000:(k + 1) * 128000], 16000, subtype='PCM_16')
    sys.exit()
import parselmouth; from scipy.signal import firwin, fftconvolve; sys.path[:0] = [H + 'clear-words-20261231/scripts', H + 'natural-20261222/ear/scripts']; from words import clean, align; from norm import active, BAND; from faster_whisper import WhisperModel
s = open(H + 'learned-correction-20261230/scripts/faults.py').read(); exec(s[s.index('LOW ='):s.index("if sys.argv[1] == 'true'")]); d, T, F = sys.argv[2], json.load(open(sys.argv[3])), sys.argv[4].split(','); w = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2)
for n in F:
    for i, t in T.items():
        x = sf.read(f'{d}/{n}/9/{i}.wav')[0]; y = sf.read(f'{d}/{n}48/9/{i}.wav')[0]; p = parselmouth.Sound(x, 16000).to_pitch_ac(time_step=.01, pitch_floor=60 if n[0] != 'w' else 110, pitch_ceiling=300 if n[0] != 'w' else 420).selected_array['frequency']; q = np.array_split(x, 4); z = np.array_split(p, 4); h = clean(' '.join(a.text for a in w.transcribe(x.astype(np.float32), beam_size=5, language='en')[0])); g = clean(t)
        print(n, i, '%.1f s' % (len(x) / 16000), 'level', *('%.1f' % (20 * np.log10(active(fftconvolve(v, BAND, 'same'))[1])) for v in q), '| pitch', *('%.1f' % (12 * np.log2(np.median(v[v > 0]) / 100)) for v in z), '| peak %.2f' % np.abs(y).max(), 'clicks %.2f' % jumps(y, 48000, 7000), 'end %.4f' % np.abs(y[-480:]).max(), '| wrong words', int(align(g, h)[0]), 'of', len(g), flush=True)
