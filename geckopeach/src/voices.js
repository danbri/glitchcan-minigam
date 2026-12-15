// Geckopeach voices. A voice is a speaker group (whose trained vowel shapes
// it uses), a tract length, and source settings. Tract lengths match
// tools/train-vowels.mjs TRACT_CM; change both together, then retrain.
export const VOICES = {
  man: { group: 'man', tractCm: 15.8, f0: 108, Rd: 1.0, aspiration: 0.02, jitter: 0.005, shimmer: 0.03, fricScale: 1.0, accent: 0.2 },
  woman: { group: 'woman', tractCm: 13.6, f0: 196, Rd: 1.45, aspiration: 0.07, jitter: 0.005, shimmer: 0.03, fricScale: 1.15, accent: 0.22 },
  boy: { group: 'boy', tractCm: 12.4, f0: 232, Rd: 1.25, aspiration: 0.05, jitter: 0.006, shimmer: 0.04, fricScale: 1.25, accent: 0.2 },
  girl: { group: 'girl', tractCm: 12.2, f0: 238, Rd: 1.5, aspiration: 0.07, jitter: 0.006, shimmer: 0.04, fricScale: 1.27, accent: 0.22 },
}
