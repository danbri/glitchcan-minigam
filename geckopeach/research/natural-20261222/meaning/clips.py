"""The pairs for a listener: today and new, equal loudness (integrated, EBU R128), mp3.   python3 clips.py <folder of render.sh> <texts.json> <out folder>"""
import sys, json, subprocess, re, os
S, T, O = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]; os.makedirs(O, exist_ok=True)
def ff(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', *a], capture_output=True, text=True).stderr
def lufs(p, f=''): e = ff('-i', p, '-af', f + 'ebur128=peak=true', '-f', 'null', '-'); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
for i in T:
    L = {n: lufs(f'{S}/{n}-s0/{i}.wav') for n in ('today', 'new')}; goal = min(-18, *[l - p - 1.5 for l, p in L.values()])  # the same goal for both, with 1.5 dB of space for the peak
    for n, (l, p) in L.items(): o = f'{O}/{i}-{n}.mp3'; ff('-i', f'{S}/{n}-s0/{i}.wav', '-af', f'volume={goal - l:.2f}dB', '-c:a', 'libmp3lame', '-b:a', '96k', '-ar', '48000', '-map_metadata', '-1', o); print(o, 'loudness %.1f, peak %.1f' % lufs(o), T[i][:50])
