"""Stand-in for harness/text.py until it lands: WER with the normalising of tools/whisper-score.py."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
_ws = __import__('importlib').import_module('whisper-score')


def wer(ref, hyp):
    return _ws.wer(ref, hyp)
