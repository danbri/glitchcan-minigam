# First contact in the aisle

Open gait failure on `55a7aacd`. This is a diagnostic branch. No app change.

## Reproduce

Run in `lucidleangoose/` with Node 24.22.3. The first two commands verify the
existing 72 pairs against the [published control](walker-response.json).
The third command compares the two arrival times for all 48 crossings.

```sh
node scripts/walker-response.mjs > /tmp/control.json
cmp /tmp/control.json docs/people-body/walker-response.json
node scripts/walker-response.mjs --arrival > /tmp/arrival.json
```

Use seeds 9, 12, 23 and 41. Walk with free hands and carrying at 60, 72
and 90 Hz. The [original trial](aisle.md#one-impact-for-one-crossing)
introduces the player at four seconds. Record that point. Replay with
the player one second earlier, starting 1.65 m back on the same line.
Keep that line fixed as the walker responds. Stop the walker at five
seconds and remove the player at 5.5 s. Observe until seven seconds.

`firstMm` measures the position correction on entry, after the planned
motion. `laterMm` gives the peak on subsequent steps with the player present.
`firstReset` is the zero-based simulation step of the first recovery in the
live run, or null. `falls` gives the recovery count for each member of the pair.

| Direction | Entry time | Pairs | Peak entry correction | Peak later correction | Smallest parcel gap | Pairs with a reset |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| West (−1) | 4 s | 24 | 125.9 mm | 18.0 mm | 170.2 mm | 0 |
| West (−1) | 3 s | 24 | 0 mm | 12.9 mm | 123.4 mm | 0 |
| East (+1) | 4 s | 24 | 0 mm | 32.6 mm | 81.2 mm | 0 |
| East (+1) | 3 s | 24 | 0 mm | 29.2 mm | 228.9 mm | 8 |

Every four-second westbound encounter starts in overlap. The largest jump
is seed 41 at 90 Hz, with and without the parcel. Both arrival times give
one bump per crossing. In the earlier eastbound run both members of eight
pairs reset once, including both load states. Seed 23 resets at steps
319, 378 and 475 at 60, 72 and 90 Hz respectively. Seed 41 resets at
step 331 at 60 Hz. The failure occurs 0.25–0.52 s **after the stop order**.

## Next replay

Start with seed 23 at 72 Hz. Log the support foot, ground reaction, pelvis
height, yaw, steering and recovery threshold either side of step 378.
Compare the two start times. Keep the original appearance case. A real
player can still enter a walker during a scene transition. Keep the player
fixed under the collision solver and check both walk directions after a fix.
