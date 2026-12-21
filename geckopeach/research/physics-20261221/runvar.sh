#!/bin/sh
# Render the bdl sentences with variants of the physics-audit knobs and measure the CV movement. runvar.sh <work dir>
P=$1; D=$(dirname "$0")
nice -n 10 node $D/renderref.mjs $P/ref A $P/R1 '{"GESTURE_KNOBS.relLead":1}'
nice -n 10 node $D/renderref.mjs $P/ref A $P/C4 '{"GESTURE_KNOBS.relLead":1,"GESTURE_KNOBS.corBody":0.4}'
nice -n 10 node $D/renderref.mjs $P/ref A $P/C6 '{"GESTURE_KNOBS.relLead":1,"GESTURE_KNOBS.corBody":0.6}'
