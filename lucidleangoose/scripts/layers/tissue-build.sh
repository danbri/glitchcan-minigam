#!/bin/sh
# Skin, muscles, tissue volume and organs of a body, one after the other (one thread, more than 20 minutes on a busy machine).
# sh scripts/layers/tissue-build.sh <folder with the body: scripts/sdf-body, src> <folder for the results>     Record: docs/people-body/body-sdf.md, "The tissue volume"
set -e
[ $# = 2 ] || { sed -n 2,3p "$0"; exit 1; }
B=$(cd "$1" && pwd); mkdir -p "$2"; O=$(cd "$2" && pwd); cd "$(dirname "$0")/../.."
node "$B/scripts/sdf-body/shapes.mjs" "$O/shapes.json"
nice python3 scripts/layers/skin-grid.py "$B" "$O/shapes.json" scripts/layers/ana-head-place.json "$O/skin.bin"
SUIT="$O/skin.bin" nice node --max-old-space-size=3000 scripts/layers/body-muscles-bake.mjs "$O/muscles.bin"
cat > "$O/job.json" <<J
{"skin": "$O/skin.bin", "field": "suit", "bones": "public/characters/ana-body-bones.bin", "muscles": "$O/muscles.bin", "cut": {"neck": 1.47, "wrist": 0.885, "hand": 0.17, "crotch": 0.8}, "out": "$O/volume.bin", "skull": "public/characters/ana-head-bones.bin", "joints": "scripts/layers/ana-poses.json"}
J
nice python3 scripts/layers/volume.py "$O/job.json"
nice python3 scripts/layers/organs.py "$O/job.json" "$O/organs.bin" "$O/organs.png"
node scripts/layers/volume-check.mjs "$O/volume.bin" scripts/layers/ana-poses.json 2 1
echo "Then copy to public/characters: muscles.bin -> ana-body-muscles.bin, volume.bin -> ana-tissue.bin, organs.bin -> ana-organs.bin"
