"""Six pairs of clips for a blind comparison: the same person and text, melody until now and repaired.   python3 clips.py <folder of say.mjs, 48 kHz> <noise> <out> <form of the man> <form of the woman>
-> <out>/pair1-a.mp3 ... (mono, 128 kbit/s, -23 LUFS); the order by lot; the key goes to ../data/clips-key.json: do not show it before the answers"""
import json, os, re, secrets, subprocess, sys
src, noise, out, man, woman = sys.argv[1:]; H = os.path.dirname(os.path.abspath(__file__)); T = json.load(open(H + '/../data/texts-clips.json')); os.makedirs(out, exist_ok=True); K = {}
for k, (i, t) in enumerate(T.items()):
    who = 'man' if k % 2 == 0 else 'woman'; F = dict(man=('both', man), woman=('wclear', woman))[who]; turn = secrets.randbelow(2)
    for n, f in zip('ab', F[::-1] if turn else F):
        w = f'{src}/{f}48/{noise}/{i}.wav'; L = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', w, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'volume={-23 - L:.2f}dB', '-map_metadata', '-1', '-ac', '1', '-b:a', '128k', f'{out}/pair{k + 1}-{n}.mp3'], check=True); K.setdefault(f'pair{k + 1}', dict(person=who, text=t))[n] = 'until now' if f in ('both', 'wclear') else 'repaired'
json.dump(K, open(H + '/../data/clips-key.json', 'w'), indent=1); print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'kB')
