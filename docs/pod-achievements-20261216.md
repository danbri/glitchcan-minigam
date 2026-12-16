# Achievements kept between visits: in the person's LWS pod through foafos (2026-12-16)

Owner, 2026-12-16, verbatim, asked whether to keep achievements between visits: "Achievements-yes. We should store
state in lws pods via foafos."

Before this work the Lucid Goose story variables (`earth1_righted`, `earth1_clear`, `earth1_calm`, `parkie_gate`,
`ready_for_wizards`, `saw_*`, `woke_squibb`, `took_tour`) lived in memory only
([lucidleangoose/docs/multiverse-20261215.md](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/multiverse-20261215.md),
section 0h: "Achievements are not kept across sessions"). A reload lost the righted map and the open gate.

## 1. What is built

| Where Lucid Goose runs | Who keeps the state | Where | What the person sees |
|---|---|---|---|
| In foafos, as the world beside a story (`# WORLD: goose`) | the SHELL (FoafKeep) | 1. the shared pod, `apps/goose/kept-state.jsonld`; 2. else this browser (the shell's store); 3. else memory | a line under the story: where, and why not the pod; Show; Clear |
| Opened on its own (`lucidleangoose/app/`) | the page (`kept-vars.js`) | this browser's localStorage, key `lucidgoose.kept-state` | a chip at the bottom left once something is kept: where; Show; Clear |
| In some other frame, or storage blocked | nobody | memory | the chip says "Progress NOT saved: this visit only" |

Live pages (after the coordinator rebuilds `lucidleangoose/app/`; the shell side is live as soon as this is on master):

- The story with the world: https://danbri.github.io/glitchcan-minigam/inklet/finkapp/?story=/glitchcan-minigam/lucidleangoose/story/one-earth.fink.js
- The page on its own: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/
- Pods (choose a pod for apps; System, Pods tab): https://danbri.github.io/glitchcan-minigam/inklet/finkapp/?app=pods

## 2. The rule: the game reaches storage only through the shell

- The story (level 1, the runner) and the world (a stage guest, level 3) make no storage call. The shell already sees
  the values: the runner sends the variables the world reads (verb `story.world`, op `vars`) and the shell carries
  the world's writes (`FoafOS.worldWrite`). FoafKeep listens at those two points.
- The registry row says what is kept: `variables.keep` in
  [inklet/finkapp/apps/goose.jsonld](https://github.com/danbri/glitchcan-minigam/blob/master/inklet/finkapp/apps/goose.jsonld).
  A name is kept only if it is also on the row's `read` and `write` lists. `goose_here` and `goose_body` are not kept:
  a visit starts where its link says.
- The pod call is `FoafPods.invoke('goose', 'pod.get' | 'pod.put' | 'pod.delete', { path: 'kept-state.jsonld' })`
  under the world node's own grant: the node must hold `pod:read` and `pod:write` (checked with `apps.can` at each
  call), and FoafPods aims the path into `apps/goose/`. No second pod client was written. The app learns no pod
  address and no label: only the shell's line names the pod.
- Attenuation: a world's capabilities must be within the runner's. So the storyrunner row now holds `pod:read` and
  `pod:write`, only to confer them, as it holds `story:steer`. The runner itself makes no pod call. This widens what
  the runner MAY pass on; the owner may want to review it.
- Restore: when the stage registers the world node, the shell reads the newer copy (pod or this browser), sets each
  value in the story with the same `world.var` event a world write uses (the runner and its sandbox code are not
  changed) and sends it to the world as `variable-changed`. Changes are taken only after 1.5 s, so the story's
  starting values, which the runner sends when the world opens, do not overwrite the kept ones.

### Which place, and why (FoafKeep `route`)

| Case | Where | Reason shown |
|---|---|---|
| A pod is chosen for apps, online (https, xmpp, device) or a built-in pod sealed with a passphrase | your pod | (none) |
| The world node holds no `pod:read` + `pod:write` | this browser | no-grant |
| No pod chosen for apps | this browser | no-pod |
| The built-in pod ("This browser", carriage `builtin`) without a passphrase: it lasts one visit (pods.mjs `kept: 'run'`) | this browser | pod-not-kept |
| The pod is locked, waits for an OK, or needs a sign-in | this browser | locked / needs-ok / needs-login |
| A pod call fails during the visit (offline, 403, ...) | this browser, from then on | the refusal's reason |
| The root has no `storage` (the shell may not keep bytes in this browser) | memory | no-storage, and the line is amber |

A new shell has the built-in pod chosen for apps, but that pod is lost at the end of the visit unless secrets are
sealed. Writing achievements there would be a silent loss, so FoafKeep uses this browser and says why. Nothing is
lost without a word: a save that cannot happen anywhere publishes `keep.unsaved` and the line says "memory only".

### Two copies

With a pod in use, nothing is written to this browser. On open, FoafKeep reads both and takes the newer (`saved`), so
progress made before a pod was chosen moves to the pod at the next change. A 412 (another tab or device wrote the
pod copy) is merged: this visit's values win for the names it has, the others come from the pod.

### Show and Clear

- Show prints the document as it would be written now.
- Clear (shell) deletes the pod copy and this browser's copy and stops saving until the story opens its world again.
  The story in progress keeps its values (the shell does not know the story's starting values).
- Clear (page on its own) deletes the copy and removes the kept variables from the page, so the world goes back as
  at a first visit (the mirror, the glitch, the shut gate). A later change is kept again.

## 3. The format: kept state, version 1

JSON-LD with an inline `@vocab` only (never a remote `@context`), media type `application/ld+json`:

```json
{
 "@context": { "@vocab": "https://danbri.github.io/glitchcan-minigam/packages/foafos/vocab/kept-state#" },
 "@type": "KeptState",
 "formatVersion": 1,
 "app": "goose",
 "saved": "2026-12-16T03:26:47.305Z",
 "variable": [
  { "@type": "StoryVariable", "name": "earth1_righted", "value": true },
  { "@type": "StoryVariable", "name": "parkie_gate", "value": true }
 ]
}
```

- Writer and reader:
  [packages/foafos/src/kept-state.mjs](https://github.com/danbri/glitchcan-minigam/blob/master/packages/foafos/src/kept-state.mjs)
  (no dependencies; Lucid Goose imports the same file, so there is one definition).
- Terms and SHACL shapes:
  [packages/foafos/vocab/kept-state.ttl](https://github.com/danbri/glitchcan-minigam/blob/master/packages/foafos/vocab/kept-state.ttl).
  Both are closed: a field that version 1 does not know is refused by the reader and by the shapes.
- Values: a boolean, a finite number (JSON-LD makes `xsd:integer` or `xsd:double`) or a string of at most 200
  characters: ink's types, less lists. At most 200 variables. Names are ink variable names.
- Versioning: `formatVersion` is an integer. A reader refuses a later version (`newer-format`) and the writers never
  overwrite such a copy: they keep nothing that visit and say so. A change that adds a field is a new version.
- Privacy: game state only. The app id, a save time (to choose the newer copy) and the kept variables. No name, no
  account, no place, no device. The vocabulary IRI does not resolve to a page yet.
- Validation: the Node tests parse every written document with `@factoidal/core` `parse(text, 'jsonld')` and check it
  with `shaclValidate` against the shapes. The browser does not load Factoidal for this: at run time the reader's own
  checks (the same rules as the shapes) decide.

## 4. Files

| File | What |
|---|---|
| [packages/foafos/src/kept-state.mjs](https://github.com/danbri/glitchcan-minigam/blob/master/packages/foafos/src/kept-state.mjs) | the format |
| [packages/foafos/vocab/kept-state.ttl](https://github.com/danbri/glitchcan-minigam/blob/master/packages/foafos/vocab/kept-state.ttl) | terms and SHACL shapes |
| [packages/foafos/src/keep.mjs](https://github.com/danbri/glitchcan-minigam/blob/master/packages/foafos/src/keep.mjs) | FoafKeep: route, open, arm, note, save, fallback, clear, status, line |
| [inklet/finkapp/foafos-shell.js](https://github.com/danbri/glitchcan-minigam/blob/master/inklet/finkapp/foafos-shell.js) | the adapters (FoafPods, FoafStore), the hooks (`op: 'vars'`, `worldWrite`, the stage registration, close, pagehide), the line (`drawKeep`), `FoafOS.keep` |
| [inklet/finkapp/apps/goose.jsonld](https://github.com/danbri/glitchcan-minigam/blob/master/inklet/finkapp/apps/goose.jsonld) | `pod:read`, `pod:write`, `variables.keep` |
| [inklet/finkapp/apps/storyrunner.jsonld](https://github.com/danbri/glitchcan-minigam/blob/master/inklet/finkapp/apps/storyrunner.jsonld) | `pod:read`, `pod:write` (to confer) |
| [lucidleangoose/src/engine/kept-vars.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/kept-vars.js) | the page on its own: mode, read, write, clear |
| [lucidleangoose/src/kept-ui.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/kept-ui.js) | the chip and its panel |
| [lucidleangoose/src/engine/story-world.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/story-world.js) | `GOOSE_KEEPS` (a test checks it against the row) |

## 5. What is tested

| Test | Run | Result (2026-12-16, Linux container) |
|---|---|---|
| [packages/foafos/test/kept-state.test.js](https://github.com/danbri/glitchcan-minigam/blob/master/packages/foafos/test/kept-state.test.js): round trip, refusals, versions, Factoidal parse + SHACL on good and bad documents | `node --test packages/foafos/test/kept-state.test.js` | 6 pass |
| [packages/foafos/test/keep.test.js](https://github.com/danbri/glitchcan-minigam/blob/master/packages/foafos/test/keep.test.js): pod, fallback reasons, memory said aloud, failure mid-visit, newer copy, newer format, 412 merge, clear; and the REAL FoafPods + FoafStore over the REAL Factoidal LWS engine (`openLwsStorage`, in process): write, If-Match, second visit, no-grant, clear, the audit has no body | `node --test packages/foafos/test/keep.test.js` | 8 pass |
| The whole foafos suite | `cd packages/foafos && npm test` | 31 files, all pass (268 pass, 1 skipped in the node:test files) |
| [inklet/finkapp/test/e2e-keep.mjs](https://github.com/danbri/glitchcan-minigam/blob/master/inklet/finkapp/test/e2e-keep.mjs): the real shell and runner with the One Earth story, Chromium headless. A: no lasting pod, this browser: set `earth1_righted`, reload, it is back in the story and the world; the line; Show; Clear; reload after Clear. B: an https pod at `http://127.0.0.1:8787/` answered by the real Factoidal LWS engine: the copy is in `apps/goose/kept-state.jsonld`, nothing in this browser, both values back after a reload, every request inside `apps/goose/` | `node inklet/finkapp/test/e2e-keep.mjs` | 19 pass |
| [lucidleangoose/tests/kept-vars.test.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/tests/kept-vars.test.js) and the row check in story-world.test.js | `cd lucidleangoose && node --test --experimental-test-isolation=none tests/*.test.js` | 1103 pass, 0 fail (one earlier run had 1 failure in another file; it passed when run again) |
| [lucidleangoose/scripts/kept-browser.mjs](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/scripts/kept-browser.mjs): a vite build of the page on its own, Chromium headless shell with WebGPU on SwiftShader: `set_story_var earth1_righted`, reload, it is back; the chip; Show; Clear; reload after Clear | `cd lucidleangoose && npm run test:kept` | 10 pass |
| Regression: e2e-vars, e2e-powers, e2e-storyrunner | `node inklet/finkapp/test/<name>.mjs` | pass (e2e-vars and e2e-storyrunner need the checkout folder to be named `glitchcan-minigam`; e2e-storyrunner failed once on master and once on this branch with different single faults, and passed twice when run again) |

The e2e-keep world is a stub page with the real finkgame SDK (it records what the shell sends): the test is about the
shell, needs no WebGPU, no Moglob data and no build. The real world with the story is
[inklet/finkapp/test/e2e-goose.mjs](https://github.com/danbri/glitchcan-minigam/blob/master/inklet/finkapp/test/e2e-goose.mjs)
(its capability check now expects `pod:read` and `pod:write`); it was not run here (it needs the Moglob and londat
clones and several minutes).

## 6. What is not done, not verified

- `lucidleangoose/app/` is not rebuilt in this work (the coordinator rebuilds it). Until then the page on its own
  keeps nothing; the shell side works with the old build, because the shell does the keeping.
- Only the variables the world reads are kept. The story's private VARs (`met_parkie`, `read_plate`, `squibb_coal`,
  ...) and the reading position are not: private variables do not leave the runner's box (a platform rule), and a
  saved position would be a runner feature (ink `state.ToJson()` through a new brokered verb). Not done.
- A restored value is set after the story's first lines are shown. Text the first knot printed from a starting value
  is not printed again. The One Earth story reads the kept flags only in later knots.
- A change made by the story in the first 1.5 s after the world opens is not saved until it changes again.
- Not tried with a pod over XMPP, with the sealed built-in pod, or with a did:key pod; FoafPods is the same call for
  all of them, but the browser tests used an https pod with no authentication.
- No page in System lists every app's kept state; the line under the story is the only view in the shell.
- Two tabs with the same story write the same copy: the 412 merge keeps both tabs' changes on a pod; in this browser
  (FoafStore) the last write wins.
- Not tried on iOS WebKit or in a headset.
