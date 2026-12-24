"""Listening file: each text of clips/texts.json by voice A, then by voice B, the same loudness (ITU-R BS.1770 by ffmpeg).   python3 clip.py <folder A> <folder B> <out.mp3>"""
import sys, json, os, re, subprocess, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); T = json.load(open(H + '/clips/texts.json')); A, B, out = sys.argv[1:]; y = []
def lufs(p): return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
for i in T:
    for d, gap in ((A, .45), (B, .9)):
        x, fs = sf.read(f'{d}/{i}.wav'); l = lufs(f'{d}/{i}.wav'); x = x * 10 ** ((-20 - l) / 20); e = np.where(np.abs(x) > .01)[0]; x = x[max(0, e[0] - fs // 20):e[-1] + fs // 8]; print(i, os.path.basename(d), '%.1f LUFS before, peak now %.2f, %.1f s' % (l, np.abs(x).max(), len(x) / fs)); y += [x, np.zeros(int(gap * fs))]
y = np.concatenate(y); assert np.abs(y).max() < 1; sf.write('/tmp/join2-clip.wav', y, fs); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/join2-clip.wav', '-b:a', '96k', out], check=True); os.remove('/tmp/join2-clip.wav'); print('%.1f s' % (len(y) / fs), os.path.getsize(out), 'bytes')
