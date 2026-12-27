# Snapshots of test builds

A snapshot is a frozen test build that the owner can open before the work is in the app. It is not the platform: work goes on in `src/` and `app/` ([one platform](../docs/one-platform.md)).
Owner, 2026-12-24, about speaking Ana, verbatim: "Again and again you withold test builds that would be useful for me to see. Post it as a standalone snapshot asap".

| snapshot | open | source | known |
|---|---|---|---|
| `ana-speaks-1` | https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/ana-speaks-1/#ana?do=speak&view=face | branch `wip/ana-speaks`, build of 20:38 UTC, 2026-12-24 | without the body design of 20:25 UTC; the voice is a frozen copy in `voice/`; other worlds of the menu have not all their data. Record: `docs/ana-speaks-20261224.md` on that branch |
| `ana-speaks-2` | https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/ana-speaks-2/#ana?do=speak&view=face | branch `wip/ana-speaks-merged`, 2026-12-24, 21:09 UTC | with the body design of 20:25 UTC; the voice is a frozen copy; only Ana works; the independent checks are not done |
| `claudio-1` | https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/claudio-1/#moglob?view=claudio | [adb485d65](https://github.com/danbri/glitchcan-minigam/commit/adb485d65) · 27 December | Jubilee Park. Some collisions still occur. No river boarding or network clients. Other scenes omit data. |
| `estuary-hall-1` | https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-1/ | [Estuary Hall](../src/estuary) · 27 December | WebGPU only. Three clothed Anas share muscle physics. Seven animals use simplified steering. No learned bin policy or soft tissue in this scene. |
| `estuary-hall-2` | https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-2/?view=apple | [Estuary Hall](../docs/estuary-hall.md) · 27 December | Physical apple, live grip and release, whistle and crosswind. Animals use planted steps on level ground. The reach is specific to the counter. |
| `estuary-hall-3` | https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-3/?view=apple | [Experimental controller and trials](https://github.com/danbri/glitchcan-minigam/blob/wip/estuary-intent/lucidleangoose/docs/estuary-intent.md) · 27 December | A second attempt checks fruit height. Walk requests short steps. No crouching. Rebuilt after a workspace outage, final WebGPU pass pending. |
| `estuary-hall-3b` | https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-3b/?view=apple | [Experimental controller and trials](https://github.com/danbri/glitchcan-minigam/blob/wip/estuary-intent/lucidleangoose/docs/estuary-intent.md) · 27 December | Wider floor coverage, front view of the walk and portrait framing. Same physics as 3. Projected coverage checked, final browser run pending. |
| `estuary-hall-3c` | https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-3c/?view=apple | [Source and tests](https://github.com/danbri/glitchcan-minigam/blob/wip/estuary-intent/lucidleangoose/docs/estuary-intent.md) · 27 December | Use this one. Corrects the direction of the head turn in 3 and 3b. A low fruit can trigger stepping, no squat or floor grasp yet. Final GPU retest pending. |

Delete a snapshot when its work is in the app and the owner agrees.
