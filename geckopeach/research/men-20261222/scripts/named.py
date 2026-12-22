"""The earlier named faults (README section 6) against the men.  python3 -I named.py <table.json>"""
import json, sys, os, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__)); T = json.load(open(sys.argv[1]))
NAMED = {1: ['band.mean.3.0-3.5', 'band.front.3.0-3.5', 'band.back.3.0-3.5', 'band.mean.2.5-3.0', 'band.mean.3.5-4.0', 'band.mean.4.0-4.5', 'band.mean.4.5-5.0', 'band.mean.5.0-5.5'], 2: ['F4.mean', 'F4.mean@4700', 'F4.mean@5300'] + ['F4.' + v for v in 'IY IH EY EH AE AH ER AA AO OW UW'.split()],
         3: ['cv.G.dF2.8', 'cv.G.dF2.20', 'cv.K.dF2.on', 'vc.G.dF2.8', 'vc.K.dF2.8', 'cv.G.F3F2on', 'cv.K.F3F2on', 'locus.G.slope', 'locus.K.slope'], 4: ['locus.N.slope', 'locus.D.slope', 'locus.T.slope', 'cv.N.dF2.8', 'cv.D.dF2.8', 'cv.T.dF2.on', 'locus.N.at1500', 'locus.D.at1500', 'locus.T.at1500', 'locus.B.slope', 'locus.M.slope', 'locus.P.slope'],
         5: ['stop.B.voicebar', 'stop.D.voicebar', 'stop.G.voicebar', 'stop.B.voiced', 'stop.D.voiced', 'stop.G.voiced', 'stop.B.closelevel', 'stop.D.closelevel', 'stop.G.closelevel'] + [f'stop.{c}.closure' for c in 'BDGPTK'], 6: ['src.h12', 'src.h12c', 'src.h1a3', 'src.h1a3c', 'src.h1a1', 'tilt.1-4kHz', 'band.mean.1.0-1.5', 'band.mean.2.0-2.5'],
         7: ['src.hnrhf', 'src.hnr', 'src.cpp', 'src.jitter', 'src.shimmer'], 8: [f'fric.{c}.{m}' for c in ('S', 'Z', 'SH', 'F', 'V', 'TH', 'DH', 'HH') for m in ('level', 'cog')] + [f'burst.{c}.{m}' for c in 'PTKBDG' for m in ('level', 'cog')], 9: ['vot.K', 'vot.T', 'vot.P', 'vot.B', 'vot.D', 'vot.G', 'cv.K.lev.40', 'cv.T.lev.40', 'asp.K.level', 'asp.T.level'],
         10: [f'nasality.{s}.{m}.{t}' for s in ('N>V', 'V>N') for m in ('A1P1', 'A1P0') for t in (15, 35, 55)], 11: ['nasal.M-N.' + b for b in ('700-1000', '1000-1300', '1300-1700', '1700-2200', '3000-4000')] + ['nasal.M.1700-2200', 'nasal.N.1700-2200', 'nasal.M.100-400', 'nasal.N.100-400'], 12: ['level.vowelSD', 'level.fall'], 13: ['contrast.0.5-1', 'contrast.0-0.5', 'contrast.1-2.5'], 14: ['move.F2speed', 'move.F1speed'],
         'other': ['tract.cm.F1-F4', 'tract.cm.F3', 'tract.cm.F4', 'B1.mean', 'B2.mean', 'B3.mean', 'F1.mean', 'F2.mean', 'F3.mean', 'space.sdF1', 'space.sdF2', 'f0.median', 'f0.range', 'f0.fall', 'dur.rate', 'dur.all', 'durratio.unstr/str', 'durratio.func/str', 'durratio.final/str', 'durratio.preVL/preVD', 'durratio.lax/tense', 'F1.schwa', 'F2.schwa', 'stop.final.release']}
if __name__ == '__main__':
    f = lambda v: '-' if v is None else f'{v:.3g}' if abs(v) < 1000 else f'{v:.0f}'
    for n, ks in NAMED.items():
        print(f'== {n}')
        for k in ks:
            if k not in T: print(k, 'missing'); continue
            r = T[k]; e = r['eng']; m = e.get('e_man')
            print(f"{k:24s} bdl {f(r['men']['bdl'])} rms {f(r['men']['rms'])} aew {f(r['men']['aew'])} p {' '.join(f(r['men'][c]) for c in ('p311','p334','p345','p360'))} | mean {f(r['mean'])} sd {f(r['sd'])} | jmk {f(r['jmk'])} | " + (' '.join(f"{c[2:]} {f(e[c]['v'])}({e[c]['d']:+.1f}{'*' if e[c]['side'] else ''}{'F' if e[c]['fault'] else ''})" for c in ('e_man', 'e_man168', 'e_old', 'e_manV', 'e_manF') if c in e)) + (f" se {f(m['se'])}" if m else '') + (' ROBUST' if r['robust'] else '') + (f" mic1 {f(r['mic1'][2])}" if n in (1, 6, 7) else ''))
