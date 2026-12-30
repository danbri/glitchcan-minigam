"""How near are our men to each other (three speaker recognisers, cosine of the means)?   python3 apart.py <folder of our forms> <form>,<form>,<form> ..."""
import itertools, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/speakers'); from likeness import voice, like, X
d, *S = sys.argv[1:]; V = {n: voice(f'{d}/{n}') for n in {n for s in S for n in s.split(',')}}
for s in S:
    for a, b in itertools.combinations(s.split(','), 2): print('%-20s %-20s' % (a, b), ' '.join('%s %.2f' % (k, like(V[a], V[b], k)) for k in X), flush=True)
