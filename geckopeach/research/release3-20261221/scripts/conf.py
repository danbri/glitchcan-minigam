"""Render one candidate for the confirm step, then UTMOS22 and the four judges (prosody2 mos2.py, judge2.py; the files that
prosody3 cmp5.py reads).  python3 conf.py <fresh|arctic|s150> <name> <voices> <seed> <judges|none> [<spec.json>]
Knobs of spec[name] are written into each voice's plan object ('VOICES.<voice>.plan'), as an adoption would do; spec
absent = master. Out: $S/<set>/<name>-s<seed>/."""
import json, os, subprocess, sys
import sets
st, name, voices, seed, js = sys.argv[1:6]; spec = json.load(open(sys.argv[6]))[name] if len(sys.argv) > 6 else {}
S = os.environ.get('S', '/tmp/claude-0/s/771556418488/scratchpad/release3/conf'); R = os.path.dirname(sets.GP); vs = voices.split(',')
o = os.path.join(S, st, '%s-s%s' % (name, seed)); os.makedirs(o, exist_ok=True)
code = '''import { VOICES } from './geckopeach/src/voices.js'
const [vs, sp] = JSON.parse(process.argv[1]); const o = {}
for (const v of vs) { const p = JSON.parse(JSON.stringify(VOICES[v].plan || {})); for (const [k, x] of Object.entries(sp[v] || sp)) { if (typeof x === 'object') continue; const [t, n] = k.split('.'); (p[t] = p[t] || {})[n] = x } o['VOICES.' + v + '.plan'] = p }
console.log(JSON.stringify(o))'''
kn = json.loads(subprocess.run(['node', '--input-type=module', '-e', code, json.dumps([vs, spec])], cwd=R, text=True, capture_output=True, check=True).stdout) if spec else {}
json.dump(kn, open(o + '/knobs.json', 'w'), indent=1)
T = sets.SETS[st]
items = [{'text': s, 'voice': v, 'seed': int(seed), 'out': f'{o}/{v}-{i:02d}.wav'} for v in vs for i, s in enumerate(T) if not os.path.exists(f'{o}/{v}-{i:02d}.flac')]
P2 = os.path.join(sets.GP, 'research/prosody2-20261216/scripts/')
if items: print(subprocess.run(['node', os.path.join(sets.GP, 'tools/render-batch.mjs')], input=json.dumps({'knobs': kn, 'items': items}) + '\n', text=True, capture_output=True).stdout.strip()[:200])
json.dump({'sentences': T, 'voices': vs, 'seed': int(seed)}, open(o + '/manifest.json', 'w'))
subprocess.run(['python3', '-I', P2 + 'tof.py', o], check=True)
if not os.path.exists(o + '/dnsmos.json'): open(o + '/dnsmos.json', 'w').write('{}')
if not os.path.exists(o + '/mos.json'): subprocess.run(['python3', '-I', P2 + 'mos2.py', R, o], check=True)
for j in js.split(','):
    if j != 'none': subprocess.run(['python3', '-I', P2 + 'judge2.py', R, o, j], check=True); print(j, o, flush=True)
