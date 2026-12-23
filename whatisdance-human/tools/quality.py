#!/usr/bin/env python3
"""One table of all persons: quality.json and the Markdown table for the README.

  python3 quality.py --clip DATA_DIR

The verdicts are written by hand in DATA_DIR/verdicts.json after a look at the pictures.
"""
import argparse, glob, json, os
import numpy as np
def main():
    p = argparse.ArgumentParser(); p.add_argument('--clip', required=True); a = p.parse_args(); V = json.load(open(f'{a.clip}/verdicts.json')) if os.path.exists(f'{a.clip}/verdicts.json') else {}; out = {}
    print('| track | pictures | body seen / inferred / guess / none % | feet seen % | hands seen % | spread px | size px | 3D pictures | 3D picture error px | verdict |\n|---|---|---|---|---|---|---|---|---|---|')
    for f in sorted(glob.glob(f'{a.clip}/pose2d/*.npz')):
        n = os.path.basename(f)[:-4]; z = np.load(f); l = z['level']; b = z['box']; pc = lambda x: round(100 * float(np.mean(x)))
        r = dict(first=int(z['picture'][0]), last=int(z['picture'][-1]), body={k: pc(l[:, :17] == v) for k, v in (('seen', 1), ('inferred', 2), ('guess', 3), ('none', 0))}, filled=pc(z['clean_flag'][:, :17] == 2),
                 feet_seen=pc(l[:, 17:23] == 1), hands_seen=pc(l[:, 23:] == 1), spread_px=round(float(np.nanmedian(z['raw_spread'][:, :17])), 2), person_height_px=round(float(np.nanmedian(b[:, 3] - b[:, 1]))), leg_mirror_fixed=int(z['leg_mirror_fixed'].sum()), verdict=V.get(n, ''))
        g = f'{a.clip}/pose3d/{n}.npz'
        if os.path.exists(g): y = np.load(g); s = json.loads(str(y['stats'])); r['pose3d'] = dict(first=int(y['picture'][0]), last=int(y['picture'][-1]), **{k: (round(v, 2) if isinstance(v, float) else v) for k, v in s.items() if k != 'bone_lengths_m'})
        out[n] = r; d = r.get('pose3d'); q = r['body']
        print(f"| {n} | {r['first']}-{r['last']} | {q['seen']} / {q['inferred']} / {q['guess']} / {q['none']} | {r['feet_seen']} | {r['hands_seen']} | {r['spread_px']} | {r['person_height_px']} | {str(d['first']) + '-' + str(d['last']) if d else 'no'} | {d['reprojection_px_median'] if d else ''} | {r['verdict']} |")
    json.dump(out, open(f'{a.clip}/quality.json', 'w'), indent=1)
if __name__ == '__main__': main()
