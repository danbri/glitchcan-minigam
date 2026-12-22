"""Shared parts of the voices work (docs/geckopeach-voices-20261222.md): sentence sets, the values of a voice, the transfer of the
man's joint step. Uses the render worker and the cached runner of research/loss-20261221/scripts (env LOSS_WORK = work folder)."""
import json, os, sys
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.dirname(H); RS = os.path.dirname(D)
LS = os.path.join(RS, 'loss-20261221/scripts')
os.environ.setdefault('LOSS_WORK', '/tmp/claude-0/s/771556418488/scratchpad/voices/w'); WORK = os.environ['LOSS_WORK']
import importlib.util
def _mod(name, path):
    s = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
r3 = _mod('r3sets', os.path.join(RS, 'release3-20261221/scripts/sets.py'))
sys.path.append(LS)
import lossrun, knobtable  # noqa: E402
from stats import paired  # noqa: E402,F401
from ctcloss import ctc_text  # noqa: E402,F401
from harness import text  # noqa: E402,F401

# Screen sets, all from the old 150 and the ARCTIC "aa" prompts: DESIGN 120, CHECK 105 (transfer test), LINE 84: the 48 aa prompts
# in no other set, and 36 Harvard sentences of CHECK (CHECK selected only the start point).
_aa = [r3.AA[i] for i in r3._a[75:]]; _hv = [r3.S150[i] for i in r3._o[80:116]]
SETS = {'check': r3.CHECK, 'design': [s for p in zip(r3.SEARCH, r3.SEARCH2) for s in p], 'line': [s for k in range(12) for s in _aa[4 * k:4 * k + 4] + _hv[3 * k:3 * k + 3]]}
CP = os.path.join(D, 'sentences.json')
if os.path.exists(CP): SETS['confirm'] = [x['text'] for x in json.load(open(CP))]
CLEAN = 0.6  # weight of clean speech in the loss of the fit; telephone 0.4

G = {k[3:]: v for k, v in json.load(open(os.path.join(D, 'repairs.json'))).items()}  # GV-<voice>
STEPS = json.load(open(os.path.join(RS, 'loss-20261221/steps.json')))  # man before the step: [value, minus, plus, lo, hi]
_sp = json.load(open(os.path.join(RS, 'combo-20261222/spec.json'))); COMBO, GC = _sp['comboP'], _sp['GC']
TABLE = json.load(open(os.path.join(RS, 'loss-20261221/knobtable.json')))
ONLY_G = ('CONS_KNOBS.nasDur', 'CONS_KNOBS.nvLead', 'CONS_KNOBS.stopDur', 'GESTURE_KNOBS.corBody', 'GESTURE_KNOBS.relLead')
SHAPE_KNOBS = ('reduceUnstressed', 'reduceFunc')

def part(k):
    """a consonants, gestures, places; b timing, vowel rules; c source, pitch, effort; d vowel shapes; None: left out."""
    t, f = k.split('.')[:2]
    if t == 'ACOUSTIC' or k == 'VOICE.tractCm': return None
    if t == 'SHAPE': return 'd'
    if t in ('CONS_KNOBS', 'GESTURE_KNOBS', 'OMEGA', 'PLACE', 'LATERAL_KNOBS') or k in ('VOICE.fricScale', 'VOICE.lipNoise', 'VOICE.fricLevel', 'VOICE.wall'): return 'a'
    if t in ('VOWEL_KNOBS', 'VOWEL_MS', 'DUR', 'RATE_KNOBS') or f in ('vowelSpeed', 'visc', 'viscAt', 'reduceUnstressed', 'reduceFunc') or f.startswith('dur'): return 'b'
    return 'c'

_L = {}
def value(voice, k, kn):
    """The value in force in the voice with the setting kn; a sentinel (-1, 0 = use another knob) gives the value it stands for."""
    if k in kn: return kn[k]
    if k.startswith('SHAPE'): return 0.0
    if voice not in _L:
        import subprocess
        p = subprocess.run(['node', os.path.join(LS, 'worker.mjs')], input=json.dumps({'cmd': 'list', 'voice': voice}) + '\n', capture_output=True, text=True); _L[voice] = json.loads(p.stdout)['knobs']
    if k not in _L[voice]: return None
    d = _L[voice][k]
    return knobtable.EFFECTIVE[k][0] if k in knobtable.EFFECTIVE and not d.get('plan') else d['value']

def transfer(voice, parts, kn=None):
    """kn (default: the voice's repair) plus the man's change (comboP against the repaired man) of the knobs in `parts`: the same
    factor where both values are positive, the same difference where not; a knob that is off (0) in the voice only stays off."""
    kn = dict(G[voice] if kn is None else kn); o = dict(kn)
    for k, m1 in COMBO.items():
        if k in ONLY_G or part(k) is None or part(k) not in parts: continue
        m0 = GC.get(k, STEPS[k][0]); lo, hi = STEPS[k][3:]; v = value(voice, k, kn)
        if v is None or (v == 0 and m0 != 0): continue
        if v == m0: x = m1
        elif v > 0 and m0 > 0: x = v * m1 / m0
        else: x = v + m1 - m0
        if not k.startswith('VOICE.'): x = min(max(x, lo, ), hi) if lo <= v <= hi else x
        if abs(x - v) > 1e-12: o[k] = round(float(x), 6)
    return o
