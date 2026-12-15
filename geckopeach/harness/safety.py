"""Safety gate for the tuning harness: geckopeach/tools/check.mjs with a candidate's knobs applied.
The first tuner run (tools/tune.py, run 1) hacked its reward: louder frication and bursts helped Whisper until the
peak was 26 dB over the vowel RMS and check.mjs failed (limit 20 dB). Here the check runs on every candidate
BEFORE it is scored: mode 'reject' (default) does not score a candidate whose crest is over crest_limit - margin
or that fails a selected check (hard constraint); mode 'penalty' adds penalty x dB over that line to its score.
Usage: geckopeach/harness/README.md. Method: the geckopeach skill, "Tuning"."""
import json, os, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor

from .config import TOOLS


def check(knobs, checks=('stability',)):
    """-> {ok, fails, crest: {voice: dB}, finite: {voice: bool}} from check.mjs --json."""
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
        json.dump(knobs, f)
    try:
        r = subprocess.run(['node', os.path.join(TOOLS, 'check.mjs'), '--knobs', f.name, '--only', ','.join(checks),
                            '--json'], capture_output=True, text=True)
    finally:
        os.unlink(f.name)
    try:
        return json.loads(r.stdout.strip().splitlines()[-1])
    except Exception:
        return {'ok': False, 'fails': [f'check.mjs crashed: {r.stderr.strip()[-300:]}'], 'crest': {}, 'finite': {}}


def verdict(res, sc):
    """-> (safe: bool, penalty: float, crest_max)."""
    crest = max([c for c in res.get('crest', {}).values() if c is not None], default=None)
    line = sc['crest_limit'] - sc['margin']
    over = max(0.0, (crest if crest is not None else 99.0) - line)
    if sc['mode'] == 'off':
        return True, 0.0, crest
    finite = all(res.get('finite', {}).values()) and crest is not None
    if sc['mode'] == 'reject':
        return bool(res['ok'] and finite and over == 0), 0.0, crest
    return bool(finite), sc['penalty'] * over + (0 if res['ok'] else sc['penalty']), crest


def check_many(knob_list, checks, workers=4):
    with ThreadPoolExecutor(workers) as ex:
        return list(ex.map(lambda k: check(k, checks), knob_list))
