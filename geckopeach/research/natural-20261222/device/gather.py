"""python3 gather.py <scratch set folder> <out.json>: {name-s<seed>[+device]: {'ear': {id: [near6, near9, fault7, utmos]}, 'dns': {id: [sig, ovrl, p808]}}}, reference without bdl"""
import sys, json, glob, os
J = {}
for p in sorted(glob.glob(sys.argv[1] + '/*/score.json') + glob.glob(sys.argv[1] + '-dev/*/score.json')):
    d = os.path.dirname(p); J[os.path.basename(d)] = dict(ear={k: v['v'][0] for k, v in json.load(open(p)).items()}, **({'dns': json.load(open(d + '/dnsmos.json'))} if os.path.exists(d + '/dnsmos.json') else {}))
json.dump(J, open(sys.argv[2], 'w'), separators=(',', ':')); print(len(J), 'folders')
