"""The amount of change in HO and the other person for HX (README.md, section 4), before the clips are made.   python3 amount.py"""
from tool import *
P = json.load(open(H + '/pick.json'))
def ours(i): x, fs = sf.read(f'{W}which/ours/{i}.wav'); return json.load(open(f'{W}which/ours/{i}.json'))['phones'], curve(x, fs)
def other(who, i): return phones(who, i), curve(sound(who, i), 16000, *((60, 300) if who == 'rms' else (100, 400)))
def make(i, T, C): return change(sound('bdl', i), 16000, phones('bdl', i), T, C, 'psola')
if __name__ == '__main__':
    def row(n, i, T, C): f = make(i, T, C)[2]; print('%-4s %-10s stretch %.2f (%.2f to %.2f)  pitch %.2f st  units %d  pauses %s  median %.1f' % (n, i, f['stretch'], *f['most'], f['pitch'], f['units'], f['pauses'], f['median']), flush=True); return f['stretch'], f['pitch']
    for name, I in (('HO sentences', [P['HO1']['id'], P['HO2']['id']]), ('HX sentences', [P['HX1']['id'], P['HX2']['id']]), ('eight others', DEV)):
        print(name)
        for n in ('ours', 'rms', 'slt', 'clb'):
            r = [row(n, i, *(ours(i) if n == 'ours' else other(n, i))) for i in I]; print('  mean of %-4s stretch %.2f  pitch %.2f st' % (n, *np.mean(r, 0)))
