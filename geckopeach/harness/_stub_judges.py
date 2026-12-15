"""Stand-in for harness/judges.py until it lands: faster-whisper only ('whisper-<model>', e.g. whisper-base.en),
int8 on CPU, greedy with the temperature fallback, CTranslate2 seeded before each decode (as tools/tune.py)."""
import os

_loaded = {}


class _Whisper:
    def __init__(self, model, threads):
        from faster_whisper import WhisperModel
        self.m = WhisperModel(model, device='cpu', compute_type='int8', cpu_threads=threads)

    def transcribe(self, audio16k):
        import ctranslate2
        ctranslate2.set_random_seed(0)
        segs, _ = self.m.transcribe(audio16k, beam_size=1, language='en', condition_on_previous_text=False,
                                    without_timestamps=True)
        return ' '.join(s.text for s in segs).strip()


def get(name, threads=None):
    if name not in _loaded:
        if not name.startswith('whisper-'):
            raise ValueError(f'judge {name!r} needs harness/judges.py (the stub has only whisper-*)')
        _loaded[name] = _Whisper(name[len('whisper-'):], threads or int(os.environ.get('OMP_NUM_THREADS', '1')))
    return _loaded[name]
