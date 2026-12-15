"""1D plane-wave transmission line (chain matrices, lossless) for the same area functions, with three
lip loads, to separate what the 3D FDTD adds that a 1D model can also carry:

  open   : P = 0 at the lips (ideal open end; close to the engine's real reflection of about -0.9)
  baffle : rigid circular piston in an infinite baffle, exact (Bessel J1 and Struve H1), as the FDTD
  sphere : not done (a head-sized sphere needs a numerical solution)

    python3 -I geckopeach/research/fdtd/oned_tl.py geckopeach/research/fdtd/tracts.json > out.json
Prints peaks and -3 dB bandwidths per vowel. Design: docs/geckopeach-reference-model-20261215.md.
"""
import json
import math
import sys

import numpy as np
from scipy.special import j1, struve

C = 35000.0
RHO = 1.14e-3


def response(areas, dx, f, load):
    k = 2 * np.pi * f / C
    A_lip = areas[-1]
    z0l = RHO * C / A_lip
    if load == 'open':
        zr = np.zeros_like(f, dtype=complex)
    else:
        a = math.sqrt(A_lip / math.pi)
        x = 2 * k * a
        zr = z0l * ((1 - 2 * j1(x) / x) + 1j * (2 * struve(1, x) / x))
    # chain from the lips back to the glottis: [P_in, U_in] = M [P_out, U_out]
    Mc = np.zeros_like(f, dtype=complex)  # C element
    Md = np.ones_like(f, dtype=complex)  # D element
    Ma = np.ones_like(f, dtype=complex)
    Mb = np.zeros_like(f, dtype=complex)
    for A in reversed(areas):
        z0 = RHO * C / A
        c, s = np.cos(k * dx), np.sin(k * dx)
        # [a b; c d] = T * M, T = [c, j z0 s; j s / z0, c]
        na = c * Ma + 1j * z0 * s * Mc
        nb = c * Mb + 1j * z0 * s * Md
        nc = 1j * s / z0 * Ma + c * Mc
        nd = 1j * s / z0 * Mb + c * Md
        Ma, Mb, Mc, Md = na, nb, nc, nd
    # U_in = Mc P_out + Md U_out, P_out = zr U_out -> U_out / U_in
    return np.abs(1.0 / (Mc * zr + Md))


def peaks(f, H, fmin=150.0):
    m = 20 * np.log10(H + 1e-30)
    out = []
    for i in range(1, len(m) - 1):
        if f[i] < fmin or not (m[i] > m[i - 1] and m[i] >= m[i + 1]):
            continue
        a, b = i, i
        while a > 0 and m[a] > m[i] - 3:
            a -= 1
        while b < len(m) - 1 and m[b] > m[i] - 3:
            b += 1
        out.append(dict(f=round(float(f[i]), 1), bw=round(float(f[b] - f[a]), 1)))
    return out


def main():
    tr = json.load(open(sys.argv[1]))
    f = np.arange(50.0, 8000.0, 0.5)
    res = {}
    for setname in ('story', 'gecko'):
        for v in tr[setname]:
            row = {}
            for load in ('open', 'baffle'):
                row[load] = peaks(f, response(v['areas'], v['dx'], f, load))[:6]
            res['%s/%s' % (setname, v['arpa'])] = row
    # Uniform check tube, as fdtd_tract.py --set check
    res['check/UNIFORM'] = {load: peaks(f, response([math.pi] * 34, 0.5, f, load))[:6] for load in ('open', 'baffle')}
    json.dump(res, sys.stdout, indent=1)


if __name__ == '__main__':
    main()
