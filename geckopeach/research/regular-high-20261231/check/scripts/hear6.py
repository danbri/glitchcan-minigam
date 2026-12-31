"""hear5.py of ../../../best-parts-20261231/check with Canary 180M (CANARY=<folder>) in place of HuBERT, which hears nothing at 0 dB, and the noises of noise4.py.   python3 hear6.py <noise4.npz> <out.json> <name>=<folder> ...   python3 hear6.py table <out.json> <texts.json> <form-base,...>"""
import os, sys
H0 = os.path.dirname(os.path.abspath(__file__)); H = H0 + '/../../../best-parts-20261231/check/scripts'; s = open(H + '/hear5.py').read(); s = s.replace("H = os.path.dirname(os.path.abspath(__file__));", f"H = {H!r};")
def sub(a, b):
    global s; assert s.count(a) >= 1, a; s = s.replace(a, b)
sub("'HuBERT']", "'Canary']"); sub('A = range(4)', 'A = range(5)'); sub("('noise, four', noisy, A), ('two new', noisy, (2, 3))", "('noise, five', noisy, A), ('Canary, new', noisy, (4,))")
a, b = s.index('o_ = ort.SessionOptions()'), s.index('def mix('); s = s[:a] + "c_d = os.environ['CANARY'] + '/'; CA = O.from_nemo_canary(encoder=c_d + 'encoder.int8.onnx', decoder=c_d + 'decoder.int8.onnx', tokens=c_d + 'tokens.txt', src_lang='en', tgt_lang='en', num_threads=2)\n" + s[b:]
sub("[hubert(x) if HUB or c == 'clear' else None for x, c in zip(X, c_)]", "sherpa(CA, X)"); sub("'crowd,shape,beat,white'", "'people,pink'"); exec(compile(s, 'hear6', 'exec'))
