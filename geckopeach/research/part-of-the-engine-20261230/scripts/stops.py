"""Adds to in.json of inputs.py when each stop opens in the teacher's sound (person.pkl).   python3 stops.py <folder of inputs.py>"""
import json, pickle, sys; f = sys.argv[1]; J = json.load(open(f + '/in.json')); D = pickle.load(open(f + '/person.pkl', 'rb'))['D']
for i, d in J.items(): d['stops'] = [{'from': round(float(q[0]), 5), 'open': round(float(q[1]), 5), 'voiced': int(q[2]), 'depth': round(float(q[3]), 2)} for q in D[i]['rel']]; d['vo'] = [int(v) for v in D[i]['vo']]
json.dump(J, open(f + '/in.json', 'w')); print(len(J), sum(len(d['stops']) for d in J.values()), 'stops')
