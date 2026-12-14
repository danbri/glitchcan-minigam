# Owner notes: headset modes, the dragon, and Moglob (2026-12-14)

The owner's report, after the Quest 3 test in `quest3-vr-findings-20261214.md`, written as a record.

## Headset (Quest 3, Lucid Goose version 28)

- The real VR modes did not always work. The Codex session then made a separate headset scene browser, worked with
  the X, Y and A buttons (`src/engine/xr-menu.js`, `src/engine/world-xr.js`). That browser does not give access to
  most of what Moglob can do (see below).
- The owner has not yet seen the dragon in Canary Wharf in the full 3D (stereo) view on the Quest.
- The dragon (Squibb) was the worst scene in the Quest browser. Its judder made the whole Meta system interface
  unstable, not only the page.

Interpretation (not measured): when the Meta interface itself judders, the page's GPU work is probably delaying
the system compositor, which shares the GPU. Long single GPU submissions (the dragon's raymarched fields, two eyes)
are the likely cause. This makes a limit on the length of each GPU submission a comfort requirement, not only a
speed target: split the raymarch into smaller passes or tiles, and keep each submission well under one display
frame (13.9 ms at 72 Hz). Confirm with GPU timestamps on the device before changing code.

## Moglob (formerly "Docklands"; now the whole planet)

Live: https://danbri.github.io/londat/docklands/ (source in danbri/londat, `cwplans/`).

- Moglob flies anywhere on the planet. It also has tools to manage many related GitHub data repositories.
- Styles: the main Map view; an isometric toy-town look; a pen-plotter style; and the inverse of the plotter style,
  shown with simulated cathode-ray-tube blur.
- London coverage includes a knowledge graph built with `@factoidal/core`.
- Places with more data: the UK (basic road network), Berlin, Stuttgart, Sarajevo, León (Spain).

### iPhone screenshots, 2026-12-14 17:47–17:51 (WebGPU globe)

| Image | View | Status line |
| --- | --- | --- |
| [UK roads](img/moglob-iphone-uk-roads-20261214.jpg) | Great Britain and northern France, road network | "memory is short, so lighter detail (tier 1 of 2)" |
| [Sarajevo, 5.7 km](img/moglob-iphone-sarajevo-5km-20261214.jpg) | 43.8526° N, 18.3737° E, Stari Grad | 3.0 ms to submit a frame, 71 patches, 319,794 triangles |
| [Sarajevo, 1.6 km](img/moglob-iphone-sarajevo-1km-20261214.jpg) | 43.8510° N, 18.3814° E, buildings at night | 2.0 ms, 74 patches, 391,688 triangles |
| [León, 1.5 km](img/moglob-iphone-leon-20261214.jpg) | 42.5956° N, 5.5678° W, Casco Histórico | 5.0 ms, 86 patches, 456,311 triangles |

The last three show "restarted after the last visit ran short of memory, so lighter detail". So on the iPhone,
Moglob's limit is memory, not submit time. Submit time is CPU time to encode a frame, not GPU time.

## Consequence for the headset work

The headset path should give access to Moglob's own views and styles (fly anywhere, the four styles), not only a
fixed list of scenes. The Quest work in `quest3-vr-findings-20261214.md` (keep the viewpoint fixed unless the user
moves, depth-based reprojection, shorter GPU submissions) applies to Moglob in stereo as well.
