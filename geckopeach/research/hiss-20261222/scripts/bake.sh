#!/bin/sh
# Bakes the voices of adopted.json again: sh research/hiss-20261222/scripts/bake.sh (from geckopeach/). The files must not change when nothing changed.
G=research/hiss-20261222/adopted.json; R=docs/geckopeach-voices-20261222.md; V=research/voices-20261222
node research/combo-20261222/bake.mjs comboP man $G > /tmp/vm.$$ && mv /tmp/vm.$$ src/voice-man.js
for v in woman boy girl; do
  w=$(sed -n '2s|^// ||p' src/voice-$v.js)
  node -e "process.exit(JSON.parse(require('fs').readFileSync('$G'))['$v'] ? 0 : 1)" && g=$G || g=
  node tools/bake-voice.mjs $V/confirm-$v.json new $v $R "$w" $g > /tmp/vm.$$ && mv /tmp/vm.$$ src/voice-$v.js
done
