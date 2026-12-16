#!/bin/bash
# copy transcripts, manifests and MOS of the scratch runs into the research folder
D=/home/user/glitchcan-minigam/.claude/worktrees/agent-aeeb2c4893a77867d/geckopeach/research/coda-d-20261216
cd /tmp/claude-0/s/771556418488/scratchpad/cd
for r in runs/* runs150/*; do [ -d $r ] || continue; mkdir -p $D/$r; cp $r/*.json $D/$r/ 2>/dev/null; done
cp qa.txt qb.txt $D/ 2>/dev/null
