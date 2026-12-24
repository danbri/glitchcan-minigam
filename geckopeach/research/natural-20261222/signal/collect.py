"""python3 collect.py <dir with <name>-s<seed>/score.json> <out.json>: the scores of all renders in the form of stats.py ({name: {id: [reference all, reference without bdl]}})"""
import sys, json, glob, os
J = {os.path.basename(os.path.dirname(p)): {k: v['v'] for k, v in json.load(open(p)).items()} for p in sorted(glob.glob(sys.argv[1] + '/*-s?/score.json'))}; json.dump(J, open(sys.argv[2], 'w')); print(len(J), [len(v) for v in J.values()][:3])
