"""Augments: deterministic degradations of 16 kHz mono float32 audio, composable as chains.

    from geckopeach.harness import augment
    rng = np.random.default_rng(7)                       # or an int seed
    y = augment.apply('reverb:0.6+pink:15', x, rng)      # left to right: reverb (RT60 0.6 s), then pink noise at 15 dB SNR
    augment.AUGMENTS['pink'].doc                         # parameters and defaults

Spec grammar: AUG[:p1[:p2...]] joined with '+' (a '+' before a digit is a sign: pitch:+0.5). A missing parameter takes its default ('pink' = 'pink:10').
Same spec, same input, same rng state -> same output (all randomness comes from rng; ffmpeg codecs are
deterministic). Output is float32 at 16 kHz, same length as the input except stretch and speed; if a step
pushes the peak over 1 the result is scaled down (no hidden clipping: use 'clip' for that).
SNR is measured against the ACTIVE speech power (samples above -40 dB of the peak), as tools/degrade.py does,
so silence padding does not change the noise level. Full table: README.md in this folder."""
import os, shutil, subprocess
import numpy as np
from scipy.signal import butter, sosfiltfilt, sosfilt, fftconvolve, resample_poly

FS = 16000


class Aug:
    def __init__(self, name, fn, params, doc, needs=None):
        self.name, self.fn, self.params, self.doc, self.needs = name, fn, params, doc, needs


def _rng(rng):
    return rng if isinstance(rng, np.random.Generator) else np.random.default_rng(rng)


def _active_power(x):
    a = np.abs(x)
    m = a.max() if a.size else 0
    act = x[a > m * 0.01] if m > 0 else x
    return float(np.mean(act ** 2)) + 1e-12


def _mix(x, n, snr_db):
    n = n[:len(x)]
    g = np.sqrt(_active_power(x) / (np.mean(n ** 2) + 1e-12) / 10 ** (snr_db / 10))
    return x + g * n


def _coloured(n, rng, exponent):
    """Noise with power spectrum 1/f^exponent (0 white, 1 pink, 2 brown)."""
    f = np.fft.rfft(rng.standard_normal(n))
    k = np.arange(len(f), dtype=np.float64); k[0] = 1
    y = np.fft.irfft(f / k ** (exponent / 2), n)
    if exponent >= 2:  # brown: remove the drift below 20 Hz
        y = sosfiltfilt(butter(2, 20, 'highpass', fs=FS, output='sos'), y)
    return y.astype(np.float32)


# ---- augments: fn(x, rng, *params) ----

def a_clean(x, rng):
    return x


def a_phone(x, rng):
    return sosfiltfilt(butter(4, [300, 3400], 'bandpass', fs=FS, output='sos'), x)


def a_tel(x, rng):
    y = resample_poly(x, 1, 2)
    y = sosfilt(butter(4, [300, 3400], 'bandpass', fs=FS // 2, output='sos'), y)
    p = max(1e-9, np.abs(y).max()); y = y / p
    mu = 255.0
    q = np.sign(y) * np.log1p(mu * np.abs(y)) / np.log1p(mu)
    q = np.round(q * 127) / 127                                   # 8-bit companded
    y = np.sign(q) * ((1 + mu) ** np.abs(q) - 1) / mu
    return resample_poly(y * p, 2, 1)[:len(x)]


def a_lp(x, rng, hz=4000):
    return sosfiltfilt(butter(8, float(hz), 'lowpass', fs=FS, output='sos'), x)


def a_hp(x, rng, hz=300):
    return sosfiltfilt(butter(4, float(hz), 'highpass', fs=FS, output='sos'), x)


def a_white(x, rng, snr=10):
    return _mix(x, _coloured(len(x), rng, 0), float(snr))


def a_pink(x, rng, snr=10):
    return _mix(x, _coloured(len(x), rng, 1), float(snr))


def a_brown(x, rng, snr=10):
    return _mix(x, _coloured(len(x), rng, 2), float(snr))


def rain_noise(n, rng, rate=400.0):
    """Synthetic rain: (1) a hiss bed, pink noise band-passed 400-7000 Hz with a slow random amplitude
    modulation; (2) drops at Poisson times (rate per second): each a click (2 ms decaying noise) plus, for
    a third of the drops, a Minnaert bubble, a decaying sine of 1-5 kHz with a rising chirp (van den Doel,
    'Physically-based models for liquid sounds', ICAD 2004). Random amplitudes, log-uniform over 30 dB."""
    bed = _coloured(n, rng, 1)
    bed = sosfiltfilt(butter(2, [400, 7000], 'bandpass', fs=FS, output='sos'), bed)
    env = sosfiltfilt(butter(1, 0.5, 'lowpass', fs=FS, output='sos'), rng.standard_normal(n))
    bed = bed * (1 + 0.5 * env / (np.abs(env).max() + 1e-9))
    bed = bed / (np.sqrt(np.mean(bed ** 2)) + 1e-9)
    drops = np.zeros(n)
    k = rng.poisson(rate * n / FS)
    t_click = np.arange(int(0.002 * FS)) / FS
    t_bub = np.arange(int(0.03 * FS)) / FS
    for t0, amp, bub, f0, tau in zip(rng.integers(0, n, k), 10 ** (-rng.uniform(0, 1.5, k)), rng.random(k) < 1 / 3,
                                     rng.uniform(1000, 5000, k), rng.uniform(0.003, 0.012, k)):
        c = amp * rng.standard_normal(len(t_click)) * np.exp(-t_click / 0.0005)
        e = min(n, t0 + len(c)); drops[t0:e] += c[:e - t0]
        if bub:
            f = f0 * (1 + 0.1 * t_bub / tau)
            b = 0.6 * amp * np.sin(2 * np.pi * np.cumsum(f) / FS) * np.exp(-t_bub / tau)
            e = min(n, t0 + len(b)); drops[t0:e] += b[:e - t0]
    drops = drops / (np.sqrt(np.mean(drops ** 2)) + 1e-9)
    return (bed + 1.2 * drops).astype(np.float32)


def a_rain(x, rng, snr=10, rate=400):
    return _mix(x, rain_noise(len(x), rng, float(rate)), float(snr))


_babble = None


def _babble_bank():
    global _babble
    if _babble is None:
        import glob
        from .audio import load16k
        d = os.environ.get('GECKO_BABBLE_DIR')
        if not d:
            raise RuntimeError("augment 'babble' needs GECKO_BABBLE_DIR: a folder of real speech WAVs "
                               "(e.g. LibriSpeech; python3 -m geckopeach.harness.data babble <dir>)")
        clips = [load16k(p) for p in sorted(glob.glob(os.path.join(d, '*.wav')))]
        clips = [c / (np.sqrt(np.mean(c ** 2)) + 1e-9) for c in clips if len(c)]
        _babble = np.concatenate(clips).astype(np.float32)
    return _babble


def a_babble(x, rng, snr=10, talkers=6):
    bank = _babble_bank()
    n = len(x); out = np.zeros(n, np.float32)
    for _ in range(int(talkers)):
        s = rng.integers(0, max(1, len(bank) - n))
        seg = bank[s:s + n]
        out[:len(seg)] += seg
    return _mix(x, out, float(snr))


def synth_rir(rng, rt60=0.5, drr=None):
    """Synthetic room impulse response: a direct impulse, 6-10 early reflections (5-50 ms, random sign and
    level, each a little low-passed), and a late tail of Gaussian noise with exponential decay giving the
    RT60 (60 dB decay time) and a faster decay above 4 kHz (air and wall absorption). drr = direct-to-
    reverberant ratio in dB; default falls with RT60 (about +6 dB at 0.2 s, -3 dB at 1 s)."""
    rt60 = max(0.05, float(rt60))
    if drr is None: drr = 8.0 - 11.0 * rt60
    n = int(FS * min(3.0, rt60 * 1.3 + 0.05))
    t = np.arange(n) / FS
    tail = rng.standard_normal(n)
    lo = sosfilt(butter(2, 4000, 'lowpass', fs=FS, output='sos'), tail)
    hi = tail - lo
    tail = lo * np.exp(-6.908 * t / rt60) + hi * np.exp(-6.908 * t / (0.5 * rt60))
    tail[:int(0.005 * FS)] *= np.linspace(0, 1, int(0.005 * FS))
    early = np.zeros(n)
    for _ in range(rng.integers(6, 11)):
        d = rng.uniform(0.005, 0.05)
        early[int(d * FS)] += rng.choice([-1, 1]) * rng.uniform(0.2, 0.7) * np.exp(-6.908 * d / rt60)
    early = sosfilt(butter(1, 6000, 'lowpass', fs=FS, output='sos'), early)
    rev = tail / (np.sqrt(np.sum(tail ** 2)) + 1e-9) + early
    rev = rev / (np.sqrt(np.sum(rev ** 2)) + 1e-9) * 10 ** (-drr / 20)
    rev[0] += 1.0
    return rev.astype(np.float32)


def a_reverb(x, rng, rt60=0.5, drr=None):
    h = synth_rir(rng, float(rt60), None if drr is None else float(drr))
    return fftconvolve(x, h)[:len(x)]


def wsola(x, factor, win=480, tol=160):
    """Time-scale by WSOLA (waveform-similarity overlap-add; Verhelst and Roelands 1993): duration x factor,
    pitch kept. 30 ms Hann frames, 50% overlap at the output, each next frame taken within +-10 ms of its nominal
    place where it best continues the previous one (cross-correlation). Time domain, so no phase-vocoder
    phasiness (librosa's default 2048-point vocoder wrecked short synthetic clips: see README)."""
    x = np.asarray(x, np.float64)
    hs = win // 2; ha = hs / float(factor)
    n_out = int(len(x) * factor)
    xp = np.concatenate([np.zeros(tol), x, np.zeros(win + tol + int(ha) + hs)])
    w = np.hanning(win)
    y = np.zeros(n_out + win); norm = np.zeros(n_out + win)
    prev = tol
    k = 0
    while k * hs < n_out:
        nominal = tol + int(round(k * ha))
        if k == 0:
            pos = nominal
        else:
            target = xp[prev + hs:prev + hs + win]
            seg = xp[nominal - tol:nominal + tol + win]
            pos = nominal - tol + int(np.argmax(np.correlate(seg, target, 'valid')))
        y[k * hs:k * hs + win] += xp[pos:pos + win] * w
        norm[k * hs:k * hs + win] += w
        prev = pos; k += 1
    return (y[:n_out] / np.maximum(norm[:n_out], 1e-3)).astype(np.float32)


def a_stretch(x, rng, factor=1.1):
    """Duration x factor, pitch kept (WSOLA). factor > 1 is slower (longer)."""
    return wsola(x, float(factor))


def a_pitch(x, rng, semitones=1.0):
    """Pitch shift, duration kept: resample (pitch and tempo move together), then WSOLA back to the length."""
    from fractions import Fraction
    f = Fraction(2 ** (float(semitones) / 12)).limit_denominator(200)
    y = resample_poly(x, f.denominator, f.numerator)        # shorter and higher
    y = wsola(y, len(x) / max(1, len(y)))
    out = np.zeros(len(x), np.float32); out[:min(len(x), len(y))] = y[:len(x)]
    return out


def a_speed(x, rng, factor=1.1):
    """Tape speed: duration x factor by resampling, so pitch moves the other way (factor > 1 slower, lower)."""
    from fractions import Fraction
    f = Fraction(float(factor)).limit_denominator(100)
    return resample_poly(x, f.numerator, f.denominator)


def a_gain(x, rng, db=-6):
    return x * 10 ** (float(db) / 20)


def a_clip(x, rng, db=12):
    """Overdrive: normalise peak to 1, raise by db, hard clip at +-1."""
    p = np.abs(x).max() + 1e-9
    return np.clip(x / p * 10 ** (float(db) / 20), -1, 1)


def a_drop(x, rng, pct=10, ms=20):
    """Packet loss: zero random frames of ms milliseconds, pct percent of them."""
    y = np.array(x, copy=True); L = max(1, int(FS * float(ms) / 1000))
    for i in range(0, len(y), L):
        if rng.random() < float(pct) / 100: y[i:i + L] = 0
    return y


def _ffmpeg_roundtrip(x, enc_args, fmt):
    exe = shutil.which('ffmpeg')
    if not exe: raise RuntimeError('codec augments need ffmpeg on PATH')
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    base = [exe, '-nostdin', '-loglevel', 'error', '-threads', '1']
    enc = subprocess.run(base + ['-f', 's16le', '-ar', str(FS), '-ac', '1', '-i', 'pipe:0'] + enc_args
                         + ['-flags', '+bitexact', '-fflags', '+bitexact', '-f', fmt, 'pipe:1'],
                         input=pcm, capture_output=True, check=True).stdout
    dec = subprocess.run(base + ['-f', fmt, '-i', 'pipe:0', '-f', 's16le', '-ar', str(FS), '-ac', '1', 'pipe:1'],
                         input=enc, capture_output=True, check=True).stdout
    y = np.frombuffer(dec, '<i2').astype(np.float32) / 32768
    return _align(x, y)


def _align(x, y):
    """Remove the codec delay (cross-correlation, up to 100 ms) and trim or pad to len(x)."""
    m = min(len(x), FS)
    if m > 0:
        yy = np.concatenate([y, np.zeros(m + 1600, np.float32)])[:m + 1600]
        y = y[int(np.argmax(np.correlate(yy, x[:m], 'valid'))):]
    out = np.zeros(len(x), np.float32); out[:min(len(x), len(y))] = y[:len(x)]
    return out


def a_mp3(x, rng, kbps=32):
    return _ffmpeg_roundtrip(x, ['-c:a', 'libmp3lame', '-b:a', '%dk' % int(kbps)], 'mp3')


def a_opus(x, rng, kbps=12):
    return _ffmpeg_roundtrip(x, ['-c:a', 'libopus', '-b:a', '%dk' % int(kbps), '-application', 'voip'], 'ogg')


AUGMENTS = {a.name: a for a in [
    Aug('clean', a_clean, [], 'unchanged'),
    Aug('phone', a_phone, [], 'band-pass 300-3400 Hz, 4th-order Butterworth, zero phase (= tools/degrade.py phone)'),
    Aug('tel', a_tel, [], 'narrowband telephone: to 8 kHz, band-pass 300-3400 Hz, G.711-style 8-bit mu-law, back to 16 kHz'),
    Aug('lp', a_lp, [('hz', 4000)], 'low-pass, 8th-order Butterworth, zero phase (lp:4000 = degrade.py lp4k)'),
    Aug('hp', a_hp, [('hz', 300)], 'high-pass, 4th-order Butterworth, zero phase'),
    Aug('white', a_white, [('snr', 10)], 'white Gaussian noise at snr dB (active speech power)'),
    Aug('pink', a_pink, [('snr', 10)], '1/f noise at snr dB (pink:10 = degrade.py pink10 in level, not in samples)'),
    Aug('brown', a_brown, [('snr', 10)], '1/f^2 noise (high-passed at 20 Hz) at snr dB: rumble, traffic, wind-like'),
    Aug('rain', a_rain, [('snr', 10), ('rate', 400)], 'synthetic rain (hiss bed + drop clicks + Minnaert bubbles), rate drops/s'),
    Aug('babble', a_babble, [('snr', 10), ('talkers', 6)], 'talkers real-speech segments summed, at snr dB; needs GECKO_BABBLE_DIR', 'GECKO_BABBLE_DIR'),
    Aug('reverb', a_reverb, [('rt60', 0.5), ('drr', None)], 'convolution with a synthetic room impulse response (RT60 s, DRR dB)'),
    Aug('stretch', a_stretch, [('factor', 1.1)], 'duration x factor, pitch kept (WSOLA, 30 ms frames); 0.9-1.1 = +-10%'),
    Aug('pitch', a_pitch, [('semitones', 1.0)], 'pitch shift, duration kept (resample + WSOLA); pitch:+0.5, pitch:-1'),
    Aug('speed', a_speed, [('factor', 1.1)], 'tape speed: duration x factor, pitch moves inversely (resampling)'),
    Aug('gain', a_gain, [('db', -6)], 'level change in dB (judges peak-normalise: matters only before clip or noise)'),
    Aug('clip', a_clip, [('db', 12)], 'overdrive: peak to 0 dBFS, +db, hard clip at +-1'),
    Aug('drop', a_drop, [('pct', 10), ('ms', 20)], 'packet loss: zero pct % of ms-millisecond frames'),
    Aug('mp3', a_mp3, [('kbps', 32)], 'MP3 round trip (ffmpeg libmp3lame, CBR), delay removed', 'ffmpeg'),
    Aug('opus', a_opus, [('kbps', 12)], 'Opus round trip (ffmpeg libopus, VoIP mode), delay removed', 'ffmpeg'),
]}


# Short names used by tools/degrade.py and the tuning harness examples.
ALIASES = {'lp4k': 'lp:4000', 'pink10': 'pink:10', 'babble10': 'babble:10'}


def parse(spec):
    """'reverb:0.6+pink:15' -> [('reverb', ['0.6']), ('pink', ['15'])]. A '+' before a digit is a sign
    ('pitch:+0.5'), not a chain separator."""
    import re
    out = []
    for part in re.split(r'\+(?=[a-z])', str(spec)):
        part = ALIASES.get(part.strip(), part.strip())
        if not part: continue
        name, *args = part.split(':')
        if name not in AUGMENTS:
            raise KeyError('unknown augment %r; known: %s' % (name, ', '.join(AUGMENTS)))
        if len(args) > len(AUGMENTS[name].params):
            raise ValueError('%s takes %d parameters' % (name, len(AUGMENTS[name].params)))
        out.append((name, args))
    return out


def apply(spec, audio16k, rng=0):
    """Apply an augment chain to float32 16 kHz mono audio. rng: np.random.Generator or int seed."""
    rng = _rng(rng)
    y = np.asarray(audio16k, np.float32)
    for name, args in parse(spec):
        y = np.asarray(AUGMENTS[name].fn(y, rng, *args), np.float32)
        p = np.abs(y).max() if y.size else 0
        if p > 1: y = y / p
    return y.astype(np.float32)


def available(name):
    a = AUGMENTS[name]
    if a.needs == 'ffmpeg': return shutil.which('ffmpeg') is not None
    if a.needs: return bool(os.environ.get(a.needs))
    return True
