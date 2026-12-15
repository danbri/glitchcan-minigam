"""Experiment files (YAML or JSON) for the tuning harness: load, fill defaults, check, resolve the knob set.
Every key and its default is in DEFAULTS below; an example is harness/examples/demo.yaml.
Usage: geckopeach/harness/README.md."""
import copy, json, os, subprocess

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TOOLS = os.path.join(REPO, 'geckopeach', 'tools')

DEFAULTS = {
    'name': None,                      # run name; default: the file name without extension
    'voices': ['man'],                 # scores are averaged over voices; knobs are shared
    'knobs': {
        'include': None,               # names or prefixes (CONS_KNOBS, VOICE_KNOBS.vowelDur, fricGain); None = all
        'exclude': [],
        'ranges': {},                  # per-knob [lo, hi] overrides (inside the engine's own range is wise)
        'init': None,                  # knobs.json to start from (path from the repo root); default the engine's
    },
    'sentences': {'train': 'train', 'heldout': 'heldout', 'final': 'heldout2', 'batch': 6},
    'judges': {'whisper-base.en': 1.0},           # name -> weight
    'augments': {'clean': 1.0, 'phone': 1.0},     # chain -> weight
    'score': {'wer_cap': 1.0},         # per-item WER is capped (Whisper repetition loops give 2+)
    'search': {
        'method': 'es',                # es | cma | random | coord
        'generations': 20,
        'group': 8,                    # candidates per generation (es: antithetic pairs; cma: popsize)
        'sigma': 0.12,                 # in the unit cube (each knob range mapped to 0..1)
        'lr': 0.25,                    # es: step of the mean
        'sigma_decay': 0.98,
        'sigma_min': 0.03,
        'step': 0.15,                  # coord: first step; halves when a full sweep finds nothing
    },
    'heldout': {'every': 5, 'min_gain': 0.0},     # gate: adopt the mean only if heldout WER drops by > min_gain
    'safety': {
        'mode': 'reject',              # reject (hard constraint: not scored) | penalty | off
        'checks': ['stability'],       # check.mjs --only list; 'words' adds the vowel-formant check
        'crest_limit': 20.0,           # check.mjs fails at 20 dB
        'margin': 1.0,                 # reject at crest_limit - margin, before check.mjs itself fails
        'penalty': 0.05,               # penalty mode: score += penalty * dB over (crest_limit - margin)
    },
    'naturalness': {                   # MOS predictors (harness/mos.py) as a guard or a second objective; README
        'mode': 'off',                 # off | guard | objective
        'judges': {},                  # predictor -> weight, e.g. {utmos22: 1.0, dnsmos-sig: 0.5}
        'augment': 'clean',            # chain the MOS is scored on (one; the predictors rate clean renders)
        'max_drop': 0.1,               # guard: a candidate whose MOS is lower than the mean's (mu's) by more is
                                       # ranked worst; the heldout gate adopts only if MOS drops by no more than this
        'min_mos': None,               # guard: optional absolute floor
        'weight': 0.5,                 # objective: score = WER score + weight * (5 - MOS) / 4
    },
    'workers': {'render': 2, 'judge': 2, 'threads': 2},
    'cache_dir': '~/.cache/geckopeach/render',
    'seed': 1,
}


def _merge(base, over):
    out = copy.deepcopy(base)
    for k, v in (over or {}).items():
        if isinstance(v, dict) and isinstance(out.get(k), dict) and k not in ('judges', 'augments'):
            out[k] = _merge(out[k], v)
        else:
            out[k] = v
    return out


def load(path):
    with open(path) as f:
        if path.endswith(('.yaml', '.yml')):
            import yaml
            raw = yaml.safe_load(f)
        else:
            raw = json.load(f)
    cfg = _merge(DEFAULTS, raw)
    if not cfg['name']:
        cfg['name'] = os.path.splitext(os.path.basename(path))[0]
    unknown = set(raw) - set(DEFAULTS)
    if unknown:
        raise ValueError(f'unknown keys in {path}: {sorted(unknown)}')
    if cfg['search']['method'] not in ('es', 'cma', 'random', 'coord'):
        raise ValueError('search.method: es | cma | random | coord')
    if cfg['safety']['mode'] not in ('reject', 'penalty', 'off'):
        raise ValueError('safety.mode: reject | penalty | off')
    for k in ('judges', 'augments'):
        if isinstance(cfg[k], list):
            cfg[k] = {n: 1.0 for n in cfg[k]}
    nat = cfg['naturalness']
    if isinstance(nat['judges'], list):
        nat['judges'] = {n: 1.0 for n in nat['judges']}
    if nat['mode'] not in ('off', 'guard', 'objective'):
        raise ValueError('naturalness.mode: off | guard | objective')
    if nat['mode'] != 'off':
        from . import mos
        if not nat['judges']:
            raise ValueError('naturalness.judges: name at least one MOS predictor (harness/mos.py)')
        for n in nat['judges']:
            mos.resolve(n)
    return cfg


def knob_spec():
    """(defaults, ranges) from the engine: render-batch.mjs --list. Range names are mapped to the
    'TABLE_KNOBS.key' spelling of the defaults (the source spells ranges CONS_KNOB.key)."""
    out = subprocess.run(['node', os.path.join(TOOLS, 'render-batch.mjs'), '--list'], capture_output=True,
                         text=True, check=True)
    spec = json.loads(out.stdout)
    ranges = {}
    for n, r in spec['ranges'].items():
        t, k = n.split('.')
        ranges[(t if t.endswith('S') else t + 'S') + '.' + k] = [float(r[0]), float(r[1])]
    return spec['defaults'], ranges


def resolve_knobs(cfg):
    """-> names (sorted list), defaults (all knobs), ranges (for names), start (dict name -> value)."""
    defaults, ranges = knob_spec()
    kc = cfg['knobs']

    def match(n, pats):
        return any(n == p or n.startswith(p + '.') or n.split('.')[-1] == p for p in pats)
    names = [n for n in ranges if n in defaults and (kc['include'] is None or match(n, kc['include']))
             and not match(n, kc['exclude'])]
    for n, r in kc['ranges'].items():
        if n not in ranges:
            raise ValueError(f'knobs.ranges: unknown knob {n}')
        ranges[n] = [float(r[0]), float(r[1])]
    if not names:
        raise ValueError('no knobs selected (see: node geckopeach/tools/render-batch.mjs --list)')
    start = {}
    if kc['init']:
        p = kc['init'] if os.path.isabs(kc['init']) else os.path.join(REPO, kc['init'])
        start = json.load(open(p))
    names.sort()
    return names, defaults, {n: ranges[n] for n in names}, start
