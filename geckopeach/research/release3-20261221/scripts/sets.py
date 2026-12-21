"""Sentence sets of the release work (docs/geckopeach-release3-20261221.md).
SCREEN sources: the old 150 (Harvard 4, 7-20) and the 123 ARCTIC "aa" prompts. SEARCH: 40 + 20 of them, for the knob search;
CHECK: 60 + 30 others, for candidates of the search with 3 noise seeds. CONFIRM: FRESH = Harvard 21-35 (150), ARCTIC = 100 prompts."""
import json, os
import numpy as np
GP = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
def _l(f): return [s['text'] if isinstance(s, dict) else s for s in json.load(open(os.path.join(GP, 'research', f)))]
S150, AA = _l('largeset-20261216/sentences.json'), _l('avoiced-20261221/arctic-a.json')
FRESH, ARCTIC = _l('freshset-20261221/sentences.json'), _l('freshset-20261221/arctic.json')
_o = np.random.default_rng(3).permutation(150); _a = np.random.default_rng(3).permutation(len(AA))
def _mix(a, b): # interleave 2:1, so that a prefix keeps the mixture
    o = []
    for k in range(len(b)): o += a[2 * k:2 * k + 2] + [b[k]]
    return o
SEARCH = _mix([S150[i] for i in _o[:40]], [AA[i] for i in _a[:20]])
CHECK = _mix([S150[i] for i in _o[40:100]], [AA[i] for i in _a[20:50]])
SETS = {'search': SEARCH, 'check': CHECK, 'fresh': FRESH, 'arctic': ARCTIC, 's150': S150, 'aa': AA}
