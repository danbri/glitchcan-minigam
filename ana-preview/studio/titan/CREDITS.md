# Titan stories and recordings

Lucid Goose uses the source, stories, audio and illustrations from
[danbri/glitchcan-minigam](https://github.com/danbri/glitchcan-minigam/tree/354757ca575aaa60f0d3990f6c7de77b1c7f7d1f/drift-city).
The playable episodes are *The Lamplighter’s Last Round* and *Per Aspera*.
The independent graphic novel *The Lantern Cellar* uses the same setting.
Its illustrated panels and reference images were made with Gemini 3 Pro. Its
animated drum performance was generated with Kling 3.0 Pro and supplied in
both VP9 WebM and H.264 MP4 formats. People in these images are synthetic.

The recorded performances and crowd effects come from the game's ElevenLabs
recordings. The 20 guided-flight clips use Barny. The cast includes Isla Skye
as Mags, Ali as Dex, Daniel as Oskar, Colleen as Nuala, Matthew Paul as Clerk
Pell, Millie as Ruth, Bella as the Org and Harriet as Elder Harriet. All 45
recorded character lines are available in the [cast viewer](feed/index.html).

The [Magpie credits](../magpie/splatweb/third_party/ATTRIBUTION.md) describe
the seven synthetic Gaussian avatars used on the helmet display and in the
cast viewer. The Org has a signal display instead of a face.

Ink is by inkle. The local [inkjs 2.2.3 runtime](ink/README.md) is by
Yannick Lohse under the MIT license. Its wrapper has been converted to an
ES module. The stories are precompiled and their original editable files
are included. Loading a story requires no external scripting service.

## Rebuilding from source

Run `node scripts/titan-media.mjs` after editing `public/titan/story/*.fink.js`,
`public/titan/novel/cellar.ink` or `src/expedition/heads.js`. Each bundled
FINK source contains one literal Ink block. The converter reads that text,
rejects executable substitutions and emits game data. The cast browser
reuses the in-world comms code, with paths adjusted for its own page.

Run `node scripts/titan-media.mjs --faces /path/to/glitchcan-minigam`
to regenerate the packed faces from their PLY sources. The normal application
build uses the included packed files.

Run `node --test --test-isolation=none tests/titan-media.test.js` to check
the episode links, save data, media manifest, graphic novel and packed
avatars. Run `node scripts/titan-media-browser.mjs` to exercise speech,
crowd audio, the WebGPU avatar rig, scene cleanup and all three companion
pages in headless Chromium. Set `SITE_ROOT` to validate a staged build.
