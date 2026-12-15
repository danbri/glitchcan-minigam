// Root manifests — what this installation IS on boot.
//
// The shell used to boot a story or nothing, so the entry point was a
// story-player URL that had grown a shell around it. That made "foafos
// with only an office wrapper at root" impossible without a fork, which is
// a poor showing for something claiming apps are apps.
//
// A manifest says three things:
//
//   capabilities  what the ROOT holds. Every app is bounded by this,
//                 because the app tree attenuates: an app can never be
//                 granted what its parent does not hold, and root is
//                 everyone's ancestor. Trimming this list is the single
//                 blunt instrument for locking an installation down.
//   boot          what happens on start: a story to load, apps to open,
//                 or nothing at all.
//   apps          which app ids this installation offers. `null` means
//                 all of them. This includes the CHROME apps — the
//                 breadcrumb and the menubar — because
//                 "what furniture does this installation have" is the
//                 same question as "what apps does it have", and used to
//                 be answered by a CSS rule painting over them instead.
//
// Select at runtime with `?root=<id>`. Unknown ids fall back to the
// default rather than booting into nothing, and say so.

export const ROOTS = {
  // The installation as it has always been: a story player with a shell
  // around it. Default, so nothing changes for anyone not asking.
  glitchcanary: {
    id: 'glitchcanary',
    // The DISPLAY name is Finkiverse (owner's call, July 2026). The id
    // stays `glitchcanary`: it is in shared `?root=` links, the storage
    // namespace and the per-root capability ledger, so renaming it would
    // orphan saved data and break links that are already out there. A
    // label is what people read; an id is what things are keyed by.
    label: 'Finkiverse',
    // `shell` is what the shell-native apps — Maker, Logger, and the
    // chrome furniture — declare. A root that offers them must hold it,
    // or the tree refuses to spawn them. It did: pressing Logger in the
    // Apps picker was a no-op for as long as that tile existed, because
    // launchApp went through attenuation and the drawer's own button
    // called openLogger() directly and so never noticed.
    // NO `same-origin` (September 2026), as for the office and TV roots: no
    // app this root offers declares it, and holding it here meant a future
    // row that asked for it would get ambient authority by default.
    capabilities: ['storage', 'secrets', 'vars:read', 'vars:write', 'audio', 'input',
                   'launch', 'navigate', 'chrome', 'shell', 'git:write',
                   // the user's LWS pods (System's Pods tab, Pod Notes; 2026-11-03)
                   'pod:read', 'pod:write',
                   'story:launch', 'story:link', 'story:navigate', 'story:observe',
                   // for a world beside a story to re-enter the reader's scene (spec §5.8)
                   'story:steer',
                   // for a world to open the apps its row names beside itself (a face for a line)
                   'app:companion'],
    // The story plays in the story runner (inklet/apps/storyrunner).
    boot: { story: null },        // null = fall back to FinkConfig.DEFAULT_FINK_FILE
    apps: null,                   // all of them
    // Offered, but not on screen until the reader turns it on in All apps
    // (owner, September 2026: the breadcrumb's ▶ at the top left was one of
    // the "other bits of random ui on screen"; the address and Back now do
    // its job).
    chromeOff: ['breadcrumb'],
  },

  // The office wrapper alone. No story engine involvement at all: FINK is
  // simply unknown to this installation. This is the honest test of
  // whether apps are really apps — if the shell cannot boot without a
  // story, they are not.
  office: {
    id: 'office',
    label: 'Office',
    // NO `same-origin` (July 2026). Every app this installation offers —
    // edot, Data, Calendar, Files — has been migrated onto the storage
    // broker, so the escape hatch has nothing left to serve. Dropping it
    // from the ROOT is the stronger statement: by attenuation, nothing
    // this installation opens can be granted it either, whatever a
    // registry entry might say. The office desktop is now fully sandboxed.
    //
    // `shell` because it offers Maker; `secrets` because it offers edot,
    // whose GitHub-backed saving holds a token; `git:write` so that saving
    // can happen as a brokered ACTION rather than by handing edot the token
    // — and it still does nothing until someone names a repo, because a
    // verb with no destination is refused. No `chrome`, `launch` or
    // `navigate`, and no chrome apps.
    //
    // AND THIS IS THE SECOND TIME. `shell` was a capability no root held,
    // so Maker and Logger could never launch; adding `secrets` to an app
    // without adding it here would have killed edot outright — caught by
    // e2e-caps, which reported "edot frame never appeared". A capability
    // nothing grants is not a safe default, it is a dead app. When adding
    // one to an app, add it to every root that offers that app.
    // `pod:read`/`pod:write` for Pod Notes, aimed in System's Pods tab (2026-11-03).
    capabilities: ['storage', 'secrets', 'shell', 'git:write', 'pod:read', 'pod:write'],
    boot: { story: false, apps: ['edot'] },
    // No chrome ids here, so an office installation has no breadcrumb,
    // no story status line and no FINK load meter — not hidden, absent.
    // `publishing` because an installation that grants `git:write` and offers
    // no way to aim it has a capability nobody can use — the same
    // dead-capability shape as the `shell` and `secrets` bugs above, just
    // arriving from the UI side instead of the manifest side.
    // `pods` for the same reason as `publishing`: `pod:*` with no way to
    // choose a pod is a capability nobody can use.
    apps: ['edot', 'sheets', 'calendar', 'files', 'maker', 'publishing', 'system', 'podnotes', 'chat', 'backstage'],
  },

  // THE TV — one root (owner's call, July 2026: "should be one"; there
  // were briefly two, webtv + a tellyclub-only root, which multiplied
  // installations instead of composing apps). Tellyclub, its broken-out
  // sub-apps, the Soundtrack and ROBBAMP all live here. Deliberately NO
  // same-origin — and since ROBBAMP's migration nothing needs it: a
  // lean-back surface holds no escape hatch, and because root attenuates,
  // nothing it opens can hold one either.
  webtv: {
    id: 'webtv',
    label: 'Telly',
    capabilities: ['storage', 'audio', 'input'],
    boot: { story: false, apps: ['tellyclub'] },
    apps: ['tellyclub', 'telly-guide', 'channels', 'robbamp'],
  },

  // THE FOAFOS APPS DEMO (October 2026). The owner's scenario, verbatim:
  // "It should be possible in foafos to have 3 spreadsheets and two stories
  // open, both of which use a system wide music playlist app (flagged as
  // singleton so playlist is exposed on foafos bus, rather than competing
  // player instances)." Three Data windows on three documents (three
  // stores), two story runners on two stories, and the one Playlist, which
  // the first story to ask opens and the second finds already there.
  // Landing page: magpie/miniapps/index.html. Design:
  // docs/foafos-apps-20261022.md. Test: test/e2e-apps-demo.mjs.
  apps: {
    id: 'apps',
    label: 'foafos apps',
    capabilities: ['storage', 'audio', 'input', 'vars:read', 'vars:write', 'shell', 'chrome',
                   'story:launch', 'story:link', 'story:navigate', 'story:observe', 'story:steer', 'app:companion'],
    // A boot entry is an app id, or `{ id, doc }` (an instance on its own
    // document store), or `{ id, story }` (a runner on that story).
    boot: {
      story: false,
      layout: 'tile',
      apps: [
        { id: 'sheets', doc: 'budget' },
        { id: 'sheets', doc: 'trips' },
        { id: 'sheets', doc: 'reading' },
        { id: 'storyrunner', story: '/glitchcan-minigam/inklet/demos/apps/first-story.fink.js' },
        { id: 'storyrunner', story: '/glitchcan-minigam/inklet/demos/apps/second-story.fink.js' },
      ],
    },
    apps: ['sheets', 'storyrunner', 'playlist', 'channels', 'menubar', 'chat', 'backstage'],
  },
};

// `?root=tellyclub` was a second TV installation for a while; folding it in
// must not strand anyone's bookmark, so the id aliases to the one TV root.
ROOTS.tellyclub = ROOTS.webtv;

// Every app, and no story at boot. The other roots each offer a chosen few, and
// a filter nobody asked for is the commonest way to think an app is missing
// (owner, November 2026: "default to listing all apps"). Same authority as the
// default root: only the boot differs.
ROOTS.all = { ...ROOTS.glitchcanary, id: 'all', label: 'All apps', boot: { story: false } };

export const DEFAULT_ROOT = 'glitchcanary';

/** Resolve the manifest for this run. Never returns null. */
export function resolveRoot(search = (typeof location !== 'undefined' ? location.search : '')) {
  let want = null;
  try { want = new URLSearchParams(search).get('root'); } catch (e) { /* no URL */ }
  if (want && ROOTS[want]) return { root: ROOTS[want], requested: want, fellBack: false };
  return { root: ROOTS[DEFAULT_ROOT], requested: want, fellBack: !!want };
}

/** Does this installation offer this app at all? */
export const rootOffers = (root, appId) => !root.apps || root.apps.includes(appId);
