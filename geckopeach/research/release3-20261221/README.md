# Release, locus and velum repairs with the co-tuned knobs (2026-12-21/22)

Record: https://github.com/danbri/glitchcan-minigam/blob/master/docs/geckopeach-release3-20261221.md

| file | what it is |
|---|---|
| specs/*.json | knob settings by name: s1 (single repairs), d1/d2 (designs), g (line), gc (GC, the man), abl (ablation), rate, v-<voice>, final-voices (confirm of the other voices), plan-master (the old plans) |
| runs/rows.jsonl.gz | every screen score: {v voice, n setting, s set, i sentence, seed, m: {judge and condition: [loss, text] or UTMOS22}} |
| runs/confirm/<set>/<name>-s<seed>/ | confirm transcripts, UTMOS22, knobs, manifest (base-s7 = the old voices) |
| tables/ | design effects, confirm tables |
| acoustic/ | release time, velum, CV transitions before and after (scripts of research/physics-20261221) |
| scripts/run.py, table.py, lossrun.py, worker.mjs, sets.py, stats.py | screen: score settings, paired tables |
| scripts/design.py | two-level designs: make and fit |
| scripts/conf.py, confirm.sh, base.sh, verifybase.py | confirm step |
| scripts/adoptcheck.py, bytecheck.sh, clips.py | checks after an adoption, clips |
| clips/ | before and after, six fixed sentences of the fresh set |
