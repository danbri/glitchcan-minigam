"""hear5.py of ../../../best-parts-20261231/check (as it is on this branch) with Canary 180M; from ../../../regular-high-20261231/check/scripts of the branch wip/geckospeach-regular-check; (CANARY=<folder>) in place of HuBERT, which hears nothing at 0 dB, and the noises of noise4.py.   python3 hear6.py <noise4.npz> <out.json> <name>=<folder> ...   python3 hear6.py table <out.json> <texts.json> <form-base,...>"""
import os, sys
H0 = os.path.dirname(os.path.abspath(__file__)); H = H0 + '/../../../best-parts-20261231/check/scripts'; s = open(H + '/hear5.py').read(); s = s.replace("H = os.path.dirname(os.path.abspath(__file__));", f"H = {H!r};")
def sub(a, b):
    global s; assert s.count(a) >= 1, a; s = s.replace(a, b)
sub("'HuBERT']", "'Canary']"); sub("('three new', noisy, (2, 3, 4))", "('three newer', noisy, (2, 3, 4))")
a, b = s.index('o_ = ort.SessionOptions()'), s.index('def mix('); s = s[:a] + "c_d = os.environ['CANARY'] + '/'; CA = O.from_nemo_canary(encoder=c_d + 'encoder.int8.onnx', decoder=c_d + 'decoder.int8.onnx', tokens=c_d + 'tokens.txt', src_lang='en', tgt_lang='en', num_threads=2)\n" + s[b:]
sub("[hubert(x) for x in X]", "sherpa(CA, X)"); sub("'crowd,shape,beat,white'", "'people,pink'"); exec(compile(s, 'hear6', 'exec'))
