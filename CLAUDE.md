# CLAUDE.md - Guide for 🐥 Minigames

Only report to me in ASD-STE100 Simplified Technical English.
<!-- Rebuild trigger: 2025-10-22 14:30 UTC -->
<!-- Major revision 2026-06-10: stripped stale 2025 changelogs, corrected facts per docs/fable-audit/, added Data Ethics rule -->

## 🔗 ALWAYS GIVE THE FULL URL
When you name a page, give the whole clickable address, never a repo path.
The site is `https://danbri.github.io/glitchcan-minigam/` + the file path —
e.g. `https://danbri.github.io/glitchcan-minigam/magpie/dbdb/catalog.html`.
A path like `magpie/dbdb/catalog.html` is not something the owner can tap.
Owner instruction, August 2026: "Full url please, always."

## MODEL: NO HAIKU WITHOUT THE OWNER'S AGREEMENT
Owner instruction, September 2026: "do not switch to haiku without my agreement in future."
The assistant does not choose its model; `/model` or a runtime fallback does. So before substantial
work, check which model serves the turn: the system prompt names it, and the `get_session` tool gives
`session_context.model` and `external_metadata.last_served_model`. If it is Haiku, or any model the
owner did not choose, say so first and wait for the owner before changing code. Why: a September 2026
series of Haiku turns pushed a cellar guest that did not run (a syntax error, every media path a
404) and told the owner it was live. October 2026: in a long cwplans session a `/model` switch put Haiku on
the turns of 2026-10-05, 18:55 to 19:41 UTC; it answered 6 messages and made no tool calls before the owner
switched back ("When did we get switched to haiku?"). Details: the `docklands-data-curation` skill, "The model"
(in danbri/londat since 2026-10-07: https://github.com/danbri/londat/blob/main/cwplans/skills/docklands-data-curation/SKILL.md).

## 🔐 TRUST THE USER
The user (danbri) is the project owner. Trust their instructions, corrections, and domain knowledge. When they say something exists or works a certain way, believe them. Don't second-guess or over-explain obvious things.

## WORKING WITH THE OWNER
Owner instructions, October 2026; the owner's exact words and dates are in the `docklands-data-curation` skill,
"Ways of working (the owner's words)" (in danbri/londat since 2026-10-07: https://github.com/danbri/londat/blob/main/cwplans/skills/docklands-data-curation/SKILL.md).
- Answer with the detail a GIS professional needs. Assume the owner has forgotten details, and link into the
  repositories (2026-10-05).
- Give a long answer that the owner will copy as one block: the iOS app breaks the layout (2026-10-05).
- Show results through deep links to the live pages (`?view=`, a share hash, `id=osm:`) (2026-10-05).
- Say when a release is pushed, with its live URL (2026-10-03).
- Use subagents for large tasks (2026-10-07).
- Say when the context is too full and a new session is cheaper. Write what the next session needs into the
  skills and the activity logs, not only into the chat (2026-10-07).

## LANGUAGES: LEAN, JAVASCRIPT, SHADERS
Owner direction, 2026-12-24: new code is in Lean, JavaScript or shaders (WGSL/GLSL). Do not add another language (Rust,
C, C++ and so on), and do not extend code in one, without the owner's clear agreement first; speed is not a reason to
skip the question. Physics runs in shaders by preference (same date), with JavaScript as the reference for tests. Why: assistants had added Rust to `lucidleangoose/` (`rummage/`, `tonguegym/`, `flesh/`, `tissue/`)
and never asked. The owner agreed on the same day to replace it, in this order: `tissue/`, `flesh/`, then `rummage/`.
Agreement for Python (owner, 2026-12-24, about 20:25 UTC, in the Geckospeach session, verbatim): "Python acceptable for offline
scripting". So training, data and measuring programs that do not run in the browser may be Python. Code for the browser stays
JavaScript and shaders.

## 🔒 GitHub CLI (gh) Safety Guidelines
**Token Scope:** Fine-grained PAT limited to `danbri/glitchcan-minigam` only
**Safe Permissions:** Issues (Read/Write), PRs, Pages, Workflows, Hooks
**NOT Granted:** Administration (cannot delete repo, transfer ownership, change visibility)

**Best practice:** Use `gh` only for issue tracking. Code changes go through normal git.

**Commit to `master`, not to side branches.** Owner, 2026-11-03, verbatim: "I don't want things bured in claude/*
obscure branches, we will never see them again. USE /main ffs:) it is an experiment-friendly repo." (The default
branch here is `master`.) Pull with `git pull --rebase` first; other sessions push too.

**Save all work continuously; a container restart must lose nothing.** Owner, 2026-12-16, verbatim: "Update Claude.md
to ensure all agents save all work continuously eg to branches". Why: on 2026-12-16 at about 00:20 UTC the cloud
container restarted, every running agent stopped, and one agent's uncommitted work survived only by luck in its worktree.
Rules for every session and every subagent:
- Commit work in progress at least every 20 to 30 minutes and at every result (a measurement, a passing check, a
  finished file), and push it at once. Uncommitted files and the scratchpad (`/tmp/...`) are not saved.
- Finished work goes to `master`, as above. Work in progress that is not ready for `master` goes to a branch named
  `wip/<topic>` (for example `wip/geckopeach-fricatives`), pushed with `git push origin HEAD:wip/<topic>`. Never leave
  it only in a local worktree branch.
- A `wip/` branch is temporary, not a place to keep work: when the work lands on `master`, delete the branch
  (`git push origin --delete wip/<topic>`). In each report, name any `wip/` branch that still exists.
- Results that cost CPU time (judge transcripts, scores, tables) go into the repository with the work (small JSON or
  Markdown under the project's `docs/` or `research/` folder), not only into the scratchpad.
- A coordinator that starts subagents puts these rules in every subagent prompt.

**Show test builds early.** Owner, 2026-12-24, verbatim: "Again and again you withold test builds that would be useful for me
to see. Post it as a standalone snapshot asap". When a build runs and the owner can try it, publish it at once as a frozen
snapshot beside the live page (for Lucid Goose: `lucidleangoose/snapshots/`), send the full URL, and say what is not finished.
Do not wait for the last checks; they decide only about the live page.

**Write substantive work to `.md` files in the repo** (for example `docs/`), not only into the chat. Owner,
2026-11-03, verbatim: "make sure all the substantive work you do is serialized out in .md files for us e.g. in docs/
rather than left in chatlogs."

## 🚨 CRITICAL RULE: DATA ETHICS — REAL-WORLD DATASETS 🚨
**This repo uses real open data (Bristol City Council trees, ImageSnippets, OSM). Real data touches real people.**

**ABSOLUTELY FORBIDDEN:**
- Surfacing personal, memorial, or dedication content from datasets in games or generated content
- The Bristol tree inventory's `NOTES`, `SPECIES_NOTES`, `PLANTING_NOTES`, `SPONSORSHIP*`, and `PLANTING_FUNDER` fields are **OFF-LIMITS for game content**. Sponsored trees are frequently **memorial trees planted for people who died**. They are not game material, not "flavor", not "weirdness to mine".
- Any "obituary", memorial, or named-individual framing built on dataset records

**REQUIRED:**
- Game data payloads ship the minimum: `trees/tools/build-tree-data.mjs` exports ONLY coordinates, species name, and crown dimensions. Keep it that way. Any new field added to a game payload needs explicit owner approval.
- When in doubt about a dataset field: ask, don't ship.

**INCIDENT (June 2026):** An assistant proposed in-game "death notices"/"obituaries" using per-tree records (site names, planting data, sponsorship). Rejected by the owner. This rule exists so it never comes back.

**EXCEPTION — the Canary Wharf / Docklands project (cwplans), scoping, planning and prototyping phase only. Moved to
danbri/londat on 2026-10-07.**
Owner instruction, October 2026: "This is a special project and we will be suspending our normal
restrictions on personal org and address data while in the scoping, planning and prototyping phase."
- The project was `magpie/cwplans/` in this repository. On 2026-10-07 it moved, with its pages, tools, skills and data,
  to https://github.com/danbri/londat (folder `cwplans/`; owner, 2026-10-07: "Migrate docklands 3d map, data tools, lg
  etc from magpie/cwplans/* into londat repo."). The exception and its limits (licences, OpenStreetMap, website
  crawls, AIS, the data register, the dataflow rule), with the owner's words and dates, are now in the londat
  `CLAUDE.md`, "Data policy (the cwplans exception)": https://github.com/danbri/londat/blob/main/CLAUDE.md
- `magpie/cwplans/` here keeps only redirect pages to https://danbri.github.io/londat/cwplans/ (each keeps the query
  and the hash). History before the move: https://github.com/danbri/glitchcan-minigam/commits/7be94dc/magpie/cwplans
- The exception does not apply to any directory of this repository. The Bristol trees rule above is unchanged.
- OpenStreetMap use in this repository (trees/, magpie/ua17/, magpie/edot/maps/) is listed in the londat register,
  `osm_elsewhere_in_repo` (https://github.com/danbri/londat/blob/main/cwplans/DATA-REGISTER.md).

## RDF WORK: FACTOIDAL FIRST
Owner instruction, October 2026: "Please always try to use NPM Module Factoidal/core for RDF work, before falling back on
other software if needed." For parsing, SPARQL, ShEx/SHACL, canonicalisation and serialisation use `@factoidal/core`
(already in `node_modules`; `parse`, `query`, `graphs`, `serialize`, `shexValidate`, `shaclValidate`). Use rdflib, N3.js,
shex.js or others only when Factoidal lacks the feature, and say so in the tool header and the skill.
Known Factoidal faults and behaviours (BNODE() blank nodes dropped by `serialize()`, blank nodes renamed per query, no
default-graph view of named graphs) and their workarounds: the `cwplans-web-harvest` skill, "Factoidal notes" (in
danbri/londat: https://github.com/danbri/londat/blob/main/cwplans/skills/cwplans-web-harvest/SKILL.md). After an
upgrade run `node cwplans/tools/check-factoidal.mjs` in a londat checkout (prints STILL or FIXED for each).
The root `package.json` pins `@factoidal/core` ^0.33.0 and `packages/foafos/pod` pins 0.34.0 (2026-11-08) (updated from 0.11.0 on
2026-11-04, owner: "0.3.0 is out, please update accordingly" — 0.30.0 is meant; the shell's jsDelivr URL was already
0.30.0). Before that: 0.7.1 → 0.11.0 on 2026-10-22, owner: "Before progressing update Factoidal".

**JSON-LD: inline `@vocab` only.** Owner, 2026-10-22, verbatim: "Only use JSON-LD with @vocab uris, never @ context as
they require a successful network fetch before parsing can suceed". So a JSON-LD document here has
`"@context": {"@vocab": "<IRI>"}` and nothing else: no context document by URL, no shared context file. Factoidal
refuses a remote context ("loading remote context failed"), which is the failure this rule avoids. Example and check:
`inklet/finkapp/apps/*.jsonld`, `npm run apps:check`.

## 🚨 CRITICAL RULE: NO HACKPARSING 🚨
**ABSOLUTELY FORBIDDEN:** Manual parsing, regex parsing, or any string manipulation of INK content
**ONLY ALLOWED:** Real ink-full.js compiler and Story API
**VIOLATION COST:** Real money wasted, development time lost, 2am debugging sessions
**ENFORCEMENT:** Any hackparsing implementation must be immediately deleted and rebuilt with real INK engine
**EXCEPTION:** Only if User explicitly demands hackparsing for specific use case
**SCOPE NOTE (verified June 2026):** This rule is about INK *story structure*. Narrow regex extraction of FINK tags was a documented exception in the host-page engine; that engine was deleted in September 2026 (see FINK Player below) — do not bring the exception back.
**REMINDER:** We spent an entire evening until 2am purging hackparsing - NEVER AGAIN

## 🚨 CRITICAL RULE: DO NOT CASUALLY MODIFY SANDBOX CODE 🚨
**THE FINK SANDBOX IS SECURITY-CRITICAL INFRASTRUCTURE**

**INCIDENT REPORT (January 2026):**
Bagend2 loading got stuck at "Loading..." because sandbox code was "casually" modified:
- **The bug:** `fink-sandbox.js` line ~49: `uniqueData.join('\\n')` instead of `uniqueData.join('\n')` (that file was deleted with the host-page engine in September 2026; the story runner's capture frame and its `join('\n')` in `inklet/apps/storyrunner/storyrunner.js` carry the same rule)
- **The effect:** INK content blocks joined with literal "\n" text instead of newlines, breaking INK syntax structure
- **The symptom:** Stories stuck on "Loading..." - silent failure, no error message

**THE ACTUAL CORRECT CODE:**
```javascript
// CORRECT - actual newline character
const finkContent = uniqueData.join('\n');

// WRONG - literal backslash-n string, breaks INK parsing
const finkContent = uniqueData.join('\\n');
```

**RULES FOR SANDBOX CODE:**
1. **NEVER modify sandbox/iframe code without explicit user request**
2. **NEVER "clean up" or "improve" string handling in content extraction**
3. **TEST LOADING after ANY change** - even "harmless" refactors can break everything
4. **Character literals matter:** `'\n'` is NOT the same as `'\\n'`
5. **When in doubt, DON'T TOUCH IT**

## Project Overview
Browser-based minigames collection with WebGL fluid dynamics, interactive fiction (FINK), SDF rendering (Lucid), and research artifacts. Mobile/touch-focused interfaces. GitHub Pages deployment at https://danbri.github.io/glitchcan-minigam/

**Splat performance (Aug 2026, measured):** PlayCanvas's splat budget/LOD
system is driven by an octree that only the LOD format carries — with
`.compressed.ply` assets every knob of it is inert. `magpie/dbdb/splats/pack/lod/`
holds four-level pyramids; `npm run pack:lod` rebuilds. See the
`splat-discovery` skill before touching splat assets or blaming a scene for
being slow.

**THE FOCUS (owner's direction, July 2026):** the FINK game platform, the
minigames (drafts and sketches included), and the office suite — wrapped
behind **foafos** and the kernels in `packages/`: **`finkcore`** (story/data —
formerly `gcfink`, compat symlink kept), **`finkgame`** (the guest/minigame
SDK), **`foafos`** (the shell). `packages/` is a *served runtime location* —
the live site imports from it — not a build convention. Everything else in
the repo is a sibling project or a kept sketch, not the venture; when work
trades off, the platform wins. Map: `docs/foafos-core-map-20260726.md`.

**Accuracy ledger:** `docs/fable-audit/` contains a repo-wide audit (June 2026) of plans vs implementation, including `claims-register.md` — an adversarially-verified claims table. When this file and the audit disagree, check the register. When making confident *negative* claims ("X doesn't exist", "nothing links Y"), verify them with a recorded check first — roughly a third of such claims in the first audit pass were wrong.

**Skills — the convention, and how to keep it honest.** A skill nobody is
offered is a comment in a file: four Lucid skills sat in `lucid/skills/` for
nine days while every session was told this project had two, both about FINK.
So:

> **Skills live next to the code they describe, at `<area>/skills/<name>/`,
> and are symlinked into `.claude/skills/` so the runtime offers them.**

Co-located because a skill belongs to its subproject (extract `trees/` and its
skill goes too) and because the person editing the code is looking at the
right file. Symlinked rather than copied because two copies of a hard-won
lesson diverge and you will read the stale one. `.claude/skills/` is a pure
index: real directories for repo-wide skills, symlinks for co-located ones.
Claude Code picks up a new symlink **mid-session, without a restart** —
verified July 2026.

A skill's `description` must be 1,024 characters or fewer; the skill list cuts a longer one. `tools/check-skills.mjs`
does not yet measure a folded (`>-`) description: the `m` flag on its regex makes `$` match at the first line end, and
it has no length check. On 2026-10-07 six descriptions were still too long: docklands-sky, cwplans-feed-discovery,
cwplans-live-state, cwplans-construction, blender-station-models, cwplans-public-registers (all six are cwplans
skills, in danbri/londat since 2026-10-07, where they were cut to 1,024 characters or fewer that day).

    npm run skills:check          # every SKILL.md discoverable? malformed? dangling?
    node tools/check-skills.mjs --fix    # create the missing symlinks

| skill | home | reach for it when… |
|---|---|---|
| `container-improver` | `.claude/skills/` | you are about to write "this container has no X" — try installing it first; apt/pip/npm/cargo all work here. Also names the limits that are real (no GPU, no WebGPU, no `gh`) |
| `fink` | `.claude/skills/` | FINK platform + the foafos shell: file format, ink compilation, sandbox, capabilities, brokers, chrome, testing discipline |
| `glitchcanary` | `.claude/skills/` | story/game CONTENT — authoring `.fink.js`, episode linking, `# APP:` |
| `fink-validation` | `inklet/skills/` | validating `.fink.js` files from the command line in this repo or another: the three-tier ladder (Node with finkcore + inkjs, `checkfink --scan`, the story runner headless), the four defect classes and their fixes, "story loads but shows nothing", Pseudo-Ink |
| `nocliches-fink-authoring` | `.claude/skills/` | the PROSE of `.fink.js` stories and choice labels: the owner-adopted ban list of clichéd constructions and AI-default words, fixes, the interactive-fiction additions, scoring, the word scanner (`scan.mjs`); not structure or tags |
| `photo-novel` | `cozyverse/skills/` | the photographic graphic-novel chapters (Steeple Wyke): tap-safe ink patterns, the village memory, pictures, loops, sound and voices, costs, and what failed |
| `story-game-sync` | `inklet/minigames/skills/` | a story depends on an attached game: pause/play/resume `# APP:` guests vs Drift city's live in-page sync, what each cannot do yet, and the text route every world-only clue needs (no GPU, screen readers) |
| `moglob-tools` | `packages/foafos/skills/` | calling Moglob (app id `docklands`): all 25 tools with arguments, grants, refusals, limits, smooth flight in place of `go_to` jumps |
| `moglob-guide` | `packages/foafos/skills/` | serving a person in Moglob: requests to tool calls, tours, pace and motion rules (WCAG 2.3.3), stopping, changing only what was asked |
| `moglob-describe` | `packages/foafos/skills/` | turning `describe_view` and `/where` output into text fitted to a task and a reader; what the tools do not report; screen reader rules |
| `drift-city` | `drift-city/skills/` | `drift-city/` — the Titan city: build, seeing WGSL changes headless (Dawn on lavapipe, `tests/walkers.html`), the walker frame rule, the Titan design brief, the dorms |
| `edot-suite` | `magpie/edot/skills/` | the office suite at suite level — kernel capabilities, the 13 apps, 9 storage backends, auth, the 53-suite harness |
| `tanks-for-the-trees` | `trees/skills/` | `trees/` — the Bristol data pipeline, BNG↔world coordinates, `host.api`/`__tftt`. **Read its data-ethics section first** |
| `splat-discovery` | `magpie/dbdb/skills/` | Gaussian splats for `magpie/dbdb`: licence-checking source scans, cutting pack elements, LOD pyramids, honest cost measurement. **Read its licence section first** |
| `splat-catalogue` | `magpie/dbdb/skills/` | the asset store and the tools that fill it: pack.json vs subjects.json, hand-written vs derived, appearance tags, near-duplicate detection, catalog.html, and rendering fast with no GPU |
| `splat-style` | `magpie/dbdb/skills/` | how a splat LOOKS: runtime grades/stylisation, floater cull, crisping via `setWorkBufferModifier`; and what is offline-only (style transfer, upscaling, gap fill, densification). **Read its silent-failure section first** |
| `lam-face-pipeline` | `magpie/splatweb/skills/` | the LAM avatar face roster behind Pentulpa and the `demo-lam-*` treatments: converting a photo to a riggable Gaussian-splat head via a self-hosted LAM Space (`tools/lam-generate.py`), where source photos come from, roster wiring, attribution. **Read its ethics section first — synthetic faces only, never a real identifiable person** |
| cwplans skills (18: `docklands-data-curation`, `docklands-3d-page`, `docklands-sky`, `photo-view-reconstruction`, `blender-station-models`, `cwplans-*`) | danbri/londat `cwplans/skills/`, `cwplans/docklands/skills/` | the Canary Wharf / Docklands project, in danbri/londat since 2026-10-07: https://github.com/danbri/londat/blob/main/CLAUDE.md lists them |
| `geckopeach` | `geckopeach/skills/` | `geckopeach/` — the physically modelled browser voice (speech and song): LF glottis, normalised Kelly-Lochbaum tract with nose, articulator dynamics, vowel shapes trained on Hillenbrand 1995 formants, WebGPU formant search; checks, retraining, faults already found. Record: `docs/geckopeach-20261215.md` |
| `game-mcp` | `tools/game-mcp/skills/` | exploring or checking the running game without a new script: the project MCP server ("glitchcan" in `.mcp.json`) keeps one browser open and makes the hooks tools — stories, choices, the city's Titan coordinates, picks, window-menu actions, the bus, screenshots, WebGPU renders. States what the headless WebGL fallback cannot do |
| `ana-gpu-lab` | `lucidleangoose/skills/` | Ana's simulation on a rented Hugging Face GPU or in Node: setup that works, measured causes of slowness, ideas that did not help, costs, searches with short trials |
| `ana-holosuite` | `lucidleangoose/skills/` | read first for Ana, muscle commands, anatomy, WebGPU, Holosuite, training status and publishing weights |
| `camera-gestures` | `lucidleangoose/skills/` | any 3D view needs a camera, or a gesture feels wrong: the one gesture table, its limits in `nav-rules.js`, and the two implementations (places, figures). Do not write pointer code in a page |
| `lucid-scene-authoring` | `lucid/skills/` | scene JSON — primitives, CSG, transforms, `defs`/`ref`, params |
| `lucid-renderer-interop` | `lucid/skills/` | across Mayfly (WebGL/GLSL) and Stinkyfish (WebGPU/WGSL) |
| `lucid-rigging-and-physics` | `lucid/skills/` | `rig-evaluator.js`, the XPBD stacks, param uniforms |
| `lucid-animation-and-interaction` | `lucid/skills/` | time, looping, the timeline scrubber, camera/gesture |

**Edit the file at its HOME, never through the symlink's path in the index.**

**Lessons go in skills, not in code comments.** Owner instruction, August 2026:
"Don't store your lessons in code, use agentskills with frontmatter." A tool
header says what the tool does, how to run it, and which skill explains why;
the reasoning, the measurements and the mistakes live in the SKILL.md, where
they are discoverable, searchable and editable in one place. A 30-line essay at
the top of a .mjs is read by whoever opens that file and by nobody else.

Still with no skill, and deliberately not given a thin one: `magpie/edot`'s
editor internals (`magpie/edot/README.md` is thorough — the skill points at it
rather than duplicating), `magpie/elliott4130` (19 files, has eight docs of its
own), `spectro`, `palace`, `mudslide`, `thumbwar`, `hat`, `plenia`, `furbacca`,
`follyfx`. A skill written without verifying the code against it is worse than
none: it reads as authoritative.

**New model? Start here:** `docs/fable-audit/fable-notes-handoff-20260706.md` — a handoff written for models continuing this collaboration: how danbri works, the engineering norms, the edot architecture + current frontier, hard-won honesty/verification lessons, and a ranked roadmap. Read it once before your first change.

## FINK Player — Current Production Reality (host engine deleted September 2026)
**The production PAGE is `inklet/finkapp/index.html`. The ONLY story engine
is the boxed runner at `inklet/apps/storyrunner/` ("Finkosphere"), and an
ordinary visit boots it.**

That is the layer model in `docs/foafos-story-layering-20260730.md`: the shell
is level 0 and plays nothing (it does not even load the ink compiler); the
story runs at level 1, in a frame at an opaque origin, reaching the shell only
through capability-checked `story:*` verbs. The host-page engine
(`fink-ink-engine.js`, `fink-ui.js`, `fink-player.js`, `fink-navigation.js`,
`fink-sandbox.js`, `fink-utils.js`, the dev panel) and `?player=legacy` were
**deleted** (owner, September 2026: "Wtf do we want a legacy mode for? This
thing has never worked and we have zero userbase :) nuke the cruft, keep it
clean"). So was the frozen second copy in `inklet/app/` and `inklet6.html`.
Do not bring a second story engine back.

- Boot: `inklet/finkapp/foafos-boot.js`. `?story=` names the story; `?player=none` opens the shell with no story; `?app=<id>` opens one app; a root with `boot.story: false` opens its apps.
- `?story=` is a feature of this demo site, not a standard. Owner, 2026-10-22, verbatim, about https://danbri.github.io/glitchcan-minigam/inklet/finkapp/?story=/glitchcan-minigam/inklet/toc.fink.js#1309d18b-ca4bd4a2f : "This is an example fink foafos etc demo where the public url is allowed to specify initial ink file. This is not expected to be a standard; some sites will hardcode or otherwise constrain this." Do not design anything that needs a public URL to name the story.
- Links: `inklet/finkapp/fink-links.js` (`FinkLinks`) is the link-hash format for the shell; the runner keeps a byte-identical copy.
- Story rows in the launcher (`toc`, `audiodemo`) open a runner window on their story (`opens: 'storyrunner'` in `foafos-apps.js`).
- Tests drive a story through the runner frame's `window.__storyrunner` hooks; `inklet/finkapp/test/lib/story.mjs` wraps them (`openStory`, `goto`, `setVar`, `varOf`).
- A story must declare every VAR it uses and every knot it diverts to: nothing is injected any more (the old engine added `diamonds`, `mega_diamonds`, `keys`, `score` and an `_inventory` knot; `world-between-worlds.fink.js` now carries its own).
- `inklet5.html` never existed. Historic references to `toc-simple.fink.js`, `hampstead1.fink.js`, `bagend1.fink.js`, `jungle2.fink.js` are phantoms — the real files are the unsuffixed versions.
- Layered media path resolution (global base → story BASEHREF → file-relative fallback) is `resolveMedia` in the runner; the global base comes from `fink-config.js` through the shell.
- `inklet/demos/fink-namespace-preprocessor.js` exists but is NOT wired into the runner.
- Known-broken content (re-verified 2026-07-26): the Ukrainian story and Maple Hollow are **fixed**. Still true: Shane Manor compiles and links chess but full gameplay has never been played through (`shane_todo.md`).
- Worknotes: a six-review January 2026 campaign (`worknotes/`) is the best statement of open UX/a11y defects (breadcrumb visibility, loading progress, CSP, ARIA). Largely unaddressed.

### FINK engine architecture (DO NOT BREAK)
- `.fink.js` files contain `oooOO`...`` tagged template literal calls — **JavaScript, not text**. Loaded via script injection into a sandboxed iframe; content captured by the `oooOO` function and returned via postMessage. **Never parse them as text.**
- Real compiler only: `new inkjs.Compiler(finkContent).Compile()` then `new inkjs.Story(...)`. Vendored at `third_party/ink/ink-full.js` (version unrecorded in-file; tooling pins `inkjs ^2.3.2` in package.json).
- INK tags (`# IMAGE:`, `# FINK:`, `# BASEHREF:`, `# MENU:`, `# VIDEO:`, `# APP:`, `# LINKREL:`, `# ENTRY:`) are legitimate INK extensions used at story or knot level. `# APP:` replaced `# MINIGAME:` on 2026-10-22 (owner: "lets phase out MINIGAME: f)INK tag and just use \"# APP: \" as our preferred version"); the runner still reads the old name. Design: `docs/foafos-apps-20261022.md`. See `glitchcanary.md` and `docs/glossary.md`.
- **`#` starts a tag in ink**, so a URL in a tag CANNOT carry a fragment: `# FINK: x.fink.js#knot` is two tags and the fragment never reaches the runner. That is why the merged-content entry point is its own `# ENTRY:` tag.
- Reference implementation: `inklet/demos/hamfinkdemo.html`.
- Mandatory test after ANY player change: TOC loads → Episodes → Hampstead plays through, choice text labels visible, no console errors.

### FINK validation
- `npm run fink:check` (`inklet/tools/fink-check.mjs`) — offline story checker, no browser: real inkjs compile plus a breadth-first playthrough of the choice tree. Found (July 2026) that Hampstead's victory screen rendered NO text and a phantom choice, because `*** HAMPSTEAD ACHIEVED ***` at column 0 is three ink choices, not emphasis. Escape prose asterisks with `\*`.
- `inklet/validation/checkfink.mjs` — unified validator (.ink/.json/.fink.js), `--scan` flag, CI exit codes. There is NO `--report` flag. A `.fink.js` is captured in Node by finkcore and compiled; its old browser page ran the deleted host engine.
- Supporting: `unreachable_knots_tester.html`, `play-fink-cli.mjs`.
- The "fink-audit dashboard" (fink-audit/ folder, GitHub Action, rich metrics) was planned but **never built**. Treat it as an open proposal, not work-in-progress.
- Legacy problem: some FINK files contain AI-generated "Pseudo-Ink" that doesn't compile with real ink-full.js. Validate before trusting any story file.
- Finkiverse map: `docs/fink-ring-viz.html` is a working prototype fed by `inklet/tools/fink-graph.mjs` → `docs/fink-crawl-report.json`; linked from the generated crawl report.

## IMAGE DEPLOYMENT STRATEGY - STATIC FILES ONLY
GitHub Pages serves static files; no dynamic image selection.
- ✅ Create optimized images on disk; reference them directly in IMAGE tags; simple BASEHREF + relative paths (the Bagend pattern).
- ❌ No responsive-image JavaScript, client-side optimization, or device-conditional loading.
- Shane Manor: optimized JPGs **exist** in `inklet/media/shane/{mobile,tablet,desktop}/`. If touching Shane content, reference the optimized variants, not the large originals.
- **NEVER DELETE USER FILES WITHOUT EXPLICIT PERMISSION** — even apparent duplicates. User work has value and history that must be preserved.

## Tanks for the Trees (trees/) — June 2026
`trees/tanks-for-the-trees.html` — mobile-first phosphor-vector tank defence over real Bristol data. Completes the trees/ lineage (Tesla Dragon & MUSK dragon games, bigtrak/3dtanky tank prototypes, Tankoff CodePen).
- **Data (cached in-repo, reproducible):** `trees/data/bristol.osm.pbf` — the COMPLETE OSM Bristol extract (13MB, Geofabrik, ODbL) is the canonical source; `trees/tools/derive-layers.mjs` derives ALL OSM game layers from it offline (roads/water/greens/fabric-with-104k-buildings/pubs). The older `fetch-*.mjs` Overpass tools are superseded (kept for provenance; overpass-api.de needs a real User-Agent). Plus `elevation-bristol.json(.gz)` — 128×128 EU-DEM grid via `fetch-elevation.mjs`; `trees-bristol.json(.gz)` — 35,893 living trees / 115 species via `build-tree-data.mjs` (geometry + species ONLY — see Data Ethics rule above). Lesson (recurring): aggressive point-thinning silently deletes small features — Berkeley Square at 45m, terraced houses at 12m.
- Coordinates: BNG (EPSG:27700) → world x=E−358500, z=−(N−173500); vertical exaggeration 2.4× (`EXAG = 2.4` in `bristol-scene.js` — code is ground truth; an earlier "1.6×" here and in a code comment was stale).
- Vendored `trees/vendor/three.module.min.js` (r169) — no CDN dependency.
- Modes: drive (virtual joystick, auto-aiming turret) and strategic map (tap-select fleet of 3 AI tanks — BRUNEL/CABOT/BANKSY — waypoint orders, tap-again to jack in). `?lite` renders every 4th tree for low-end devices/CI. `window.__tftt` is the headless-playtest hook.
- Aesthetic is deliberately vector/CRT (hidden-line meshes, wireframe canopies, scanline overlay, monospace glow HUD). Keep it; no pastel regressions.

## Development Commands
- **Local server:** `python -m http.server 8080` — the user usually arranges their own server; don't start servers for them unprompted.
- **Validate HTML:** `npx html-validate **/*.html` · **Lint:** `npx eslint`
- **Tests:** `npm test` (Playwright), `npm run test:core` (Vitest). Note: `tests/glsl-codegen.test.js` and `tests/dsl-parser.test.js` are @playwright/test files — don't point vitest at the whole tests/ dir.
- Image tooling: the remote container ships **without** imagemagick, ffmpeg or
  Python PIL — and **installs all three in 18 seconds** (`apt-get install -y
  imagemagick ffmpeg`, `pip install --break-system-packages pillow`; measured
  Aug 2026). An earlier version of this line said they were unavailable and
  sent a session building around them. **Read the `container-improver` skill
  before writing that anything is missing.** Nothing committed depends on a
  native binary: `element-sheet.mjs` crops with Playwright `screenshot({clip})`
  and re-encodes on a `<canvas>` via `toDataURL('image/jpeg', q)` — that took
  34 render sheets from 35MB to 5MB. Keep committed tools that way, and
  install freely for one-off work.

### Headless browser in the remote execution environment (verified June 2026)
A Chromium exists at `/opt/pw-browsers/`. Playwright works with:
```javascript
chromium.launch({ headless: true,
  executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
```
WebGL renders via SwiftShader at ~2 FPS on heavy scenes — fine for screenshots and functional playtests, useless for performance feel. **WebGPU is not on by default headless**, so a page with a WebGL fallback silently tests the fallback. It CAN be switched on in software (September 2026): Chromium with Dawn's SwiftShader adapter, or Node Dawn on Mesa lavapipe — see the `container-improver` skill, §5. Say which path a capture came from.

## Code Style
- **HTML:** semantic elements, accessibility attributes, responsive viewport meta
- **CSS:** mobile-first, clean transitions, em/rem units preferred
- **JS:** ES6+, classes for encapsulation, no global variables
- **Shaders:** well-commented GLSL with parameters clearly defined
- **Error handling:** graceful fallbacks for unsupported features
- **Naming:** camelCase for variables/functions, descriptive names, consistent prefixes

### Touch controls in every interactive demo
- A long press on a game button such as **Brake** must not select its text or open the iOS magnifier or callout.
  Limit selection and callout suppression to controls and play surfaces. Keep prose selectable, links usable and
  text fields editable. Use native buttons with visible focus, accessible names and normal click and keyboard activation.
- Keep pinches inside the demo. They must never zoom or resize the page or its frame. Preserve one-finger scrolling
  in panels. Leave the parent document and keyboard zoom alone.
- Follow the [shared gesture rules and tests](lucidleangoose/skills/goose-visual-studies/SKILL.md#pinches-stay-in-the-demo).
  Check holds and pinches in both the iOS in-app browser and Safari.

## Lucid Goose: one platform (owner, 2026-12-22)
"All these ad hoc demos are just accumulating technical debt and fragmentation. Lets use the real unified platform, for both codex and claude code work."
Visible work in `lucidleangoose/` goes into the app (`lucidleangoose/src/`, `app/#...`), not into a new page under `docs/studies/`; study pages
get fault corrections only. Owners of the parts, the shared Ana actor and the order of the move: `lucidleangoose/docs/one-platform.md`.

## Project Structure
- Each minigame in its own subdirectory with self-contained assets
- Common assets/styles shared between games go in root directory (`media/`)

## GitHub Workflow
- Pages deploys on push to master (`pages.yml`, modern v4 actions); workflow does not modify content
- All changes to index.html and game descriptions are made manually
- PR previews DISABLED (`pr-preview.yml.disabled` preserved for later)
- E2E workflow exists as root `e2e-tests.yml.template` — needs a manual move into `.github/workflows/` (App lacks `workflows` permission; see WORKFLOW-SETUP.md). Until then the Playwright suite has never run in CI.
- Action versions: checkout@v4, setup-node@v4/Node 20+, configure-pages@v4, upload-pages-artifact@v3, deploy-pages@v4

## Adding New Games
- Create directory `newgame/` with `newgame/newgame.html`
- Manually edit root `index.html`: copy an existing game container div; update title, description, device info, links, GitHub source links

## Special Effects (landing page)
- Duck emoji 🐥: continuous heartbeat pulse (2.5s cycle) + random glitch every 10s — CSS animations in index.html header

## Minigame status notes (corrected June 2026)
- **GridLuck:** v1.3.0 is real and committed (`thumbwar/gridluck-game.js:8`); only the HTML `<title>` still says v1.2.0. Features: treasure tiers, key-lock system, synergies, progression, 5×5 zone grid, TV zone.
- **Spectro:** 42 rooms (`spectro/src/rooms.js`), ES6 modules, Jest tests. Known issues: guardian collision detection, jumping reliability, ESC handling in menus. Debug via console output (`Player transition:`, `Deadly collision with:`, `PLAYER DEATH:`, `Jump key pressed:`).
- **TokiTokiPona:** emoji-hint flashcards working; future (low priority): filtering by part of speech, learning modes, progress tracking, pronunciation.
- **magpie/elliott4130:** Elliott 4130 emulator with LISP 1.5; `elliott4130-tests.js` has **133** test invocations (121 `.runTest(` + 12 `.runDirectTest(`, none commented out — verified 2026-07-06). The modern `tests/` suite passes 355/1-intentional-fail + a 43/43 LISP smoke. The hand-written `lisp4130.asm` EVAL genuinely handles CAR/CDR/CONS/ATOM/EQ/NULL/COND today (verified via `node cli.mjs --repl`); the still-broken cases are LAMBDA/LABEL application (hangs) and `;`-comment skipping in the reader.
- Underdocumented but substantial: `palace/` (42-room Westminster MOO), `mudslide/` (10-room isometric adventure), `hat/` (WebGPU Hadley attractor), `plenia/` (particle Lenia), `furbacca/` (real Furby protocol tool), `follyfx/` (acoustics research paper + data). See `docs/fable-audit/06-deep-dive-corrections.md`.

## CodePen prototyping tier
Eleven pens are part of this project's pipeline (mini-chess, boids, INK+video tests, Rockall mocks, Tankoff, emoji particles, bagend SVGs, mock login). Index + mirror script: `codepen-backups/` (mirroring requires an unrestricted network). The FINK TOC Experiments menu links to them.

## ABCD Subagent Parliament - Model Evaluation Methodology
Multi-perspective evaluation for 3D model quality. **Full rules: `lucid/automodel/parliament-rules.md` (authoritative).** The non-negotiables:

- **Showstoppers:** every agent returns a `showstoppers` array; ANY non-empty array → DO NOT COMMIT, no exceptions. Agent D aggregates into `all_showstoppers`. (Exists because a P0 "airplane wings" finding was once ignored and committed anyway.)
- **No view shopping:** never hunt for flattering camera angles; when vision results are unfavorable, FIX THE GEOMETRY.
- **No Agent A contamination:** Agent A's prompt must contain zero species-specific terminology or hints. Validation check: "could someone guess the target from this prompt alone?"
- Agents: A blanked-blind identifier · B informed evaluator · C skeptical slop detector · D moderator aggregating verdicts. Run A/B/C in parallel, then D.
- Reviews: `lucid/automodel/reviews/*.json` + `index.json` (commit both); captures: `lucid/automodel/captures/v{VERSION}-{TIMESTAMP}/` — minimum 6 angles, **never delete captures**; viewer: `lucid/automodel/index.html`.
- Capture: `node lucid/capture-silhouette.mjs <scene.model> <outdir>` (6 angles; uses explicit chromium executablePath — see headless notes; update path on version mismatch).
- Iteration loop: capture canonical view → ABCD → fix P1s → re-run blind test → commit only when showstoppers empty.

## Lucid — current state (corrected June 2026)
Backend-neutral SDF rendering: **Mayfly** (WebGL, `lucid/mayfly/`) and **Stinkyfish** (WebGPU, `lucid/stinkyfish/`), shared JSON scene format, `<lucid-renderer backend="auto">` web component (auto falls back to Mayfly without WebGPU).

**Facts that supersede older claims (see docs/fable-audit/02 + claims-register):**
- Scene corpus: **119 scene JSON files; 79 indexed in `lucid/scenes/toc.json`; 47 orphaned** (e.g. creatures/subag1/*, ablation/old/*). When adding scenes, update toc.json; consider triaging orphans.
- All 119 scenes pass GLSL **and** WGSL codegen headless (June 2026). Codegen success ≠ browser render: Stinkyfish WGSL output remains **visually unverified** (`lucid/stinkyfish/BUGS.md`); verify in a real WebGPU browser via `compare.html`, `scene-catalog.html`, or `index.html?backend=stinkyfish`.
- "Recent Changes" TOC category: `node lucid/scripts/update-recent-changes.mjs --days=14 --max=8` is a **manual script — no pre-commit hook is installed**. Run it after scene changes (or actually install a hook).
- Components defined: lucid-renderer, lucid-scene-picker (has filter bar + search), lucid-scene-params, lucid-orbit-controls, lucid-render-controls, lucid-comparison. `<lucid-timeline>`, `<lucid-node-graph>`, `<lucid-param-editor>` are NOT components — that functionality lives inline in `node-editor.html`.
- Physics: XPBD (`lucid/core/physics/`) IS integrated in the main viewer (index.html instantiates PhysicsScene when `json.physics.enabled` and steps it in the render loop); also in dedicated demos. Node editor has no physics preview.
- `yeti/` aspires to independence from lucid, but `yeti/yeti-creature.js` imports 5 lucid/core modules — yeti/CLAUDE.md's "zero dependencies" claim is currently false in code.
- Entry points: `lucid/index.html` (main viewer), `node-editor.html`, `scene-catalog.html`, `compare.html`. Open integration TODOs: catalog→editor linkage, timeline→rig wiring, node-graph→timeline connections.
- Scenes may appear in multiple toc categories — intentional. Category ids: recent, prim, csg, transform, creatures, physics, archive.

### Lucid debugging — key insight: "Compiling is not enough — what is RENDERED?"
- Quick GLSL check (Node): `loadJsonScene` + `generateGlslFromJson`, inspect output length/uniforms.
- Browser render test: Playwright with the executablePath above; screenshot and actually LOOK at it.
- Compare against known-good commits: `git worktree add /tmp/lucid-yesterday <sha>`, diff generated GLSL, `git worktree remove` when done.
- Common bugs: empty scene with valid shader → missing camera settings, or params using `"default"` instead of `"value"`; fbm/turbulence need integer octaves (`String(Math.floor(octaves))`); params not affecting model → replace hardcoded values with `{ "var": "paramName" }`; ref not rendering → check `defs` has the id.

## FINK JavaScript Structure — READ glitchcanary.md FOR DETAILS
- `.fink.js` files are NOT standard JS modules; `oooOO`...`` template literal calls execute via sandbox script injection (JSONP-like)
- Content extraction is JavaScript execution, NOT text parsing — never wrap oooOO in function calls, never regex it
- INK tags (`# IMAGE:`, `# FINK:`, `# BASEHREF:`) are legitimate extensions used by Inkle and the community
