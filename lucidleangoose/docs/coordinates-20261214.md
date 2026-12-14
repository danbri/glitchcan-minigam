# Coordinate systems in Lucid Goose (2026-12-14)

Owner, 2026-12-14: "Metres are metres. Normalize to a named default of wgs_84 or offer additional named coordinate
systems eg for Ordnance Survey data."

## Rule

Positions that leave or enter the engine (agent tools, reports, URLs) are in a named coordinate reference system
(CRS). The default is WGS 84. Inside the engine, geo-referenced worlds draw in a scene frame; that frame does not
appear in the tool interface unless a caller asks for `crs: "local"`.

Code: [`src/engine/crs.js`](../src/engine/crs.js) (named CRS, WGS 84 <-> British National Grid),
[`src/engine/geo-frame.js`](../src/engine/geo-frame.js) (WGS 84 <-> scene frame), the tools in
[`src/engine/webmcp-world.js`](../src/engine/webmcp-world.js). Tests: `tests/crs.test.js`, `tests/webmcp-world.test.js`.

## Named systems

| Id | Aliases | Axes | Use |
| --- | --- | --- | --- |
| `EPSG:4326` | `wgs84`, `wgs_84`, `4326` | lon, lat (degrees) | Default. GPS, OSM, Moglob, the globe. |
| `EPSG:27700` | `bng`, `osgb`, `osgb36`, `27700` | easting, northing (metres) | Ordnance Survey data (OS Open data, OS NGD, Bristol trees). |
| `IAU_2015:60600` | `titan`, `iau:60600` | lon (east-positive), lat (degrees) | Titan planetocentric, sphere 2,575 km. Drift City (`#expedition`) only; see [drift-convergence-20261214.md](drift-convergence-20261214.md). |
| `local` | `scene` | x east, y up, z south (metres) | The engine's scene frame. Internal; not stable between versions. |

Heights: `height_m` is metres above ODN (Ordnance Datum Newlyn). `ellipsoid_h_m` (WGS 84 only) is height above the
WGS 84 ellipsoid.

## The scene frame

Origin One Canada Square, National Grid E 537550 N 180300, ODN 0. x is grid east, z is grid south, y is up. It is a
plane tangent to the ellipsoid at the origin, rotated and scaled to fit the National Grid
(`DOCKLANDS.model` in geo-frame.js). Fit error 0.086 m inside the Docklands box. So for a scene point:

    easting  = 537550 + x
    northing = 180300 - z

This is the relation that `crs: "EPSG:27700"` uses for scene positions, and that `go_to` uses for `easting` and
`northing`.

## Accuracy

- National Grid projection (Transverse Mercator on Airy 1830): matches the Ordnance Survey worked example (Caister
  water tower, "A guide to coordinate systems in Great Britain") to better than 1 mm, both ways.
- WGS 84 <-> OSGB36 datum: the published 7-parameter Helmert transformation, about 5 m in Great Britain. OSTN15
  (cm level, a grid file of about 15 MB) is not included. Measured at One Canada Square: the Helmert result is 1.85 m
  from E 537550 N 180300.
- Scene frame vs the National Grid relation above: inside the Docklands box, 0.086 m (the fit). Out to 40 km, the
  difference from the Helmert result is 0.2 to 3.4 m, which is inside the Helmert error, so the scene relation is not
  worse than the datum transformation there.
- Height above ODN: WGS 84 ellipsoid height minus a constant geoid separation (45.448 m, the value at the origin).
  The geoid varies by about 1 m across London; more beyond. OSGM15 is not included.

## Not done

- OSTN15 and OSGM15 for cm-level conversion to the National Grid and ODN.
- Other national grids (for the Moglob cities outside Great Britain: Berlin, Stuttgart, Sarajevo, León), for example
  ETRS89 / UTM (EPSG:25832, 25830, 25834). The registry in crs.js takes new entries; each needs a transform and a test.
- Moglob's own API (danbri/londat `docklands/api.js`) still takes `east_m` and `north_m`; it should take the same `crs`.
