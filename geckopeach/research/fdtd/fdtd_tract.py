"""Reference prototype: acoustic FDTD of a vocal tract area function, axisymmetric (3D for round
cross-sections) or planar 2D (a midsagittal slab), with the lips in an infinite baffle.

Linear acoustics on a staggered grid (pressure at cell centres, velocity on faces), written in
finite-volume form so that a partly open boundary cell (open fraction beta) gives every section its
exact area. Rigid walls (no wall loss), rigid glottis driven by a volume-velocity pulse, open
radiation region with impedance (rho c) outer boundaries and a sponge layer. Output: the transfer
function lip volume velocity / glottal volume velocity, its peaks and -3 dB bandwidths.

    python3 -I geckopeach/research/fdtd/fdtd_tract.py tracts.json out.json [--dx 0.1] [--geom axi|planar]
        [--set story|gecko|check] [--only IY,AA] [--ms 120]

Design, results and what this does not model: docs/geckopeach-reference-model-20261215.md.
"""
import json
import math
import sys
import time

import numpy as np

C = 35000.0  # cm/s, as geckopeach tract-core.js
RHO = 1.14e-3  # g/cm^3


def build(areas, sec_len, dx, geom, out_cm=7.0, sponge_cells=30):
    """Open-fraction grid for a tract (areas in cm^2 per section of length sec_len cm)."""
    L = len(areas) * sec_len
    nt = int(round(L / dx))
    rmax_tract = max(math.sqrt(max(areas) / math.pi) if geom == 'axi' else max(areas) / 2 / 1.0, 0.5)
    nout = int(round(out_cm / dx)) + sponge_cells
    nr = int(math.ceil((rmax_tract + out_cm) / dx)) + sponge_cells
    nz = nt + nout
    beta = np.zeros((nz, nr))
    j = np.arange(nr)
    for i in range(nt):
        a = areas[min(len(areas) - 1, int((i + 0.5) * dx / sec_len))]
        if geom == 'axi':
            # rings: pi (j^2 + beta (2j+1)) dx^2 = a
            q = a / (math.pi * dx * dx)
            jf = int(math.floor(math.sqrt(q)))
            beta[i, :jf] = 1.0
            if jf < nr:
                beta[i, jf] = (q - jf * jf) / (2 * jf + 1)
        else:
            # planar half-duct (mirror axis), unit depth: half-height h/2 where the area per unit depth is h.
            # 'areas' here are full heights in cm (caller converts).
            q = a / 2 / dx
            jf = int(math.floor(q))
            beta[i, :jf] = 1.0
            if jf < nr:
                beta[i, jf] = q - jf
    beta[nt:, :] = 1.0  # radiation region; the plane z = L outside the lips is a rigid baffle
    return beta, nt, nz, nr


def simulate(areas, sec_len, dx=0.1, geom='axi', ms=120.0, out_cm=7.0, sponge_cells=30, cfl=0.6):
    beta, nt, nz, nr = build(areas, sec_len, dx, geom, out_cm, sponge_cells)
    dt = cfl * dx / C
    steps = int(ms * 1e-3 / dt)
    j = np.arange(nr, dtype=float)
    if geom == 'axi':
        vol = math.pi * (2 * j + 1) * dx ** 3  # per cell
        az = math.pi * (2 * j + 1) * dx ** 2  # axial face area
        ar = 2 * math.pi * np.arange(nr + 1) * dx * dx  # radial face at r = j dx
    else:
        vol = np.full(nr, dx * dx)
        az = np.full(nr, dx)
        ar = np.full(nr + 1, dx)
    ar = ar.copy()
    ar[0] = 0.0  # axis (axi) or mirror plane (planar)
    # Face open fractions.
    fz = np.zeros((nz + 1, nr))
    fz[1:nz] = np.minimum(beta[:-1], beta[1:])
    fz[0] = beta[0]  # glottis face: driven
    fz[nz] = beta[nz - 1]  # outer z boundary: impedance
    fr = np.zeros((nz, nr + 1))
    fr[:, 1:nr] = np.minimum(beta[:, :-1], beta[:, 1:])
    fr[:, nr] = beta[:, nr - 1]  # outer r boundary: impedance
    Az = fz * az[None, :]  # effective axial face areas
    Ar = fr * ar[None, :]
    V = beta * vol[None, :]
    open_ = V > 0
    invV = np.where(open_, 1.0 / np.where(open_, V, 1), 0.0)
    # Sponge: damping rate ramps up over the last sponge_cells in z (radiation region) and r.
    sig = np.zeros((nz, nr))
    smax = 0.5 / dt  # per second; scaled ramp
    rz = np.clip((np.arange(nz) - (nz - sponge_cells)) / sponge_cells, 0, 1)
    rr = np.clip((np.arange(nr) - (nr - sponge_cells)) / sponge_cells, 0, 1)
    sig = smax * 0.25 * np.maximum(rz[:, None] ** 2, rr[None, :] ** 2)
    damp_p = np.exp(-sig * dt)
    dpz = np.exp(-0.5 * (np.vstack([sig[:1], sig]) + np.vstack([sig, sig[-1:]])) * dt)
    dpr = np.exp(-0.5 * (np.hstack([sig[:, :1], sig]) + np.hstack([sig, sig[:, -1:]])) * dt)

    p = np.zeros((nz, nr))
    uz = np.zeros((nz + 1, nr))
    ur = np.zeros((nz, nr + 1))
    kU = dt / (RHO * dx)
    kP = RHO * C * C * dt
    zc = RHO * C
    Ag = Az[0].sum()
    # Source: Gaussian volume-velocity pulse (cm^3/s), sigma 25 us, peak at 0.2 ms.
    t = np.arange(steps) * dt
    sg = 25e-6
    src = np.exp(-0.5 * ((t - 8 * sg) / sg) ** 2)
    ulip = np.zeros(steps)
    lip_face = nt
    mz = fz[1:nz] > 0
    mr = fr[:, 1:nr] > 0
    for n in range(steps):
        uz[0] = np.where(fz[0] > 0, src[n] / Ag, 0.0)
        uz[1:nz] -= kU * (p[1:] - p[:-1]) * mz
        ur[:, 1:nr] -= kU * (p[:, 1:] - p[:, :-1]) * mr
        # impedance boundaries: outgoing u = p / (rho c), on the outer faces
        uz[nz] = p[nz - 1] / zc
        ur[:, nr] = p[:, nr - 1] / zc
        uz *= dpz
        ur *= dpr
        flux = Az[1:] * uz[1:] - Az[:-1] * uz[:-1] + Ar[:, 1:] * ur[:, 1:] - Ar[:, :-1] * ur[:, :-1]
        p -= kP * flux * invV
        p *= damp_p
        ulip[n] = (Az[lip_face] * uz[lip_face]).sum()
    return dict(t=t, src=src, ulip=ulip, dt=dt, steps=steps, cells=int(nz * nr), open_cells=int(open_.sum()), Ag=Ag,
                lip_area=float(Az[lip_face].sum()))


def transfer(res, tau_ms=30.0, fmax=8000.0):
    """|H(f)| = |U_lip / U_glottis| with an exponential window (adds 1/(pi tau) Hz to every bandwidth)."""
    dt = res['dt']
    w = np.exp(-res['t'] / (tau_ms * 1e-3))
    nfft = 1 << int(math.ceil(math.log2(len(w) * 8)))
    F = np.fft.rfftfreq(nfft, dt)
    k = F <= fmax
    H = np.fft.rfft(res['ulip'] * w, nfft)[k] / np.fft.rfft(res['src'], nfft)[k]
    return F[k], np.abs(H)


def peaks(F, H, tau_ms=30.0, fmin=80.0):
    m = 20 * np.log10(H + 1e-30)
    win_bw = 1000.0 / (math.pi * tau_ms)
    out = []
    for i in range(1, len(m) - 1):
        if F[i] < fmin or not (m[i] > m[i - 1] and m[i] >= m[i + 1]):
            continue
        a, b = i, i
        while a > 0 and m[a] > m[i] - 3:
            a -= 1
        while b < len(m) - 1 and m[b] > m[i] - 3:
            b += 1
        if m[a] > m[i] - 3 or m[b] > m[i] - 3 or m[a:b + 1].max() > m[i]:
            continue  # not a resolved peak (a ripple on the flank of a larger one)
        # parabolic interpolation of the peak
        den = m[i - 1] - 2 * m[i] + m[i + 1]
        off = 0.5 * (m[i - 1] - m[i + 1]) / den if den != 0 else 0.0
        df = F[1] - F[0]
        out.append(dict(f=round(float(F[i] + off * df), 1), bw=round(max(0.0, float(F[b] - F[a]) - win_bw), 1),
                        db=round(float(m[i]), 1)))
    return out


def main():
    args = sys.argv[1:]
    src, dst = args[0], args[1]
    opt = dict(dx=0.1, geom='axi', set='story', only=None, ms=120.0)
    for k in range(2, len(args), 2):
        opt[args[k].lstrip('-')] = args[k + 1]
    dx, ms = float(opt['dx']), float(opt['ms'])
    data = json.load(open(src))
    if opt['set'] == 'check':
        # Uniform tube 17 cm, radius 1 cm: flanged closed-open tube, L_eff = L + 0.8216 a.
        items = [dict(arpa='UNIFORM', dx=0.5, areas=[math.pi] * 34)]
    else:
        items = data[opt['set']]
    if opt['only']:
        keep = opt['only'].split(',')
        items = [v for v in items if v['arpa'] in keep]
    results = []
    for v in items:
        areas = v['areas']
        if opt['geom'] == 'planar':
            # midsagittal slab: height = equivalent circular diameter
            areas = [2 * math.sqrt(a / math.pi) for a in areas]
        t0 = time.time()
        res = simulate(areas, v['dx'], dx=dx, geom=opt['geom'], ms=ms)
        F, H = transfer(res)
        pk = peaks(F, H)
        el = time.time() - t0
        row = dict(arpa=v['arpa'], geom=opt['geom'], dx=dx, cells=res['cells'], open_cells=res['open_cells'],
                   steps=res['steps'], fs_sim=round(1 / res['dt']), seconds=round(el, 1), peaks=pk[:8],
                   lip_area=round(res['lip_area'], 3), tract_cm=round(len(v['areas']) * v['dx'], 2))
        results.append(row)
        print(v['arpa'], opt['geom'], 'cells', res['cells'], 'steps', res['steps'], '%.1fs' % el,
              [(p['f'], p['bw']) for p in pk[:6]], flush=True)
    json.dump(dict(options=opt, results=results), open(dst, 'w'), indent=1)


if __name__ == '__main__':
    main()
