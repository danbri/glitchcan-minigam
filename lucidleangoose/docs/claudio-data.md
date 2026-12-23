# Behaviour references for Claudio

23 December 2026 · [Claudio on the Thames](claudio.md)

## Gallop on the pier

[Rotary footfalls](https://pmc.ncbi.nlm.nih.gov/articles/PMC6832749/) guide the sequence of contacts. Compare the [retriever limb traces](https://pmc.ncbi.nlm.nih.gov/articles/PMC4517757/) and [stride measurements](https://pmc.ncbi.nlm.nih.gov/articles/PMC8300255/) with the simulated reach and cadence. In the bends the head rolls about half as far as the trunk, informed by [dogs turning in a figure eight](https://doi.org/10.3106/ms2023-0021).

These papers describe other animals and conditions. The [controller](../src/engine/characters/gallop.js) uses hand-fitted timing, with a cycle of 0.341–0.403 s at 55 cm (the original period scaled by √(55/46)), offset contacts and two suspensions. No recording drives the legs. Compare the [low view](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=gallop&light=day) with the original steady-trot baseline below. The latter remains useful for slower travel.

## Trot timing used on the earlier pier

James P. Charles, Eithne J. Comerford, Victoria F. Ratcliffe, Roger W. P. Kissane, Isabelle Gooding, Suzanne Cottriall, Thomas W. Maddox and Karl T. Bates (2025). [The biomechanics of working dog locomotion I: Steady-state trotting](https://doi.org/10.17638/datacat.liverpool.ac.uk/3038), University of Liverpool. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Study](https://doi.org/10.1242/jeb.250523).

[Download the archive](https://datacat.liverpool.ac.uk/3038/2/Data.zip). The [extraction script](../scripts/claudio-trot.py) checks its digest. From 242 unloaded trials on 27 dogs, select 12–18 kg and 1.8–2.2 m/s. Take each dog's median, skipping missing observations separately, then weight the seven dogs equally. The [derived timing reference](claudio-trot.json) describes 25 trials from six spaniels and one shepherd. Median speed was 2.036 m/s, stride 0.809 m, cycle 0.395 s, forepaw stance 51.3% and hind paw stance 44.1%. Independent medians need not multiply out exactly. These are straight steady trots. The original weight range was chosen for a 15 kg prototype. Claudio’s last reported weight of about 20 kg falls outside it. Repeat the extraction with a suitable weight band before fitting a new trot.

## Further measurements

These four datasets offer ways to check Claudio’s timing. None measures Claudio himself. Start with a short sniff while standing. Compare how much the neck moves relative to the back and how long the dog pauses before lifting its head. Keep the paws and balance under the body solver’s control.

## Sniffing and gait

Vehkaoja et al., [Movement Sensor Dataset for Dog Behavior Classification, v4](https://doi.org/10.17632/vxhx934tbn.4). Collar and harness sensors measured acceleration and angular velocity on three axes at 100 Hz. The [data paper](https://doi.org/10.1016/j.dib.2022.107822) describes [v2](https://doi.org/10.17632/vxhx934tbn.2), with 29.48 hours from 45 dogs, including repeat tests for 17.

In `DogMoveData.csv`, group by `DogID` and `TestNum`, then follow `t_sec`. The handler’s instruction is in `task`. Use `behavior_1` through `behavior_3` for what the dog did and `PointEvent` for brief events such as a bark. Compare neck and back signals during sniffing, standing, walking and trotting. Reserve whole dogs for testing.

Sniffing was annotated during treat searches and can include eating. The one-second minimum for sustained labels misses short movements. Avoid estimating how often Claudio should decide to sniff from these prompted trials. The authors ask users to cite both the data paper and the [classification study](https://doi.org/10.1016/j.applanim.2021.105393).

## Breath and voice during play

Cuaya et al., [Dog play pant, v2](https://doi.org/10.5281/zenodo.23806945). Seventeen young dogs played with familiar people in 30 sessions. Use the [expert-reviewed second annotation layer](https://doi.org/10.1038/s41597-026-09095-x) to locate pants, growls, whines and barks or yelps in the 48 kHz PCM WAV recordings. Check the synchronised video for jaw and neck movement around each sound. Measure pauses within each dog’s play session before choosing a rhythm for Claudio. These recordings cover play, so they offer little evidence for an alarm bark at a passing boat.

## A repeatable bark test

Jégh-Czinege, Faragó and Pongrácz, [A bark of its own kind, supplementary data](https://doi.org/10.6084/m9.figshare.7694489.v1). Two short WAVs, [4.29 seconds](https://ndownloader.figshare.com/files/14312774) and [7.61 seconds](https://ndownloader.figshare.com/files/14312777), are mono 44.1 kHz, 16-bit PCM. Mark each onset and test whether Claudio’s breath, jaw opening and sound stay together across frame rates. The researchers assembled the sequences for a playback experiment. Their pauses are experimental choices.

## Tail rhythm

Ren, Wei, Yu and Zhang, [Left-right asymmetry and attractor-like dynamics of dog’s tail wagging in dog–human interactions](https://doi.org/10.17632/sfp7k9hzkx.1). The [study](https://doi.org/10.1016/j.isci.2022.104747) used 150-frame-per-second cameras and analysed 20,674 wagging bouts in ten dogs. The public deposit contains code and sample data only. Use the sample to compare the duration, sweep and side bias of successive wags within one dog. The experiment followed familiarity with a person over three days. A wag’s direction alone cannot identify an emotion.

## Access and credit

All four dataset records specify [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The licence permits adaptation and commercial reuse. When sharing material, credit the creators, retain supplied notices, link the source version and licence, and identify edits and any earlier changes. For example, a trimmed bark clip could carry this credit.

> Adapted from *A bark of its own kind* by Nikolett Jégh-Czinege, Tamás Faragó and Péter Pongrácz, [Figshare v1](https://doi.org/10.6084/m9.figshare.7694489.v1), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Trimmed to one bark.

The [Figshare record](https://api.figshare.com/v2/articles/7694489) and both WAV headers were checked directly. Mendeley and Zenodo returned HTTP 403 during review. The other licences were checked against the deposited metadata for [DogMove](https://api.datacite.org/dois/10.17632/vxhx934tbn.4), [play sounds](https://api.datacite.org/dois/10.5281/zenodo.23806945) and [tail wagging](https://api.datacite.org/dois/10.17632/sfp7k9hzkx.1). File descriptions for those sources come from the authors. Check the downloaded version and any file-specific notices before redistribution.
