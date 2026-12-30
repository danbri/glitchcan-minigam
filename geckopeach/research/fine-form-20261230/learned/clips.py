"""Clips for people.   python3 clips.py <folder of say.mjs> <clips folder> <name>=<label> ...      -> <text>-<label>.mp3, 48 kHz, 128 kbit/s, -23 LUFS"""
import glob, os, subprocess, sys
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
def ff(f, a, *o): return subprocess.run(['ffmpeg', '-y', '-hide_banner', '-i', f, '-af', a, *o], capture_output=True, text=True).stderr
for q in sys.argv[3:]:
    n, l = q.split('=')
    for f in sorted(glob.glob(f'{src}/{n}/*.wav')):
        I = float(ff(f, 'ebur128=peak=true', '-f', 'null', '-').split('Summary:')[1].split('I:')[1].split('LUFS')[0]); g = -23 - I; ff(f, f'volume={g}dB', '-ar', '48000', '-b:a', '128k', '-map_metadata', '-1', f'{out}/{os.path.basename(f)[:-4]}-{l}.mp3')
print(len(os.listdir(out)), 'files in', out)
