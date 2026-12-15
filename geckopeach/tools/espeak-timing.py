"""eSpeak NG phone timing for a text: the en-us voice's own phoneme events (libespeak-ng, synchronous
mode, espeakINITIALIZE_PHONEME_EVENTS), printed as JSON [[mnemonic, start_ms, dur_ms], ...].
Only timing is read; nothing of eSpeak NG's data is copied. Used by tools/rule-variants.mjs (the -esp
variants). Why: the geckopeach skill, "Backends" (synthesis by rule).
  python3 -I geckopeach/tools/espeak-timing.py "Text." [voice]
Note: `espeak-ng -v mb-us1 --pho` gives other durations (stressed vowels of 20-50 ms, every consonant
65 ms): the mbrola voice's table, not the en-us timing. Do not use it as eSpeak's timing.
"""
import ctypes, json, sys

lib = ctypes.CDLL('libespeak-ng.so.1')


class ID(ctypes.Union):
    _fields_ = [('number', ctypes.c_int), ('name', ctypes.c_char_p), ('string', ctypes.c_char * 8)]


class EV(ctypes.Structure):
    _fields_ = [('type', ctypes.c_int), ('uid', ctypes.c_uint), ('text_position', ctypes.c_int),
                ('length', ctypes.c_int), ('audio_position', ctypes.c_int), ('sample', ctypes.c_int),
                ('user_data', ctypes.c_void_p), ('id', ID)]


CB = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_short), ctypes.c_int, ctypes.POINTER(EV))


def timing(text, voice='en-us'):
    ev, n = [], [0]

    def cb(wav, k, e):
        n[0] += k
        i = 0
        while e[i].type != 0:
            if e[i].type == 7:  # espeakEVENT_PHONEME
                ev.append((e[i].id.string.decode(), e[i].audio_position))
            i += 1
        return 0
    f = CB(cb)
    sr = lib.espeak_Initialize(2, 0, None, 1)  # AUDIO_OUTPUT_SYNCHRONOUS, phoneme events
    lib.espeak_SetSynthCallback(f)
    lib.espeak_SetVoiceByName(voice.encode())
    t = text.encode()
    lib.espeak_Synth(t, len(t) + 1, 0, 0, 0, 0, None, None)
    lib.espeak_Synchronize()
    end = 1000 * n[0] / sr
    return [[p, a, (ev[i + 1][1] if i + 1 < len(ev) else end) - a] for i, (p, a) in enumerate(ev)]


if __name__ == '__main__':
    print(json.dumps(timing(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'en-us')))
