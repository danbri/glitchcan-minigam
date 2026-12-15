"""Reference clips for checking the judges (not for training anything).
  librispeech(n=10, start=0) -> [(id, text, audio16k)]: real read speech, hf-internal-testing/librispeech_asr_dummy
      (73 LibriSpeech dev-clean utterances, CC BY 4.0; one 9 MB parquet file from huggingface.co).
      Utterances 0-9 are the real-speech test sample; 10-72 are the babble bank (as in the 2026-12-15 runs).
  harvard(lists=(1, 2)) -> [(id, text)]: IEEE 1969 Harvard sentences (text from tools/render-sentences.py).
  espeak(text) -> audio16k: eSpeak NG (en-us) rendering; needs the espeak-ng binary.
CLI: python3 -m geckopeach.harness.data babble <dir>   writes the 63 babble WAVs for GECKO_BABBLE_DIR."""
import importlib.util, io, os, shutil, subprocess, sys, tempfile
import numpy as np
from .audio import to16k, load16k, save16k

_libri = None


def _libri_rows():
    global _libri
    if _libri is None:
        from huggingface_hub import hf_hub_download
        import pyarrow.parquet as pq
        kw = dict(repo_id='hf-internal-testing/librispeech_asr_dummy', repo_type='dataset',
                  filename='clean/validation-00000-of-00001.parquet')
        try: p = hf_hub_download(local_files_only=True, **kw)
        except Exception: p = hf_hub_download(**kw)
        _libri = pq.read_table(p).to_pylist()
    return _libri


def librispeech(n=10, start=0):
    import soundfile as sf
    out = []
    for r in _libri_rows()[start:start + n]:
        x, fs = sf.read(io.BytesIO(r['audio']['bytes']), dtype='float32')
        out.append((r['id'], r['text'], to16k(x, fs)))
    return out


def harvard(lists=(1, 2)):
    here = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools', 'render-sentences.py')
    spec = importlib.util.spec_from_file_location('render_sentences', here)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return [(i, t) for i, t in m.HARVARD if int(i[1]) in lists]


def espeak(text, voice='en-us'):
    exe = shutil.which('espeak-ng')
    if not exe: raise RuntimeError('espeak-ng not found (apt-get install -y espeak-ng)')
    with tempfile.TemporaryDirectory() as d:
        f = os.path.join(d, 'e.wav')
        subprocess.run([exe, '-v', voice, '-w', f, text], check=True, capture_output=True)
        return load16k(f)


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'babble':
        os.makedirs(sys.argv[2], exist_ok=True)
        for i, _, x in librispeech(63, 10):
            save16k(os.path.join(sys.argv[2], i + '.wav'), x)
        print('wrote 63 WAVs to', sys.argv[2])
    else:
        print(__doc__)
