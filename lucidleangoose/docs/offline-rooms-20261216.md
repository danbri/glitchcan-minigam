# Titan rooms in a single file · 16 December 2026

[Download Lucid Goose](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/Lucid-Goose.html).
Try the Titan market, then go to Cold Tap.

## Why the first market check missed a room

The offline file in 650310a could start the market and present two
frames. With only the document available it repeatedly requested
`titan-room-coldtap-CqWO80xw.js`. The room manager catches a failed
load and retries. A view of the door was possible with no interior.

The normal Vite build splits four room fields, the sound module and
the benchmark code into separate files. Some chunks import the entry
module back. The old packer copied only that entry into the HTML.
These scripts were separate from the embedded data and the existing
Ink and Magpie import maps.

In 9aad57b the packer asks Vite for one extra in-memory build with
`inlineDynamicImports`. It checks that there is one entry chunk with no
other chunk imports. The web build stays split. Build and pack from
the same checkout without changing the source between commands.
This adds a build step inside the offline command and moves code
that was lazy into the standalone module. We did not measure its
effect on launch time or test every tool and sound.

## Repeat the check

Run from `lucidleangoose/` with dependencies installed, in a clean
worktree. The temporary file can be outside the web build.

```sh
npm run build
node scripts/offline.mjs /tmp/Lucid-Goose.html
CHROMIUM=/usr/bin/chromium node scripts/offline-browser.mjs /tmp/Lucid-Goose.html \
  cold_tap low_orbit_bar lantern_cellar warmhouse_club
```

Chromium 156.0.8078.79 ran with software WebGPU at 390 × 400. Navigation
to a local `file://` URL was blocked by the managed browser. The test
supplied just the HTML under a test HTTPS origin with networking off.
It rejected all other HTTP requests. This checks the contents of the
file. Opening it from disk in a normal browser still needs a check.

For each room, require its id in `stats().rooms.loaded`, a field with
more than ten shapes inside the room group, two lights with positive
power, and two submitted frames. Check for page errors and extra
requests. In a separate run, `#titancity?place=market_1&tier=phone`
presented two frames and requested only the document.

| Room | Shapes | Lights | Frames | Other HTTP requests |
| --- | ---: | ---: | ---: | ---: |
| Cold Tap | 73 | 2 | 2 | 0 |
| Low Orbit | 74 | 2 | 2 | 0 |
| Lantern Cellar | 74 | 2 | 2 | 0 |
| Warmhouse | 144 | 2 | 2 | 0 |

No page errors. The repeated build at e37482f matched the tested file
byte for byte. It grew from 24,231,573 to 24,370,871 bytes, below the
24 MiB limit of 25,165,824. SHA-256 of the HTML is
`df2a2ebb4424747879a6a967d58026865760781b80a7020d92f84b60971e6dec`.
The other files in the web build were unchanged.

The 53 focused tests all passed. The earlier 1,209 tests were on the
crowd release before this packaging change.

```sh
node --test --test-isolation=none tests/{titan-rooms,bench,budgets,crowd-sdf,pack-distance,field-mode,field-portable}.test.js
```

## Ana is not in the offline file · 24 December 2026

The packer does not take the files of Ana (program, networks, hair, skin, clothes; the muscles and bones are 8.5 MB more), so
`#ana` in the offline file cannot start. Until 24 December it said only "Failed to fetch"; now it says that she is not in the copy
and gives the address. To bring her in, the packer needs her files and a larger limit than 24 MiB: at build J the file has 24.92 of
25.17 million bytes, so there is room for only 0.25 MB. The old orchard scan alone takes about 3 MB of it.
