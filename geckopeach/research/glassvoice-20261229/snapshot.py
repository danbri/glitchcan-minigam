"""The side by side page ../../snapshots/glassvoice-1/: MP3 clips at -20 LUFS (gain, and one limiter for all at -2 dB, so that a voice with high peaks is not quieter), mono, 128 kbit/s, no tags, and index.html.
python3 snapshot.py kokoro=<folder with k1.wav to k6.wav> pure=<...> fast=<...> today=<...> sound=<...> both=<...>"""
import html, os, re, subprocess, sys
D = dict(a.split('=', 1) for a in sys.argv[1:]); O = os.path.dirname(os.path.abspath(__file__)) + '/../../snapshots/glassvoice-1/'; os.makedirs(O + 'clips', exist_ok=True)
T = ['I left my keys on the kitchen table again.', 'Could you turn the music down a little, please?', 'The train was late, so we walked home in the rain.', 'What did you have for lunch today?', 'She makes the best tomato soup I have ever tasted.', 'If it stays warm this weekend, we can eat outside.']
V = {'kokoro': 'Kokoro, a neural voice', 'pure': 'Glassvoice Pure 3D', 'fast': 'Glassvoice Fast', 'today': 'Our voice today', 'sound': 'Our voice, new sound', 'both': 'Our voice, new sound and new rhythm'}
def level(f):
    e = subprocess.run(['ffmpeg', '-nostats', '-nostdin', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', e)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', e)[1])
S = []
for i, t in enumerate(T, 1):
    li = []
    for v, name in V.items():
        f, c = f'{D[v]}/k{i}.wav', f'clips/k{i}-{v}.mp3'; g = -20 - level(f)[0]
        for _ in range(5):
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-nostdin', '-i', f, '-ar', '48000', '-af', f'volume={g:.2f}dB,alimiter=limit=0.79:attack=3:release=80:level=false,adelay=100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', '-id3v2_version', '0', O + c], check=True); l, p = level(O + c)
            if abs(l + 20) < .15: break
            g += -20 - l
        print(c, l, p, 'gain', round(g, 1))
        li.append(f'<li><span>{name}</span><audio controls preload="none" aria-label="Sentence {i}: {name}" src="{c}"></audio></li>')
    S.append(f'<section aria-labelledby="k{i}"><h2 id="k{i}">{i}. {html.escape(t, quote=False)}</h2>\n<ul>' + '\n'.join(li) + '</ul></section>')
open(O + 'index.html', 'w').write('''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<meta name="description" content="Six short sentences by Kokoro, Glassvoice and our voice before and after the training.">
<title>Test snapshot: Kokoro, Glassvoice, and our voice before and after the training</title><link rel="icon" href="data:,">
<style>:root{color-scheme:light dark}html{background:light-dark(#fff,#16161a);color:light-dark(#111,#eee)}a{color:light-dark(#00c,#9ab8ff)}body{font:1rem/1.5 system-ui,sans-serif;max-width:40rem;margin:0 auto;padding:1rem}h1{font-size:1.4rem;line-height:1.25}h2{font-size:1.05rem;margin:1.6rem 0 .4rem}ul{list-style:none;padding:0;margin:0}li{margin:.6rem 0}.text li{margin:.8rem 0}span{display:block}audio{width:100%;height:3rem}p>a:only-child{display:inline-block;padding:.5rem 0}.first{border:2px solid;border-radius:.5rem;padding:.3rem .8rem}</style></head>
<body><main><p><a href="../../">Back to the voice</a></p>
<h1>Kokoro, Glassvoice, and our voice before and after the training</h1>
<p>A test snapshot of 29 December 2026. No person has listened to these clips. An independent check made them again and found the same sound.</p>
<div class="first"><p><strong>This page tells you what you hear. Do the blind test first:</strong><br><a href="../../glass.html">Robot or person? About one minute</a></p></div>
<p>Glassvoice and our voice calculate the sound of a throat. Kokoro is a normal neural voice; it is here as the goal. All clips have about the same loudness. Each voice has its own speed and pitch: Glassvoice speaks higher than our voice.</p>
<p>"Our voice today" is man 3 of the homepage. The training ran from 24 to 28 December. "New sound" keeps the rhythm of today.</p>
''' + '\n'.join(S) + '''
<h2>Credits and licences</h2>
<ul class="text"><li><a href="https://huggingface.co/hexgrad/Kokoro-82M">Kokoro-82M</a> by hexgrad, voice am_michael, Apache 2.0.</li>
<li><a href="https://github.com/nicholaslocascio/glassvoice">Glassvoice</a> by Nicholas LoCascio, on Chimera by Jameson Hodge, MIT licence, version 1b4024c, speaker Thomas. The clips come from its own unchanged program, without its neural sharpener.</li>
<li><strong>Glassvoice learned partly from recordings that are licensed only for non-commercial use</strong> (<a href="https://huggingface.co/datasets/ylacombe/expresso">Meta Expresso</a>, CC BY-NC 4.0). These clips are here only for a comparison. Its programs and networks are not on our site.</li>
<li>Our voice: Geckospeach, man 3. The sound learned from CMU ARCTIC (copyright 2003 Carnegie Mellon University). The new rhythm learned from Kokoro.</li></ul>
<p><a href="https://github.com/danbri/glitchcan-minigam/blob/master/geckopeach/research/glassvoice-20261229/README.md">Measurements of Glassvoice</a></p>
</main></body></html>
''')
