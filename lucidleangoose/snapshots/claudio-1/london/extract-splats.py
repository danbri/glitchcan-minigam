"""Crop two original londat .splat files into 180 m building tiles.

Run python3 extract-splats.py <londat>/cwplans/docklands/data/splats
The output keeps exact original .splat records, grouped by model building ID.
As in map.json, x = OSGB36 easting - 537550 and z = 180300 - northing.
"""
import collections
import gzip
import json
from pathlib import Path
import struct
import sys

source = Path(sys.argv[1])
output = Path(__file__).parent / 'splats'
output.mkdir(exist_ok=True)
index = {}
for name in ('synth', 'trained'):
    stem = 'cw-' + name
    meta = json.loads((source / (stem + '.json')).read_text())
    raw = gzip.decompress((source / (stem + '.splat.gz')).read_bytes())
    ids = gzip.decompress((source / (stem + '.groups.bin.gz')).read_bytes())
    assert len(raw) == len(ids) * 16
    tiles = collections.defaultdict(lambda: collections.defaultdict(bytearray))
    for i, (group,) in enumerate(struct.iter_unpack('<H', ids)):
        if group == 65535:  # Keep the interactive city ground and roads.
            continue
        x, z, bottom, top, building = meta['groups'][group]
        u, v = (x + 90) // 180, (z + 90) // 180
        if abs(u) > 1 or abs(v) > 1:
            continue
        key = '%d%d' % (u + 1, v + 1)
        tiles[key][group] += raw[i*32:i*32+32]
    index[name] = {}
    for key, groups in sorted(tiles.items()):
        payload = bytearray()
        pages = []
        for group, data in sorted(groups.items()):
            x, z, bottom, top, building = meta['groups'][group]
            pages.append([building, x, z, bottom, top, len(data) // 32])
            payload += data
        index[name][key] = pages
        (output / (name + '-' + key + '.bin')).write_bytes(gzip.compress(payload, mtime=0))

(output / 'index.json').write_text(json.dumps(index, separators=(',', ':')) + '\n')
