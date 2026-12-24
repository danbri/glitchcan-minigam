"""Where is the gain, in the network or in the constants of the voice (equaliser, noise spectra, pulse shapes)? V at the recorded times: net of one, constants of the other.  python3 swapg.py <signal dir>"""
import sys, os, json, pickle
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../r3net'); W0 = sys.argv[1] + '/'
q = {n: pickle.load(open(f'{W0}run/{n}/ema.pkl', 'rb')) for n in ('a1', 'h1')}
for a, b in (('a1', 'h1'), ('h1', 'a1')): pickle.dump({**q[a], 'SH': {'net': q[a]['SH']['net'], 'g': q[b]['SH']['g']}}, open(f'{W0}net-{a}-const-{b}.pkl', 'wb'))
