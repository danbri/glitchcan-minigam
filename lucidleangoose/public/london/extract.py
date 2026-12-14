"""Build the Docklands layers from a local londat area.js (Shapely 2.x).

Run extract.py area.js --context-only to leave the street-level map untouched.
Run extract.py area.js --gap-only to write only gap.json: the model's buildings
that map.json and context.json leave out, for #moglob (docs/moglob-gap-20261214.md).
"""
import json
from itertools import accumulate
from pathlib import Path
import sys
import shapely as s

source = Path(sys.argv[1]).read_text().split("globalThis.DOCKLANDS_AREA = ", 1)[1]
area = json.loads(source.strip().rstrip(";"))
meta = area["meta"]
data = dict(license="https://opendatacommons.org/licenses/odbl/1-0/",
            credits="credits.txt", built=meta["built"], origin=meta["origin"],
            geo=meta["geo"], buildings=[], roads=[], parks=[], land=[])
context = dict(license=data["license"], credits=data["credits"], built=data["built"],
               origin=data["origin"], buildings=[])


def decode(entry, stride):
    values = entry["q" if stride == 3 else "p"]
    return list(zip(*(accumulate(values[i::stride]) for i in range(2))))


def polygon(entry):
    points = decode(entry, 2)
    ends = [0, *entry.get("holes", []), len(points)]
    rings = [points[i:j] for i, j in zip(ends, ends[1:]) if j-i >= 3]
    return s.Polygon(rings[0], rings[1:]).buffer(0)


def flat(points):
    return [round(n) for point in points for n in point]


def rings(poly):
    return [flat(ring.coords[:-1]) for ring in (poly.exterior, *poly.interiors)]


water = s.union_all([polygon(water) for water in area['water']])
for land in s.get_parts(s.box(-30000,-20000,23500,27000).difference(water)):
    if land.area > 16000:
        data["land"].append(rings(land.simplify(8)))

for green in area["greens"]:
    x, z = green["p"][:2]
    if abs(x) < 18000 and abs(z) < 16000:
        for park in s.get_parts(polygon(green)):
            if park.area > 30000:
                data["parks"].append(rings(park.simplify(28)))

drawn = set()  # area.js rows with at least one part in map.json or context.json
for index, item in enumerate(area["buildings"]):
    x, z = item["p"][:2]
    h = item["h"]
    r = (x*x + z*z)**.5
    if r > 35000 or h < 4:
        continue
    detailed = r <= 18500 and not (r > 11800 and h < 14) and not (r > 15200 and h < 23)
    for p in s.get_parts(polygon(item)):
        floor = item.get("mh", 0)
        if floor >= h:
            continue
        if not detailed or p.area < (1000 if h > 40 else 9000 if r < 9500 else 25000):
            # The outer layer fills only gaps in the main extract. Keep the
            # larger roofs and skyline, omitting small individual outbuildings.
            # Source coordinates are decimetres, heights are in metres.
            if r < 9500 or p.area < 1800 or p.area * (h - floor) < 130000:
                continue
            footprint = p.simplify(28 if r < 18500 or h >= 40 else 46)
            context["buildings"].append([h, floor, flat(footprint.exterior.coords[:-1])])
            drawn.add(index)
            continue
        style = ("spire" if h == 235 and abs(x) < 400 else
                 "diamond" if item.get("wd") == "Q15917518" else "facade")
        footprint = p.simplify(3 if h >= 60 else 14 if r < 9000 else 27)
        data["buildings"].append([h, floor, item.get("fl", 0), style,
                                  flat(footprint.exterior.coords[:-1])])
        drawn.add(index)

if "--gap-only" in sys.argv:
    # Every model building that map.json and context.json leave out (outside the
    # 3.5 km radius, under 4 m, or dropped as small), when its centroid is 1 m or
    # more inside the model box: the Moglob cells leave exactly those out
    # (londat build-cell-tiles.mjs --exclude docklands), so #moglob draws them
    # from here, each once. Rows: [height, min height, area.js row, ring (dm)].
    ext = meta["extent"]
    x0, x1, z0, z1 = (10 * ext[k] for k in ("x0", "x1", "z0", "z1"))
    gap = dict(license=data["license"], credits=data["credits"], built=data["built"],
               origin=data["origin"], extent=ext, count=len(area["buildings"]),
               london=sorted(drawn), edge=[], buildings=[])
    for index, item in enumerate(area["buildings"]):
        if index in drawn:
            continue
        shape = polygon(item)
        c = shape.centroid
        if shape.is_empty or not (x0 + 10 <= c.x <= x1 - 10 and z0 + 10 <= c.y <= z1 - 10):
            gap["edge"].append(index)  # the cells keep these
            continue
        h, floor = item["h"], item.get("mh", 0)
        for p in s.get_parts(shape):
            if floor >= h or p.area < 100:
                continue
            footprint = p.simplify(3 if h >= 60 else 14 if h >= 20 else 28)
            if footprint.is_empty or footprint.geom_type != "Polygon":
                continue
            gap["buildings"].append([round(h, 1), round(floor, 1), index, flat(footprint.exterior.coords[:-1])])
    print("gap buildings", len(gap["buildings"]), "London rows", len(drawn), "edge", len(gap["edge"]))
    Path(__file__).with_name("gap.json").write_text(json.dumps(gap, separators=(",", ":")))
    sys.exit(0)

for line in area["lines"]:
    if "q" not in line: continue
    x, z = line["q"][:2]
    if abs(x) > 14500 or abs(z) > 14500 or line.get("tunnel"):
        continue
    if line["k"] == "road" or line.get("bridge"):
        road = s.LineString(decode(line, 3)).simplify(13)
        data["roads"].append([int(line.get("bridge", 0)), flat(road.coords)])

for key in ('buildings', 'roads','land', 'parks'):
    print(key, len(data[key]))
if "--context-only" not in sys.argv:
    Path(__file__).with_name("map.json").write_text(json.dumps(data, separators=(",", ":")))
print("context buildings", len(context["buildings"]))
Path(__file__).with_name("context.json").write_text(json.dumps(context, separators=(",", ":")))
