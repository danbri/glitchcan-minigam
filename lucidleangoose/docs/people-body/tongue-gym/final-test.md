# Tongue gym: final test, complete output

1,000 words for each set, seed base 2000000000, CI run 51029176054, commit baf493a2. The raw file has one digit for each word: bit 0, 1, 2 = try 1, 2, 3 correct.

Correct words, % (mean of three tries). Practised: mean of 3 policies, then each policy. Difference: practised minus script, with the 95% interval over cases.

| set | practised | each policy | script | reflex only | difference | practised by try 1, 2, 3 | script by try | practised: vowel 1, stop, vowel 2 | script: the same |
|---|---:|---|---:|---:|---:|---|---|---|---|
| Practice | 98.9 | 97.7 99.2 99.7 | 55.6 | 0.0 | +43.3 ± 2.9 | 98.2 99.3 99.2 | 50.1 57.8 58.9 | 99.6 99.2 100.0 | 97.5 65.0 86.6 |
| Pairs | 99.0 | 97.8 99.2 99.8 | 58.1 | 0.0 | +40.9 ± 2.9 | 98.6 99.2 99.1 | 52.4 60.2 61.6 | 99.8 99.1 100.0 | 98.1 67.4 90.6 |
| Fast | 79.0 | 85.3 62.9 88.9 | 27.1 | 0.0 | +51.9 ± 2.4 | 72.2 82.4 82.4 | 18.9 29.9 32.6 | 86.8 98.4 90.6 | 55.2 62.4 54.4 |
| Strength | 97.7 | 97.2 96.7 99.1 | 51.5 | 0.0 | +46.2 ± 2.9 | 97.4 97.9 97.8 | 45.3 54.4 54.8 | 99.6 98.1 100.0 | 97.0 61.5 83.3 |
| Palate | 96.6 | 93.9 97.0 99.0 | 51.7 | 0.0 | +44.9 ± 2.8 | 94.0 97.8 98.0 | 49.1 54.9 51.2 | 98.3 98.7 99.6 | 95.4 63.1 84.4 |
| Block | 27.0 | 28.7 26.0 26.2 | 10.1 | 0.0 | +16.9 ± 2.1 | 24.9 27.5 28.5 | 6.0 9.7 14.6 | 67.9 46.7 65.2 | 41.8 54.0 39.4 |
| Dry | 46.4 | 32.3 43.0 63.9 | 32.8 | 0.0 | +13.6 ± 3.7 | 41.0 48.1 50.1 | 25.4 35.5 37.4 | 95.5 51.1 72.8 | 96.4 42.2 76.2 |
| Flooded | 96.2 | 95.2 95.3 98.0 | 61.1 | 0.0 | +35.1 ± 2.8 | 95.5 96.8 96.2 | 53.0 64.0 66.3 | 99.5 96.8 99.9 | 98.1 69.9 86.6 |
| All | 1.9 | 1.8 1.4 2.5 | 2.3 | 0.0 | -0.4 ± 0.9 | 1.2 2.2 2.3 | 0.9 2.1 3.8 | 41.0 27.8 25.4 | 20.0 42.0 19.9 |

Senses removed, one group at a time (set to zero at the test). Change of correct words in points, with the 95% interval over cases.

| sense removed | Practice | Palate | Block |
|---|---:|---:|---:|
| muscle length | -82.2 ± 1.5 | -80.3 ± 1.5 | -23.0 ± 2.3 |
| muscle speed | -24.2 ± 1.8 | -25.3 ± 1.8 | -9.5 ± 1.5 |
| muscle load | -75.5 ± 1.4 | -74.3 ± 1.4 | -19.3 ± 2.2 |
| jaw | -48.0 ± 1.8 | -48.9 ± 1.8 | -17.5 ± 1.9 |
| touch | -11.0 ± 1.0 | -13.9 ± 1.1 | -6.4 ± 0.9 |
| breath, pressure, hyoid, wetness | -16.8 ± 1.5 | -21.1 ± 1.6 | -3.3 ± 0.7 |
| hearing | -31.9 ± 2.2 | -30.4 ± 2.2 | -19.8 ± 2.1 |

Adaptation: correct words at try 3 minus try 1, points.

| set | with hearing | hearing removed | difference |
|---|---:|---:|---:|
| Practice | +1.0 ± 0.5 | -1.9 ± 0.8 | +2.9 ± 1.0 |
| Palate | +4.0 ± 1.0 | -1.8 ± 0.8 | +5.7 ± 1.3 |
| Block | +3.6 ± 0.8 | -0.6 ± 0.4 | +4.2 ± 0.9 |
