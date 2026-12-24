"""The level input for the data of a network with releases: {id: values at 100 Hz} for r3net/train3.py --level.   python3 levdata2.py <data-rel2.pkl> <out.pkl>
The same input as vary/levdata.py (level of each vowel minus the usual level of its kind and the mean of the sentence, / 4; straight lines between the vowels). Needs vary/data.py (man.pkl) and vary/data/levmean.json. T20 is not in it."""
import sys, os, json, pickle, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../vary'); import levdata as LD
m = json.load(open(H + '/../vary/data/levmean.json')); D = pickle.load(open(sys.argv[1], 'rb')); o = {}
for i, d in D.items():
    if i in LD.M: k, x = LD.levels(i, m); o[i] = LD.curve(np.arange(len(d['flt'])) * .01, LD.M[i]['t'][k], x).astype(np.float32)
pickle.dump(o, open(sys.argv[2], 'wb')); print(len(o), 'of', len(D), 'sentences; SD of the input', np.mean([v.std() for v in o.values()]).round(3))
