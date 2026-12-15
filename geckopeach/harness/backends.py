"""Where the harness gets its judges, augmentations and WER. The real modules are harness/judges.py,
harness/augment.py and harness/text.py; until one of them exists, the stand-in in harness/_stub_*.py is used
(say so in any report: `backends.describe()`).
Interface: judges.get(name) -> object with .transcribe(audio16k: float32) -> str;
augment.apply(chain, audio16k, rng) -> audio16k; text.wer(ref, hyp) -> float."""
import importlib

_cache = {}


def _load(name):
    if name not in _cache:
        try:
            _cache[name] = (importlib.import_module(f'geckopeach.harness.{name}'), False)
        except ModuleNotFoundError as e:
            if e.name != f'geckopeach.harness.{name}':
                raise
            _cache[name] = (importlib.import_module(f'geckopeach.harness._stub_{name}'), True)
    return _cache[name][0]


def judges():
    return _load('judges')


def augment():
    return _load('augment')


def text():
    return _load('text')


def describe():
    for n in ('judges', 'augment', 'text'):
        _load(n)
    return {n: ('stub' if stub else 'real') for n, (_, stub) in _cache.items()}
