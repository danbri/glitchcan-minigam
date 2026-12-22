"""[Copy from branch wip/geckopeach-loss, 25b45651.] Sentence sets of the CTC loss work. All from the old 150 (Harvard 4, 7-20), a SCREEN set since 2026-12-21.
VAL: 60 sentences for the validation; MAP: the first 40 of them (knob map); LINE: 50 others (line search, not in MAP or VAL).
TEST: 100 sentences of Harvard lists 36-45 (never used before), used once for the joint step."""
import json, os
import numpy as np
GP = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
S150 = [s['text'] for s in json.load(open(os.path.join(GP, 'research/largeset-20261216/sentences.json')))]
_o = [int(i) for i in np.random.default_rng(1).permutation(150)]
VAL, MAP, LINE = _o[:60], _o[:40], _o[60:110]
