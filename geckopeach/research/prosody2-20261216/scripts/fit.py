# Analysis by synthesis on CMU ARCTIC texts: render N sentences with knobs, measure (meas.py), print the prosody rows
# next to the speaker's.   python3 -I fit.py <name> '<knobs json>' [N=60]   (man on bdl texts, woman on slt texts)
import sys, os, json, subprocess
R = os.environ.get('REPO', '/home/user/glitchcan-minigam/.claude/worktrees/agent-ae42fdd1517310682')
P = os.path.join(R, 'geckopeach/research/prosody2-20261216')
S = '/tmp/claude-0/s/771556418488/scratchpad/pros2'
sys.path.insert(0, P)
import meas
name, kn = sys.argv[1], sys.argv[2]
N = sys.argv[3] if len(sys.argv) > 3 else '60'
ROWS = ['rate syl/s (no pauses)', 'f0 slope st/s (phrase)', 'f0 range st (p5-p95, phrase)', 'f0 sd st (phrase)', 'f0 first-last st (phrase)',
        'f0 phrase first re median st', 'f0 phrase last re median st', 'f0 accent step st (peak k+1 - k)', 'accent peak re phrase median st',
        'unaccented V mean re phrase median st', 'accent peak time / V dur (nonfinal)', 'micro onset-mid st after vless obs',
        'micro onset-mid st after voiced obs', 'micro offset-mid st before voiced obs', 'micro offset-mid st before sonorant',
        'level slope dB/s (phrase)', 'final V level re utt median dB', 'first V level re utt median dB',
        'C phrase-final (after last V) ms', 'C son final ms', 'C fric final ms', 'V dur str final ms', 'V dur uns final ms']
out = {}
procs = []
VV = [x for x in [('man', 'bdl'), ('woman', 'slt')] if x[0] in os.environ.get('VOICES', 'man,woman').split(',')]
for voice, ref in VV:
    d = os.path.join(S, 'fit', f'{name}-{voice}')
    os.makedirs(d, exist_ok=True)
    kf = os.path.join(d, 'knobs.json'); open(kf, 'w').write(kn)
    if not os.path.exists(os.path.join(d, 'pros.json')):
        cmd = f'VOICE={voice} nice node {R}/geckopeach/tools/errors/vowel-render.mjs {R} {S}/{ref} {d} {N} {kf} > {d}/log 2>&1 && python3 -I {P}/scripts/tof.py {d} && nice python3 -I {P}/meas.py measure {d} {voice} >> {d}/log'
        procs.append(subprocess.Popen(cmd, shell=True))
for p in procs: p.wait()
for voice, ref in VV:
    d = os.path.join(S, 'fit', f'{name}-{voice}')
    a = meas.summary(json.load(open(os.path.join(S, ref, 'pros.json'))))
    b = meas.summary(json.load(open(os.path.join(d, 'pros.json'))))
    out[voice] = (a, b)
print(f'{name}: {kn}')
print(f"{'':42s} " + ' '.join(f'{r:>7s} {v:>7s}' for v, r in VV))
for k in ROWS:
    print(f'{k[:42]:42s} ' + ' '.join(f'{x[k][0]:7.2f}' for v, _ in VV for x in out[v]))
