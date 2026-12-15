# Docklands in Lucid Goose

Open `#london` for a daylight view of Canary Wharf and the Thames. Choose **Aerial** for the overhead district view and **River** for the Thames. They also have direct routes `#london?view=aerial` and `#london?view=river`. Select **Patrol with Squibb** or open `#patrol` to fly over Jubilee Park. Use **Flight** to jump to a [chapter](DRAGON.md) or return to the full walk. The skyline icon returns to the district view.

The pavilion and tower landings use mapped footprints 147 and 248. The summit at One Canada Square uses the pyramid of footprint 1457. A small [steel perch](src/worlds/crown-perch.js) added for the dragon provides a landing surface at the apex. This is an illustrative addition in patrol mode. The altitude readout measures the character’s height above the quay, rounded to metres.

The [674 m circuit](./src/worlds/patrol-route.js) follows mapped streets and crosses the open western plaza toward One Canada Square. It rounds corners and offsets the centreline for the dragon’s wings. The route is animated and unsuitable for real-world directions.

## Night from Greenland Pier

[View Canary Wharf from Greenland Pier](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=pier&time=night&clear). Tap once to restore the controls. From the regular Docklands skyline, **Night** moves the camera to the pier. **Day** keeps your viewpoint. Cycle through **Skyline**, **Aerial**, **River** and **Pier** or use `#london?view=aerial&time=night` to go straight to the aerial view. The eye icon hides the controls.

An anonymous CC0 photograph taken from Greenland (Surrey Quays) Pier informed the camera, colours, crown lighting, two cranes and navigation marker. The [pier view](src/worlds/greenland-pier.js) uses an estimated eye height of 4 m and a 17.37° vertical field of view at the original 4:3 aspect ratio. The position is adjusted to sit on the water side of the simplified shore. The 3D buildings and individual lit rooms continue around the corners as you orbit. Geometry for the temporary works is an estimate. Lighting, weather, aircraft and boats are simulated.

The WebGPU facade shader groups windows into suites, varies the blinds, and accounts for viewing angle and pixel coverage. The river breaks up a planar reflection with moving ripples. The full renderer adds optical diffusion around highlights. Lite uses a less expensive approximation for distant river lights and skips that extra pass.

## Crumble on the street

Choose **Crumble** from the skyline or the **Flight** menu. Open `#crumble` for street level or tap **Wide** for a view from above. This is a separate patrol from Squibb. Foxes and gulls share the scene. Crumble is a knuckle-walking ape giant with a glowing silver saddle of hair. Select **Stomp** to stop the walk, raise both arms and strike the pavement. A heavy footfall also shakes nearby trees.

Crumble moves by muscle contraction ([docs/crumble-c-anatomy-20261215.md](docs/crumble-c-anatomy-20261215.md)). The [anatomy](src/engine/characters/anatomy.js) simulates bones with joint limits, Hill-type muscles commanded by a central pattern generator, tendons and fat on XPBD links; the [body](src/worlds/crumble-c-body.js) lists the bones, 29 muscles and 8 fat pads. Every primitive of the [field](public/wildlife/crumble.json) (67 near, 25 [far](public/wildlife/crumble-far.json)) is placed from that body each frame. The `hair` finish draws short scrubby hair in Turing and Perlin patterns. The [street controller](src/worlds/crumble.js) advances the route in metres. It schedules a challenge after 9.5 seconds and every 19 seconds thereafter. The camera, ground effects and route live outside the field.

Open `#crumble?nodes=map` to edit the field graph. Select **Apply** to update the walking actor. To regenerate the model run `node scripts/fields/crumble.mjs`.

Open `#crumble?senses` to inspect the current speed, position, impact and nearby actors. A local controller can request a stomp with the [agent API](AGENTS-CONTROL.md).

### Bramble on the move

Bramble trots ahead of Crumble on the same circuit. Watch his ears and head as the giant stops to stomp. **Bramble** switches the tracking camera to the donkey. **Crumble** returns to the shared street view. Both actors continue moving while you switch.

The [street rig](src/worlds/bramble-body.js) reuses Bramble’s expressive portrait and adds the barrel, tail, articulated legs and hooves. His diagonal trot follows the distance travelled. Open `#crumble?view=bramble&nodes=map` to edit the complete field. Search for **Hoof** and use **Startle** to preview his reaction. **Apply** edits the street donkey independently of Crumble and the Voice Studio portrait. Export his JSON or S-expression to keep the changes.

## Wildlife in Jubilee Park

Open **Foxes** or **Gulls** in World 2, or use the same links under **Flight** on patrol. **Wide** follows the path from further back. Drag to orbit either animal. Use the building icon to return to the skyline.

| Subject | View | Edit in Nodes | Portable field |
| --- | --- | --- | --- |
| Red fox | `#fox` | `#fox?nodes` | [S-expression](public/wildlife/fox.sexpr) · [JSON](public/wildlife/fox.json) |
| Herring gull | `#gull` | `#gull?nodes` | [S-expression](public/wildlife/gull.sexpr) · [JSON](public/wildlife/gull.json) |

The field defines the shapes, colours, symmetry and connections to motion channels. The [fox](src/worlds/fox-pose.js) and [gull](src/worlds/gull-pose.js) drivers supply separate left and right joint values. The [controllers](src/worlds/wharf-life.js) move the animals along authored paths in local metres. A rustle makes a fox stop, listen and run. A swoop banks the gull and lowers its flight path by up to six metres. On the pavilion, use **Take off** to shorten the rest.

The [Docklands scene](src/worlds/wildlife.js) creates two independent actors per species. Both sets of actors also run during patrol. The street animals react to nearby Squibb. The detection radius grows when Squibb breathes fire. Hiding the dragon in Layers removes this stimulus. The paths are illustrative and can overlap during jumps between chapters. They use proximity sensing without general pathfinding.

Each fox uses 96 SDF primitives in 36 regions and each gull uses 125 in 32 regions. The renderer skips detailed wildlife beyond 120 metres. Another [70 distant gulls](src/worlds/wharf-flock.js) share five instanced mesh draws. They scatter near Squibb and regroup.

Use **Layers** to expand or solo parts of each animal. In **Nodes**, select **Body** for the underlying field or **Motion** to test the controller in place. **Apply** updates both animals of that species for the session. Download JSON or S-expression to keep your edits. Drop a saved definition into Lucid Goose to revisit the animal. To regenerate the supplied files, run `node scripts/fields/fox.mjs` and `node scripts/fields/gull.mjs` from the project directory.

## What the scene shows

The [londat Docklands](https://danbri.github.io/londat/docklands/) export dated 3 October 2026 supplies two local map layers.

- [map.json](./public/london/map.json) contains 1,576 building and building-part outlines, 1,950 street and bridge paths, 372 park polygons and the river and dock edges.
- [context.json](./public/london/context.json) adds 6,013 simplified buildings in one draw. The selection reaches about 3.5 km where data exists. Coverage ends 2 km north and 2.35 km east of the origin.

The [WebGPU materials](./src/engine/gpu-facade.js) blend daylight, sky reflections and nearby building silhouettes with procedural glazing, cladding and paving. A [colour aerial mosaic](./public/london/rgb2008.jpg) supplies ground colour and some roof tones. Londat combined 40 cm Environment Agency photography from 2007–08 at 3 m per pixel. Earlier roads, roofs and shadows can show through where the district has changed.

The scene uses a flat quay, simplified footprints and a mix of measured and estimated heights. Street furniture, vegetation, façade details, reflected surroundings and traffic are illustrative. Daylight, water and aircraft follow the simulation, with no live weather, tide or tracking feed.

## Add a geographic overlay

`public/london/landmarks.geojson` contains editable geographic pins. Longitude comes first. The optional `anchorM` sets the label's height in metres above the scene's water plane and defaults to the pavement height of 3.8 m. The three included points use Wikidata identifiers, with anchors chosen for the rendered buildings and pier.

```js
import { londonPins, projectLondon } from './src/worlds/london.js'

const { geo } = await fetch('./london/map.json').then(r => r.json())
const observations = {
  type: 'FeatureCollection',
  features: [{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [-0.019498, 51.5049022] },
    properties: { title: 'One Canada Square', detail: '235 m', anchorM: 240 }
  }]
}

for (const marker of londonPins(geo, observations)) world.pin(marker)
const position = projectLondon(geo, -0.0286915, 51.5052001, 7)
```

Use the returned position with `object.position.fromArray(position)` for a world-level mesh, SDF or splat. The map's local projection approximates OSGB36 in this district. It is centred on easting 537550 and northing 180300, with positive X east, positive Y up and negative Z north. Each world unit represents 10 metres. The map geometry inside each layer is authored in metres and its root applies that scale. The point adapter skips non-points, invalid coordinates and observations beyond 1.85 km from the origin, even where the outer skyline continues.

## Rebuild the extracts

With Python and Shapely 2.x installed, run from the project root.

```sh
curl -fL https://danbri.github.io/londat/cwplans/docklands/data/area.js -o /tmp/docklands-area.js
python public/london/extract.py /tmp/docklands-area.js
```

Append `--context-only` to regenerate just the outer buildings. The script leaves the aerial JPEG and landmark pins unchanged. Check the origin and source dates before mixing newer exports with these assets.

Map data [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Both adapted databases are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Aerial photography 2007–08 and LiDAR © Environment Agency, [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Landmark facts via Wikidata, CC0. See [credits and sources](./public/london/credits.txt).
