import sys, os, json, soundfile as sf
sys.path.insert(0, '/home/user/wt-weaka/geckopeach')
from harness import judges, augment
S = '/tmp/claude-0/s/771556418488/scratchpad/wk/runs'; A = '/home/user/wt-weaka/geckopeach/research/avoiced-20261221/runs'
j = judges.get('parakeet-tdt', threads=2)
for st, v, new, old in [('aa', 'woman', 'AXW', 'AM'), ('aa', 'boy', 'AX', 'AM'), ('fresh', 'woman', 'XW', 'MB'), ('fresh', 'boy', 'X', 'MB'), ('arctic', 'woman', 'XW', 'MB')]:
    Hn = json.load(open(f'{A}/{st}/{new}/hyp-parakeet-tdt.json'))[v]['clean']; Ho = json.load(open(f'{A}/{st}/{old}/hyp-parakeet-tdt.json'))[v]['clean']
    idx = [i for i in range(len(Hn)) if Hn[i] != Ho[i]][:3]
    ok = sum(j.transcribe(augment.apply('clean', sf.read(f'{S}/{st}/MR/{v}-{i:02d}.flac', dtype='float32')[0], rng=i)) == Hn[i] for i in idx)
    print(st, v, new, f'{ok}/{len(idx)} changed clips give the adopted run transcript')
