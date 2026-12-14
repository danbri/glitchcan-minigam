# Time systems and place layers (design, 2026-12-14)

Status: design. Implementation is in progress (see the end).

## Owner direction, 2026-12-14 (verbatim)

> I looked at our webmcp book
>
> "set_time takes a lighting name, not an ISO 8601 time: no world here has a clock."
>
> This is not true. It is a fictional region of multiverse but set on a real world for which earth humans already
> have need for temporal record keeping. Similarly on earth we have complexities eg Pangea times or origin of life,
> or formation of earth, etc.
>
> In practice we may always want interactive scenes, docs, experiences etc where it is more important to attend to
> emotional, historical, artistic. entertainment or imaginary considerations than to demand that all "places" eg
> bars, homes, ... castles etc map perfectly to agreed spacetime regions. In moglob this might manifest as users snd
> communities making placelike addons akin to KML. We have dabbled in this for "viz of a planning application"
> scenarios already in Moglob, the jpmorgan proposed building design, a kml-like model layer. Such things might come
> in as feeds or W3C LWS pods.

## 1. Time: named time systems, as named coordinate systems

Positions already name their CRS ([coordinates-20261214.md](coordinates-20261214.md)). Times get the same
treatment: a time value names its time system, and a result says which system it used and whether the value maps to
a real instant.

| Time system | Value | Maps to an instant? | Use |
| --- | --- | --- | --- |
| `iso8601` (default in Earth worlds) | ISO 8601 with Z or an offset; a time with no offset is the wall-clock time of the place; `now` | yes | Docklands, Moglob. Same form as Moglob's `set_time` (londat `docklands/api.js`). Sun and sky follow from the instant and the place. |
| `geologic` | years before present, or a named interval (for example Pangaea, about 335 to 175 Ma; formation of the Earth, about 4.54 Ga) | yes, with large uncertainty | Deep-time scenes. A world must say what it can show for that time; today none can, so the engine refuses with that reason, not with "no clock". |
| `titan-utc` | ISO 8601 instant | yes | Drift City as a place on Titan: Titan's real day (15.95 Earth days, one orbit of Saturn) and Saturn's year (29.46 Earth years) give sun and Saturn positions. |
| `titan-settler` | the settlers' calendar of the Drift stories | no (story time) | The Org's calendar. Its confusion of Earth, Saturn and Titan years is a story element (the "calendar bug" in the `drift-city` skill), so the engine must keep it as the story has it and not "correct" it. |
| `lighting` | day, dusk, night, snow | no | A mood or look, chosen for emotional or artistic reasons. Valid in every world that has looks. |
| `narrative` | a named moment of a story or scene ("the night of the flood", "before the shop opened") | no | Scenes, documents and experiences where the story matters more than an agreed instant. |

Rules:
- A result always gives `time_system`, the value as given, and `instant` (UTC ISO 8601) or `instant: null` with the
  reason (story time, a look, no data).
- `set_time` with an ISO 8601 value in an Earth world computes the sun position at the view's place and sets the
  look from it (the current worlds have day and night only; dusk and finer light come later). It reports the sun
  elevation it used.
- A refusal names what is missing (no data for that epoch, no clock in this story), never "no clock" for a real world.

## 2. Place layers: places that need not match agreed space-time

Communities and people add places as layers, as KML does, and as Moglob already does with:
- the KML layer (londat `docklands/layers/kml.js`, `?kml=`, "My KML" feeds),
- the hosted model layer for planning proposals (londat `docklands/layers/riverside-south.js`, manifest version 1:
  `model`, `longitude`, `latitude`, `altitude`, `altitudeMode`, `heading`; shown only for years from 2026 with the
  note "Indicative geometry, not measured or approved"). The proposed JPMorgan building design is in this layer.

A place layer item has:
- **where**: a geometry in a named CRS (WGS 84 by default), or no geometry at all (a place that is only in a story),
  or a geometry that is knowingly approximate ("somewhere near the river").
- **when**: an interval in a named time system (above), or none.
- **status**, shown to the person, never hidden: `existing`, `proposal` (planning application), `historical`,
  `reconstruction`, `artistic`, `fictional`, `memory`. The engine labels anything that is not `existing` so nobody
  takes a proposal or a story for a fact.
- **content**: name, text, a glTF model, an SDF character or scene (Lucid S-expression), a splat, media.
- **source and licence**: the feed or pod it came from, the licence, the credit line.

Format: KML import (as Moglob), and a JSON-LD manifest with an inline `@vocab` only (repository rule: no remote
`@context`). Parse and query with `@factoidal/core` (repository rule).

Sources:
- static files hosted with the page;
- feeds (Atom, RSS, ActivityStreams collections) that list layer items;
- W3C Linked Web Storage (LWS) pods, read with the person's own login; the page fetches only after a tap (londat data
  policy) and never sends the person's location out.

Ethics (glitchcan-minigam `CLAUDE.md`): personal places (homes, memorials, named people) come only from the person
or community that owns them, with consent, and never from a public dataset's personal fields. The Bristol trees
rule stays: no sponsorship or memorial fields in any layer.

## 3. Steps

1. `set_time` with `time_system` and ISO 8601 instants in Docklands and Moglob (sun position from the instant and
   the place); `lighting` everywhere; refusals that name the missing data. Same form in `get_view` (`time`).
2. A place-layer module in Lucid Goose: KML and the manifest above; status labels; the Moglob proposal layer (the
   riverside-south manifest) as the first test, loaded from the same host as the page.
3. Feed and LWS pod sources, after a tap.
4. `titan-utc` and `titan-settler` for Drift City (with the owner's answer to the open question in the `drift-city`
   skill: which "Titan year" the story's 100 years are).
5. `geologic`, when a world can show deep time.
