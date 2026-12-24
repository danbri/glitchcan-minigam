# Geckospeach

English text to speech for the browser and for Node. The sound comes from a model of the glottis and of the vocal tract
(a tube with moving walls); a small neural network (0.3 million values) moves them. No recording is played. No text goes to a server.

    npm install @foafos/geckospeach

## In a page

```html
<button id="say">Speak</button> <button id="quiet">Stop</button>
<script type="module">
  import { createVoice } from 'https://cdn.jsdelivr.net/npm/@foafos/geckospeach@0.1.0/dist/index.js'
  let voice
  document.querySelector('#say').onclick = async () => {
    voice ||= createVoice({ voice: 'woman2' }) // in the tap, with no await before it
    voice.catch(() => (voice = null)) // a file did not load: the next tap tries again
    await (await voice).speak('Hello there. She sells sea shells.', { rate: 1.1 })
  }
  document.querySelector('#quiet').onclick = async () => (await voice)?.stop()
</script>
```

With a bundler the import is `from '@foafos/geckospeach'`; no plugin and no copy of files is necessary.
Browsers permit sound only after a tap or a key. `createVoice()` makes and starts the audio context before its first
`await`, so call it directly in the handler. Call `preload()` earlier (no tap necessary) to make the first press faster.

## Samples, with no page

```js
import { synthesize } from '@foafos/geckospeach'
const { samples, sampleRate, duration, phones } = await synthesize('Hello there.', { voice: 'man3' })
// samples: Float32Array, mono, 48000 Hz. phones: [{ phone: 'HH', start, end }, ...]
```

The same text, voice, rate, pitch and seed give the same samples. `synthesize()` does all the work on the thread that calls it; in a page use
a worker for long texts. `speak()` works in small pieces and the sound runs on the audio thread.

## Interface

| | |
|---|---|
| `voices` | `[{ id: 'man3', label }, { id: 'woman2', label }]` |
| `createVoice({ voice, rate, pitch, seed, context, destination, workletUrl })` | a promise of a voice; all options have a default (`man3`, 1, 1, 0) |
| `voice.speak(text, { rate, pitch, seed })` | a promise that resolves at the end of the sound, at `stop()`, or when another `speak()` starts |
| `voice.stop()`, `await voice.setVoice(id)`, `voice.close()` | |
| `voice.rate`, `voice.pitch`, `voice.seed` | used by the next `speak()`; 1 is the voice's own rate and pitch. The demo page uses 0.6 to 1.6 for the rate and 0.7 to 1.4 for the pitch |
| `voice.context`, `voice.output`, `voice.speaking`, `voice.gaps` | the audio context, the node before the safety limiter, state, blocks of silence because the device was too slow |
| `synthesize(text, { voice, rate, pitch, seed })` | samples, as above |
| `preload(voice)` | loads the files |

`speak()` multiplies the samples by 1.12 and has a safety limiter; `synthesize()` gives them without both.

A content security policy that does not permit `blob:` scripts stops the default worklet. Then put a copy of
`dist/worklet.js` on your own site and give its address as `workletUrl`.

## Browsers

The code needs Chrome or Edge 93, Firefox 92, Safari 16.4 (also on iOS) or later, or Node 18; these numbers come from the language features
that it uses. Tested: Chromium without a screen, and Node 18 and 22. Not tested: Safari, iOS, Firefox.

## Size

The files load when the first voice is made: about 2.2 MB, 1.2 MB with gzip. Half of that is the dictionary.

## The voices

- `man3` and `woman2` are trials. The network learned from recordings of two men and two women (CMU ARCTIC speakers bdl, rms, slt, clb);
  each voice is a mix of them with a throat of its own length. Three speaker recognisers find `woman2` no nearer to any of the
  four than two different speakers usually are. `man3` is a little nearer to the two men than that.
- The timing, the loudness and the pitch of both voices come from measurements of one of these men (bdl), moved to the pitch of the voice.
  The pitch at questions and commas comes from measurements of 297 readers together (LibriTTS).
- "Man 2" of the demo page is not in this package. It was trained on one man only and it sounds like him (CMU ARCTIC bdl).
- The older voices with rules, and singing, are not in version 0.1.0.
- English only. Words that are not in the dictionary (125,000 words) go through simple letter rules.

Demo: https://danbri.github.io/glitchcan-minigam/geckopeach/  
Record and measurements: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-netvoice-20261223.md

## Build

The source is the folder `geckopeach/` of the repository; `dist/` is not in git. This command builds all of it again, also when the voice files change:

    cd packages/geckospeach && npm ci && npm run build && npm test

`npm test` compares the phones of all words and the samples with the files in `geckopeach/`. `node test/pack.mjs <empty folder>` installs the packed
file and speaks in Node and in Chromium: from the same origin, from another origin (as a CDN), through esbuild, Vite and webpack, and against the
player of the demo page (set `PLAYWRIGHT` and `CHROME` to their folders if necessary).

## Licence

Apache-2.0. Notices of other works (CMU Pronouncing Dictionary, Pink Trombone, CMU ARCTIC, LibriTTS, vowel measurements): `NOTICE`.
